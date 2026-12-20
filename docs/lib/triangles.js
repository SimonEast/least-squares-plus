/**
 * Right-angle triangle adjustment helper (`adjustRightTriangle`).
 *
 * Adjusts the three side **Measurements** (`a`, `b`, and hypotenuse `c`) so that
 * `a² + b² = c²` while respecting each side's **Tolerance** (`0` locks that side).
 * Uses `GLOSSARY.md` sign convention everywhere: `residual = adjusted - observed`.
 */
import { adjust } from './adjust.js';
/**
 * Validate a single triangle side entry and ensure its length is positive and finite.
 */
function validatePositiveSide(entry, sideName) {
    if (typeof entry === 'number') {
        if (!Number.isFinite(entry) || entry <= 0) {
            throw new Error(`Right triangle side "${sideName}" must be a positive finite number, got ${String(entry)}.`);
        }
        return entry;
    }
    if (typeof entry !== 'object' || entry === null) {
        throw new Error(`Right triangle side "${sideName}" must be a positive number or an object { value, tolerance? }.`);
    }
    const candidate = entry;
    if (typeof candidate.value !== 'number' || !Number.isFinite(candidate.value) || candidate.value <= 0) {
        throw new Error(`Right triangle side "${sideName}" value must be a positive finite number, got ${String(candidate.value)}.`);
    }
    if (candidate.tolerance !== undefined) {
        if (typeof candidate.tolerance !== 'number' ||
            !Number.isFinite(candidate.tolerance) ||
            candidate.tolerance < 0) {
            throw new Error(`Right triangle side "${sideName}" tolerance must be a non-negative finite number (use 0 to lock), got ${String(candidate.tolerance)}.`);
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
export function adjustRightTriangle(sides, options) {
    // Step 1: Validate input object and ensure all three side lengths are positive
    if (typeof sides !== 'object' || sides === null || Array.isArray(sides)) {
        throw new Error('adjustRightTriangle() requires an object { a, b, c } with the three side measurements.');
    }
    const sideA = validatePositiveSide(sides.a, 'a');
    const sideB = validatePositiveSide(sides.b, 'b');
    const sideC = validatePositiveSide(sides.c, 'c');
    // Step 2: Delegate to the core `adjust()` engine with Pythagorean constraint c = sqrt(a² + b²)
    const result = adjust([sideA, sideB, sideC], (freeValues) => {
        const legA = freeValues[0];
        const legB = freeValues[1];
        return Math.sqrt(legA * legA + legB * legB);
    }, options);
    const [adjA, adjB, adjC] = result.adjusted;
    const [resA, resB, resC] = result.residuals;
    const [stdA, stdB, stdC] = result.standardizedResiduals;
    return {
        values: { a: adjA, b: adjB, c: adjC },
        residuals: { a: resA, b: resB, c: resC },
        standardizedResiduals: { a: stdA, b: stdB, c: stdC },
        cost: result.cost,
        converged: result.converged,
        stopReason: result.stopReason,
        iterations: result.iterations,
    };
}
