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
export function assertFiniteVector(vector: number[], label = 'vector'): void {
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
export function assertValidMatrix(matrix: number[][], label = 'matrix'): {
  rows: number;
  cols: number;
} {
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
      throw new Error(
        `Expected ${label} to be rectangular: row ${r} has length ${row?.length ?? 0}, expected ${cols}.`,
      );
    }
    for (let c = 0; c < cols; c += 1) {
      const value = row[c];
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        throw new Error(
          `Expected ${label}[${r}][${c}] to be a finite number, got ${String(value)}.`,
        );
      }
    }
  }

  return { rows, cols };
}

/**
 * Compute the dot product `a · b` of two equal-length vectors.
 */
export function dotProduct(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    throw new Error(`Vector length mismatch for dotProduct: ${a.length} vs ${b.length}.`);
  }
  let sum = 0;
  for (let i = 0; i < a.length; i += 1) {
    sum += a[i]! * b[i]!;
  }
  return sum;
}

/**
 * Compute the Euclidean (L2) norm `‖v‖₂`.
 * Uses scaling by the largest absolute component to avoid overflow/underflow.
 */
export function vectorNorm2(vector: number[]): number {
  let maxAbs = 0;
  for (let i = 0; i < vector.length; i += 1) {
    const absValue = Math.abs(vector[i]!);
    if (absValue > maxAbs) {
      maxAbs = absValue;
    }
  }
  if (maxAbs === 0) {
    return 0;
  }
  let sumSq = 0;
  for (let i = 0; i < vector.length; i += 1) {
    const scaled = vector[i]! / maxAbs;
    sumSq += scaled * scaled;
  }
  return maxAbs * Math.sqrt(sumSq);
}

/**
 * Compute the infinity norm `‖v‖_∞ = max_i |v_i|`.
 */
export function vectorNormInf(vector: number[]): number {
  let maxAbs = 0;
  for (let i = 0; i < vector.length; i += 1) {
    const absValue = Math.abs(vector[i]!);
    if (absValue > maxAbs) {
      maxAbs = absValue;
    }
  }
  return maxAbs;
}

/**
 * Multiply a matrix `A` (m × n) by a vector `x` (n), returning `A x` (m).
 */
export function matrixVectorMultiply(matrix: number[][], vector: number[]): number[] {
  const { rows, cols } = assertValidMatrix(matrix, 'matrix');
  if (vector.length !== cols) {
    throw new Error(
      `Dimension mismatch in matrixVectorMultiply: matrix has ${cols} columns, vector has length ${vector.length}.`,
    );
  }
  const result = new Array<number>(rows).fill(0);
  for (let r = 0; r < rows; r += 1) {
    const row = matrix[r]!;
    let sum = 0;
    for (let c = 0; c < cols; c += 1) {
      sum += row[c]! * vector[c]!;
    }
    result[r] = sum;
  }
  return result;
}

/**
 * Return the transpose `Aᵀ` of an (m × n) matrix.
 */
export function transpose(matrix: number[][]): number[][] {
  const { rows, cols } = assertValidMatrix(matrix, 'matrix');
  const result: number[][] = Array.from({ length: cols }, () => new Array<number>(rows).fill(0));
  for (let r = 0; r < rows; r += 1) {
    const row = matrix[r]!;
    for (let c = 0; c < cols; c += 1) {
      result[c]![r] = row[c]!;
    }
  }
  return result;
}

/**
 * Compute the symmetric normal matrix `Aᵀ W A` (n × n), where `W = diag(weights)`.
 * When `weights` is omitted, computes unweighted `Aᵀ A`.
 */
export function multiplyTransposeByMatrix(matrix: number[][], weights?: number[]): number[][] {
  const { rows, cols } = assertValidMatrix(matrix, 'matrix');
  if (weights !== undefined && weights.length !== rows) {
    throw new Error(
      `Weights length mismatch: expected ${rows} weights for ${rows} rows, got ${weights.length}.`,
    );
  }
  const result: number[][] = Array.from({ length: cols }, () => new Array<number>(cols).fill(0));

  for (let i = 0; i < cols; i += 1) {
    for (let j = i; j < cols; j += 1) {
      let sum = 0;
      for (let r = 0; r < rows; r += 1) {
        const weight = weights ? weights[r]! : 1;
        sum += weight * matrix[r]![i]! * matrix[r]![j]!;
      }
      result[i]![j] = sum;
      result[j]![i] = sum;
    }
  }
  return result;
}

/**
 * Compute `Aᵀ W v` (n), where `W = diag(weights)`.
 * When `weights` is omitted, computes unweighted `Aᵀ v`.
 */
export function multiplyTransposeByVector(
  matrix: number[][],
  vector: number[],
  weights?: number[],
): number[] {
  const { rows, cols } = assertValidMatrix(matrix, 'matrix');
  if (vector.length !== rows) {
    throw new Error(
      `Vector length mismatch in multiplyTransposeByVector: expected ${rows}, got ${vector.length}.`,
    );
  }
  if (weights !== undefined && weights.length !== rows) {
    throw new Error(
      `Weights length mismatch: expected ${rows} weights for ${rows} rows, got ${weights.length}.`,
    );
  }
  const result = new Array<number>(cols).fill(0);
  for (let c = 0; c < cols; c += 1) {
    let sum = 0;
    for (let r = 0; r < rows; r += 1) {
      const weight = weights ? weights[r]! : 1;
      sum += weight * matrix[r]![c]! * vector[r]!;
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
export function solveLeastSquaresQR(designMatrix: number[][], rhs: number[]): number[] {
  const { rows, cols } = assertValidMatrix(designMatrix, 'designMatrix');
  assertFiniteVector(rhs, 'rhs');
  if (rhs.length !== rows) {
    throw new Error(
      `Right-hand side length mismatch: designMatrix has ${rows} rows, rhs has length ${rhs.length}.`,
    );
  }
  if (rows < cols) {
    throw new Error(
      `Underdetermined system: got ${rows} equations for ${cols} unknowns. Add more measurements or lock parameters.`,
    );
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
      const value = qr[r]![col]!;
      normSq += value * value;
    }
    const subColNorm = Math.sqrt(normSq);
    if (subColNorm === 0) {
      continue;
    }

    const pivot = qr[col]![col]!;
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
      let dot = v0 * qr[col]![j]!;
      for (let r = col + 1; r < rows; r += 1) {
        dot += qr[r]![col]! * qr[r]![j]!;
      }
      const scale = beta * dot;
      qr[col]![j] = qr[col]![j]! - scale * v0;
      for (let r = col + 1; r < rows; r += 1) {
        qr[r]![j] = qr[r]![j]! - scale * qr[r]![col]!;
      }
    }

    // Reflect right-hand side vector b
    let rhsDot = v0 * qty[col]!;
    for (let r = col + 1; r < rows; r += 1) {
      rhsDot += qr[r]![col]! * qty[r]!;
    }
    const rhsScale = beta * rhsDot;
    qty[col] = qty[col]! - rhsScale * v0;
    for (let r = col + 1; r < rows; r += 1) {
      qty[r] = qty[r]! - rhsScale * qr[r]![col]!;
    }

    // Store diagonal entry of R and zero subdiagonal entries
    qr[col]![col] = alpha;
    for (let r = col + 1; r < rows; r += 1) {
      qr[r]![col] = 0;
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
    if (Math.abs(qr[i]![i]!) <= rankTolerance) {
      throw new Error(
        `Cannot solve system: matrix is singular or nearly rank-deficient at column ${i}.`,
      );
    }
  }

  // Step 3: Back-substitute R x = (Qᵀ b)[0..cols-1]
  const solution = new Array<number>(cols).fill(0);
  for (let i = cols - 1; i >= 0; i -= 1) {
    let sum = qty[i]!;
    for (let j = i + 1; j < cols; j += 1) {
      sum -= qr[i]![j]! * solution[j]!;
    }
    const xVal = sum / qr[i]![i]!;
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
export function solveCholesky(matrix: number[][], rhs: number[]): number[] {
  const { rows, cols } = assertValidMatrix(matrix, 'matrix');
  assertFiniteVector(rhs, 'rhs');
  if (rows !== cols) {
    throw new Error(`Cholesky requires a square matrix, got ${rows} × ${cols}.`);
  }
  if (rhs.length !== rows) {
    throw new Error(
      `Right-hand side length mismatch: matrix is ${rows} × ${rows}, rhs has length ${rhs.length}.`,
    );
  }

  const n = rows;
  const lower: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));

  // Step 1: Factor A = L Lᵀ
  for (let i = 0; i < n; i += 1) {
    for (let j = 0; j <= i; j += 1) {
      let sum = matrix[i]![j]!;
      for (let k = 0; k < j; k += 1) {
        sum -= lower[i]![k]! * lower[j]![k]!;
      }

      if (i === j) {
        if (sum <= 0 || !Number.isFinite(sum)) {
          throw new Error(
            `Matrix is not positive definite at diagonal index ${i} (value: ${sum}).`,
          );
        }
        lower[i]![j] = Math.sqrt(sum);
      } else {
        lower[i]![j] = sum / lower[j]![j]!;
      }
    }
  }

  // Step 2: Forward substitution L y = b
  const y = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i += 1) {
    let sum = rhs[i]!;
    for (let k = 0; k < i; k += 1) {
      sum -= lower[i]![k]! * y[k]!;
    }
    y[i] = sum / lower[i]![i]!;
  }

  // Step 3: Back substitution Lᵀ x = y
  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i -= 1) {
    let sum = y[i]!;
    for (let k = i + 1; k < n; k += 1) {
      sum -= lower[k]![i]! * x[k]!;
    }
    x[i] = sum / lower[i]![i]!;
    if (!Number.isFinite(x[i])) {
      throw new Error(`Cholesky back-substitution produced a non-finite value at index ${i}.`);
    }
  }

  return x;
}

/**
 * Invert an upper-triangular square matrix `R` using column-by-column back-substitution.
 *
 * Returns `null` if `R` is completely zero or any diagonal entry has
 * `|R[i][i]| <= 1e-14 * maxDiag` (singular / numerically ill-conditioned).
 * Strictly lower-triangular entries in the returned inverse are exact `0`.
 *
 * Example:
 * invertUpperTriangular([[2, 1], [0, 4]]) -> [[0.5, -0.125], [0, 0.25]]
 */
export function invertUpperTriangular(R: number[][]): number[][] | null {
  const { rows, cols } = assertValidMatrix(R, 'R');
  if (rows !== cols) {
    throw new Error(`invertUpperTriangular requires a square matrix, got ${rows} × ${cols}.`);
  }

  const n = rows;
  let maxDiag = 0;
  for (let i = 0; i < n; i += 1) {
    const absDiag = Math.abs(R[i]![i]!);
    if (absDiag > maxDiag) {
      maxDiag = absDiag;
    }
  }
  if (maxDiag === 0) {
    return null;
  }

  const singularTol = 1e-14 * maxDiag;
  for (let i = 0; i < n; i += 1) {
    if (Math.abs(R[i]![i]!) <= singularTol) {
      return null;
    }
  }

  const inv: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));

  // Solve R * x_j = e_j for each column j from 0..n-1.
  // Because R is upper triangular, inv[i][j] = 0 for all i > j.
  for (let j = 0; j < n; j += 1) {
    const diag = R[j]![j]!;
    const diagInv = 1 / diag;
    if (!Number.isFinite(diagInv)) {
      return null;
    }
    inv[j]![j] = diagInv;

    for (let i = j - 1; i >= 0; i -= 1) {
      let sum = 0;
      for (let k = i + 1; k <= j; k += 1) {
        sum += R[i]![k]! * inv[k]![j]!;
      }
      const val = -sum / R[i]![i]!;
      if (!Number.isFinite(val)) {
        return null;
      }
      inv[i]![j] = val;
    }
  }

  return inv;
}

/**
 * Compute the parameter covariance matrix `(J_wᵀ J_w)⁻¹ = R⁻¹ R⁻ᵀ` directly
 * from a Householder QR factorization of the weighted Jacobian `J_w`.
 *
 * Operating directly on `J_w` avoids squaring the condition number that occurs
 * when forming the normal matrix `J_wᵀ J_w`. The result is explicitly symmetrized
 * to eliminate tiny floating-point asymmetries.
 *
 * Returns `null` if `m < n` (underdetermined) or `J_w` is rank-deficient.
 */
export function computeCovarianceQR(Jw: number[][]): number[][] | null {
  const { rows: m, cols: n } = assertValidMatrix(Jw, 'Jw');
  if (m < n) {
    return null;
  }

  // Copy Jw so caller data is never mutated during Householder reflections.
  const qr = Jw.map((row) => row.slice());
  let maxDiagonal = 0;

  // Step 1: Householder QR factorization to obtain upper-triangular R (n × n).
  for (let col = 0; col < n; col += 1) {
    let normSq = 0;
    for (let r = col; r < m; r += 1) {
      const value = qr[r]![col]!;
      normSq += value * value;
    }
    const subColNorm = Math.sqrt(normSq);
    if (subColNorm === 0) {
      continue;
    }

    const pivot = qr[col]![col]!;
    const alpha = pivot >= 0 ? -subColNorm : subColNorm;
    const v0 = pivot - alpha;
    const reflectorNormSq = v0 * v0 + (normSq - pivot * pivot);
    if (reflectorNormSq === 0) {
      continue;
    }

    const beta = 2 / reflectorNormSq;
    for (let j = col + 1; j < n; j += 1) {
      let dot = v0 * qr[col]![j]!;
      for (let r = col + 1; r < m; r += 1) {
        dot += qr[r]![col]! * qr[r]![j]!;
      }
      const scale = beta * dot;
      qr[col]![j] = qr[col]![j]! - scale * v0;
      for (let r = col + 1; r < m; r += 1) {
        qr[r]![j] = qr[r]![j]! - scale * qr[r]![col]!;
      }
    }

    qr[col]![col] = alpha;
    for (let r = col + 1; r < m; r += 1) {
      qr[r]![col] = 0;
    }

    const absAlpha = Math.abs(alpha);
    if (absAlpha > maxDiagonal) {
      maxDiagonal = absAlpha;
    }
  }

  // Step 2: Rank check before inverting R.
  if (maxDiagonal === 0) {
    return null;
  }
  const rankTolerance = Math.max(m, n) * Number.EPSILON * maxDiagonal;
  for (let i = 0; i < n; i += 1) {
    if (Math.abs(qr[i]![i]!) <= rankTolerance) {
      return null;
    }
  }

  // Step 3: Extract R (n × n) and invert it.
  const R = qr.slice(0, n).map((row) => row.slice(0, n));
  const RInv = invertUpperTriangular(R);
  if (RInv === null) {
    return null;
  }

  // Step 4: Form symmetric covariance C = R⁻¹ R⁻ᵀ.
  // Computing the upper triangle and mirroring guarantees exact C[i][j] === C[j][i].
  const cov: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i += 1) {
    for (let j = i; j < n; j += 1) {
      let sum = 0;
      for (let k = j; k < n; k += 1) {
        sum += RInv[i]![k]! * RInv[j]![k]!;
      }
      if (!Number.isFinite(sum)) {
        return null;
      }
      cov[i]![j] = sum;
      cov[j]![i] = sum;
    }
  }

  return cov;
}

/**
 * Compute the exact constrained parameter covariance matrix for locked
 * (`tolerance: 0`) equality constraints `C Δp = 0` via orthonormal null-space
 * projection.
 *
 * Math:
 *   1. Compute a column-pivoted Householder QR of `Cᵀ = [Q₁, Q₂] [R₁; 0]`
 *      (where `C` is `m_c × n` and `Q` is `n × n` orthonormal).
 *   2. The columns of `Z = Q₂` (`n × (n - rankC)`) form an exact orthonormal
 *      basis for `ker(C)` (`C Z = 0`, `Zᵀ Z = I`), even when `C` contains
 *      redundant/dependent rows.
 *   3. Project the weighted free Jacobian into the null space: `J_z = JFreeW Z`.
 *   4. Compute `Cov_z = (J_zᵀ J_z)⁻¹` via `computeCovarianceQR(J_z)`.
 *   5. Lift back to parameter space: `Cov = Z Cov_z Zᵀ`.
 *
 * This completely avoids the `1e6` penalty conditioning loss that occurs if
 * locked measurements are treated as heavily weighted free observations.
 *
 * Special cases:
 * - If `C` is empty (`C.length === 0`) or `rankC === 0`, falls back to `computeCovarianceQR(JFreeW)`.
 * - If `rankC >= n` (zero free degrees of freedom), returns an `n × n` zero matrix.
 * - Returns `null` if the reduced problem `JFreeW * Z` is underdetermined or rank-deficient.
 */
/**
 * Internal helper: perform column-pivoted Householder QR of `Cᵀ` (`n × mc`),
 * returning the orthonormal factor `Q` (`n × n`) and the numerical rank `rankC`.
 */
function factorConstraintTransposeQR(
  C: number[][],
  n: number,
): { Q: number[][]; rankC: number } {
  const mc = C.length;
  const qr = transpose(C);
  const Q: number[][] = Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (_, c) => (r === c ? 1 : 0)),
  );

  const limit = Math.min(n, mc);
  let maxDiagonal = 0;

  for (let col = 0; col < limit; col += 1) {
    // Pivot: pick the remaining column with largest subcolumn norm for robust rank detection.
    let bestCol = col;
    let bestNormSq = 0;
    for (let j = col; j < mc; j += 1) {
      let colNormSq = 0;
      for (let r = col; r < n; r += 1) {
        const val = qr[r]![j]!;
        colNormSq += val * val;
      }
      if (colNormSq > bestNormSq) {
        bestNormSq = colNormSq;
        bestCol = j;
      }
    }

    if (bestNormSq === 0) {
      break;
    }

    if (bestCol !== col) {
      for (let r = 0; r < n; r += 1) {
        const tmp = qr[r]![col]!;
        qr[r]![col] = qr[r]![bestCol]!;
        qr[r]![bestCol] = tmp;
      }
    }

    const subColNorm = Math.sqrt(bestNormSq);
    const pivot = qr[col]![col]!;
    const alpha = pivot >= 0 ? -subColNorm : subColNorm;
    const v0 = pivot - alpha;
    const reflectorNormSq = v0 * v0 + (bestNormSq - pivot * pivot);
    if (reflectorNormSq === 0) {
      continue;
    }

    const beta = 2 / reflectorNormSq;

    // Apply reflection H to remaining columns of qr.
    for (let j = col + 1; j < mc; j += 1) {
      let dot = v0 * qr[col]![j]!;
      for (let r = col + 1; r < n; r += 1) {
        dot += qr[r]![col]! * qr[r]![j]!;
      }
      const scale = beta * dot;
      qr[col]![j] = qr[col]![j]! - scale * v0;
      for (let r = col + 1; r < n; r += 1) {
        qr[r]![j] = qr[r]![j]! - scale * qr[r]![col]!;
      }
    }

    // Accumulate Q <- Q * H (right-multiply each row of Q by the Householder reflector).
    for (let r = 0; r < n; r += 1) {
      let dot = Q[r]![col]! * v0;
      for (let k = col + 1; k < n; k += 1) {
        dot += Q[r]![k]! * qr[k]![col]!;
      }
      const scale = beta * dot;
      Q[r]![col] = Q[r]![col]! - scale * v0;
      for (let k = col + 1; k < n; k += 1) {
        Q[r]![k] = Q[r]![k]! - scale * qr[k]![col]!;
      }
    }

    qr[col]![col] = alpha;
    for (let r = col + 1; r < n; r += 1) {
      qr[r]![col] = 0;
    }

    const absAlpha = Math.abs(alpha);
    if (absAlpha > maxDiagonal) {
      maxDiagonal = absAlpha;
    }
  }

  let rankC = 0;
  if (maxDiagonal > 0) {
    const rankTolerance = Math.max(n, mc) * Number.EPSILON * maxDiagonal;
    for (let i = 0; i < limit; i += 1) {
      if (Math.abs(qr[i]![i]!) > rankTolerance) {
        rankC += 1;
      }
    }
  }

  return { Q, rankC };
}

/**
 * Compute the numerical rank of a constraint Jacobian matrix `C` (`mc × n`).
 * Returns `0` for an empty matrix `[]`.
 */
export function computeConstraintRank(C: number[][]): number {
  if (C.length === 0) {
    return 0;
  }
  const { cols: n } = assertValidMatrix(C, 'C');
  return factorConstraintTransposeQR(C, n).rankC;
}

export function computeConstrainedCovarianceQR(
  JFreeW: number[][],
  C: number[][],
): number[][] | null {
  const { cols: n } = assertValidMatrix(JFreeW, 'JFreeW');

  if (C.length === 0) {
    return computeCovarianceQR(JFreeW);
  }

  const { cols: cCols } = assertValidMatrix(C, 'C');
  if (cCols !== n) {
    throw new Error(
      `Dimension mismatch in computeConstrainedCovarianceQR: JFreeW has ${n} columns, C has ${cCols} columns.`,
    );
  }

  // Step 1-3: Column-pivoted Householder QR of Cᵀ to obtain Q and numerical rank of C.
  const { Q, rankC } = factorConstraintTransposeQR(C, n);

  if (rankC === 0) {
    return computeCovarianceQR(JFreeW);
  }
  if (rankC >= n) {
    return Array.from({ length: n }, () => new Array<number>(n).fill(0));
  }

  // Step 4: Extract null-space basis Z = Q[:, rankC..n-1] (n × nullDim).
  const nullDim = n - rankC;
  const Z: number[][] = Array.from({ length: n }, (_, r) =>
    Q[r]!.slice(rankC, n),
  );

  // Step 5: Compute reduced Jacobian J_z = JFreeW * Z (m_f × nullDim).
  const mf = JFreeW.length;
  const JReduced: number[][] = Array.from({ length: mf }, () => new Array<number>(nullDim).fill(0));
  for (let i = 0; i < mf; i += 1) {
    const jRow = JFreeW[i]!;
    for (let k = 0; k < nullDim; k += 1) {
      let sum = 0;
      for (let p = 0; p < n; p += 1) {
        sum += jRow[p]! * Z[p]![k]!;
      }
      JReduced[i]![k] = sum;
    }
  }

  // Step 6: Compute reduced covariance via Householder QR.
  const covReduced = computeCovarianceQR(JReduced);
  if (covReduced === null) {
    return null;
  }

  // Step 7: Project back Cov = Z * covReduced * Zᵀ and symmetrize explicitly.
  const zCov: number[][] = Array.from({ length: n }, () => new Array<number>(nullDim).fill(0));
  for (let i = 0; i < n; i += 1) {
    for (let k = 0; k < nullDim; k += 1) {
      let sum = 0;
      for (let j = 0; j < nullDim; j += 1) {
        sum += Z[i]![j]! * covReduced[j]![k]!;
      }
      zCov[i]![k] = sum;
    }
  }

  const cov: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i += 1) {
    for (let j = i; j < n; j += 1) {
      let sum = 0;
      for (let k = 0; k < nullDim; k += 1) {
        sum += zCov[i]![k]! * Z[j]![k]!;
      }
      if (!Number.isFinite(sum)) {
        return null;
      }
      cov[i]![j] = sum;
      cov[j]![i] = sum;
    }
  }

  return cov;
}

