/**
 * Rigid 2D polygon / fenceline best-fit helper (`fitPolygon`).
 *
 * Aligns measured `(east, north)` points onto target (title/reference) points by
 * solving for the best rigid shift `(shiftEast, shiftNorth)` and rotation
 * (`rotationDeg`, **clockwise from North** to match surveying **Bearing**
 * convention) without stretching lengths.
 *
 * Strategy:
 * 1. Compute an exact closed-form 2D Kabsch / Procrustes centroid + rotation
 *    initial guess so the solver starts near the global optimum even for large
 *    rotations (such as 90° or 180°).
 * 2. Refine with `solveLeastSquares` using exact analytic derivatives so
 *    per-point **Tolerance** (`0` locks a point) and `'l1'` / `'huber'` outlier
 *    resistance work seamlessly.
 *
 * **Residual** sign convention (`GLOSSARY.md`): `residual = fitted - target`.
 */

import {
  computeStandardizedResidual,
  solveLeastSquares,
  type CoreDiagnostics,
  type SolverOptions,
} from './core/solver.js';
import type { AdjustmentStats } from './core/stats.js';

/** A 2D planar point in `(east, north)` coordinates. */
export interface Point2D {
  /** Easting coordinate (horizontal x). */
  east: number;
  /** Northing coordinate (vertical y). */
  north: number;
}

/** A measured 2D point with an optional **Tolerance**. */
export interface MeasuredPoint2D extends Point2D {
  /** Allowed wiggle room in coordinate units. Default: `1`. Use `0` to lock this point. */
  tolerance?: number;
}

/** Input configuration for `fitPolygon()`. */
export interface FitPolygonInput {
  /** Measured points/corners to move and rotate onto `target` (at least 2 points). */
  measured: MeasuredPoint2D[];
  /** Target (title/reference) points/corners of the same length as `measured`. */
  target: Point2D[];
}

/** Per-point **Residual** offset (`fitted - target`) and straight-line distance. */
export interface FitPolygonResidual {
  /** Easting offset: `fitted.east - target.east`. */
  east: number;
  /** Northing offset: `fitted.north - target.north`. */
  north: number;
  /** Straight-line distance between fitted and target points: `hypot(east, north)`. */
  distance: number;
  /** Unitless straight-line miss (`distance / tolerance`, or `0` when locked with `tolerance === 0`). */
  standardizedResidual: number;
}

/** Parameter standard errors returned on `FitPolygonResult.stats`. */
export interface FitPolygonStandardErrors {
  /** Standard error of `shiftEast` (coordinate units). */
  shiftEast: number;
  /** Standard error of `shiftNorth` (coordinate units). */
  shiftNorth: number;
  /** Standard error of `rotationDeg` (decimal degrees). */
  rotationDeg: number;
}

/** Per-point nullable diagnostic values for `redundancyNumbers` and `wTests`. */
export interface FitPolygonPointStat {
  /** Easting component diagnostic (`null` for locked points, zero redundancy on wTest, or non-L2 losses). */
  east: number | null;
  /** Northing component diagnostic (`null` for locked points, zero redundancy on wTest, or non-L2 losses). */
  north: number | null;
}

/** Result returned by `fitPolygon()`. */
export interface FitPolygonResult extends CoreDiagnostics {
  /** Translation added in the East direction after rotating around `(0, 0)`. */
  shiftEast: number;
  /** Translation added in the North direction after rotating around `(0, 0)`. */
  shiftNorth: number;
  /**
   * Rigid rotation angle in decimal degrees, **clockwise from North**
   * (matching surveying **Bearing** convention), normalized to `(-180, 180]`.
   *
   * Applied to each measured point `(e, n)` as:
   * - `fitted.east  =  e * cos(θ) + n * sin(θ) + shiftEast`
   * - `fitted.north = -e * sin(θ) + n * cos(θ) + shiftNorth`
   */
  rotationDeg: number;
  /** Measured points transformed by `(shiftEast, shiftNorth, rotationDeg)`. */
  fittedPoints: Point2D[];
  /** Per-point offsets from target (`fitted - target`), plus Euclidean `distance`. */
  residuals: FitPolygonResidual[];
  /**
   * Additive v1.1 statistical diagnostics (variance factor, chi-square, covariance,
   * and `{ shiftEast, shiftNorth, rotationDeg }` standard errors).
   *
   * `stats.covariance` is the `3 × 3` matrix in `[shiftEast, shiftNorth, rotationDeg]`
   * parameter order and units (rotation variance/covariance scaled by `180 / π`).
   * Under `'l1'` or `'huber'` loss, only `{ degreesOfFreedom }` is populated.
   */
  stats?: AdjustmentStats<FitPolygonStandardErrors>;
  /** Per-point local redundancy numbers `{ east, north }` (`null` for locked points or non-L2 losses). */
  redundancyNumbers?: FitPolygonPointStat[];
  /** Per-point Baarda data-snooping `wTest` statistics `{ east, north }` (`null` for locked points, zero redundancy, or non-L2 losses). */
  wTests?: FitPolygonPointStat[];
}

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

/**
 * Normalize an angle in degrees to the range `(-180, 180]`.
 */
function normalizeAngleDeg(angleDeg: number): number {
  let normalized = angleDeg % 360;
  if (normalized <= -180) {
    normalized += 360;
  } else if (normalized > 180) {
    normalized -= 360;
  }
  // Avoid returning `-0` for cleaner equality checks and display
  return normalized === 0 ? 0 : normalized;
}

/**
 * Apply a clockwise 2D rigid transformation to a point `(east, north)`.
 */
function transformPoint(
  point: Point2D,
  shiftEast: number,
  shiftNorth: number,
  cosTheta: number,
  sinTheta: number,
): Point2D {
  return {
    east: point.east * cosTheta + point.north * sinTheta + shiftEast,
    north: -point.east * sinTheta + point.north * cosTheta + shiftNorth,
  };
}

/**
 * Validate a 2D point object and optionally its `tolerance`.
 */
function validatePoint(
  entry: unknown,
  label: string,
  index: number,
  allowTolerance: boolean,
): MeasuredPoint2D {
  if (typeof entry !== 'object' || entry === null) {
    throw new Error(`${label}[${index}] must be an object with finite { east, north } numbers.`);
  }
  const candidate = entry as { east?: unknown; north?: unknown; tolerance?: unknown };
  if (typeof candidate.east !== 'number' || !Number.isFinite(candidate.east)) {
    throw new Error(
      `${label}[${index}].east must be a finite number, got ${String(candidate.east)}.`,
    );
  }
  if (typeof candidate.north !== 'number' || !Number.isFinite(candidate.north)) {
    throw new Error(
      `${label}[${index}].north must be a finite number, got ${String(candidate.north)}.`,
    );
  }

  if (allowTolerance && candidate.tolerance !== undefined) {
    if (
      typeof candidate.tolerance !== 'number' ||
      !Number.isFinite(candidate.tolerance) ||
      candidate.tolerance < 0
    ) {
      throw new Error(
        `${label}[${index}].tolerance must be a non-negative finite number (use 0 to lock), got ${String(candidate.tolerance)}.`,
      );
    }
    return { east: candidate.east, north: candidate.north, tolerance: candidate.tolerance };
  }

  return { east: candidate.east, north: candidate.north };
}

/**
 * Compute the exact closed-form 2D Kabsch / Procrustes rigid transform
 * (minimizing unweighted L2 distance with clockwise rotation angle).
 */
function computeProcrustesInitialGuess(
  measured: MeasuredPoint2D[],
  target: Point2D[],
): { shiftEast: number; shiftNorth: number; rotationRad: number } {
  const count = measured.length;

  // Step 1: Compute centroids of measured and target point sets
  let meanMeasuredEast = 0;
  let meanMeasuredNorth = 0;
  let meanTargetEast = 0;
  let meanTargetNorth = 0;

  for (let i = 0; i < count; i += 1) {
    meanMeasuredEast += measured[i]!.east;
    meanMeasuredNorth += measured[i]!.north;
    meanTargetEast += target[i]!.east;
    meanTargetNorth += target[i]!.north;
  }

  meanMeasuredEast /= count;
  meanMeasuredNorth /= count;
  meanTargetEast /= count;
  meanTargetNorth /= count;

  // Step 2: Maximize Σ dt · (R_cw(θ) dm) where:
  //   R_cw(θ) dm = (dmE cos θ + dmN sin θ, -dmE sin θ + dmN cos θ)
  // Expanding yields c * cos θ + s * sin θ, maximized at θ = atan2(s, c).
  let cosNumerator = 0;
  let sinNumerator = 0;

  for (let i = 0; i < count; i += 1) {
    const dmE = measured[i]!.east - meanMeasuredEast;
    const dmN = measured[i]!.north - meanMeasuredNorth;
    const dtE = target[i]!.east - meanTargetEast;
    const dtN = target[i]!.north - meanTargetNorth;

    cosNumerator += dmE * dtE + dmN * dtN;
    sinNumerator += dmN * dtE - dmE * dtN;
  }

  const rotationRad = cosNumerator === 0 && sinNumerator === 0
    ? 0
    : Math.atan2(sinNumerator, cosNumerator);

  // Step 3: Solve for translation after rotating the measured centroid
  const cosTheta = Math.cos(rotationRad);
  const sinTheta = Math.sin(rotationRad);
  const shiftEast = meanTargetEast - (meanMeasuredEast * cosTheta + meanMeasuredNorth * sinTheta);
  const shiftNorth = meanTargetNorth - (-meanMeasuredEast * sinTheta + meanMeasuredNorth * cosTheta);

  return { shiftEast, shiftNorth, rotationRad };
}

/**
 * Find the best rigid 2D shift + rotation aligning `measured` points to `target` points
 * without scaling or stretching distances.
 *
 * Rotation (`rotationDeg`) follows the surveying **clockwise from North** convention
 * and is normalized to `(-180, 180]`. Each fitted point is computed as:
 * ```text
 * fitted.east  =  measured.east * cos(θ) + measured.north * sin(θ) + shiftEast
 * fitted.north = -measured.east * sin(θ) + measured.north * cos(θ) + shiftNorth
 * ```
 *
 * **Residual** sign convention: `residual = fitted - target`.
 *
 * Example:
 * ```js
 * const fit = fitPolygon(
 *   {
 *     measured: [{ east: 0, north: 0 }, { east: 10, north: 0 }, { east: 10, north: 5 }],
 *     target: [{ east: 5, north: 2 }, { east: 5, north: -8 }, { east: 10, north: -8 }],
 *   },
 *   { loss: 'l2' },
 * );
 * // fit.rotationDeg -> 90 (rotated 90° clockwise)
 * // fit.shiftEast   -> 5
 * // fit.shiftNorth  -> 2
 * ```
 */
export function fitPolygon(
  input: FitPolygonInput,
  options?: SolverOptions,
): FitPolygonResult {
  // Step 1: Validate input shape and point coordinates
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    throw new Error('fitPolygon() requires an object { measured, target }.');
  }
  const { measured: rawMeasured, target: rawTarget } = input;

  if (!Array.isArray(rawMeasured) || rawMeasured.length < 2) {
    throw new Error('fitPolygon() requires at least 2 points in "measured".');
  }
  if (!Array.isArray(rawTarget) || rawTarget.length !== rawMeasured.length) {
    throw new Error(
      `fitPolygon() requires "target" to have the same length as "measured" (${rawMeasured.length}), got ${
        Array.isArray(rawTarget) ? rawTarget.length : typeof rawTarget
      }.`,
    );
  }

  const measured = rawMeasured.map((pt, i) => validatePoint(pt, 'measured', i, true));
  const target = rawTarget.map((pt, i) => validatePoint(pt, 'target', i, false));

  // Step 2: Closed-form 2D Procrustes initial guess
  const initialGuess = computeProcrustesInitialGuess(measured, target);

  // Step 3: Build interleaved target measurements and per-point tolerances for solveLeastSquares
  const count = measured.length;
  const measurements = new Array<number>(count * 2);
  const tolerances = new Array<number>(count * 2);

  for (let i = 0; i < count; i += 1) {
    const tol = measured[i]!.tolerance ?? 1;
    measurements[i * 2] = target[i]!.east;
    measurements[i * 2 + 1] = target[i]!.north;
    tolerances[i * 2] = tol;
    tolerances[i * 2 + 1] = tol;
  }

  // Step 4: Refine [shiftEast, shiftNorth, rotationRad] with exact analytic Jacobian
  const solveResult = solveLeastSquares({
    initialParams: [initialGuess.shiftEast, initialGuess.shiftNorth, initialGuess.rotationRad],
    measurements,
    tolerances,
    predict: (params) => {
      const shiftE = params[0]!;
      const shiftN = params[1]!;
      const theta = params[2]!;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const predicted = new Array<number>(count * 2);
      for (let i = 0; i < count; i += 1) {
        const pt = transformPoint(measured[i]!, shiftE, shiftN, cosT, sinT);
        predicted[i * 2] = pt.east;
        predicted[i * 2 + 1] = pt.north;
      }
      return predicted;
    },
    jacobian: (params) => {
      const theta = params[2]!;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const jac: number[][] = new Array<number[]>(count * 2);
      for (let i = 0; i < count; i += 1) {
        const e = measured[i]!.east;
        const n = measured[i]!.north;

        // ∂(fitted.east) / ∂[shiftEast, shiftNorth, theta]
        jac[i * 2] = [1, 0, -e * sinT + n * cosT];
        // ∂(fitted.north) / ∂[shiftEast, shiftNorth, theta]
        jac[i * 2 + 1] = [0, 1, -e * cosT - n * sinT];
      }
      return jac;
    },
    options,
  });

  // Step 5: Build friendly output with normalized rotation and per-point residuals
  const shiftEast = solveResult.params[0]!;
  const shiftNorth = solveResult.params[1]!;
  const rotationRad = solveResult.params[2]!;
  const rotationDeg = normalizeAngleDeg(rotationRad * RAD_TO_DEG);
  const cosTheta = Math.cos(rotationDeg * DEG_TO_RAD);
  const sinTheta = Math.sin(rotationDeg * DEG_TO_RAD);

  const fittedPoints: Point2D[] = [];
  const residuals: FitPolygonResidual[] = [];

  for (let i = 0; i < count; i += 1) {
    const fitted = transformPoint(measured[i]!, shiftEast, shiftNorth, cosTheta, sinTheta);
    const resEast = fitted.east - target[i]!.east;
    const resNorth = fitted.north - target[i]!.north;
    const distance = Math.hypot(resEast, resNorth);
    const tol = measured[i]!.tolerance ?? 1;

    fittedPoints.push(fitted);
    residuals.push({
      east: resEast,
      north: resNorth,
      distance,
      standardizedResidual: computeStandardizedResidual(distance, tol),
    });
  }

  // Step 6: Convert covariance and standard errors from radians to degrees
  const stats: AdjustmentStats<FitPolygonStandardErrors> | undefined = solveResult.stats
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
          covariance: solveResult.stats.covariance.map((row, r) =>
            row.map((val, c) => {
              const scaleR = r === 2 ? RAD_TO_DEG : 1;
              const scaleC = c === 2 ? RAD_TO_DEG : 1;
              return val * scaleR * scaleC;
            }),
          ),
        }),
        ...(solveResult.stats.standardErrors !== undefined && {
          standardErrors: {
            shiftEast: solveResult.stats.standardErrors[0]!,
            shiftNorth: solveResult.stats.standardErrors[1]!,
            rotationDeg: solveResult.stats.standardErrors[2]! * RAD_TO_DEG,
          },
        }),
      }
    : undefined;

  const redundancyNumbers: FitPolygonPointStat[] | undefined = solveResult.redundancyNumbers
    ? Array.from({ length: count }, (_, i) => ({
        east: solveResult.redundancyNumbers![i * 2]!,
        north: solveResult.redundancyNumbers![i * 2 + 1]!,
      }))
    : undefined;

  const wTests: FitPolygonPointStat[] | undefined = solveResult.wTests
    ? Array.from({ length: count }, (_, i) => ({
        east: solveResult.wTests![i * 2]!,
        north: solveResult.wTests![i * 2 + 1]!,
      }))
    : undefined;

  return {
    shiftEast,
    shiftNorth,
    rotationDeg,
    fittedPoints,
    residuals,
    cost: solveResult.cost,
    converged: solveResult.converged,
    stopReason: solveResult.stopReason,
    iterations: solveResult.iterations,
    ...(stats !== undefined && { stats }),
    ...(redundancyNumbers !== undefined && { redundancyNumbers }),
    ...(wTests !== undefined && { wTests }),
  };
}
