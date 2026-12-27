/**
 * General curve-fitting helpers: `fitLinear`, `fitLinearL1`, `fitPolynomial`,
 * and `fitNonlinear`.
 *
 * All functions accept plain `{ x, y }` arrays, optional per-point **Tolerances**
 * (`0` locks a point), and support `'l2'` (least squares), `'l1'` (least
 * absolute error), and `{ type: 'huber', k? }` robust loss functions.
 *
 * **Residual** sign convention (`GLOSSARY.md`): `residual = fitted - observed`.
 */

import {
  computeStandardizedResidual,
  solveLeastSquares,
  type CoreDiagnostics,
  type SolverOptions,
} from './core/solver.js';
import type { AdjustmentStats } from './core/stats.js';

/** Input x/y data series for linear and polynomial curve fitting. */
export interface XYData {
  /** Independent variable values (equal length to `y`). */
  x: number[];
  /** Dependent measured values (equal length to `x`). */
  y: number[];
}

/** Options shared by linear and polynomial curve fitting. */
export interface CurveFitOptions extends SolverOptions {
  /** Optional per-point **Tolerance** matching `y` length (default: `1` for every point; `0` locks). */
  tolerances?: number[];
}

/** Options for `fitPolynomial()`. */
export interface PolynomialFitOptions extends CurveFitOptions {
  /** Polynomial degree (`>= 0`, e.g. `1` = line, `2` = quadratic, `3` = cubic). */
  degree: number;
}

/** Parameter standard errors returned on `LinearFitResult.stats`. */
export interface LinearFitStandardErrors {
  /** Standard error of the fitted `slope`. */
  slope: number;
  /** Standard error of the fitted `intercept`. */
  intercept: number;
}

/** Result returned by `fitLinear()` and `fitLinearL1()`. */
export interface LinearFitResult extends CoreDiagnostics {
  /** Slope `m` in `y = m * x + b`. */
  slope: number;
  /** Y-intercept `b` in `y = m * x + b`. */
  intercept: number;
  /** Predict `y` at a new `x` value using the fitted line. */
  predict: (x: number) => number;
  /** Fitted `y` values at each input `x`. */
  fitted: number[];
  /** **Residuals** at each data point (`fitted - y`). */
  residuals: number[];
  /** Unitless corrections (`residuals[i] / tolerances[i]`, or `0` when locked with `tolerance === 0`). */
  standardizedResiduals: number[];
  /** Coefficient of determination `R²` (`1 - SS_res / SS_tot`). */
  rSquared: number;
  /**
   * Additive v1.1 statistical diagnostics (variance factor, chi-square, covariance,
   * and `{ slope, intercept }` standard errors).
   *
   * `stats.covariance` is the `2 × 2` matrix in `[slope, intercept]` parameter order.
   * Under `'l1'` or `'huber'` loss, only `{ degreesOfFreedom }` is populated.
   */
  stats?: AdjustmentStats<LinearFitStandardErrors>;
  /** Per-point local redundancy numbers `r_i ∈ [0, 1]` (`null` for locked points or non-L2 losses). */
  redundancyNumbers?: Array<number | null>;
  /** Per-point Baarda data-snooping `wTest` statistics (`null` for locked points, zero redundancy, or non-L2 losses). */
  wTests?: Array<number | null>;
}

/** Result returned by `fitPolynomial()`. */
export interface PolynomialFitResult extends CoreDiagnostics {
  /** Coefficients `[c0, c1, ..., c_degree]` for `c0 + c1*x + c2*x² + ...`. */
  coefficients: number[];
  /** Predict `y` at a new `x` value using the fitted polynomial. */
  predict: (x: number) => number;
  /** Fitted `y` values at each input `x`. */
  fitted: number[];
  /** **Residuals** at each data point (`fitted - y`). */
  residuals: number[];
  /** Unitless corrections (`residuals[i] / tolerances[i]`, or `0` when locked with `tolerance === 0`). */
  standardizedResiduals: number[];
  /** Coefficient of determination `R²` (`1 - SS_res / SS_tot`). */
  rSquared: number;
  /**
   * Additive v1.1 statistical diagnostics (variance factor, chi-square, covariance,
   * and standard errors).
   *
   * `stats.covariance` and `stats.standardErrors` match ascending `coefficients`
   * order `[c0, c1, ..., c_degree]`. Under `'l1'` or `'huber'` loss, only
   * `{ degreesOfFreedom }` is populated.
   */
  stats?: AdjustmentStats<number[]>;
  /** Per-point local redundancy numbers `r_i ∈ [0, 1]` (`null` for locked points or non-L2 losses). */
  redundancyNumbers?: Array<number | null>;
  /** Per-point Baarda data-snooping `wTest` statistics (`null` for locked points, zero redundancy, or non-L2 losses). */
  wTests?: Array<number | null>;
}

/** Input configuration for `fitNonlinear()`. */
export interface NonlinearFitInput extends CurveFitOptions {
  /** Independent variable values (equal length to `y`). */
  x: number[];
  /** Dependent measured values (equal length to `x`). */
  y: number[];
  /** Model function predicting `y` at a single `x` given `params`. */
  model: (x: number, params: number[]) => number;
  /** Starting guess for the model parameters. */
  initialParams: number[];
  /** Optional analytic Jacobian `J[i][j] = ∂model(x[i], params) / ∂params[j]`. */
  jacobian?: (params: number[]) => number[][];
}

/** Result returned by `fitNonlinear()`. */
export interface NonlinearFitResult extends CoreDiagnostics {
  /** Final adjusted model parameters. */
  params: number[];
  /** Predict `y` at a new `x` value using the fitted model and parameters. */
  predict: (x: number) => number;
  /** Fitted `y` values at each input `x`. */
  fitted: number[];
  /** **Residuals** at each data point (`fitted - y`). */
  residuals: number[];
  /** Unitless corrections (`residuals[i] / tolerances[i]`, or `0` when locked with `tolerance === 0`). */
  standardizedResiduals: number[];
  /**
   * Additive v1.1 statistical diagnostics (variance factor, chi-square, covariance,
   * and standard errors).
   *
   * `stats.covariance` and `stats.standardErrors` match `params` order.
   * Under `'l1'` or `'huber'` loss, only `{ degreesOfFreedom }` is populated.
   */
  stats?: AdjustmentStats<number[]>;
  /** Per-point local redundancy numbers `r_i ∈ [0, 1]` (`null` for locked points or non-L2 losses). */
  redundancyNumbers?: Array<number | null>;
  /** Per-point Baarda data-snooping `wTest` statistics (`null` for locked points, zero redundancy, or non-L2 losses). */
  wTests?: Array<number | null>;
}

/**
 * Validate `{ x, y }` data arrays and normalize optional per-point tolerances.
 */
function validateXYData(
  data: unknown,
  tolerances: unknown,
  minPoints: number,
  callerName: string,
): { x: number[]; y: number[]; normalizedTolerances: number[] } {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    throw new Error(`${callerName}() requires an object with { x, y } numeric arrays.`);
  }
  const { x, y } = data as { x?: unknown; y?: unknown };

  if (!Array.isArray(x) || !Array.isArray(y)) {
    throw new Error(`${callerName}() requires both "x" and "y" to be arrays of finite numbers.`);
  }
  if (x.length !== y.length) {
    throw new Error(
      `${callerName}() requires "x" and "y" to have the same length, got ${x.length} and ${y.length}.`,
    );
  }
  if (x.length < minPoints) {
    throw new Error(
      `${callerName}() requires at least ${minPoints} data point(s), got ${x.length}.`,
    );
  }

  for (let i = 0; i < x.length; i += 1) {
    if (typeof x[i] !== 'number' || !Number.isFinite(x[i])) {
      throw new Error(`${callerName}(): x[${i}] must be a finite number, got ${String(x[i])}.`);
    }
    if (typeof y[i] !== 'number' || !Number.isFinite(y[i])) {
      throw new Error(`${callerName}(): y[${i}] must be a finite number, got ${String(y[i])}.`);
    }
  }

  let normalizedTolerances: number[];
  if (tolerances === undefined) {
    normalizedTolerances = new Array<number>(x.length).fill(1);
  } else {
    if (!Array.isArray(tolerances) || tolerances.length !== x.length) {
      throw new Error(
        `${callerName}(): tolerances must have the same length as data (${x.length}), got ${
          Array.isArray(tolerances) ? tolerances.length : typeof tolerances
        }.`,
      );
    }
    for (let i = 0; i < tolerances.length; i += 1) {
      const tol = tolerances[i];
      if (typeof tol !== 'number' || !Number.isFinite(tol) || tol < 0) {
        throw new Error(
          `${callerName}(): tolerances[${i}] must be a non-negative finite number (use 0 to lock), got ${String(tol)}.`,
        );
      }
    }
    normalizedTolerances = tolerances.slice();
  }

  return { x: x.slice(), y: y.slice(), normalizedTolerances };
}

/**
 * Compute unweighted coefficient of determination `R² = 1 - SS_res / SS_tot`.
 * Handles constant `y` series cleanly without returning `NaN`.
 */
function computeRSquared(observedY: number[], residuals: number[]): number {
  let sumY = 0;
  for (let i = 0; i < observedY.length; i += 1) {
    sumY += observedY[i]!;
  }
  const meanY = sumY / observedY.length;

  let ssRes = 0;
  let ssTot = 0;
  for (let i = 0; i < observedY.length; i += 1) {
    const res = residuals[i]!;
    const dev = observedY[i]! - meanY;
    ssRes += res * res;
    ssTot += dev * dev;
  }

  if (ssTot === 0) {
    return ssRes === 0 ? 1 : 0;
  }
  return 1 - ssRes / ssTot;
}

/**
 * Evaluate a polynomial `c0 + c1*x + c2*x² + ...` using Horner's method.
 */
function evaluatePolynomial(coefficients: number[], xValue: number): number {
  let result = 0;
  for (let i = coefficients.length - 1; i >= 0; i -= 1) {
    result = result * xValue + coefficients[i]!;
  }
  return result;
}

/**
 * Extract pure `SolverOptions` fields from a curve-fit options object.
 */
function extractSolverOptions(options?: CurveFitOptions): SolverOptions | undefined {
  if (!options) {
    return undefined;
  }
  const { tolerances: _ignored, ...solverOptions } = options;
  return solverOptions;
}

/**
 * Fit a straight line `y = slope * x + intercept` to `{ x, y }` data.
 *
 * Supports optional per-point `tolerances` (`0` locks a point) and loss
 * functions `'l2'` (default), `'l1'` (blunder-resistant), and `{ type: 'huber', k? }`.
 *
 * **Residual** sign convention: `residual = fitted - y`.
 *
 * Example:
 * ```js
 * const line = fitLinear({ x: [0, 1, 2], y: [1, 3, 5] });
 * // line.slope -> 2, line.intercept -> 1, line.rSquared -> 1
 * // line.predict(3) -> 7
 * ```
 */
export function fitLinear(data: XYData, options?: CurveFitOptions): LinearFitResult {
  const { x, y, normalizedTolerances } = validateXYData(data, options?.tolerances, 2, 'fitLinear');

  // Step 1: Compute a quick closed-form unweighted starting guess
  let meanX = 0;
  let meanY = 0;
  for (let i = 0; i < x.length; i += 1) {
    meanX += x[i]!;
    meanY += y[i]!;
  }
  meanX /= x.length;
  meanY /= x.length;

  let varX = 0;
  let covXY = 0;
  for (let i = 0; i < x.length; i += 1) {
    const dx = x[i]! - meanX;
    varX += dx * dx;
    covXY += dx * (y[i]! - meanY);
  }
  const initSlope = varX > 0 ? covXY / varX : 0;
  const initIntercept = meanY - initSlope * meanX;

  // Step 2: Solve [slope, intercept] with exact analytic Jacobian
  const designMatrix = x.map((xi) => [xi, 1]);
  const solveResult = solveLeastSquares({
    initialParams: [initSlope, initIntercept],
    measurements: y,
    tolerances: normalizedTolerances,
    predict: (params) => {
      const m = params[0]!;
      const b = params[1]!;
      return x.map((xi) => m * xi + b);
    },
    jacobian: () => designMatrix,
    options: extractSolverOptions(options),
  });

  const slope = solveResult.params[0]!;
  const intercept = solveResult.params[1]!;
  const rSquared = computeRSquared(y, solveResult.residuals);
  const standardizedResiduals = solveResult.residuals.map((res, i) =>
    computeStandardizedResidual(res, normalizedTolerances[i]!),
  );

  const stats: AdjustmentStats<LinearFitStandardErrors> | undefined = solveResult.stats
    ? {
        degreesOfFreedom: solveResult.stats.degreesOfFreedom,
        ...(solveResult.stats.covarianceScale !== undefined && {
          covarianceScale: solveResult.stats.covarianceScale,
        }),
        ...(solveResult.stats.varianceFactor !== undefined && {
          varianceFactor: solveResult.stats.varianceFactor,
        }),
        ...(solveResult.stats.sigma0 !== undefined && {
          sigma0: solveResult.stats.sigma0,
        }),
        ...(solveResult.stats.chiSquare !== undefined && {
          chiSquare: solveResult.stats.chiSquare,
        }),
        ...(solveResult.stats.covariance !== undefined && {
          covariance: solveResult.stats.covariance,
        }),
        ...(solveResult.stats.standardErrors !== undefined && {
          standardErrors: {
            slope: solveResult.stats.standardErrors[0]!,
            intercept: solveResult.stats.standardErrors[1]!,
          },
        }),
      }
    : undefined;

  return {
    slope,
    intercept,
    predict: (xValue: number) => slope * xValue + intercept,
    fitted: solveResult.predicted,
    residuals: solveResult.residuals,
    standardizedResiduals,
    rSquared,
    cost: solveResult.cost,
    converged: solveResult.converged,
    stopReason: solveResult.stopReason,
    iterations: solveResult.iterations,
    ...(stats !== undefined && { stats }),
    ...(solveResult.redundancyNumbers !== undefined && {
      redundancyNumbers: solveResult.redundancyNumbers,
    }),
    ...(solveResult.wTests !== undefined && { wTests: solveResult.wTests }),
  };
}

/**
 * Convenience alias for `fitLinear(data, { ...options, loss: 'l1' })`.
 *
 * Uses **L1 (Least Absolute Error)** so a single gross outlier does not pull
 * the fitted line away from the rest of the **Measurements**.
 *
 * Example:
 * ```js
 * const line = fitLinearL1({ x: [1, 2, 3, 4, 5], y: [2, 4, 6, 8, 100] });
 * // line.slope -> ~2, line.intercept -> ~0
 * ```
 */
export function fitLinearL1(
  data: XYData,
  options?: Omit<CurveFitOptions, 'loss'>,
): LinearFitResult {
  return fitLinear(data, { ...options, loss: 'l1' });
}

/**
 * Fit a polynomial `c0 + c1*x + c2*x² + ... + c_degree*x^degree` to `{ x, y }` data.
 *
 * Returns `coefficients` in ascending power order `[c0, c1, ..., c_degree]`.
 *
 * Example:
 * ```js
 * const quad = fitPolynomial({ x: [0, 1, 2, 3], y: [1, 2, 5, 10] }, { degree: 2 });
 * // quad.coefficients -> [1, 0, 1]  (i.e. 1 + x²)
 * // quad.predict(4)   -> 17
 * ```
 */
export function fitPolynomial(
  data: XYData,
  options: PolynomialFitOptions,
): PolynomialFitResult {
  if (typeof options !== 'object' || options === null) {
    throw new Error('fitPolynomial() requires an options object with a non-negative integer "degree".');
  }
  const { degree } = options;
  if (typeof degree !== 'number' || !Number.isInteger(degree) || degree < 0) {
    throw new Error(`fitPolynomial(): degree must be a non-negative integer, got ${String(degree)}.`);
  }

  const numCoeffs = degree + 1;
  const { x, y, normalizedTolerances } = validateXYData(
    data,
    options.tolerances,
    numCoeffs,
    'fitPolynomial',
  );

  // Build exact Vandermonde Jacobian [1, x_i, x_i², ..., x_i^degree]
  const vandermonde: number[][] = x.map((xi) => {
    const row = new Array<number>(numCoeffs);
    let power = 1;
    for (let k = 0; k < numCoeffs; k += 1) {
      row[k] = power;
      power *= xi;
    }
    return row;
  });

  const solveResult = solveLeastSquares({
    initialParams: new Array<number>(numCoeffs).fill(0),
    measurements: y,
    tolerances: normalizedTolerances,
    predict: (params) => x.map((xi) => evaluatePolynomial(params, xi)),
    jacobian: () => vandermonde,
    options: extractSolverOptions(options),
  });

  const coefficients = solveResult.params;
  const rSquared = computeRSquared(y, solveResult.residuals);
  const standardizedResiduals = solveResult.residuals.map((res, i) =>
    computeStandardizedResidual(res, normalizedTolerances[i]!),
  );

  return {
    coefficients,
    predict: (xValue: number) => evaluatePolynomial(coefficients, xValue),
    fitted: solveResult.predicted,
    residuals: solveResult.residuals,
    standardizedResiduals,
    rSquared,
    cost: solveResult.cost,
    converged: solveResult.converged,
    stopReason: solveResult.stopReason,
    iterations: solveResult.iterations,
    ...(solveResult.stats !== undefined && { stats: solveResult.stats }),
    ...(solveResult.redundancyNumbers !== undefined && {
      redundancyNumbers: solveResult.redundancyNumbers,
    }),
    ...(solveResult.wTests !== undefined && { wTests: solveResult.wTests }),
  };
}

/**
 * Fit an arbitrary nonlinear curve `y ≈ model(x, params)` to `{ x, y }` data.
 *
 * Uses central finite differences automatically if no analytic `jacobian` is
 * supplied. Supports per-point `tolerances` (`0` locks a point) and `'l2'`,
 * `'l1'`, or `{ type: 'huber', k? }` losses.
 *
 * Example:
 * ```js
 * const expFit = fitNonlinear({
 *   x: [0, 1, 2, 3],
 *   y: [2, 2 * Math.exp(0.5), 2 * Math.exp(1), 2 * Math.exp(1.5)],
 *   model: (x, [a, b]) => a * Math.exp(b * x),
 *   initialParams: [1, 0.1],
 * });
 * // expFit.params -> [~2, ~0.5]
 * ```
 */
export function fitNonlinear(input: NonlinearFitInput): NonlinearFitResult {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    throw new Error('fitNonlinear() requires an object { x, y, model, initialParams, ... }.');
  }

  const { model, initialParams, jacobian, tolerances, ...solverOptions } = input;

  if (typeof model !== 'function') {
    throw new Error('fitNonlinear() requires a model function (x, params) => number.');
  }
  if (!Array.isArray(initialParams) || initialParams.length === 0) {
    throw new Error('fitNonlinear() requires a non-empty "initialParams" array of finite numbers.');
  }
  for (let i = 0; i < initialParams.length; i += 1) {
    if (typeof initialParams[i] !== 'number' || !Number.isFinite(initialParams[i])) {
      throw new Error(
        `fitNonlinear(): initialParams[${i}] must be a finite number, got ${String(initialParams[i])}.`,
      );
    }
  }
  if (jacobian !== undefined && typeof jacobian !== 'function') {
    throw new Error('fitNonlinear(): optional "jacobian" must be a function.');
  }

  const { x, y, normalizedTolerances } = validateXYData(
    { x: input.x, y: input.y },
    tolerances,
    initialParams.length,
    'fitNonlinear',
  );

  const solveResult = solveLeastSquares({
    initialParams,
    measurements: y,
    tolerances: normalizedTolerances,
    predict: (params) => x.map((xi) => model(xi, params)),
    jacobian,
    options: solverOptions,
  });

  const params = solveResult.params;
  const standardizedResiduals = solveResult.residuals.map((res, i) =>
    computeStandardizedResidual(res, normalizedTolerances[i]!),
  );

  return {
    params,
    predict: (xValue: number) => model(xValue, params),
    fitted: solveResult.predicted,
    residuals: solveResult.residuals,
    standardizedResiduals,
    cost: solveResult.cost,
    converged: solveResult.converged,
    stopReason: solveResult.stopReason,
    iterations: solveResult.iterations,
    ...(solveResult.stats !== undefined && { stats: solveResult.stats }),
    ...(solveResult.redundancyNumbers !== undefined && {
      redundancyNumbers: solveResult.redundancyNumbers,
    }),
    ...(solveResult.wTests !== undefined && { wTests: solveResult.wTests }),
  };
}
