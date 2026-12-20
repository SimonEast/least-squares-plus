/**
 * Layer 1 general adjustment API: `adjust(inputs, formula, options?)`.
 *
 * Lets callers provide an array of field measurements (each with an optional
 * `tolerance`; `0` locks it in place) plus a formula computing the derived
 * value(s) from the leading free values.
 */
import { computeStandardizedResidual, solveLeastSquares, } from './core/solver.js';
/**
 * Validate and normalize a single `AdjustInputEntry` into `{ value, tolerance }`.
 */
function normalizeInputEntry(entry, index) {
    if (typeof entry === 'number') {
        if (!Number.isFinite(entry)) {
            throw new Error(`Input at index ${index} must be a finite number, got ${String(entry)}.`);
        }
        return { value: entry, tolerance: 1 };
    }
    if (typeof entry !== 'object' || entry === null) {
        throw new Error(`Input at index ${index} must be a number or an object { value, tolerance? }.`);
    }
    const { value, tolerance = 1 } = entry;
    if (typeof value !== 'number' || !Number.isFinite(value)) {
        throw new Error(`Input value at index ${index} must be a finite number, got ${String(value)}.`);
    }
    if (typeof tolerance !== 'number' || !Number.isFinite(tolerance) || tolerance < 0) {
        throw new Error(`Input tolerance at index ${index} must be a non-negative finite number (use 0 to lock), got ${String(tolerance)}.`);
    }
    return { value, tolerance };
}
/**
 * Normalize a formula return value (`number` or `number[]`) into a validated finite `number[]`.
 */
function normalizeFormulaOutput(output, expectedLength) {
    if (typeof output === 'number') {
        if (!Number.isFinite(output)) {
            throw new Error(`formula() returned a non-finite number: ${String(output)}.`);
        }
        if (expectedLength !== undefined && expectedLength !== 1) {
            throw new Error(`formula() returned a single number, expected an array of length ${expectedLength}.`);
        }
        return [output];
    }
    if (!Array.isArray(output) || output.length === 0) {
        throw new Error('formula() must return a finite number or a non-empty array of finite numbers.');
    }
    if (expectedLength !== undefined && output.length !== expectedLength) {
        throw new Error(`formula() returned ${output.length} values, expected ${expectedLength}.`);
    }
    for (let i = 0; i < output.length; i += 1) {
        const value = output[i];
        if (typeof value !== 'number' || !Number.isFinite(value)) {
            throw new Error(`formula() output at index ${i} must be a finite number, got ${String(value)}.`);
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
export function adjust(inputs, formula, options) {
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
        throw new Error(`formula() returned ${derivedCount} derived values, which must be less than total inputs (${totalCount}).`);
    }
    const freeCount = totalCount - derivedCount;
    // Step 3: Partition free inputs into adjustable parameters vs. locked constants
    const adjustableFreeIndices = [];
    for (let i = 0; i < freeCount; i += 1) {
        if (normalizedInputs[i].tolerance > 0) {
            adjustableFreeIndices.push(i);
        }
    }
    // Build full free-value vector given the current adjustable parameters
    const buildFreeValues = (params) => {
        const freeValues = observed.slice(0, freeCount);
        for (let pIdx = 0; pIdx < adjustableFreeIndices.length; pIdx += 1) {
            const inputIdx = adjustableFreeIndices[pIdx];
            freeValues[inputIdx] = params[pIdx];
        }
        return freeValues;
    };
    // Edge case: all free inputs are locked; just check derived outputs
    if (adjustableFreeIndices.length === 0) {
        const derivedValues = normalizeFormulaOutput(formula(observed.slice(0, freeCount)), derivedCount);
        const adjusted = [...observed.slice(0, freeCount), ...derivedValues];
        const residuals = adjusted.map((value, idx) => value - observed[idx]);
        let cost = 0;
        const loss = options?.loss ?? 'l2';
        const huberK = typeof loss === 'object' ? (loss.k ?? 1.345) : 1.345;
        for (let dIdx = 0; dIdx < derivedCount; dIdx += 1) {
            const inputIdx = freeCount + dIdx;
            const tol = normalizedInputs[inputIdx].tolerance;
            const res = residuals[inputIdx];
            if (tol === 0) {
                const allowed = 1e-6 * Math.max(1, Math.abs(observed[inputIdx]));
                if (Math.abs(res) > allowed) {
                    throw new Error(`All free inputs are locked, so derived input at index ${inputIdx} cannot match its locked value (residual ${res.toExponential(3)}).`);
                }
            }
            else {
                const u = Math.abs(res / tol);
                if (loss === 'l1') {
                    cost += u;
                }
                else if (typeof loss === 'object') {
                    cost += u <= huberK ? u * u : 2 * huberK * u - huberK * huberK;
                }
                else {
                    cost += u * u;
                }
            }
        }
        const standardizedResiduals = residuals.map((res, idx) => computeStandardizedResidual(res, normalizedInputs[idx].tolerance));
        return {
            adjusted,
            residuals,
            standardizedResiduals,
            cost,
            converged: true,
            stopReason: 'step-tolerance',
            iterations: 0,
        };
    }
    // Step 4: Assemble measurement and tolerance arrays for solveLeastSquares
    const initialParams = adjustableFreeIndices.map((idx) => observed[idx]);
    const solverMeasurements = [];
    const solverTolerances = [];
    for (const idx of adjustableFreeIndices) {
        solverMeasurements.push(observed[idx]);
        solverTolerances.push(normalizedInputs[idx].tolerance);
    }
    for (let i = freeCount; i < totalCount; i += 1) {
        solverMeasurements.push(observed[i]);
        solverTolerances.push(normalizedInputs[i].tolerance);
    }
    const solveResult = solveLeastSquares({
        initialParams,
        measurements: solverMeasurements,
        tolerances: solverTolerances,
        predict: (params) => {
            const freeValues = buildFreeValues(params);
            const derivedValues = normalizeFormulaOutput(formula(freeValues), derivedCount);
            return [...params, ...derivedValues];
        },
        options,
    });
    // Step 5: Reconstruct full adjusted and residual arrays (residual = adjusted - observed)
    const finalFreeValues = buildFreeValues(solveResult.params);
    const finalDerivedValues = solveResult.predicted.slice(adjustableFreeIndices.length);
    const adjusted = [...finalFreeValues, ...finalDerivedValues];
    const residuals = adjusted.map((value, idx) => value - observed[idx]);
    const standardizedResiduals = residuals.map((res, idx) => computeStandardizedResidual(res, normalizedInputs[idx].tolerance));
    return {
        adjusted,
        residuals,
        standardizedResiduals,
        cost: solveResult.cost,
        converged: solveResult.converged,
        stopReason: solveResult.stopReason,
        iterations: solveResult.iterations,
    };
}
