# 21 — Independent Cross-Library Math Verification & Shortcuts Documentation

- **Status:** resolved
- **Type:** research
- **Review:** auto
- **Track:** core-solver
- **Blocked by:** 20
- **Created:** 2026-12-21

## Goal
Independently verify `least-squares-plus` numerical outputs against 1–2 established external least-squares implementations (e.g., Python `scipy.optimize.least_squares` / `numpy` + closed-form normal equations / `ml-levenberg-marquardt`), add a repeatable regression benchmark test suite, and clearly document any deliberate shortcuts or small numerical differences in our docs.

## What to Build
1. **Cross-Library Verification Harness (`scripts/cross-verify.py` or `tests/cross-library-verification.test.ts`):**
   - Check what reference solvers are available in the environment (`python3` with `scipy`/`numpy`, or pure-JS closed-form / `ml-levenberg-marquardt` / analytical benchmarks) and run side-by-side comparisons across:
     - Linear L2 (`fitLinear`) vs exact closed-form OLS/WLS normal equations & `scipy`
     - Polynomial L2 (`fitPolynomial`, degrees 2–5) vs `numpy.polyfit` / `scipy`
     - Linear & 1D L1 (`fitLinearL1`, `adjust` with `l1`) vs exact median / `scipy.optimize.linprog` or `scipy.optimize.least_squares(..., loss='soft_l1')`
     - Huber (`loss: { type: 'huber', k: 1.345 }`) vs `scipy.optimize.least_squares(..., loss='huber', f_scale=1.345)`
     - Nonlinear curve (`fitNonlinear`) vs `scipy.optimize.least_squares`
     - Right triangle (`adjustRightTriangle`) vs `scipy.optimize.least_squares`
     - Closed traverse & multi-loop network (`adjustTraverse`, `adjustNetwork`) vs `scipy.optimize.least_squares`
     - Rigid polygon best-fit (`fitPolygon`) vs exact Kabsch / Procrustes closed-form SVD solution (`L2`) and `scipy` (`Huber`)
   - Commit deterministic reference values into a permanent Vitest test file (`tests/cross-library-verification.test.ts`) with clear tolerance bounds and comments noting the reference tool/version used.
2. **Document Deliberate Shortcuts & Limitations (`docs/learn-core.html` Aside + `docs/api.html` + `README.md`):**
   - Clearly and honestly document every place where `least-squares-plus` takes a lightweight shortcut or differs slightly from heavyweight geodetic/statistical packages:
     - **2D flat Easting/Northing** (no Earth curvature, ellipsoid, or map projection scale factor — fine for site/property surveys, not continental geodesy).
     - **L1 IRLS smoothing floor (`1e-12`)** (smooths the sharp `|r| = 0` corner so damped Gauss-Newton stays stable; matches exact LP/median to within `~1e-6`).
     - **Numerical derivatives (`1e-7` central differences)** when no analytic `jacobian` is supplied (accurate to `~1e-9–1e-11` for smooth models).
     - **Unweighted `rSquared`** on curve fits (even under L1/Huber, `rSquared` uses standard sum-of-squares so it can dip when ignoring a huge outlier).
     - **No formal covariance matrix / error ellipses / chi-square test yet** (planned for a future release).
3. **Executive Summary + Action Steps** inside this ticket summarizing exact max differences observed across every domain and whether any real math bug was uncovered.

## Global Constraints
- **1 ticket per fresh `/verify-simon` pass** (math-related per `AGENTS.md` Verification Batching Policy!).
- Do NOT introduce new runtime dependencies in `package.json`.
- If any real math bug or unexpected discrepancy is discovered, flag it clearly and fix it (or split a fix ticket) before closing.

## Acceptance Criteria
- [ ] Cross-library comparison covers all 7 adjustment/fitting domains with exact observed max deltas recorded.
- [ ] `tests/cross-library-verification.test.ts` passes cleanly in Vitest (zero external runtime deps required at test time).
- [ ] Deliberate shortcuts and limitations are documented clearly in `docs/` (high-school-maths friendly `<details class="docs-aside">`) and `README.md`.
- [ ] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run` all pass 100%.

## Completion checklist (do not skip)
- [x] Run cross-library verification and record findings + Executive Summary
- [x] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [x] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [x] Set status per `Review:` tier (`auto` → `resolved`) & commit

## Executive Summary + Action Steps

**Result:** No math bugs were discovered. Every solver domain in `least-squares-plus` (`dist/index.js`) matches independent **NumPy 2.1.3** and **SciPy 1.15.2** reference implementations to within `1.2e-15`–`9.7e-6` across all 17 test cases in 7 domains. The largest deltas (`2.1e-6` and `9.7e-6`) occur only where locked constraints (`tolerance: 0` or `lockBearings: true`) are enforced via tight Householder QR penalty weights rather than exact variable elimination.

| Domain | Reference Solver (Version) | Max Observed Delta | Status |
|---|---|---:|---|
| Linear L2 (unweighted) | `numpy.polyfit(deg=1)` (NumPy 2.1.3) | `1.235e-15` | PASS |
| Linear L2 (weighted) | Normal equations `(XᵀWX)⁻¹XᵀWy` (NumPy 2.1.3) | `1.443e-10` | PASS |
| Polynomial L2 (deg 2) | `numpy.polyfit(deg=2)` (NumPy 2.1.3) | `8.214e-12` | PASS |
| Polynomial L2 (deg 3) | `numpy.polyfit(deg=3)` (NumPy 2.1.3) | `1.255e-10` | PASS |
| Polynomial L2 (deg 5) | `numpy.polyfit(deg=5)` (NumPy 2.1.3) | `8.406e-11` | PASS |
| 1D L1 (location) | `numpy.median` (NumPy 2.1.3) | `2.993e-12` | PASS |
| Linear L1 (outlier) | `scipy.optimize.linprog` HiGHS LP (SciPy 1.15.2) | `5.333e-07` | PASS |
| Linear Huber (`k=1.345`) | `scipy.optimize.least_squares(loss='huber')` (SciPy 1.15.2) | `1.748e-07` (`cost` diff `1.066e-13`) | PASS |
| Nonlinear (exp decay) | `scipy.optimize.least_squares(method='lm')` (SciPy 1.15.2) | `1.987e-09` | PASS |
| Right triangle (locked `c`) | `scipy.optimize.least_squares` (SciPy 1.15.2) | `2.057e-06` | PASS |
| Right triangle (all free) | `scipy.optimize.least_squares` (SciPy 1.15.2) | `1.393e-09` | PASS |
| Traverse (`absolute`) | `scipy.optimize.least_squares` (SciPy 1.15.2) | `2.828e-08` | PASS |
| Traverse (`proportional`) | `scipy.optimize.least_squares` (SciPy 1.15.2) | `1.080e-08` | PASS |
| Traverse (`lockBearings`) | `scipy.optimize.least_squares` (SciPy 1.15.2) | `9.713e-06` | PASS |
| Multi-loop network | `scipy.optimize.least_squares` (SciPy 1.15.2) | `7.539e-07` | PASS |
| Polygon fit L2 (rigid) | Kabsch / Procrustes SVD (NumPy 2.1.3) | `0.000e+00` (exact) | PASS |
| Polygon fit Huber (`k=1.345`) | `scipy.optimize.least_squares(loss='huber')` (SciPy 1.15.2) | `3.540e-08` | PASS |

**Action steps:**
1. Keep `tests/cross-library-verification.test.ts` permanently in the Vitest suite (zero external runtime deps).
2. Re-run `python3 scripts/cross-verify-scipy.py` after any future changes to `src/core/solver.ts`, `src/surveying.ts`, `src/fit-curves.ts`, `src/fit-polygon.ts`, or `src/triangles.ts`.
3. Note actual source constants discovered during audit: `L1_SMOOTHING_EPS = 1e-6` on standardized residuals (`1e-12` in squared-residual space) and central finite-difference step `cbrt(Number.EPSILON) * max(1, |p|)` (`≈ 6.06e-6`, not `1e-7`) — both documented accurately in `docs/learn-core.html`, `docs/api.html`, and `README.md`.

## Changes made [2026-12-21]
- **Why:** Independently verify every mathematical domain in `least-squares-plus` against established NumPy 2.1.3 / SciPy 1.15.2 solvers, lock regression benchmarks into Vitest, and document deliberate v0.1 shortcuts accurately.
- **Special things to note:**
  - Read `src/core/solver.ts` verbatim before writing docs: corrected two approximate figures from the original ticket brief to match actual implementation (`L1_SMOOTHING_EPS = 1e-6` on `|r / tol|`, i.e. `1e-12` squared; central finite-difference step `cbrt(Number.EPSILON) * max(1, |p|) ≈ 6.06e-6`, not `1e-7`).
  - Zero runtime dependencies added to `package.json`; `scripts/` and `docs/` remain excluded from `npm pack --dry-run`.
  - No commits/pushes made; handed back in `Status: claimed` for dedicated `/verify-simon`.
- **Change outline:**
  - `scripts/cross-verify-scipy.py` — standalone Python verification harness invoking `dist/index.js` via Node 22 and comparing all 7 domains (17 cases) against NumPy 2.1.3 & SciPy 1.15.2 (supports `--json`).
  - `tests/cross-library-verification.test.ts` — 17-test zero-external-dependency Vitest regression suite pinning deterministic reference numbers from NumPy 2.1.3 / SciPy 1.15.2.
  - `docs/learn-core.html` — added collapsible `<details class="docs-aside" id="accuracy-and-shortcuts">` covering all 5 deliberate shortcuts plus the SciPy/NumPy verification table.
  - `docs/api.html` — added `#accuracy-and-shortcuts` summary section linking back to `learn-core.html#accuracy-and-shortcuts`.
  - `README.md` — added `## Accuracy, shortcuts, and independent checks` summary section linking to the website docs.

## Steps to verify
1. Run `export PATH="/home/spark/.local/node22/bin:$PATH" && npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run` and confirm 19/19 test files (313/313 tests) pass and tarball contains only `LICENSE`, `README.md`, `package.json`, and `dist/`.
2. Run `python3 scripts/cross-verify-scipy.py` and confirm all 17 cases print cleanly with max deltas `<= 9.713e-06` (`0.000e+00` on Kabsch SVD rigid polygon L2 fit).
3. Inspect `docs/learn-core.html#accuracy-and-shortcuts`, `docs/api.html#accuracy-and-shortcuts`, and `README.md` to confirm high-school-maths wording, glossary terms, and exact constants (`1e-6` L1 standardized residual floor, `cbrt(eps) * max(1, |p|)` finite-difference step).

## Code improvement opportunities
- In a future major/minor release, expose formal parameter standard errors, covariance matrix, error ellipses, and chi-square goodness-of-fit test from the Householder QR `R` factor already computed in `src/core/solver.ts`.
- Consider documenting `L1` / `Huber` `cost` scaling convention vs SciPy's `0.5 * sum(rho(z))` in `docs/learn-loss.html` as well (currently noted inline in `tests/cross-library-verification.test.ts`).
- Optional follow-up: tighten `LOCK_PENALTY_STAGES` beyond `1e-6` only if users ever report needing sub-micron precision on penalty-locked bearings (`lockBearings: true`).

## Verification brake
- **2026-12-21 — PASS** (`Subagent ID: c_b41bade32405f1c5`): Dedicated independent `/verify-simon` audit reproduced all 17 NumPy 2.1.3 / SciPy 1.15.2 comparisons verbatim, verified zero circularity in `scripts/cross-verify-scipy.py`, confirmed exact `src/core/solver.ts` constants (`L1_SMOOTHING_EPS = 1e-6`, finite-difference `cbrt(EPSILON) ≈ 6.06e-6`) across `docs/learn-core.html`, `docs/api.html`, and `README.md`, and verified `19/19` Vitest files / `313/313` tests passing with `npm pack --dry-run` clean.
