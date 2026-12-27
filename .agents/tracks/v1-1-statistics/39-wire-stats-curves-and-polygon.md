# 39 — Wire `stats` & Baarda `wTest` into Curve & Polygon Helpers (`fitLinear`, `fitPolynomial`, `fitNonlinear`, `fitPolygon`)

- **Status:** resolved
- **Type:** feature
- **Review:** auto
- **Track:** v1-1-statistics
- **Blocked by:** 38
- **Created:** 2026-12-28
- **Source:** CEO approval (2026-12-28) — v1.1 Statistics Output Plan

## Goal
Wire additive `stats` (`degreesOfFreedom`, `varianceFactor`, `sigma0`, `chiSquare`, `covariance`, `standardErrors`, `covarianceScale`) and `redundancyNumbers`/`wTests` into `fitLinear`, `fitLinearL1`, `fitPolynomial`, `fitNonlinear` (`src/fit-curves.ts`), and `fitPolygon` (`src/fit-polygon.ts`), respecting `covarianceScale` (`'a-priori'` default, `'a-posteriori'` optional) and `confidence` (`0.95` default).
- Cross-verify `standardErrors` and `covariance` against `scipy.optimize.curve_fit(absolute_sigma=True)` and `absolute_sigma=False` in `scripts/cross-verify-scipy.py`.
- Verify SOLO per `AGENTS.md` math batching policy.

## Acceptance Criteria
- [x] All curve and polygon helpers return additive `stats` and `redundancyNumbers`/`wTests` matching `Ticket 38` conventions (`l1`/`huber` omit Gaussian stats cleanly).
- [x] `fitLinear` / `fitPolynomial` / `fitNonlinear` `standardErrors` match `scipy.optimize.curve_fit` in both `'a-priori'` and `'a-posteriori'` modes.
- [x] `npm run typecheck && npm run build && npx vitest run --no-color && python3 scripts/cross-verify-scipy.py` all pass 100%.

## Completion checklist (do not skip)
- [x] TDD failing tests first at agreed seam (`testing.md`)
- [x] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [x] Run `/verify-simon` via `invoke_subagent` (SOLO math pass) and record `Subagent ID` + `PASS`
- [x] Set status per `Review:` tier (`auto` → `resolved`) & commit

## Changes made 2026-12-28
- **Why:** Wire Ticket 38's additive statistical diagnostics (`stats`, `redundancyNumbers`, `wTests`, `covarianceScale`, `confidence`) into all curve-fitting and rigid polygon helpers so callers get covariance, parameter standard errors, chi-square goodness-of-fit, local redundancy numbers, and Baarda `wTest` blunder scores with full `v1.0` backwards compatibility.
- **Special things to note:**
  - `fitLinear` / `fitLinearL1` report `stats.covariance` (`2 × 2`) in `[slope, intercept]` order and `stats.standardErrors` as `{ slope, intercept }`.
  - `fitPolygon` uses the existing `solveLeastSquares` refinement after its Procrustes initial guess; its `stats.covariance` (`3 × 3`) and `stats.standardErrors` (`{ shiftEast, shiftNorth, rotationDeg }`) are converted from radians to decimal degrees using `180 / π` to match `rotationDeg` units and repository vocabulary (`shiftEast`/`shiftNorth`, not `translateX`/`translateY`). Per-point `redundancyNumbers` and `wTests` use `{ east, north }` objects mirroring `residuals`.
  - Under `'l1'` or `'huber'` loss, all helpers return `stats: { degreesOfFreedom }` only and `null` redundancy/`wTest` values. Under `df <= 0`, `varianceFactor`/`sigma0`/`chiSquare` are omitted (and under `'a-posteriori'` with `df <= 0`, `covariance`/`standardErrors`/`covarianceScale` are omitted as well).
- **Change outline:**
  - `src/fit-curves.ts`: Added `LinearFitStandardErrors` and additive `stats`, `redundancyNumbers`, `wTests` fields on `LinearFitResult`, `PolynomialFitResult`, and `NonlinearFitResult`, forwarding `solveResult` stats in `fitLinear` (hence `fitLinearL1`), `fitPolynomial`, and `fitNonlinear`.
  - `src/fit-polygon.ts`: Added `FitPolygonStandardErrors` and `FitPolygonPointStat`, scaled rotation covariance/SE to degrees, and grouped per-point `redundancyNumbers`/`wTests` as `{ east, north }`.
  - `src/index.ts`: Re-exported `LinearFitStandardErrors`, `FitPolygonStandardErrors`, and `FitPolygonPointStat`.
  - `tests/fit-curves.test.ts` & `tests/fit-polygon.test.ts`: Added TDD unit tests covering `'a-priori'`/`'a-posteriori'`, custom `confidence`, `'l1'`/`'huber'` omission, `df === 0`, locked (`tolerance: 0`) points, and invalid option rejection.
  - `scripts/cross-verify-scipy.py`: Added section 11 cross-verifying `fitLinear`, `fitPolynomial` (deg 2), and `fitNonlinear` stats against `scipy.optimize.curve_fit(absolute_sigma=True/False)`, plus `fitPolygon` L2 stats against NumPy Jacobian covariance in degrees.

## Steps to verify
1. Run `export PATH="/home/spark/.local/node22/bin:$PATH" && npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color` — verify all 19 test files (455 tests) pass and builds succeed.
2. Run `python3 scripts/cross-verify-scipy.py` — confirm `fitLinear stats (E2E)` (`~6.3e-10`), `fitPolynomial stats (E2E)` (`~1.2e-9`), `fitNonlinear stats (E2E)` (`~3.8e-6`), and `fitPolygon stats (E2E)` (`~1.1e-14`) match SciPy/NumPy.
3. Edge cases to spot-check: `fitLinearL1` / Huber loss returning `{ degreesOfFreedom }` only with `null` redundancy/`wTest` arrays; `df === 0` (2-point line, 3-point quadratic) omitting `varianceFactor`/`sigma0`/`chiSquare` and omitting `covariance` under `'a-posteriori'`; locked (`tolerance: 0`) points reporting `null` for `redundancyNumbers` and `wTests`.

## Verification brake
- **2026-12-28 — Fresh SOLO `/verify-simon` PASS** (`Subagent ID: c_01ab8d384821ac27`):
  - `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && python3 scripts/cross-verify-scipy.py`: **19/19 test files, 455/455 tests PASS**, `fitLinear` `6.258e-10`, `fitPolynomial` `1.177e-09`, `fitNonlinear` `3.842e-06`, `fitPolygon` `1.066e-14`.
  - Zero runtime dependencies, zero Node-only APIs in `src/`.

## Code improvement opportunities
- Extract a tiny internal `copyOptionalStats()` helper shared between `fitLinear` and `fitPolygon` if needed.
- `fitNonlinear` currently passes `x` and `y` inside the rest-spread `solverOptions` object (ignored by `solveLeastSquares`); destructuring `x: _x, y: _y` out would keep the forwarded `SolverOptions` object strictly clean.
- Public docs (`README.md`, `docs/api.md`, etc.) are synced in Ticket 41.
