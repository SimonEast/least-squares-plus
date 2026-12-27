# 38 — Wire `stats` & Baarda `wTest` into `solveLeastSquares`, `adjust()`, & `adjustRightTriangle()`

- **Status:** ready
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
- [ ] `SolverOptions` supports `covarianceScale` (`'a-priori'` default, `'a-posteriori'` optional) and `confidence` (`0.95` default) with clear runtime validation.
- [ ] `adjust()` and `adjustRightTriangle()` return additive `stats` + `redundancyNumbers`/`wTests` while keeping all `v1.0` fields unchanged.
- [ ] `l1`, `huber`, `df === 0`, all-locked, and singular Jacobian edge cases behave cleanly without `NaN` or crashes.
- [ ] `npm run typecheck && npm run build && npx vitest run --no-color && python3 scripts/cross-verify-scipy.py` all pass 100%.

## Completion checklist (do not skip)
- [ ] TDD failing tests first at agreed seam (`testing.md`)
- [ ] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [ ] Run `/verify-simon` via `invoke_subagent` (SOLO math pass) and record `Subagent ID` + `PASS`
- [ ] Set status per `Review:` tier (`auto` → `resolved`) & commit
