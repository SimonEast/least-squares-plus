/**
 * Universal zero-dependency damped Levenberg-Marquardt / Gauss-Newton solver
 * with IRLS support for L1 (least absolute error) and Huber robust losses.
 *
 * Key design choices:
 * - Real convergence stopping (relative cost change, step norm, gradient norm)
 *   so non-zero-residual survey adjustments terminate cleanly instead of always
 *   hitting `maxIterations`.
 * - Residual sign convention follows `GLOSSARY.md`: `residual = adjusted - observed`.
 * - Householder QR on the Marquardt-scaled augmented system `[J_w; √λ D] Δp = [-r_w; 0]`
 *   avoids squaring the condition number, keeping locked constraints (`tolerance: 0`)
 *   and ill-conditioned NIST problems numerically accurate.
 */

import {
  assertFiniteVector,
  computeConstrainedCovarianceQR,
  computeConstraintRank,
  computeCovarianceQR,
  multiplyTransposeByVector,
  solveLeastSquaresQR,
  vectorNorm2,
  vectorNormInf,
} from './linalg.js';
import {
  computeChiSquareTest,
  computeRedundancyAndWTest,
  type AdjustmentStats,
  type CovarianceScale,
} from './stats.js';

/** Loss function controlling how large residuals are penalized. */
export type LossFunction = 'l2' | 'l1' | { type: 'huber'; k?: number };

/** Reason the solver terminated. */
export type StopReason =
  | 'cost-tolerance'
  | 'step-tolerance'
  | 'gradient-tolerance'
  | 'max-iterations';

/** Optional tuning parameters shared across solver calls. */
export interface SolverOptions {
  /** Objective loss: `'l2'` (default), `'l1'`, or `{ type: 'huber', k?: number }`. */
  loss?: LossFunction;
  /** Maximum solver iterations before stopping (default: `100`). */
  maxIterations?: number;
  /** Stop when relative cost change is at or below this threshold (default: `1e-12`). */
  costTolerance?: number;
  /** Stop when parameter step norm is at or below `stepTolerance * (1 + ‖p‖)` (default: `1e-10`). */
  stepTolerance?: number;
  /** Stop when gradient infinity-norm is at or below this threshold (default: `1e-10`). */
  gradientTolerance?: number;
  /** Initial Levenberg-Marquardt damping factor (default: `1e-3`). */
  initialDamping?: number;
  /**
   * Covariance scaling mode for `stats.covariance` and `stats.standardErrors`.
   * - `'a-priori'` (default): uses `(J_wᵀ J_w)⁻¹` assuming input tolerances are exact.
   * - `'a-posteriori'`: scales by `varianceFactor` when `degreesOfFreedom > 0`
   *   (omits `covariance`/`standardErrors` when `degreesOfFreedom <= 0`).
   */
  covarianceScale?: CovarianceScale;
  /** Confidence level strictly in `(0, 1)` for `stats.chiSquare` bounds and error ellipses (default: `0.95`). */
  confidence?: number;
}

/** Lean diagnostics returned by every solver and domain helper. */
export interface CoreDiagnostics {
  /** `true` if the solver reached a convergence threshold before `maxIterations`. */
  converged: boolean;
  /** Which stopping criterion triggered termination. */
  stopReason: StopReason;
  /** Number of optimization iterations performed. */
  iterations: number;
  /** Minimized weighted objective over free measurements (L2: `Σ (r / tol)²`, L1: `Σ |r / tol|`). */
  cost: number;
}

/** Input configuration for the internal `solveLeastSquares` engine. */
export interface SolveLeastSquaresInput {
  /** Initial guess for the unknown parameters. */
  initialParams: number[];
  /** Observed field measurements. */
  measurements: number[];
  /** Expected wiggle room for each measurement (`0` locks it; `> 0` allows stretch). */
  tolerances: number[];
  /** Model function mapping parameters to predicted measurement values. */
  predict: (params: number[]) => number[];
  /** Optional analytic Jacobian `J[i][j] = ∂r_i / ∂p_j`. Defaults to central finite differences. */
  jacobian?: (params: number[]) => number[][];
  /** Optional residual function (e.g. angle-wrapped bearing differences). Defaults to `predicted - observed`. */
  residualFn?: (predicted: number[], observed: number[]) => number[];
  /** Optional convergence and loss settings. */
  options?: SolverOptions;
}

/** Output returned by `solveLeastSquares`. */
export interface SolveLeastSquaresResult extends CoreDiagnostics {
  /** Final adjusted parameter values. */
  params: number[];
  /** Final predicted measurement values at `params`. */
  predicted: number[];
  /** Final residuals (`predicted - observed`, or output of `residualFn`). */
  residuals: number[];
  /** Additive v1.1 statistical diagnostics (variance factor, chi-square, covariance, standard errors). */
  stats?: AdjustmentStats<number[]>;
  /** Per-measurement local redundancy numbers `r_i ∈ [0, 1]` (`null` for locked rows or non-L2 losses). */
  redundancyNumbers?: Array<number | null>;
  /** Per-measurement Baarda data-snooping `wTest` statistics (`null` for locked rows, zero redundancy, or non-L2 losses). */
  wTests?: Array<number | null>;
}

interface NormalizedOptions {
  lossType: 'l2' | 'l1' | 'huber';
  huberK: number;
  maxIterations: number;
  costTolerance: number;
  stepTolerance: number;
  gradientTolerance: number;
  initialDamping: number;
  covarianceScale: CovarianceScale;
  confidence: number;
}

const DEFAULT_HUBER_K = 1.345;
const MIN_DAMPING = 1e-12;
const MAX_DAMPING = 1e16;
const MAX_DAMPING_RETRIES = 24;
const MAX_IRLS_ITERATIONS = 30;
const L1_SMOOTHING_EPS = 1e-6;
/**
 * Progressive tightening stages for locked (`tolerance: 0`) measurements.
 * Starting moderate lets damped LM slide along curved constraints to the true
 * optimum before tightening to machine-level precision.
 */
const LOCK_PENALTY_STAGES = [1e-2, 1e-4, 1e-6] as const;
/** Verification tolerance for checking that locked measurements actually held tight. */
const LOCK_VERIFY_TOLERANCE = 1e-6;

/**
 * Default residual function following `GLOSSARY.md`: `adjusted - observed`.
 */
function defaultResidualFn(predicted: number[], observed: number[]): number[] {
  const residuals = new Array<number>(observed.length);
  for (let i = 0; i < observed.length; i += 1) {
    residuals[i] = predicted[i]! - observed[i]!;
  }
  return residuals;
}

/**
 * Compute a unitless standardized residual (`residual / tolerance`).
 * Returns `0` for locked measurements (`tolerance === 0`) so division never
 * yields `NaN` or `Infinity`, and normalizes `-0` to `0`.
 */
export function computeStandardizedResidual(residual: number, tolerance: number): number {
  if (tolerance === 0) {
    return 0;
  }
  const value = residual / tolerance;
  return value === 0 ? 0 : value;
}

/**
 * Normalize and validate `SolverOptions` with everyday-English error messages.
 */
export function normalizeOptions(options: SolverOptions = {}): NormalizedOptions {
  const rawLoss = options.loss ?? 'l2';
  let lossType: 'l2' | 'l1' | 'huber';
  let huberK = DEFAULT_HUBER_K;

  if (rawLoss === 'l2' || rawLoss === 'l1') {
    lossType = rawLoss;
  } else if (
    typeof rawLoss === 'object' &&
    rawLoss !== null &&
    rawLoss.type === 'huber'
  ) {
    lossType = 'huber';
    if (rawLoss.k !== undefined) {
      if (typeof rawLoss.k !== 'number' || !Number.isFinite(rawLoss.k) || rawLoss.k <= 0) {
        throw new Error(`Huber tuning parameter k must be a positive finite number, got ${String(rawLoss.k)}.`);
      }
      huberK = rawLoss.k;
    }
  } else {
    throw new Error(
      `Invalid loss option "${String(rawLoss)}". Expected 'l2', 'l1', or { type: 'huber', k? }.`,
    );
  }

  const maxIterations = options.maxIterations ?? 100;
  if (!Number.isInteger(maxIterations) || maxIterations <= 0) {
    throw new Error(`maxIterations must be a positive integer, got ${String(maxIterations)}.`);
  }

  const costTolerance = options.costTolerance ?? 1e-12;
  if (typeof costTolerance !== 'number' || !Number.isFinite(costTolerance) || costTolerance < 0) {
    throw new Error(`costTolerance must be a non-negative finite number, got ${String(costTolerance)}.`);
  }

  const stepTolerance = options.stepTolerance ?? 1e-10;
  if (typeof stepTolerance !== 'number' || !Number.isFinite(stepTolerance) || stepTolerance < 0) {
    throw new Error(`stepTolerance must be a non-negative finite number, got ${String(stepTolerance)}.`);
  }

  const gradientTolerance = options.gradientTolerance ?? 1e-10;
  if (
    typeof gradientTolerance !== 'number' ||
    !Number.isFinite(gradientTolerance) ||
    gradientTolerance < 0
  ) {
    throw new Error(
      `gradientTolerance must be a non-negative finite number, got ${String(gradientTolerance)}.`,
    );
  }

  const initialDamping = options.initialDamping ?? 1e-3;
  if (typeof initialDamping !== 'number' || !Number.isFinite(initialDamping) || initialDamping <= 0) {
    throw new Error(`initialDamping must be a positive finite number, got ${String(initialDamping)}.`);
  }

  const covarianceScale = options.covarianceScale ?? 'a-priori';
  if (covarianceScale !== 'a-priori' && covarianceScale !== 'a-posteriori') {
    throw new Error(
      `Invalid covarianceScale option "${String(covarianceScale)}". Expected 'a-priori' or 'a-posteriori'.`,
    );
  }

  const confidence = options.confidence ?? 0.95;
  if (
    typeof confidence !== 'number' ||
    !Number.isFinite(confidence) ||
    confidence <= 0 ||
    confidence >= 1
  ) {
    throw new Error(
      `confidence must be a finite number strictly between 0 and 1, got ${String(confidence)}.`,
    );
  }

  return {
    lossType,
    huberK,
    maxIterations,
    costTolerance,
    stepTolerance,
    gradientTolerance,
    initialDamping,
    covarianceScale,
    confidence,
  };
}

/**
 * Evaluate model predictions and validate shape and finiteness.
 */
function evaluatePrediction(
  predict: (params: number[]) => number[],
  params: number[],
  expectedLength: number,
): number[] {
  const predicted = predict(params);
  if (!Array.isArray(predicted) || predicted.length !== expectedLength) {
    throw new Error(
      `predict() must return an array of length ${expectedLength}, got ${
        Array.isArray(predicted) ? `length ${predicted.length}` : typeof predicted
      }.`,
    );
  }
  assertFiniteVector(predicted, 'predicted');
  return predicted;
}

/**
 * Approximate the Jacobian `J[i][j] = ∂r_i / ∂p_j` using scale-aware central
 * finite differences (`h_j = cbrt(eps) * max(1, |p_j|)` ≈ `6e-6 * max(1, |p_j|)`).
 *
 * Perturbing the residual function rather than `predict` directly guarantees
 * that custom `residualFn` behavior (such as angle wrapping) is respected.
 */
export function finiteDifferenceJacobian(
  params: number[],
  measurements: number[],
  predict: (params: number[]) => number[],
  residualFn: (predicted: number[], observed: number[]) => number[],
): number[][] {
  const numParams = params.length;
  const numMeasurements = measurements.length;
  const cbrtEps = Math.cbrt(Number.EPSILON);

  const jacobian: number[][] = Array.from(
    { length: numMeasurements },
    () => new Array<number>(numParams).fill(0),
  );
  const perturbed = params.slice();

  for (let j = 0; j < numParams; j += 1) {
    const baseValue = params[j]!;
    const step = cbrtEps * Math.max(1, Math.abs(baseValue));

    perturbed[j] = baseValue + step;
    const plusPred = evaluatePrediction(predict, perturbed, numMeasurements);
    const plusRes = residualFn(plusPred, measurements);

    perturbed[j] = baseValue - step;
    const minusPred = evaluatePrediction(predict, perturbed, numMeasurements);
    const minusRes = residualFn(minusPred, measurements);

    perturbed[j] = baseValue;

    const twoStep = 2 * step;
    for (let i = 0; i < numMeasurements; i += 1) {
      jacobian[i]![j] = (plusRes[i]! - minusRes[i]!) / twoStep;
    }
  }

  return jacobian;
}

/**
 * Compute effective tolerances used to scale rows during optimization.
 *
 * Free measurements (`tolerance > 0`) keep their exact tolerance.
 * Locked measurements (`tolerance === 0`) receive a tight positive tolerance
 * scaled relative to the smallest free tolerance so Householder QR enforces
 * them accurately without division by zero or catastrophic ill-conditioning.
 */
function buildEffectiveScaleInv(
  tolerances: number[],
  lockToleranceRatio: number = LOCK_PENALTY_STAGES[LOCK_PENALTY_STAGES.length - 1]!,
): {
  scaleInv: number[];
  isLocked: boolean[];
  hasLocked: boolean;
} {
  let minFreeTolerance = Infinity;
  let hasLocked = false;
  const isLocked = new Array<boolean>(tolerances.length).fill(false);

  for (let i = 0; i < tolerances.length; i += 1) {
    const tol = tolerances[i]!;
    if (tol === 0) {
      isLocked[i] = true;
      hasLocked = true;
    } else if (tol < minFreeTolerance) {
      minFreeTolerance = tol;
    }
  }

  const lockedEffectiveTolerance = Number.isFinite(minFreeTolerance)
    ? minFreeTolerance * lockToleranceRatio
    : lockToleranceRatio;

  const scaleInv = tolerances.map((tol) =>
    tol === 0 ? 1 / lockedEffectiveTolerance : 1 / tol,
  );

  return { scaleInv, isLocked, hasLocked };
}

/**
 * Compute the user-facing weighted cost over free measurements.
 *
 * - L2: `Σ (r_i / tol_i)²`
 * - L1: `Σ |r_i / tol_i|`
 * - Huber: `Σ u_i²` for `u_i <= k`, `Σ (2 k u_i - k²)` for `u_i > k`
 */
export function computeReportedCost(
  residuals: number[],
  tolerances: number[],
  isLocked: boolean[],
  lossType: 'l2' | 'l1' | 'huber',
  huberK: number,
): number {
  let cost = 0;
  for (let i = 0; i < residuals.length; i += 1) {
    if (isLocked[i]) {
      continue;
    }
    const standardized = Math.abs(residuals[i]! / tolerances[i]!);
    if (lossType === 'l2') {
      cost += standardized * standardized;
    } else if (lossType === 'l1') {
      cost += standardized;
    } else {
      cost += standardized <= huberK
        ? standardized * standardized
        : 2 * huberK * standardized - huberK * huberK;
    }
  }
  return cost;
}

/**
 * Compute the internal weighted squared objective `0.5 * Σ (sqrtWeight[i] * r[i])²`
 * minimized by one damped Levenberg-Marquardt pass.
 */
function computeWeightedHalfSumSquares(residuals: number[], sqrtWeights: number[]): number {
  let sumSq = 0;
  for (let i = 0; i < residuals.length; i += 1) {
    const weighted = sqrtWeights[i]! * residuals[i]!;
    sumSq += weighted * weighted;
  }
  return 0.5 * sumSq;
}

/**
 * Run one weighted damped Levenberg-Marquardt solve using fixed `sqrtWeights`.
 */
function runDampedLM(
  startParams: number[],
  measurements: number[],
  sqrtWeights: number[],
  predict: (params: number[]) => number[],
  jacobianFn: (params: number[]) => number[][],
  residualFn: (predicted: number[], observed: number[]) => number[],
  options: NormalizedOptions,
  iterationBudget: number,
): {
  params: number[];
  predicted: number[];
  residuals: number[];
  converged: boolean;
  stopReason: StopReason;
  iterations: number;
} {
  const numMeasurements = measurements.length;
  const numParams = startParams.length;

  let params = startParams.slice();
  let predicted = evaluatePrediction(predict, params, numMeasurements);
  let residuals = residualFn(predicted, measurements);
  let currentObj = computeWeightedHalfSumSquares(residuals, sqrtWeights);
  let damping = options.initialDamping;

  const weightedResiduals = new Array<number>(numMeasurements);
  const updateWeightedResiduals = (res: number[]): void => {
    for (let i = 0; i < numMeasurements; i += 1) {
      weightedResiduals[i] = sqrtWeights[i]! * res[i]!;
    }
  };
  updateWeightedResiduals(residuals);

  // Build weighted Jacobian `J_w = diag(sqrtWeights) * J`
  const computeWeightedJacobian = (p: number[]): number[][] => {
    const rawJ = jacobianFn(p);
    return rawJ.map((row, rowIdx) => {
      const sw = sqrtWeights[rowIdx]!;
      return row.map((entry) => sw * entry);
    });
  };

  let weightedJ = computeWeightedJacobian(params);
  let gradient = multiplyTransposeByVector(weightedJ, weightedResiduals);

  // If already at a stationary point, exit immediately without iterating.
  if (vectorNormInf(gradient) <= options.gradientTolerance) {
    return {
      params,
      predicted,
      residuals,
      converged: true,
      stopReason: 'gradient-tolerance',
      iterations: 0,
    };
  }

  let iterations = 0;
  for (let iter = 0; iter < iterationBudget; iter += 1) {
    iterations = iter + 1;

    // Step 1: Compute Marquardt column-scaling diagonal `d_j = ‖J_w[:, j]‖₂`
    // so parameters with very different units/magnitudes are damped uniformly.
    const diagScale = new Array<number>(numParams).fill(1);
    for (let j = 0; j < numParams; j += 1) {
      let colSumSq = 0;
      for (let i = 0; i < numMeasurements; i += 1) {
        const value = weightedJ[i]![j]!;
        colSumSq += value * value;
      }
      diagScale[j] = colSumSq > 1e-24 ? Math.sqrt(colSumSq) : 1;
    }

    // Step 2: Try damped QR steps until one reduces the objective
    let accepted = false;
    let stepVector = new Array<number>(numParams).fill(0);
    let nextParams = params;
    let nextPredicted = predicted;
    let nextResiduals = residuals;
    let nextObj = currentObj;

    for (let retry = 0; retry < MAX_DAMPING_RETRIES; retry += 1) {
      const sqrtLambda = Math.sqrt(damping);

      // Augmented system: [ J_w ; sqrt(lambda) * diag(diagScale) ] * Δp = [ -r_w ; 0 ]
      const augmentedMatrix: number[][] = [];
      const augmentedRhs = new Array<number>(numMeasurements + numParams).fill(0);

      for (let i = 0; i < numMeasurements; i += 1) {
        augmentedMatrix.push(weightedJ[i]!.slice());
        augmentedRhs[i] = -weightedResiduals[i]!;
      }
      for (let j = 0; j < numParams; j += 1) {
        const dampingRow = new Array<number>(numParams).fill(0);
        dampingRow[j] = sqrtLambda * diagScale[j]!;
        augmentedMatrix.push(dampingRow);
      }

      try {
        stepVector = solveLeastSquaresQR(augmentedMatrix, augmentedRhs);
      } catch {
        // Increase damping and retry if matrix is numerically rank-deficient
        damping = Math.min(damping * 10, MAX_DAMPING);
        continue;
      }

      const stepNorm = vectorNorm2(stepVector);
      const paramNorm = vectorNorm2(params);
      if (stepNorm <= options.stepTolerance * (1 + paramNorm)) {
        return {
          params,
          predicted,
          residuals,
          converged: true,
          stopReason: 'step-tolerance',
          iterations,
        };
      }

      nextParams = params.map((value, idx) => value + stepVector[idx]!);

      // Guard against invalid/non-finite candidate evaluations
      try {
        nextPredicted = evaluatePrediction(predict, nextParams, numMeasurements);
        nextResiduals = residualFn(nextPredicted, measurements);
        nextObj = computeWeightedHalfSumSquares(nextResiduals, sqrtWeights);
      } catch {
        damping = Math.min(damping * 10, MAX_DAMPING);
        continue;
      }

      if (!Number.isFinite(nextObj) || nextObj >= currentObj) {
        damping = Math.min(damping * 10, MAX_DAMPING);
        continue;
      }

      // Compute gain ratio ρ = actual reduction / predicted linear-model reduction
      let linearPredSq = 0;
      for (let i = 0; i < numMeasurements; i += 1) {
        let jDelta = 0;
        for (let j = 0; j < numParams; j += 1) {
          jDelta += weightedJ[i]![j]! * stepVector[j]!;
        }
        const linearRes = weightedResiduals[i]! + jDelta;
        linearPredSq += linearRes * linearRes;
      }
      const predictedReduction = currentObj - 0.5 * linearPredSq;
      const actualReduction = currentObj - nextObj;
      const gainRatio = predictedReduction > 0 ? actualReduction / predictedReduction : 1;

      if (gainRatio > 0.75) {
        damping = Math.max(damping / 3, MIN_DAMPING);
      } else if (gainRatio < 0.25) {
        damping = Math.min(damping * 2, MAX_DAMPING);
      }

      accepted = true;
      break;
    }

    if (!accepted) {
      // No improving step could be found even at maximum damping.
      return {
        params,
        predicted,
        residuals,
        converged: true,
        stopReason: 'step-tolerance',
        iterations,
      };
    }

    // Step 3: Commit accepted step and evaluate stopping criteria
    const prevObj = currentObj;
    const stepNorm = vectorNorm2(stepVector);
    const paramNorm = vectorNorm2(nextParams);

    params = nextParams;
    predicted = nextPredicted;
    residuals = nextResiduals;
    currentObj = nextObj;
    updateWeightedResiduals(residuals);

    if (Math.abs(prevObj - currentObj) <= options.costTolerance * Math.max(1, prevObj)) {
      return {
        params,
        predicted,
        residuals,
        converged: true,
        stopReason: 'cost-tolerance',
        iterations,
      };
    }

    if (stepNorm <= options.stepTolerance * (1 + paramNorm)) {
      return {
        params,
        predicted,
        residuals,
        converged: true,
        stopReason: 'step-tolerance',
        iterations,
      };
    }

    weightedJ = computeWeightedJacobian(params);
    gradient = multiplyTransposeByVector(weightedJ, weightedResiduals);

    if (vectorNormInf(gradient) <= options.gradientTolerance) {
      return {
        params,
        predicted,
        residuals,
        converged: true,
        stopReason: 'gradient-tolerance',
        iterations,
      };
    }
  }

  return {
    params,
    predicted,
    residuals,
    converged: false,
    stopReason: 'max-iterations',
    iterations,
  };
}

/**
 * Verify that all locked measurements (`tolerance === 0`) were satisfied tightly.
 * Throws a clear error if constraints were contradictory / over-locked.
 */
function verifyLockedMeasurements(
  residuals: number[],
  measurements: number[],
  isLocked: boolean[],
): void {
  for (let i = 0; i < residuals.length; i += 1) {
    if (!isLocked[i]) {
      continue;
    }
    const allowedError = LOCK_VERIFY_TOLERANCE * Math.max(1, Math.abs(measurements[i]!));
    if (Math.abs(residuals[i]!) > allowedError) {
      throw new Error(
        `Locked measurement at index ${i} could not be satisfied (residual ${residuals[i]!.toExponential(3)} exceeds tolerance). Check that locked constraints are not contradictory or over-constrained.`,
      );
    }
  }
}

/**
 * Solve a weighted nonlinear least-squares (L2) or robust (L1 / Huber) adjustment.
 *
 * Designed as the internal math engine behind `adjust()` and all Ticket 04/05
 * domain helpers (`adjustTraverse`, `adjustNetwork`, `adjustRightTriangle`,
 * `fitPolygon`, `fitLinear`, `fitPolynomial`, `fitNonlinear`).
 */
export function solveLeastSquares(input: SolveLeastSquaresInput): SolveLeastSquaresResult {
  const { initialParams, measurements, tolerances, predict, jacobian, residualFn, options } = input;

  // Step 1: Validate inputs
  if (!Array.isArray(initialParams) || initialParams.length === 0) {
    throw new Error('initialParams must be a non-empty array of finite numbers.');
  }
  if (!Array.isArray(measurements) || measurements.length === 0) {
    throw new Error('measurements must be a non-empty array of finite numbers.');
  }
  if (!Array.isArray(tolerances) || tolerances.length !== measurements.length) {
    throw new Error(
      `tolerances must have the same length as measurements (${measurements.length}), got ${
        Array.isArray(tolerances) ? tolerances.length : typeof tolerances
      }.`,
    );
  }
  if (typeof predict !== 'function') {
    throw new Error('predict must be a function mapping parameter values to predicted measurements.');
  }

  assertFiniteVector(initialParams, 'initialParams');
  assertFiniteVector(measurements, 'measurements');
  assertFiniteVector(tolerances, 'tolerances');

  for (let i = 0; i < tolerances.length; i += 1) {
    if (tolerances[i]! < 0) {
      throw new Error(
        `Tolerance at index ${i} must be non-negative (use 0 to lock a measurement), got ${tolerances[i]}.`,
      );
    }
  }

  const normalized = normalizeOptions(options);
  const activeResidualFn = residualFn ?? defaultResidualFn;
  const activeJacobianFn = jacobian
    ?? ((params: number[]) => finiteDifferenceJacobian(params, measurements, predict, activeResidualFn));

  const { scaleInv, isLocked, hasLocked } = buildEffectiveScaleInv(tolerances);

  // Step 2: Run initial L2 damped Levenberg-Marquardt pass.
  // When measurements are locked (`tolerance: 0`), tighten the constraint weight
  // progressively so LM slides cleanly to the true constrained optimum instead of
  // stalling along a steep curved penalty canyon.
  let result: {
    params: number[];
    predicted: number[];
    residuals: number[];
    converged: boolean;
    stopReason: StopReason;
    iterations: number;
  };
  let totalIterations = 0;

  if (hasLocked) {
    let currentParams = initialParams;
    let lastResult: typeof result | undefined;
    for (const stageRatio of LOCK_PENALTY_STAGES) {
      const stageScaleInv = buildEffectiveScaleInv(tolerances, stageRatio).scaleInv;
      const remainingBudget = Math.max(1, normalized.maxIterations - totalIterations);
      lastResult = runDampedLM(
        currentParams,
        measurements,
        stageScaleInv,
        predict,
        activeJacobianFn,
        activeResidualFn,
        normalized,
        remainingBudget,
      );
      totalIterations += lastResult.iterations;
      currentParams = lastResult.params;
      if (totalIterations >= normalized.maxIterations) {
        break;
      }
    }
    result = lastResult!;
  } else {
    result = runDampedLM(
      initialParams,
      measurements,
      scaleInv,
      predict,
      activeJacobianFn,
      activeResidualFn,
      normalized,
      normalized.maxIterations,
    );
    totalIterations = result.iterations;
  }

  // Step 3: For L1 or Huber loss, refine via IRLS (Iteratively Reweighted Least Squares)
  if (normalized.lossType !== 'l2') {
    let prevCost = computeReportedCost(
      result.residuals,
      tolerances,
      isLocked,
      normalized.lossType,
      normalized.huberK,
    );

    let irlsConverged = false;
    for (let irlsIter = 0; irlsIter < MAX_IRLS_ITERATIONS; irlsIter += 1) {
      const remainingBudget = Math.max(1, normalized.maxIterations - totalIterations);
      if (totalIterations >= normalized.maxIterations) {
        break;
      }

      // Update per-measurement effective square-root weights based on current residuals
      const irlsSqrtWeights = new Array<number>(measurements.length);
      for (let i = 0; i < measurements.length; i += 1) {
        if (isLocked[i]) {
          // Locked measurements always retain their tight constraint weight
          irlsSqrtWeights[i] = scaleInv[i]!;
          continue;
        }
        const standardized = Math.abs(result.residuals[i]! / tolerances[i]!);
        let factor = 1;
        if (normalized.lossType === 'l1') {
          factor = 1 / Math.max(L1_SMOOTHING_EPS, standardized);
        } else if (standardized > normalized.huberK) {
          factor = normalized.huberK / standardized;
        }
        irlsSqrtWeights[i] = scaleInv[i]! * Math.sqrt(factor);
      }

      const prevParams = result.params;
      const irlsOptions: NormalizedOptions = {
        ...normalized,
        initialDamping: Math.min(normalized.initialDamping, MIN_DAMPING),
      };
      result = runDampedLM(
        prevParams,
        measurements,
        irlsSqrtWeights,
        predict,
        activeJacobianFn,
        activeResidualFn,
        irlsOptions,
        remainingBudget,
      );
      totalIterations += result.iterations;

      const stepDelta = prevParams.map((value, idx) => result.params[idx]! - value);
      const stepNorm = vectorNorm2(stepDelta);
      const paramNorm = vectorNorm2(result.params);
      const currentCost = computeReportedCost(
        result.residuals,
        tolerances,
        isLocked,
        normalized.lossType,
        normalized.huberK,
      );

      if (stepNorm <= normalized.stepTolerance * (1 + paramNorm)) {
        result = { ...result, converged: true, stopReason: 'step-tolerance' };
        irlsConverged = true;
        break;
      }

      if (Math.abs(prevCost - currentCost) <= normalized.costTolerance * Math.max(1, prevCost)) {
        result = { ...result, converged: true, stopReason: 'cost-tolerance' };
        irlsConverged = true;
        break;
      }

      prevCost = currentCost;
    }

    if (!irlsConverged && totalIterations >= normalized.maxIterations) {
      result = { ...result, converged: false, stopReason: 'max-iterations' };
    }
  }

  // Step 4: Verify any locked measurements stayed tight
  if (hasLocked) {
    verifyLockedMeasurements(result.residuals, measurements, isLocked);
  }

  const finalCost = computeReportedCost(
    result.residuals,
    tolerances,
    isLocked,
    normalized.lossType,
    normalized.huberK,
  );

  // Step 5: Compute additive v1.1 statistics, redundancy numbers, and Baarda w-tests
  const freeIndices: number[] = [];
  const lockedIndices: number[] = [];
  for (let i = 0; i < tolerances.length; i += 1) {
    if (isLocked[i]) {
      lockedIndices.push(i);
    } else {
      freeIndices.push(i);
    }
  }

  const numParams = result.params.length;
  const rawJ =
    normalized.lossType === 'l2' || lockedIndices.length > 0
      ? activeJacobianFn(result.params)
      : null;

  const constraintRows =
    lockedIndices.length > 0 && rawJ !== null
      ? lockedIndices.map((idx) => rawJ[idx]!)
      : [];
  const rankC = constraintRows.length > 0 ? computeConstraintRank(constraintRows) : 0;
  const degreesOfFreedom = freeIndices.length - (numParams - rankC);

  const redundancyNumbers: Array<number | null> = new Array<number | null>(measurements.length).fill(null);
  const wTests: Array<number | null> = new Array<number | null>(measurements.length).fill(null);
  const stats: AdjustmentStats<number[]> = { degreesOfFreedom };

  if (normalized.lossType === 'l2' && rawJ !== null) {
    // Global variance-factor statistics require df > 0
    if (degreesOfFreedom > 0) {
      const varianceFactor = finalCost / degreesOfFreedom;
      stats.varianceFactor = varianceFactor;
      stats.sigma0 = Math.sqrt(varianceFactor);
      stats.chiSquare = computeChiSquareTest(finalCost, degreesOfFreedom, normalized.confidence);
    }

    // Build weighted free Jacobian JFreeW (m_free × n)
    const JFreeW = freeIndices.map((idx) => {
      const invTol = 1 / tolerances[idx]!;
      return rawJ[idx]!.map((entry) => entry * invTol);
    });
    const residualsFree = freeIndices.map((idx) => result.residuals[idx]!);
    const tolerancesFree = freeIndices.map((idx) => tolerances[idx]!);

    // Always compute a-priori covariance first for redundancy & Baarda w-tests
    let covAPriori: number[][] | null = null;
    if (JFreeW.length > 0) {
      covAPriori =
        constraintRows.length > 0
          ? computeConstrainedCovarianceQR(JFreeW, constraintRows)
          : computeCovarianceQR(JFreeW);
    } else if (rankC >= numParams) {
      covAPriori = Array.from({ length: numParams }, () => new Array<number>(numParams).fill(0));
    }

    if (covAPriori !== null) {
      if (JFreeW.length > 0) {
        const rw = computeRedundancyAndWTest(JFreeW, residualsFree, tolerancesFree, covAPriori);
        for (let k = 0; k < freeIndices.length; k += 1) {
          const origIdx = freeIndices[k]!;
          redundancyNumbers[origIdx] = rw[k]!.redundancyNumber;
          wTests[origIdx] = rw[k]!.wTest;
        }
      }

      if (normalized.covarianceScale === 'a-priori') {
        stats.covarianceScale = 'a-priori';
        stats.covariance = covAPriori;
        stats.standardErrors = covAPriori.map((row, j) => Math.sqrt(Math.max(0, row[j]!)));
      } else if (degreesOfFreedom > 0 && stats.varianceFactor !== undefined) {
        const scale = stats.varianceFactor;
        const covScaled = covAPriori.map((row) => row.map((v) => v * scale));
        stats.covarianceScale = 'a-posteriori';
        stats.covariance = covScaled;
        stats.standardErrors = covScaled.map((row, j) => Math.sqrt(Math.max(0, row[j]!)));
      }
    }
  }

  return {
    params: result.params,
    predicted: result.predicted,
    residuals: result.residuals,
    cost: finalCost,
    converged: result.converged,
    stopReason: result.stopReason,
    iterations: totalIterations,
    stats,
    redundancyNumbers,
    wTests,
  };
}
