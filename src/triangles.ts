/**
 * Right-angle triangle adjustment helper (`adjustRightTriangle`).
 *
 * Adjusts the three side **Measurements** (`a`, `b`, and hypotenuse `c`) so that
 * `a² + b² = c²` while respecting each side's **Tolerance** (`0` locks that side).
 * Uses `GLOSSARY.md` sign convention everywhere: `residual = adjusted - observed`.
 */

import { adjust, type AdjustInputEntry } from './adjust.js';
import type { CoreDiagnostics, SolverOptions } from './core/solver.js';
import type { AdjustmentStats } from './core/stats.js';

/** Side inputs for a right-angle triangle (`a² + b² = c²`). */
export interface RightTriangleInput {
  /** First leg length (number or `{ value, tolerance? }`). */
  a: AdjustInputEntry;
  /** Second leg length (number or `{ value, tolerance? }`). */
  b: AdjustInputEntry;
  /** Hypotenuse length (number or `{ value, tolerance? }`). */
  c: AdjustInputEntry;
}

/** Numeric values for the three sides of a right-angle triangle. */
export interface RightTriangleValues {
  /** First leg length. */
  a: number;
  /** Second leg length. */
  b: number;
  /** Hypotenuse length. */
  c: number;
}

/** Per-side nullable diagnostic values (e.g. redundancy numbers and Baarda w-tests). */
export interface RightTriangleNullableValues {
  /** First leg value, or `null` when locked or unavailable. */
  a: number | null;
  /** Second leg value, or `null` when locked or unavailable. */
  b: number | null;
  /** Hypotenuse value, or `null` when locked or unavailable. */
  c: number | null;
}

/** Result returned by `adjustRightTriangle()`. */
export interface RightTriangleResult extends CoreDiagnostics {
  /** Adjusted side lengths satisfying `a² + b² = c²`. */
  values: RightTriangleValues;
  /** Corrections added to each **Measurement** (`adjusted - observed`). */
  residuals: RightTriangleValues;
  /** Unitless corrections (`residual / tolerance`, or `0` when locked with `tolerance === 0`). */
  standardizedResiduals: RightTriangleValues;
  /** Additive v1.1 statistical diagnostics with keyed `standardErrors: { a, b, c }`. */
  stats?: AdjustmentStats<RightTriangleValues>;
  /** Local redundancy numbers keyed `{ a, b, c }` (`null` for locked sides or non-L2 losses). */
  redundancyNumbers?: RightTriangleNullableValues;
  /** Baarda data-snooping `wTest` statistics keyed `{ a, b, c }` (`null` for locked sides, zero redundancy, or non-L2 losses). */
  wTests?: RightTriangleNullableValues;
}

/**
 * Validate a single triangle side entry and ensure its length is positive and finite.
 */
function validatePositiveSide(entry: unknown, sideName: 'a' | 'b' | 'c'): AdjustInputEntry {
  if (typeof entry === 'number') {
    if (!Number.isFinite(entry) || entry <= 0) {
      throw new Error(
        `Right triangle side "${sideName}" must be a positive finite number, got ${String(entry)}.`,
      );
    }
    return entry;
  }

  if (typeof entry !== 'object' || entry === null) {
    throw new Error(
      `Right triangle side "${sideName}" must be a positive number or an object { value, tolerance? }.`,
    );
  }

  const candidate = entry as { value?: unknown; tolerance?: unknown };
  if (typeof candidate.value !== 'number' || !Number.isFinite(candidate.value) || candidate.value <= 0) {
    throw new Error(
      `Right triangle side "${sideName}" value must be a positive finite number, got ${String(candidate.value)}.`,
    );
  }

  if (candidate.tolerance !== undefined) {
    if (
      typeof candidate.tolerance !== 'number' ||
      !Number.isFinite(candidate.tolerance) ||
      candidate.tolerance < 0
    ) {
      throw new Error(
        `Right triangle side "${sideName}" tolerance must be a non-negative finite number (use 0 to lock), got ${String(candidate.tolerance)}.`,
      );
    }
  }

  return candidate.tolerance === undefined
    ? { value: candidate.value }
    : { value: candidate.value, tolerance: candidate.tolerance };
}

/**
 * Adjust the three measured sides of a right-angle triangle so `a² + b² = c²`.
 *
 * Each side accepts either a plain positive number (default **Tolerance** `1`)
 * or `{ value, tolerance? }`. Pass `tolerance: 0` to lock a side exactly.
 * Supports `'l2'` (least squares, default), `'l1'` (least absolute error), and
 * `{ type: 'huber', k? }` robust loss functions.
 *
 * Example:
 * ```js
 * const tri = adjustRightTriangle({
 *   a: { value: 3.0, tolerance: 0.1 },
 *   b: { value: 4.1, tolerance: 0.1 },
 *   c: { value: 5.0, tolerance: 0 }, // locked hypotenuse
 * });
 * // tri.values -> { a: ~2.96, b: ~4.03, c: 5.0 }
 * // tri.residuals -> { a: adjustedA - 3.0, b: adjustedB - 4.1, c: 0 }
 * ```
 */
export function adjustRightTriangle(
  sides: RightTriangleInput,
  options?: SolverOptions,
): RightTriangleResult {
  // Step 1: Validate input object and ensure all three side lengths are positive
  if (typeof sides !== 'object' || sides === null || Array.isArray(sides)) {
    throw new Error('adjustRightTriangle() requires an object { a, b, c } with the three side measurements.');
  }

  const sideA = validatePositiveSide(sides.a, 'a');
  const sideB = validatePositiveSide(sides.b, 'b');
  const sideC = validatePositiveSide(sides.c, 'c');

  // Step 2: Delegate to the core `adjust()` engine with Pythagorean constraint c = sqrt(a² + b²)
  const result = adjust(
    [sideA, sideB, sideC],
    (freeValues) => {
      const legA = freeValues[0]!;
      const legB = freeValues[1]!;
      return Math.sqrt(legA * legA + legB * legB);
    },
    options,
  );

  const [adjA, adjB, adjC] = result.adjusted as [number, number, number];
  const [resA, resB, resC] = result.residuals as [number, number, number];
  const [stdA, stdB, stdC] = result.standardizedResiduals as [number, number, number];

  const stats: AdjustmentStats<RightTriangleValues> | undefined = result.stats
    ? {
        degreesOfFreedom: result.stats.degreesOfFreedom,
        ...(result.stats.covarianceScale !== undefined
          ? { covarianceScale: result.stats.covarianceScale }
          : {}),
        ...(result.stats.varianceFactor !== undefined
          ? { varianceFactor: result.stats.varianceFactor }
          : {}),
        ...(result.stats.sigma0 !== undefined ? { sigma0: result.stats.sigma0 } : {}),
        ...(result.stats.chiSquare !== undefined ? { chiSquare: result.stats.chiSquare } : {}),
        ...(result.stats.covariance !== undefined ? { covariance: result.stats.covariance } : {}),
        ...(result.stats.standardErrors !== undefined
          ? {
              standardErrors: {
                a: result.stats.standardErrors[0]!,
                b: result.stats.standardErrors[1]!,
                c: result.stats.standardErrors[2]!,
              },
            }
          : {}),
      }
    : undefined;

  const redundancyNumbers: RightTriangleNullableValues | undefined = result.redundancyNumbers
    ? {
        a: result.redundancyNumbers[0] ?? null,
        b: result.redundancyNumbers[1] ?? null,
        c: result.redundancyNumbers[2] ?? null,
      }
    : undefined;

  const wTests: RightTriangleNullableValues | undefined = result.wTests
    ? {
        a: result.wTests[0] ?? null,
        b: result.wTests[1] ?? null,
        c: result.wTests[2] ?? null,
      }
    : undefined;

  return {
    values: { a: adjA, b: adjB, c: adjC },
    residuals: { a: resA, b: resB, c: resC },
    standardizedResiduals: { a: stdA, b: stdB, c: stdC },
    cost: result.cost,
    converged: result.converged,
    stopReason: result.stopReason,
    iterations: result.iterations,
    ...(stats !== undefined ? { stats } : {}),
    ...(redundancyNumbers !== undefined ? { redundancyNumbers } : {}),
    ...(wTests !== undefined ? { wTests } : {}),
  };
}
