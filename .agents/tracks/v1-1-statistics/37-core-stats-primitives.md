# 37 — v1.1 Stats Core Math Primitives (`src/core/stats.ts` & `src/core/linalg.ts`)

- **Status:** resolved
- **Type:** feature
- **Review:** auto
- **Track:** v1-1-statistics
- **Created:** 2026-12-28
- **Source:** CEO approval (2026-12-28) — v1.1 Statistics Output Plan

## Goal
Implement the zero-dependency, pure ES2022 mathematical primitives needed for `v1.1` statistical diagnostics in `src/core/linalg.ts` and a new `src/core/stats.ts` module, verified against NumPy & SciPy (`scripts/cross-verify-scipy.py`) and Vitest unit tests:
1. **Linear Algebra Additions (`src/core/linalg.ts`):**
   - `invertUpperTriangular(R)`: back-substitution inversion of upper-triangular `R` (throws or returns `null` cleanly on singular/zero diagonal).
   - `computeCovarianceQR(Jw)`: computes `(J_wᵀ J_w)⁻¹ = R⁻¹ R⁻ᵀ` directly from Householder QR of `J_w` without squaring the condition number; returns `null` if rank-deficient.
   - `computeConstrainedCovarianceQR(JFreeW, C)`: exact orthonormal null-space projection for locked (`tolerance: 0`) constraints — computes QR of `Cᵀ` to extract null-space basis `Z`, then `Z (Zᵀ J_free_wᵀ J_free_w Z)⁻¹ Zᵀ` so locked measurements never suffer `1e6` penalty conditioning loss.
2. **Core Statistics Primitives (`src/core/stats.ts`):**
   - `logGamma(z)` (Lanczos approximation, `g = 7`).
   - `regularizedGammaP(a, x)` (series expansion for `x < a + 1`) and `regularizedGammaQ(a, x)` (Lentz continued fraction for `x >= a + 1`).
   - `chiSquarePValue(statistic, df)`: upper-tail probability `Q(df / 2, statistic / 2)`.
   - `chiSquareCritical(df, probability)`: inverse chi-square CDF via Wilson-Hilferty initial guess + safeguarded Newton-Raphson/bisection (`~1e-12` accuracy).
   - `computeChiSquareTest(statistic, df, confidence = 0.95)`: returns `{ statistic, degreesOfFreedom, pValue, lowerBound, upperBound, passes, confidence }` for configurable `confidence` (`0 < confidence < 1`, default `0.95`).
   - `computeErrorEllipse2D(varE, varN, covEN, confidence = 0.95)`: analytic 2×2 symmetric eigendecomposition using true 2D confidence scale `k = Math.sqrt(-2 * Math.log(1 - confidence))` (e.g. `√5.9915 ≈ 2.4477` at `0.95`), returning `{ semiMajor, semiMinor, orientationDeg, confidence }` with `orientationDeg` clockwise from North in `[0, 180)` (`0` for exact circle).
   - `computeRedundancyAndWTest(JFreeW, residualsFree, tolerancesFree, covParams)`: computes per-measurement leverage `h_i = j_iᵀ C j_i`, redundancy number `r_i = clamp(1 - h_i, 0, 1)`, and Baarda `wTest = r_i > 1e-12 ? (residual / (tol * sqrt(r_i))) : null`.
3. **Cross-Library Verification (`scripts/cross-verify-scipy.py` & `tests/core-stats.test.ts`):**
   - Add unit tests in `tests/core-stats.test.ts` covering chi-square CDF/critical values (`df = 1, 2, 5, 10, 50, 200`, `confidence = 0.90, 0.95, 0.99`), QR covariance vs normal-equations inverse, null-space constrained covariance on locked triangles/constraints, 2D error ellipses (North-South, East-West, 45°, 135°, exact circle), and redundancy numbers + Baarda `wTest`.
   - Extend `scripts/cross-verify-scipy.py` to cross-check `chiSquarePValue`, `chiSquareCritical`, QR covariance, null-space covariance, and 2D error ellipses against `scipy.stats.chi2` and `numpy.linalg.eigh`.

*(Note: Verify this math ticket SOLO per `AGENTS.md` — 1 math ticket per fresh `/verify-simon` pass. No public API exports changed yet; Tickets 38–40 wire these primitives into the public helpers.)*

## Acceptance Criteria
- [x] `src/core/linalg.ts` implements `invertUpperTriangular`, `computeCovarianceQR`, and `computeConstrainedCovarianceQR` with pure ES2022 and zero Node-only APIs.
- [x] `src/core/stats.ts` implements `logGamma`, `regularizedGammaP`/`Q`, `chiSquarePValue`, `chiSquareCritical`, `computeChiSquareTest`, `computeErrorEllipse2D`, and `computeRedundancyAndWTest` with configurable `confidence` (default `0.95`).
- [x] `tests/core-stats.test.ts` and `scripts/cross-verify-scipy.py` pass 100% with SciPy/NumPy agreement (`<= 1e-10` on chi-square and covariance/ellipses).
- [x] `npm run typecheck && npm run build && npx vitest run --no-color && python3 scripts/cross-verify-scipy.py` all pass 100%.

## Completion checklist (do not skip)
- [x] TDD failing tests first at agreed seam (`testing.md`)
- [x] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [x] Run `/verify-simon` via `invoke_subagent` (SOLO math pass) and record `Subagent ID` + `PASS`
- [x] Set status per `Review:` tier (`auto` → `resolved`) & commit

## Changes made 2026-12-28
- **Why:** Provide zero-dependency, pure ES2022 statistical and QR-covariance primitives required by `v1.1` diagnostics (Tickets 38–40) with verified agreement against SciPy/NumPy.
- **Special things to note:**
  - No public API exports (`src/index.ts`) were changed; these remain internal `src/core/` modules until Tickets 38–40 wire them into public helpers.
  - `computeConstrainedCovarianceQR` uses column-pivoted Householder QR of `Cᵀ` so redundant/dependent constraint rows are rank-detected cleanly, and returns an `n × n` zero matrix when `rankC >= n`.
  - `computeCovarianceQR` and `computeConstrainedCovarianceQR` compute only the upper triangle and mirror it so `C[i][j] === C[j][i]` exactly by construction.
- **Change outline:**
  - `src/core/linalg.ts`: Added `invertUpperTriangular`, `computeCovarianceQR`, and `computeConstrainedCovarianceQR`.
  - `src/core/stats.ts` (new): Added `logGamma`, `regularizedGammaP`, `regularizedGammaQ`, `chiSquarePValue`, `chiSquareCritical`, `computeChiSquareTest`, `computeErrorEllipse2D`, and `computeRedundancyAndWTest`.
  - `tests/core-stats.test.ts` (new): 70 unit tests covering happy paths, boundary/singular cases, rank deficiency, redundant constraints, circular/singular error ellipses, and input validation.
  - `scripts/cross-verify-scipy.py`: Added section 9 cross-checks against `scipy.stats.chi2`, `numpy.linalg.inv`, SVD null-space projection, `numpy.linalg.eigh`, and the NumPy hat matrix `diag(JCJᵀ)`.

## Steps to verify
1. Run `export PATH="/home/spark/.local/node22/bin:$PATH" && npm run typecheck && npm run build && npm run build:site`.
2. Run `npx vitest run --no-color` — confirm all 19 test files / 420 tests pass (including 70/70 in `tests/core-stats.test.ts`).
3. Run `python3 scripts/cross-verify-scipy.py` — confirm all 6 new `v1.1` primitive checks agree within `<= 1e-10` (observed `1.228e-15` to `2.558e-11`).

## Verification brake
- **2026-12-28 — Fresh SOLO `/verify-simon` PASS** (`Subagent ID: c_f0ceef12bc30fd7c`):
  - `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && python3 scripts/cross-verify-scipy.py`: **19/19 test files, 420/420 tests PASS**, all 6 SciPy/NumPy cross-checks `<= 2.558e-11`.
  - Independent adversarial probe confirmed ill-conditioned QR (`cond = 2.31e6`, `rel_err = 4.45e-11` vs SVD), redundant/zero constraint rows, underdetermined constrained null return, zero-variance ellipse, `tol = 0` & `r_i <= 1e-12` `wTest: null`, and extreme `chiSquareCritical` (`df = 1..1000`, `p = 1e-8..0.999999`).
  - Zero runtime dependencies, zero Node-only APIs in `src/`.

## Code improvement opportunities
- Factor the shared Householder column-reflection loop used across `solveLeastSquaresQR`, `computeCovarianceQR`, and `computeConstrainedCovarianceQR` into a single internal helper in `src/core/linalg.ts` to reduce duplication.
- Add an explicit `--strict` exit-code threshold check inside `scripts/cross-verify-scipy.py` so CI fails automatically if any `max_delta` exceeds its tolerance (currently it prints the table and exits `0`).
- In `src/core/stats.ts:323` (`chiSquareCritical`), switch `Math.max(1, x)` to `Math.max(1e-30, x)` for ultra-extreme lower tails (`df = 1, p < 1e-8`).
- In `src/core/stats.ts:417` (`computeErrorEllipse2D`), check `varE + varN === 0` first and drop `+ 1` from `1e-15 * (varE + varN + 1)` so `isCircular` stays strictly scale-invariant at sub-nanometre² variances.
