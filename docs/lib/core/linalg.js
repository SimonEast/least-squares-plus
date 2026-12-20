/**
 * Zero-dependency linear algebra helpers for the core least-squares solver.
 *
 * Pure ES2022 with zero Node-only imports so the library runs identically in
 * Node.js and browsers. Matrices are represented as row-major 2D arrays
 * (`matrix[row][col]`) for readability and straightforward debugging.
 */
/**
 * Validate that a numeric array contains only finite numbers (`!NaN`, `!Infinity`).
 */
export function assertFiniteVector(vector, label = 'vector') {
    for (let i = 0; i < vector.length; i += 1) {
        const value = vector[i];
        if (typeof value !== 'number' || !Number.isFinite(value)) {
            throw new Error(`Expected ${label}[${i}] to be a finite number, got ${String(value)}.`);
        }
    }
}
/**
 * Validate that a 2D matrix is non-empty, rectangular, and contains only finite numbers.
 */
export function assertValidMatrix(matrix, label = 'matrix') {
    if (matrix.length === 0) {
        throw new Error(`Expected ${label} to have at least one row.`);
    }
    const firstRow = matrix[0];
    if (!firstRow || firstRow.length === 0) {
        throw new Error(`Expected ${label} to have at least one column.`);
    }
    const rows = matrix.length;
    const cols = firstRow.length;
    for (let r = 0; r < rows; r += 1) {
        const row = matrix[r];
        if (!row || row.length !== cols) {
            throw new Error(`Expected ${label} to be rectangular: row ${r} has length ${row?.length ?? 0}, expected ${cols}.`);
        }
        for (let c = 0; c < cols; c += 1) {
            const value = row[c];
            if (typeof value !== 'number' || !Number.isFinite(value)) {
                throw new Error(`Expected ${label}[${r}][${c}] to be a finite number, got ${String(value)}.`);
            }
        }
    }
    return { rows, cols };
}
/**
 * Compute the dot product `a · b` of two equal-length vectors.
 */
export function dotProduct(a, b) {
    if (a.length !== b.length) {
        throw new Error(`Vector length mismatch for dotProduct: ${a.length} vs ${b.length}.`);
    }
    let sum = 0;
    for (let i = 0; i < a.length; i += 1) {
        sum += a[i] * b[i];
    }
    return sum;
}
/**
 * Compute the Euclidean (L2) norm `‖v‖₂`.
 * Uses scaling by the largest absolute component to avoid overflow/underflow.
 */
export function vectorNorm2(vector) {
    let maxAbs = 0;
    for (let i = 0; i < vector.length; i += 1) {
        const absValue = Math.abs(vector[i]);
        if (absValue > maxAbs) {
            maxAbs = absValue;
        }
    }
    if (maxAbs === 0) {
        return 0;
    }
    let sumSq = 0;
    for (let i = 0; i < vector.length; i += 1) {
        const scaled = vector[i] / maxAbs;
        sumSq += scaled * scaled;
    }
    return maxAbs * Math.sqrt(sumSq);
}
/**
 * Compute the infinity norm `‖v‖_∞ = max_i |v_i|`.
 */
export function vectorNormInf(vector) {
    let maxAbs = 0;
    for (let i = 0; i < vector.length; i += 1) {
        const absValue = Math.abs(vector[i]);
        if (absValue > maxAbs) {
            maxAbs = absValue;
        }
    }
    return maxAbs;
}
/**
 * Multiply a matrix `A` (m × n) by a vector `x` (n), returning `A x` (m).
 */
export function matrixVectorMultiply(matrix, vector) {
    const { rows, cols } = assertValidMatrix(matrix, 'matrix');
    if (vector.length !== cols) {
        throw new Error(`Dimension mismatch in matrixVectorMultiply: matrix has ${cols} columns, vector has length ${vector.length}.`);
    }
    const result = new Array(rows).fill(0);
    for (let r = 0; r < rows; r += 1) {
        const row = matrix[r];
        let sum = 0;
        for (let c = 0; c < cols; c += 1) {
            sum += row[c] * vector[c];
        }
        result[r] = sum;
    }
    return result;
}
/**
 * Return the transpose `Aᵀ` of an (m × n) matrix.
 */
export function transpose(matrix) {
    const { rows, cols } = assertValidMatrix(matrix, 'matrix');
    const result = Array.from({ length: cols }, () => new Array(rows).fill(0));
    for (let r = 0; r < rows; r += 1) {
        const row = matrix[r];
        for (let c = 0; c < cols; c += 1) {
            result[c][r] = row[c];
        }
    }
    return result;
}
/**
 * Compute the symmetric normal matrix `Aᵀ W A` (n × n), where `W = diag(weights)`.
 * When `weights` is omitted, computes unweighted `Aᵀ A`.
 */
export function multiplyTransposeByMatrix(matrix, weights) {
    const { rows, cols } = assertValidMatrix(matrix, 'matrix');
    if (weights !== undefined && weights.length !== rows) {
        throw new Error(`Weights length mismatch: expected ${rows} weights for ${rows} rows, got ${weights.length}.`);
    }
    const result = Array.from({ length: cols }, () => new Array(cols).fill(0));
    for (let i = 0; i < cols; i += 1) {
        for (let j = i; j < cols; j += 1) {
            let sum = 0;
            for (let r = 0; r < rows; r += 1) {
                const weight = weights ? weights[r] : 1;
                sum += weight * matrix[r][i] * matrix[r][j];
            }
            result[i][j] = sum;
            result[j][i] = sum;
        }
    }
    return result;
}
/**
 * Compute `Aᵀ W v` (n), where `W = diag(weights)`.
 * When `weights` is omitted, computes unweighted `Aᵀ v`.
 */
export function multiplyTransposeByVector(matrix, vector, weights) {
    const { rows, cols } = assertValidMatrix(matrix, 'matrix');
    if (vector.length !== rows) {
        throw new Error(`Vector length mismatch in multiplyTransposeByVector: expected ${rows}, got ${vector.length}.`);
    }
    if (weights !== undefined && weights.length !== rows) {
        throw new Error(`Weights length mismatch: expected ${rows} weights for ${rows} rows, got ${weights.length}.`);
    }
    const result = new Array(cols).fill(0);
    for (let c = 0; c < cols; c += 1) {
        let sum = 0;
        for (let r = 0; r < rows; r += 1) {
            const weight = weights ? weights[r] : 1;
            sum += weight * matrix[r][c] * vector[r];
        }
        result[c] = sum;
    }
    return result;
}
/**
 * Solve the linear least-squares problem `min_x ‖A x - b‖₂` using Householder QR.
 *
 * Householder QR operates directly on `A` rather than forming `Aᵀ A`, so it
 * avoids squaring the condition number. That keeps both locked constraints
 * (`tolerance: 0`) and ill-conditioned nonlinear problems accurate.
 *
 * Example:
 * solveLeastSquaresQR([[1, 0], [0, 1], [1, 1]], [1, 2, 3]) -> [1, 2]
 */
export function solveLeastSquaresQR(designMatrix, rhs) {
    const { rows, cols } = assertValidMatrix(designMatrix, 'designMatrix');
    assertFiniteVector(rhs, 'rhs');
    if (rhs.length !== rows) {
        throw new Error(`Right-hand side length mismatch: designMatrix has ${rows} rows, rhs has length ${rhs.length}.`);
    }
    if (rows < cols) {
        throw new Error(`Underdetermined system: got ${rows} equations for ${cols} unknowns. Add more measurements or lock parameters.`);
    }
    // Copy inputs so callers' matrices and vectors are never mutated.
    const qr = designMatrix.map((row) => row.slice());
    const qty = rhs.slice();
    // Step 1: Apply Householder reflections column by column to upper-triangularize A into R
    // and transform b into Qᵀ b simultaneously.
    let maxDiagonal = 0;
    for (let col = 0; col < cols; col += 1) {
        // Compute norm of subcolumn qr[col..rows-1][col]
        let normSq = 0;
        for (let r = col; r < rows; r += 1) {
            const value = qr[r][col];
            normSq += value * value;
        }
        const subColNorm = Math.sqrt(normSq);
        if (subColNorm === 0) {
            continue;
        }
        const pivot = qr[col][col];
        // Choose sign opposite to pivot to avoid catastrophic cancellation.
        const alpha = pivot >= 0 ? -subColNorm : subColNorm;
        const v0 = pivot - alpha;
        const reflectorNormSq = v0 * v0 + (normSq - pivot * pivot);
        if (reflectorNormSq === 0) {
            continue;
        }
        // Build reflection vector v (stored implicitly with v[col] = v0, v[r] = qr[r][col])
        const beta = 2 / reflectorNormSq;
        // Reflect remaining columns of A
        for (let j = col + 1; j < cols; j += 1) {
            let dot = v0 * qr[col][j];
            for (let r = col + 1; r < rows; r += 1) {
                dot += qr[r][col] * qr[r][j];
            }
            const scale = beta * dot;
            qr[col][j] = qr[col][j] - scale * v0;
            for (let r = col + 1; r < rows; r += 1) {
                qr[r][j] = qr[r][j] - scale * qr[r][col];
            }
        }
        // Reflect right-hand side vector b
        let rhsDot = v0 * qty[col];
        for (let r = col + 1; r < rows; r += 1) {
            rhsDot += qr[r][col] * qty[r];
        }
        const rhsScale = beta * rhsDot;
        qty[col] = qty[col] - rhsScale * v0;
        for (let r = col + 1; r < rows; r += 1) {
            qty[r] = qty[r] - rhsScale * qr[r][col];
        }
        // Store diagonal entry of R and zero subdiagonal entries
        qr[col][col] = alpha;
        for (let r = col + 1; r < rows; r += 1) {
            qr[r][col] = 0;
        }
        const absAlpha = Math.abs(alpha);
        if (absAlpha > maxDiagonal) {
            maxDiagonal = absAlpha;
        }
    }
    // Step 2: Check for rank deficiency before back-substitution
    const rankTolerance = Math.max(rows, cols) * Number.EPSILON * maxDiagonal;
    if (maxDiagonal === 0) {
        throw new Error('Cannot solve system: design matrix is completely zero (rank 0).');
    }
    for (let i = 0; i < cols; i += 1) {
        if (Math.abs(qr[i][i]) <= rankTolerance) {
            throw new Error(`Cannot solve system: matrix is singular or nearly rank-deficient at column ${i}.`);
        }
    }
    // Step 3: Back-substitute R x = (Qᵀ b)[0..cols-1]
    const solution = new Array(cols).fill(0);
    for (let i = cols - 1; i >= 0; i -= 1) {
        let sum = qty[i];
        for (let j = i + 1; j < cols; j += 1) {
            sum -= qr[i][j] * solution[j];
        }
        const xVal = sum / qr[i][i];
        if (!Number.isFinite(xVal)) {
            throw new Error(`Back-substitution produced a non-finite value at index ${i}.`);
        }
        solution[i] = xVal;
    }
    return solution;
}
/**
 * Solve a symmetric positive-definite linear system `A x = b` via Cholesky (`L Lᵀ`).
 *
 * Throws a clear error if the matrix is not square or not positive definite
 * (for example, singular or numerically indefinite normal equations).
 *
 * Example:
 * solveCholesky([[4, 2], [2, 3]], [6, 5]) -> [1, 1]
 */
export function solveCholesky(matrix, rhs) {
    const { rows, cols } = assertValidMatrix(matrix, 'matrix');
    assertFiniteVector(rhs, 'rhs');
    if (rows !== cols) {
        throw new Error(`Cholesky requires a square matrix, got ${rows} × ${cols}.`);
    }
    if (rhs.length !== rows) {
        throw new Error(`Right-hand side length mismatch: matrix is ${rows} × ${rows}, rhs has length ${rhs.length}.`);
    }
    const n = rows;
    const lower = Array.from({ length: n }, () => new Array(n).fill(0));
    // Step 1: Factor A = L Lᵀ
    for (let i = 0; i < n; i += 1) {
        for (let j = 0; j <= i; j += 1) {
            let sum = matrix[i][j];
            for (let k = 0; k < j; k += 1) {
                sum -= lower[i][k] * lower[j][k];
            }
            if (i === j) {
                if (sum <= 0 || !Number.isFinite(sum)) {
                    throw new Error(`Matrix is not positive definite at diagonal index ${i} (value: ${sum}).`);
                }
                lower[i][j] = Math.sqrt(sum);
            }
            else {
                lower[i][j] = sum / lower[j][j];
            }
        }
    }
    // Step 2: Forward substitution L y = b
    const y = new Array(n).fill(0);
    for (let i = 0; i < n; i += 1) {
        let sum = rhs[i];
        for (let k = 0; k < i; k += 1) {
            sum -= lower[i][k] * y[k];
        }
        y[i] = sum / lower[i][i];
    }
    // Step 3: Back substitution Lᵀ x = y
    const x = new Array(n).fill(0);
    for (let i = n - 1; i >= 0; i -= 1) {
        let sum = y[i];
        for (let k = i + 1; k < n; k += 1) {
            sum -= lower[k][i] * x[k];
        }
        x[i] = sum / lower[i][i];
        if (!Number.isFinite(x[i])) {
            throw new Error(`Cholesky back-substitution produced a non-finite value at index ${i}.`);
        }
    }
    return x;
}
