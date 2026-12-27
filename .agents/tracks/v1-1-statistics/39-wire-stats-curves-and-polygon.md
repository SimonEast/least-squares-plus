# 39 — Wire `stats` & Baarda `wTest` into Curve & Polygon Helpers (`fitLinear`, `fitPolynomial`, `fitNonlinear`, `fitPolygon`)

- **Status:** ready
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
- [ ] All curve and polygon helpers return additive `stats` and `redundancyNumbers`/`wTests` matching `Ticket 38` conventions (`l1`/`huber` omit Gaussian stats cleanly).
- [ ] `fitLinear` / `fitPolynomial` / `fitNonlinear` `standardErrors` match `scipy.optimize.curve_fit` in both `'a-priori'` and `'a-posteriori'` modes.
- [ ] `npm run typecheck && npm run build && npx vitest run --no-color && python3 scripts/cross-verify-scipy.py` all pass 100%.

## Completion checklist (do not skip)
- [ ] TDD failing tests first at agreed seam (`testing.md`)
- [ ] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [ ] Run `/verify-simon` via `invoke_subagent` (SOLO math pass) and record `Subagent ID` + `PASS`
- [ ] Set status per `Review:` tier (`auto` → `resolved`) & commit
