# 21 — Independent Cross-Library Math Verification & Shortcuts Documentation

- **Status:** ready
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
- [ ] Run cross-library verification and record findings + Executive Summary
- [ ] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [ ] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [ ] Set status per `Review:` tier (`auto` → `resolved`) & commit
