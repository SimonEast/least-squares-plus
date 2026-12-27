/**
 * Zero-dependency core statistical primitives for `least-squares-plus` v1.1.
 *
 * Pure ES2022 with zero runtime dependencies and zero Node-only imports so
 * calculations run identically in Node.js and browsers.
 */

import { assertFiniteVector, assertValidMatrix } from './linalg.js';

/** Scaling mode applied to reported parameter covariance and standard errors. */
export type CovarianceScale = 'a-priori' | 'a-posteriori';

/** Result of a two-tailed global chi-square variance-factor test. */
export interface ChiSquareTestResult {
  /** Observed chi-square statistic (`Σ (r_i / tol_i)²` over free measurements). */
  statistic: number;
  /** Degrees of freedom (`m_free - n_free`). */
  degreesOfFreedom: number;
  /** Upper-tail probability `P(χ²_df >= statistic)`. */
  pValue: number;
  /** Lower critical bound `χ²_{df, α/2}` where `α = 1 - confidence`. */
  lowerBound: number;
  /** Upper critical bound `χ²_{df, 1 - α/2}` where `α = 1 - confidence`. */
  upperBound: number;
  /** `true` when `lowerBound <= statistic <= upperBound`. */
  passes: boolean;
  /** Confidence level in `(0, 1)` used to form the two-tailed interval. */
  confidence: number;
}

/** 2D positional error ellipse derived from Easting/Northing covariance. */
export interface ErrorEllipse2D {
  /** Semi-major axis length at the requested 2D confidence level. */
  semiMajor: number;
  /** Semi-minor axis length at the requested 2D confidence level. */
  semiMinor: number;
  /** Azimuth of the major axis, clockwise from North, normalized to `[0, 180)`. */
  orientationDeg: number;
  /** 2D confidence level in `(0, 1)`. */
  confidence: number;
}

/** Additive v1.1 statistical diagnostics attached to solver and helper results. */
export interface AdjustmentStats<TStandardErrors = number[]> {
  /** Effective degrees of freedom (`m_free - (n - rankC)`). */
  degreesOfFreedom: number;
  /**
   * Scaling applied to `covariance` and `standardErrors`.
   * Omitted when covariance is unavailable (for example, `'l1'`/`'huber'` loss,
   * singular Jacobian, or `'a-posteriori'` with `degreesOfFreedom <= 0`).
   */
  covarianceScale?: CovarianceScale;
  /** A-posteriori reference variance factor `s₀² = Σ (r_i / tol_i)² / df` (present under `'l2'` when `df > 0`). */
  varianceFactor?: number;
  /** Reference standard error `s₀ = √varianceFactor` (present under `'l2'` when `df > 0`). */
  sigma0?: number;
  /** Two-tailed global chi-square variance-factor test (present under `'l2'` when `df > 0`). */
  chiSquare?: ChiSquareTestResult;
  /** Parameter covariance matrix of the adjustable free parameters (present under `'l2'` when full-rank and, for `'a-posteriori'`, when `df > 0`). */
  covariance?: number[][];
  /** Parameter or adjusted-value standard errors matching the helper's value shape (omitted when `covariance` cannot be computed). */
  standardErrors?: TStandardErrors;
}

/** Per-observation leverage, redundancy number, and Baarda w-test result. */
export interface RedundancyAndWTestResult {
  /** Diagonal hat-matrix leverage entry `h_i = j_iᵀ C j_i`. */
  leverage: number;
  /** Local redundancy number `r_i = clamp(1 - h_i, 0, 1)`. */
  redundancyNumber: number;
  /**
   * Baarda standardized data-snooping statistic `r_i_res / (tol_i * √r_i)`.
   * `null` when `redundancyNumber <= 1e-12` (unobservable blunder / zero redundancy).
   */
  wTest: number | null;
}

// Lanczos approximation constants (g = 7, 9 terms; Numerical Recipes / Boost standard).
const LANCZOS_G = 7;
const LANCZOS_COEFFS = [
  0.99999999999980993,
  676.5203681218851,
  -1259.1392167224028,
  771.32342877765313,
  -176.61502916214059,
  12.507343278686905,
  -0.13857109526572012,
  9.9843695780195716e-6,
  1.5056327351493116e-7,
] as const;

const GAMMA_MAX_ITERS = 300;
const GAMMA_EPS = 1e-15;
const GAMMA_FPMIN = 1e-300;

/** Validate a confidence or probability parameter strictly inside `(0, 1)`. */
function assertUnitOpenInterval(value: number, label: string): void {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0 || value >= 1) {
    throw new Error(`Expected ${label} to be a finite number strictly between 0 and 1, got ${String(value)}.`);
  }
}

/** Validate degrees of freedom is a strictly positive finite number. */
function assertPositiveDegreesOfFreedom(df: number): void {
  if (typeof df !== 'number' || !Number.isFinite(df) || df <= 0) {
    throw new Error(`Expected degrees of freedom to be a positive finite number, got ${String(df)}.`);
  }
}

/**
 * Compute the natural logarithm of the Gamma function `ln Γ(z)` using the
 * Lanczos approximation (`g = 7`) with Euler's reflection formula for `z < 0.5`.
 *
 * Example:
 * logGamma(5) -> Math.log(24) (≈ 3.1780538303479458)
 */
export function logGamma(z: number): number {
  if (typeof z !== 'number' || !Number.isFinite(z)) {
    throw new Error(`Expected z to be a finite number, got ${String(z)}.`);
  }
  if (z <= 0 && Number.isInteger(z)) {
    throw new Error(`logGamma is undefined at non-positive integer z = ${z}.`);
  }

  // Euler reflection formula for z < 0.5: Γ(z) Γ(1 - z) = π / sin(π z)
  if (z < 0.5) {
    const sinPiZ = Math.sin(Math.PI * z);
    return Math.log(Math.PI / Math.abs(sinPiZ)) - logGamma(1 - z);
  }

  const zm = z - 1;
  let x = LANCZOS_COEFFS[0];
  for (let i = 1; i < LANCZOS_COEFFS.length; i += 1) {
    x += LANCZOS_COEFFS[i]! / (zm + i);
  }
  const t = zm + LANCZOS_G + 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (zm + 0.5) * Math.log(t) - t + Math.log(x);
}

/** Series expansion for the lower regularized incomplete gamma function `P(a, x)` (`x < a + 1`). */
function gammaSeriesP(a: number, x: number): number {
  let ap = a;
  let sum = 1 / a;
  let del = sum;

  for (let n = 1; n <= GAMMA_MAX_ITERS; n += 1) {
    ap += 1;
    del *= x / ap;
    sum += del;
    if (Math.abs(del) <= Math.abs(sum) * GAMMA_EPS) {
      break;
    }
  }

  const result = sum * Math.exp(-x + a * Math.log(x) - logGamma(a));
  return Math.min(1, Math.max(0, result));
}

/** Modified Lentz continued fraction for the upper regularized incomplete gamma function `Q(a, x)` (`x >= a + 1`). */
function gammaContinuedFractionQ(a: number, x: number): number {
  let b = x + 1 - a;
  if (Math.abs(b) < GAMMA_FPMIN) {
    b = GAMMA_FPMIN;
  }
  let c = 1 / GAMMA_FPMIN;
  let d = 1 / b;
  let h = d;

  for (let i = 1; i <= GAMMA_MAX_ITERS; i += 1) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < GAMMA_FPMIN) {
      d = GAMMA_FPMIN;
    }
    c = b + an / c;
    if (Math.abs(c) < GAMMA_FPMIN) {
      c = GAMMA_FPMIN;
    }
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) <= GAMMA_EPS) {
      break;
    }
  }

  const result = Math.exp(-x + a * Math.log(x) - logGamma(a)) * h;
  return Math.min(1, Math.max(0, result));
}

/**
 * Compute the lower regularized incomplete gamma function `P(a, x) = γ(a, x) / Γ(a)`.
 *
 * Uses series expansion for `x < a + 1` and the complementary modified Lentz
 * continued fraction for `x >= a + 1`.
 */
export function regularizedGammaP(a: number, x: number): number {
  if (typeof a !== 'number' || !Number.isFinite(a) || a <= 0) {
    throw new Error(`Expected shape parameter a > 0, got ${String(a)}.`);
  }
  if (typeof x !== 'number' || !Number.isFinite(x) || x < 0) {
    throw new Error(`Expected x >= 0, got ${String(x)}.`);
  }
  if (x === 0) {
    return 0;
  }
  return x < a + 1 ? gammaSeriesP(a, x) : 1 - gammaContinuedFractionQ(a, x);
}

/**
 * Compute the upper regularized incomplete gamma function `Q(a, x) = Γ(a, x) / Γ(a) = 1 - P(a, x)`.
 *
 * Uses modified Lentz continued fraction for `x >= a + 1` and the complementary
 * series expansion for `x < a + 1`.
 */
export function regularizedGammaQ(a: number, x: number): number {
  if (typeof a !== 'number' || !Number.isFinite(a) || a <= 0) {
    throw new Error(`Expected shape parameter a > 0, got ${String(a)}.`);
  }
  if (typeof x !== 'number' || !Number.isFinite(x) || x < 0) {
    throw new Error(`Expected x >= 0, got ${String(x)}.`);
  }
  if (x === 0) {
    return 1;
  }
  return x < a + 1 ? 1 - gammaSeriesP(a, x) : gammaContinuedFractionQ(a, x);
}

/**
 * Approximate the standard normal inverse CDF `Φ⁻¹(p)` using Peter Acklam's
 * rational approximation (used only as a seed for `chiSquareCritical`).
 */
function inverseNormalCDF(p: number): number {
  const pLow = 0.02425;
  const pHigh = 1 - pLow;

  const a = [
    -3.969683028665376e1,
    2.209460984245205e2,
    -2.759285104469687e2,
    1.38357751867269e2,
    -3.066479806614716e1,
    2.506628277459239,
  ] as const;
  const b = [
    -5.447609879822406e1,
    1.615858368580409e2,
    -1.556989798598866e2,
    6.680131188771972e1,
    -1.328068155288572e1,
  ] as const;
  const c = [
    -7.784894002430293e-3,
    -3.223964580411365e-1,
    -2.400758277161838,
    -2.549732539343734,
    4.374664141464968,
    2.938163982698783,
  ] as const;
  const d = [
    7.784695709041462e-3,
    3.224671290700398e-1,
    2.445134137142996,
    3.754408661907416,
  ] as const;

  if (p < pLow) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
    );
  }
  if (p <= pHigh) {
    const q = p - 0.5;
    const r = q * q;
    return (
      ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
    );
  }
  const q = Math.sqrt(-2 * Math.log(1 - p));
  return (
    -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
    ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
  );
}

/**
 * Compute the chi-square upper-tail p-value `P(χ²_df >= statistic) = Q(df / 2, statistic / 2)`.
 *
 * Example:
 * chiSquarePValue(5.991464547107979, 2) -> 0.05
 */
export function chiSquarePValue(statistic: number, df: number): number {
  if (typeof statistic !== 'number' || !Number.isFinite(statistic) || statistic < 0) {
    throw new Error(`Expected chi-square statistic >= 0, got ${String(statistic)}.`);
  }
  assertPositiveDegreesOfFreedom(df);
  return regularizedGammaQ(df / 2, statistic / 2);
}

/**
 * Compute the inverse chi-square CDF (critical value `x` such that `P(χ²_df <= x) = probability`).
 *
 * Uses the Wilson-Hilferty cube-root transformation as the initial guess, then
 * refines with safeguarded Newton-Raphson (falling back to bisection when a
 * Newton step leaves the active bracket) to reach `~1e-12` accuracy across
 * `df = 1..500` and `probability = 0.001..0.999`.
 *
 * Example:
 * chiSquareCritical(2, 0.95) -> 5.991464547107979
 */
export function chiSquareCritical(df: number, probability: number): number {
  assertPositiveDegreesOfFreedom(df);
  assertUnitOpenInterval(probability, 'probability');

  const halfDf = df / 2;
  const logGammaHalfDf = logGamma(halfDf);

  // Step 1: Wilson-Hilferty initial guess.
  const z = inverseNormalCDF(probability);
  const ratio = 2 / (9 * df);
  const whTerm = 1 - ratio + z * Math.sqrt(ratio);
  const initialGuess = whTerm > 0 ? df * whTerm * whTerm * whTerm : 0.01;

  // Step 2: Establish a guaranteed bracketing interval [lo, hi].
  let lo = 0;
  let hi = Math.max(df + 10 * Math.sqrt(2 * df), initialGuess * 2, 10);
  while (regularizedGammaP(halfDf, hi / 2) < probability) {
    hi *= 2;
  }

  let x = initialGuess > lo && initialGuess < hi ? initialGuess : 0.5 * (lo + hi);

  // Step 3: Safeguarded Newton-Raphson / bisection refinement.
  for (let iter = 0; iter < 100; iter += 1) {
    const cdf = regularizedGammaP(halfDf, x / 2);
    const err = cdf - probability;

    if (err < 0) {
      lo = x;
    } else {
      hi = x;
    }

    if (Math.abs(err) <= 1e-14 || hi - lo <= 1e-13 * Math.max(1, x)) {
      break;
    }

    // Evaluate chi-square PDF in log space to avoid overflow/underflow for large df.
    const logPdf =
      (halfDf - 1) * Math.log(x) - x / 2 - halfDf * Math.LN2 - logGammaHalfDf;
    const pdf = Math.exp(logPdf);

    const newtonCandidate = pdf > 0 ? x - err / pdf : Number.NaN;
    if (Number.isFinite(newtonCandidate) && newtonCandidate > lo && newtonCandidate < hi) {
      x = newtonCandidate;
    } else {
      x = 0.5 * (lo + hi);
    }
  }

  return x;
}

/**
 * Evaluate a two-tailed global chi-square test against a target confidence level.
 *
 * Returns critical bounds `[χ²_{df, α/2}, χ²_{df, 1-α/2}]` with `α = 1 - confidence`,
 * the upper-tail `pValue`, and whether `statistic` falls inside the acceptance band.
 */
export function computeChiSquareTest(
  statistic: number,
  df: number,
  confidence = 0.95,
): ChiSquareTestResult {
  if (typeof statistic !== 'number' || !Number.isFinite(statistic) || statistic < 0) {
    throw new Error(`Expected chi-square statistic >= 0, got ${String(statistic)}.`);
  }
  assertPositiveDegreesOfFreedom(df);
  assertUnitOpenInterval(confidence, 'confidence');

  const alpha = 1 - confidence;
  const pValue = chiSquarePValue(statistic, df);
  const lowerBound = chiSquareCritical(df, alpha / 2);
  const upperBound = chiSquareCritical(df, 1 - alpha / 2);

  return {
    statistic,
    degreesOfFreedom: df,
    pValue,
    lowerBound,
    upperBound,
    passes: statistic >= lowerBound && statistic <= upperBound,
    confidence,
  };
}

/**
 * Compute a 2D positional error ellipse from the 2×2 Easting/Northing covariance
 * block `[[varE, covEN], [covEN, varN]]` using analytic eigendecomposition.
 *
 * Scales the 1σ principal axes by the true 2D chi-square factor
 * `k = √(-2 ln(1 - confidence))` (e.g. `√5.9915 ≈ 2.4477` at 95% confidence).
 * `orientationDeg` is the major-axis azimuth clockwise from North in `[0, 180)`,
 * defaulting to `0` when the ellipse is numerically circular.
 */
export function computeErrorEllipse2D(
  varE: number,
  varN: number,
  covEN: number,
  confidence = 0.95,
): ErrorEllipse2D {
  if (typeof varE !== 'number' || !Number.isFinite(varE) || varE < 0) {
    throw new Error(`Expected varE to be a non-negative finite number, got ${String(varE)}.`);
  }
  if (typeof varN !== 'number' || !Number.isFinite(varN) || varN < 0) {
    throw new Error(`Expected varN to be a non-negative finite number, got ${String(varN)}.`);
  }
  if (typeof covEN !== 'number' || !Number.isFinite(covEN)) {
    throw new Error(`Expected covEN to be a finite number, got ${String(covEN)}.`);
  }
  assertUnitOpenInterval(confidence, 'confidence');

  // Analytic eigenvalues of symmetric 2×2 matrix [[varE, covEN], [covEN, varN]].
  const avg = 0.5 * (varE + varN);
  const diffEN = varE - varN;
  const hypotTerm = Math.hypot(diffEN, 2 * covEN);
  const radius = 0.5 * hypotTerm;

  // Clamp tiny negative floating-point noise on singular/rank-1 blocks to 0.
  const lambdaMajor = Math.max(0, avg + radius);
  const lambdaMinor = Math.max(0, avg - radius);

  const scale = Math.sqrt(-2 * Math.log(1 - confidence));
  const semiMajor = scale * Math.sqrt(lambdaMajor);
  const semiMinor = scale * Math.sqrt(lambdaMinor);

  // Azimuth clockwise from North: atan2(2 * covEN, varN - varE) / 2.
  const isCircular = hypotTerm <= 1e-15 * (varE + varN + 1);
  let orientationDeg = 0;
  if (!isCircular) {
    const thetaRad = 0.5 * Math.atan2(2 * covEN, varN - varE);
    const rawDeg = (thetaRad * 180) / Math.PI;
    orientationDeg = ((rawDeg % 180) + 180) % 180;
    if (orientationDeg >= 180 || orientationDeg === 0) {
      orientationDeg = 0;
    }
  }

  return {
    semiMajor,
    semiMinor,
    orientationDeg,
    confidence,
  };
}

/**
 * Compute per-observation leverage `h_i = j_iᵀ C j_i`, local redundancy number
 * `r_i = clamp(1 - h_i, 0, 1)`, and Baarda data-snooping `wTest` statistic for
 * every free measurement.
 *
 * `wTest` is `residual_i / (tol_i * √r_i)` when `r_i > 1e-12` and `tol_i > 0`,
 * or `null` when the measurement has zero redundancy (no blunder detectability).
 */
export function computeRedundancyAndWTest(
  JFreeW: number[][],
  residualsFree: number[],
  tolerancesFree: number[],
  covParams: number[][],
): RedundancyAndWTestResult[] {
  const { rows: m, cols: n } = assertValidMatrix(JFreeW, 'JFreeW');
  const { rows: cRows, cols: cCols } = assertValidMatrix(covParams, 'covParams');
  if (cRows !== n || cCols !== n) {
    throw new Error(
      `Dimension mismatch in computeRedundancyAndWTest: covParams must be ${n} × ${n}, got ${cRows} × ${cCols}.`,
    );
  }
  assertFiniteVector(residualsFree, 'residualsFree');
  assertFiniteVector(tolerancesFree, 'tolerancesFree');
  if (residualsFree.length !== m) {
    throw new Error(
      `Length mismatch: residualsFree has length ${residualsFree.length}, expected ${m}.`,
    );
  }
  if (tolerancesFree.length !== m) {
    throw new Error(
      `Length mismatch: tolerancesFree has length ${tolerancesFree.length}, expected ${m}.`,
    );
  }

  const results: RedundancyAndWTestResult[] = new Array<RedundancyAndWTestResult>(m);

  for (let i = 0; i < m; i += 1) {
    const jRow = JFreeW[i]!;

    // Compute h_i = j_iᵀ * covParams * j_i
    let leverage = 0;
    for (let r = 0; r < n; r += 1) {
      const covRow = covParams[r]!;
      let inner = 0;
      for (let c = 0; c < n; c += 1) {
        inner += covRow[c]! * jRow[c]!;
      }
      leverage += jRow[r]! * inner;
    }

    const redundancyNumber = Math.min(1, Math.max(0, 1 - leverage));
    const tol = tolerancesFree[i]!;
    const wTest =
      redundancyNumber > 1e-12 && tol > 0
        ? residualsFree[i]! / (tol * Math.sqrt(redundancyNumber))
        : null;

    results[i] = {
      leverage,
      redundancyNumber,
      wTest,
    };
  }

  return results;
}
