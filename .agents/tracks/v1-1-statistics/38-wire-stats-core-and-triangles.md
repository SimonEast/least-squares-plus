# 38 — Wire `stats` & Baarda `wTest` into `solveLeastSquares`, `adjust()`, & `adjustRightTriangle()`

- **Status:** resolved
- **Type:** feature
- **Review:** auto
- **Track:** v1-1-statistics
- **Blocked by:** 37
- **Created:** 2026-12-28
- **Source:** CEO approval (2026-12-28) — v1.1 Statistics Output Plan

## Goal
Wire additive `v1.1` statistics into `solveLeastSquares` (`src/core/solver.ts`), `adjust()` (`src/adjust.ts`), and `adjustRightTriangle()` (`src/triangles.ts`), plus export the new TypeScript interfaces from `src/index.ts`:
- **Configurable Options (`SolverOptions`):**
  - `covarianceScale?: 'a-priori' | 'a-posteriori'` (default: `'a-priori'`; `'a-posteriori'` scales `covariance` by `varianceFactor` and `standardErrors` by `sigma0` when `df > 0`).
  - `confidence?: number` (default: `0.95`, validated `0 < confidence < 1`) controlling `chiSquare` bounds and downstream `errorEllipses`.
- **Additive Result Shape (`result.stats?: AdjustmentStats`):**
  - `degreesOfFreedom`, `varianceFactor`, `sigma0`, `chiSquare`, `covariance`, `standardErrors`, `covarianceScale` (under `'l2'`; for `'l1'`/`'huber'` return `{ degreesOfFreedom }` only; for `df <= 0` omit `varianceFactor`/`sigma0`/`chiSquare`).
  - Additive `redundancyNumbers` and `wTests` (keyed/parallel matching `standardizedResiduals`, returning `null` for locked `tolerance: 0` or `l1`/`huber`).
- **Exact locked constraints:** Use `computeConstrainedCovarianceQR` for `tolerance: 0` rows so locked hypotenuse/side constraints produce exact constrained variances.
- **Verify SOLO** per `AGENTS.md` math batching policy + SciPy cross-check.

## Acceptance Criteria
- [x] `SolverOptions` supports `covarianceScale` (`'a-priori'` default, `'a-posteriori'` optional) and `confidence` (`0.95` default) with clear runtime validation.
- [x] `adjust()` and `adjustRightTriangle()` return additive `stats` + `redundancyNumbers`/`wTests` while keeping all `v1.0` fields unchanged.
- [x] `l1`, `huber`, `df === 0`, all-locked, and singular Jacobian edge cases behave cleanly without `NaN` or crashes.
- [x] `npm run typecheck && npm run build && npx vitest run --no-color && python3 scripts/cross-verify-scipy.py` all pass 100%.

## Completion checklist (do not skip)
- [x] TDD failing tests first at agreed seam (`testing.md`)
- [x] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [x] Run `/verify-simon` via `invoke_subagent` (SOLO math pass) and record `Subagent ID` + `PASS`
- [x] Set status per `Review:` tier (`auto` → `resolved`) & commit

## Changes made 2026-12-28
- **Why:** Wire Ticket 37's statistical primitives (`chiSquare`, QR/constrained covariance, local redundancy numbers, and Baarda `wTest` data snooping) additively into `solveLeastSquares()`, `adjust()`, and `adjustRightTriangle()` with configurable `covarianceScale` and `confidence` options.
- **Special things to note:**
  - `adjust()` returns arrays (`adjusted: number[]`, `standardizedResiduals: number[]`), so `stats.standardErrors` is `number[]` (propagated via central finite-difference Jacobian `j_dᵀ C j_d` for derived outputs and `0` for locked free inputs), while `adjustRightTriangle()` maps `stats.standardErrors`, `redundancyNumbers`, and `wTests` to keyed `{ a, b, c }` objects matching `values` / `standardizedResiduals`.
  - Under `'a-posteriori'` with `degreesOfFreedom <= 0`, `covariance`, `standardErrors`, and `covarianceScale` are intentionally omitted because `varianceFactor` is undefined.
  - Under `'l1'` / `'huber'`, `stats` contains `{ degreesOfFreedom }` only and `redundancyNumbers` / `wTests` are `null`. Redundancy numbers and Baarda `wTests` always use the a-priori covariance matrix.
- **Change outline:**
  - `src/core/stats.ts`: Added `CovarianceScale` and `AdjustmentStats<TStandardErrors = number[]>`.
  - `src/core/linalg.ts`: Extracted `factorConstraintTransposeQR()` and exported `computeConstraintRank()` so `solveLeastSquares()` shares exact column-pivoted QR rank detection with `computeConstrainedCovarianceQR()`.
  - `src/core/solver.ts`: Added `covarianceScale` (default `'a-priori'`) and `confidence` (default `0.95`) to `SolverOptions` with runtime validation; exported `finiteDifferenceJacobian`; computed `stats`, `redundancyNumbers`, and `wTests` at convergence.
  - `src/adjust.ts`: Propagated `stats`, `redundancyNumbers`, and `wTests` for both the normal path and the all-free-locked early-return branch (validating options via `normalizeOptions`).
  - `src/triangles.ts`: Added `RightTriangleNullableValues` and mapped `adjust()`'s array outputs to keyed `{ a, b, c }` objects.
  - `src/index.ts`: Re-exported types `RightTriangleNullableValues`, `AdjustmentStats`, `ChiSquareTestResult`, `CovarianceScale`, and `ErrorEllipse2D`.
  - `tests/core-solver.test.ts`, `tests/adjust.test.ts`, `tests/triangles.test.ts`: Added TDD unit tests covering L2 stats, `a-posteriori` scaling, `confidence`, `df === 0`, locked constraints, all-free-locked, L1/Huber omission, and invalid option errors.
  - `scripts/cross-verify-scipy.py`: Added end-to-end `triFreeStats (E2E)` and `triLockedStats (E2E)` checks against NumPy/SciPy.

## Steps to verify
1. Run `export PATH="/home/spark/.local/node22/bin:$PATH" && npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color`.
2. Run `python3 scripts/cross-verify-scipy.py` and confirm `triFreeStats (E2E)` and `triLockedStats (E2E)` deltas are `< 1e-9`.
3. Edge cases to inspect: `covarianceScale: 'a-posteriori'` with `df === 0` (omits covariance/standardErrors), invalid `confidence` (`0`, `1`, `NaN`) and `covarianceScale` (throw clear errors), locked `c` (`redundancyNumbers.c === null`, `wTests.c === null`, `standardErrors.c ≈ 0`), and `'l1'`/`'huber'` (omits Gaussian stats).

## Verification brake
- **2026-12-28 — Fresh SOLO `/verify-simon` PASS** (`Subagent ID: c_0a3c0c0aece33a17`):
  - `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && python3 scripts/cross-verify-scipy.py`: **19/19 test files, 430/430 tests PASS**, `triFreeStats (E2E)` max delta `1.138e-11`, `triLockedStats (E2E)` max delta `7.582e-10`.
  - Independent edge-case probe confirmed `a-priori` vs `a-posteriori` scaling, `df === 0`, `df < 0`, singular Jacobian, all-free-locked, `l1`/`huber` omission, and invalid option validation across `solveLeastSquares()`, `adjust()`, and `adjustRightTriangle()`.

## Code improvement opportunities
- When `adjust()` computes `standardErrors` for derived outputs, guard the `finiteDifferenceJacobian()` call in `src/adjust.ts:352` with `if (derivedCount > 0)` (or reuse `rawJacobian` from `solveLeastSquares()`).
- Add explicit unit test cases in `tests/core-solver.test.ts` for the singular Jacobian and underdetermined (`df < 0`) edge cases so those verified behaviors stay locked against regressions.
- `docs/api.md` and playground UI will be updated in Ticket 41 once Tickets 39–40 finish wiring the remaining helpers.
