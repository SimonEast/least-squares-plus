/**
 * Layer 1 general adjustment API: `adjust(inputs, formula, options?)`.
 *
 * Lets callers provide an array of field measurements (each with an optional
 * `tolerance`; `0` locks it in place) plus a formula computing the derived
 * value(s) from the leading free values.
 */

import {
  computeStandardizedResidual,
  finiteDifferenceJacobian,
  normalizeOptions,
  solveLeastSquares,
  type CoreDiagnostics,
  type SolverOptions,
} from './core/solver.js';
import { computeChiSquareTest, type AdjustmentStats } from './core/stats.js';

/** Object form for a single measurement with optional tolerance. */
export interface AdjustInput {
  /** Measured field value. */
  value: number;
  /** Allowed stretch in the same units as `value`. Default: `1`. Use `0` to lock this input. */
  tolerance?: number;
}

/** Accepted entry in `adjust()`'s `inputs` array (plain number defaults to `tolerance: 1`). */
export type AdjustInputEntry = number | AdjustInput;

/** Result returned by `adjust()`. */
export interface AdjustResult extends CoreDiagnostics {
  /** Final adjusted values matching the order of `inputs`. */
  adjusted: number[];
  /** Corrections added to each input (`adjusted[i] - observed[i]`). */
  residuals: number[];
  /** Unitless corrections (`residuals[i] / tolerance[i]`, or `0` when locked with `tolerance === 0`). */
  standardizedResiduals: number[];
  /** Additive v1.1 statistical diagnostics (standardErrors matches `adjusted` length). */
  stats?: AdjustmentStats<number[]>;
  /** Per-input local redundancy numbers matching `standardizedResiduals` (`null` for locked inputs or non-L2 losses). */
  redundancyNumbers?: Array<number | null>;
  /** Per-input Baarda data-snooping `wTest` statistics matching `standardizedResiduals` (`null` for locked inputs, zero redundancy, or non-L2 losses). */
  wTests?: Array<number | null>;
}

interface NormalizedInput {
  value: number;
  tolerance: number;
}

/**
 * Validate and normalize a single `AdjustInputEntry` into `{ value, tolerance }`.
 */
function normalizeInputEntry(entry: AdjustInputEntry, index: number): NormalizedInput {
  if (typeof entry === 'number') {
    if (!Number.isFinite(entry)) {
      throw new Error(`Input at index ${index} must be a finite number, got ${String(entry)}.`);
    }
    return { value: entry, tolerance: 1 };
  }

  if (typeof entry !== 'object' || entry === null) {
    throw new Error(
      `Input at index ${index} must be a number or an object { value, tolerance? }.`,
    );
  }

  const { value, tolerance = 1 } = entry;
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(
      `Input value at index ${index} must be a finite number, got ${String(value)}.`,
    );
  }
  if (typeof tolerance !== 'number' || !Number.isFinite(tolerance) || tolerance < 0) {
    throw new Error(
      `Input tolerance at index ${index} must be a non-negative finite number (use 0 to lock), got ${String(tolerance)}.`,
    );
  }

  return { value, tolerance };
}

/**
 * Normalize a formula return value (`number` or `number[]`) into a validated finite `number[]`.
 */
function normalizeFormulaOutput(output: number | number[], expectedLength?: number): number[] {
  if (typeof output === 'number') {
    if (!Number.isFinite(output)) {
      throw new Error(`formula() returned a non-finite number: ${String(output)}.`);
    }
    if (expectedLength !== undefined && expectedLength !== 1) {
      throw new Error(
        `formula() returned a single number, expected an array of length ${expectedLength}.`,
      );
    }
    return [output];
  }

  if (!Array.isArray(output) || output.length === 0) {
    throw new Error('formula() must return a finite number or a non-empty array of finite numbers.');
  }

  if (expectedLength !== undefined && output.length !== expectedLength) {
    throw new Error(
      `formula() returned ${output.length} values, expected ${expectedLength}.`,
    );
  }

  for (let i = 0; i < output.length; i += 1) {
    const value = output[i];
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new Error(
        `formula() output at index ${i} must be a finite number, got ${String(value)}.`,
      );
    }
  }

  return output;
}

/**
 * Adjust a set of measurements so the leading free values satisfy `formula`.
 *
 * The number of derived values `k` returned by `formula` is detected
 * automatically. The first `n - k` inputs are treated as free values and the
 * last `k` inputs as measured targets for the derived outputs.
 *
 * Locked inputs (`tolerance: 0`) are held exact:
 * - Locked free inputs are eliminated from the optimization variables so they
 *   do not move at all (`residual === 0`).
 * - Locked derived inputs are enforced via tight QR constraints and verified
 *   after solving.
 *
 * Example:
 * ```js
 * const result = adjust(
 *   [
 *     { value: 3.0, tolerance: 0.1 },
 *     { value: 4.1, tolerance: 0.1 },
 *     { value: 5.0, tolerance: 0 }, // locked hypotenuse
 *   ],
 *   ([a, b]) => Math.sqrt(a * a + b * b),
 * );
 * // result.adjusted -> [~3.0, ~4.0, 5.0]
 * ```
 */
export function adjust(
  inputs: AdjustInputEntry[],
  formula: (freeValues: number[]) => number | number[],
  options?: SolverOptions,
): AdjustResult {
  // Step 1: Validate inputs and formula
  if (!Array.isArray(inputs) || inputs.length < 2) {
    throw new Error('adjust() requires an inputs array with at least 2 measurements.');
  }
  if (typeof formula !== 'function') {
    throw new Error('adjust() requires a formula function as its second argument.');
  }

  const normalizedInputs = inputs.map((entry, index) => normalizeInputEntry(entry, index));
  const observed = normalizedInputs.map((item) => item.value);
  const totalCount = normalizedInputs.length;

  // Step 2: Detect how many derived outputs `formula` returns (`k`)
  const probeOutputs = normalizeFormulaOutput(formula(observed.slice()));
  const derivedCount = probeOutputs.length;

  if (derivedCount >= totalCount) {
    throw new Error(
      `formula() returned ${derivedCount} derived values, which must be less than total inputs (${totalCount}).`,
    );
  }

  const freeCount = totalCount - derivedCount;

  // Step 3: Partition free inputs into adjustable parameters vs. locked constants
  const adjustableFreeIndices: number[] = [];
  for (let i = 0; i < freeCount; i += 1) {
    if (normalizedInputs[i]!.tolerance > 0) {
      adjustableFreeIndices.push(i);
    }
  }

  // Build full free-value vector given the current adjustable parameters
  const buildFreeValues = (params: number[]): number[] => {
    const freeValues = observed.slice(0, freeCount);
    for (let pIdx = 0; pIdx < adjustableFreeIndices.length; pIdx += 1) {
      const inputIdx = adjustableFreeIndices[pIdx]!;
      freeValues[inputIdx] = params[pIdx]!;
    }
    return freeValues;
  };

  // Edge case: all free inputs are locked; just check derived outputs
  if (adjustableFreeIndices.length === 0) {
    const normalized = normalizeOptions(options);
    const derivedValues = normalizeFormulaOutput(formula(observed.slice(0, freeCount)), derivedCount);
    const adjusted = [...observed.slice(0, freeCount), ...derivedValues];
    const residuals = adjusted.map((value, idx) => value - observed[idx]!);

    let cost = 0;
    let freeDerivedCount = 0;
    const redundancyNumbers: Array<number | null> = new Array<number | null>(totalCount).fill(null);
    const wTests: Array<number | null> = new Array<number | null>(totalCount).fill(null);

    for (let dIdx = 0; dIdx < derivedCount; dIdx += 1) {
      const inputIdx = freeCount + dIdx;
      const tol = normalizedInputs[inputIdx]!.tolerance;
      const res = residuals[inputIdx]!;
      if (tol === 0) {
        const allowed = 1e-6 * Math.max(1, Math.abs(observed[inputIdx]!));
        if (Math.abs(res) > allowed) {
          throw new Error(
            `All free inputs are locked, so derived input at index ${inputIdx} cannot match its locked value (residual ${res.toExponential(3)}).`,
          );
        }
      } else {
        freeDerivedCount += 1;
        const u = Math.abs(res / tol);
        if (normalized.lossType === 'l1') {
          cost += u;
        } else if (normalized.lossType === 'huber') {
          cost += u <= normalized.huberK
            ? u * u
            : 2 * normalized.huberK * u - normalized.huberK * normalized.huberK;
        } else {
          cost += u * u;
          // With zero free parameters, leverage is 0 so redundancy = 1 and wTest = r / tol.
          redundancyNumbers[inputIdx] = 1;
          wTests[inputIdx] = res / tol;
        }
      }
    }

    const standardizedResiduals = residuals.map((res, idx) =>
      computeStandardizedResidual(res, normalizedInputs[idx]!.tolerance),
    );

    const stats: AdjustmentStats<number[]> = { degreesOfFreedom: freeDerivedCount };
    if (normalized.lossType === 'l2') {
      if (freeDerivedCount > 0) {
        const varianceFactor = cost / freeDerivedCount;
        stats.varianceFactor = varianceFactor;
        stats.sigma0 = Math.sqrt(varianceFactor);
        stats.chiSquare = computeChiSquareTest(cost, freeDerivedCount, normalized.confidence);
      }
      if (normalized.covarianceScale === 'a-priori' || freeDerivedCount > 0) {
        stats.covarianceScale = normalized.covarianceScale;
        stats.standardErrors = new Array<number>(totalCount).fill(0);
      }
    }

    return {
      adjusted,
      residuals,
      standardizedResiduals,
      cost,
      converged: true,
      stopReason: 'step-tolerance',
      iterations: 0,
      stats,
      redundancyNumbers,
      wTests,
    };
  }

  // Step 4: Assemble measurement and tolerance arrays for solveLeastSquares
  const initialParams = adjustableFreeIndices.map((idx) => observed[idx]!);
  const solverMeasurements: number[] = [];
  const solverTolerances: number[] = [];

  for (const idx of adjustableFreeIndices) {
    solverMeasurements.push(observed[idx]!);
    solverTolerances.push(normalizedInputs[idx]!.tolerance);
  }
  for (let i = freeCount; i < totalCount; i += 1) {
    solverMeasurements.push(observed[i]!);
    solverTolerances.push(normalizedInputs[i]!.tolerance);
  }

  const predictFn = (params: number[]): number[] => {
    const freeValues = buildFreeValues(params);
    const derivedValues = normalizeFormulaOutput(formula(freeValues), derivedCount);
    return [...params, ...derivedValues];
  };

  const solveResult = solveLeastSquares({
    initialParams,
    measurements: solverMeasurements,
    tolerances: solverTolerances,
    predict: predictFn,
    options,
  });

  // Step 5: Reconstruct full adjusted and residual arrays (residual = adjusted - observed)
  const finalFreeValues = buildFreeValues(solveResult.params);
  const finalDerivedValues = solveResult.predicted.slice(adjustableFreeIndices.length);
  const adjusted = [...finalFreeValues, ...finalDerivedValues];
  const residuals = adjusted.map((value, idx) => value - observed[idx]!);
  const standardizedResiduals = residuals.map((res, idx) =>
    computeStandardizedResidual(res, normalizedInputs[idx]!.tolerance),
  );

  // Step 6: Map solver redundancy numbers, Baarda w-tests, and propagated standard errors back to input indices
  const redundancyNumbers: Array<number | null> = new Array<number | null>(totalCount).fill(null);
  const wTests: Array<number | null> = new Array<number | null>(totalCount).fill(null);

  if (solveResult.redundancyNumbers && solveResult.wTests) {
    for (let k = 0; k < adjustableFreeIndices.length; k += 1) {
      const inputIdx = adjustableFreeIndices[k]!;
      redundancyNumbers[inputIdx] = solveResult.redundancyNumbers[k] ?? null;
      wTests[inputIdx] = solveResult.wTests[k] ?? null;
    }
    for (let dIdx = 0; dIdx < derivedCount; dIdx += 1) {
      const solverIdx = adjustableFreeIndices.length + dIdx;
      const inputIdx = freeCount + dIdx;
      redundancyNumbers[inputIdx] = solveResult.redundancyNumbers[solverIdx] ?? null;
      wTests[inputIdx] = solveResult.wTests[solverIdx] ?? null;
    }
  }

  const stats: AdjustmentStats<number[]> = {
    degreesOfFreedom: solveResult.stats?.degreesOfFreedom ?? 0,
  };
  if (solveResult.stats) {
    if (solveResult.stats.varianceFactor !== undefined) {
      stats.varianceFactor = solveResult.stats.varianceFactor;
    }
    if (solveResult.stats.sigma0 !== undefined) {
      stats.sigma0 = solveResult.stats.sigma0;
    }
    if (solveResult.stats.chiSquare !== undefined) {
      stats.chiSquare = solveResult.stats.chiSquare;
    }
    if (solveResult.stats.covarianceScale !== undefined) {
      stats.covarianceScale = solveResult.stats.covarianceScale;
    }
    if (solveResult.stats.covariance !== undefined) {
      const cov = solveResult.stats.covariance;
      stats.covariance = cov;

      // Propagate parameter covariance to every entry of `adjusted`:
      // - locked free inputs: 0
      // - adjustable free inputs: sqrt(cov[k][k])
      // - derived outputs: sqrt(j_dᵀ cov j_d) via central finite-difference Jacobian
      const standardErrors = new Array<number>(totalCount).fill(0);
      for (let k = 0; k < adjustableFreeIndices.length; k += 1) {
        const inputIdx = adjustableFreeIndices[k]!;
        standardErrors[inputIdx] = Math.sqrt(Math.max(0, cov[k]![k]!));
      }

      const fullJ = finiteDifferenceJacobian(
        solveResult.params,
        solverMeasurements,
        predictFn,
        (pred, obs) => pred.map((val, i) => val - obs[i]!),
      );
      const nParams = solveResult.params.length;
      for (let dIdx = 0; dIdx < derivedCount; dIdx += 1) {
        const jRow = fullJ[adjustableFreeIndices.length + dIdx]!;
        let variance = 0;
        for (let r = 0; r < nParams; r += 1) {
          const covRow = cov[r]!;
          let inner = 0;
          for (let c = 0; c < nParams; c += 1) {
            inner += covRow[c]! * jRow[c]!;
          }
          variance += jRow[r]! * inner;
        }
        standardErrors[freeCount + dIdx] = Math.sqrt(Math.max(0, variance));
      }

      stats.standardErrors = standardErrors;
    }
  }

  return {
    adjusted,
    residuals,
    standardizedResiduals,
    cost: solveResult.cost,
    converged: solveResult.converged,
    stopReason: solveResult.stopReason,
    iterations: solveResult.iterations,
    stats,
    redundancyNumbers,
    wTests,
  };
}
