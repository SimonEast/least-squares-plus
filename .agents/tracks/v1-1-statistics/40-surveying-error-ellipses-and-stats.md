# 40 — Surveying 2D Error Ellipses, `stats` & Baarda `wTest` (`adjustNetwork`, `adjustTraverse`)

- **Status:** ready
- **Type:** feature
- **Review:** auto
- **Track:** v1-1-statistics
- **Blocked by:** 38
- **Created:** 2026-12-28
- **Source:** CEO approval (2026-12-28) — v1.1 Statistics Output Plan

## Goal
Wire additive `stats`, 2D confidence `errorEllipses`, and per-measurement `redundancyNumber` / `wTest` into `adjustNetwork` and `adjustTraverse` (`src/surveying.ts`):
- `adjustNetwork`: `stats` + `errorEllipses?: Record<string, ErrorEllipse>` keyed by Station name (**omitting Fixed Points**; only adjusted Stations receive an error ellipse). Each leg adjustment includes additive `bearingRedundancyNumber`, `bearingWTest`, `distanceRedundancyNumber`, `distanceWTest` (or matching per-measurement fields).
- `adjustTraverse`: `stats` + `errorEllipses?: (ErrorEllipse | null)[]` (or aligned to `points`, with Fixed Points omitted/null cleanly) + per-leg redundancy/wTest diagnostics.
- Respect `covarianceScale` (`'a-priori'` default, `'a-posteriori'` optional) and `confidence` (default `0.95`, e.g., `0.99` supported) on both `chiSquare` and `errorEllipses`.
- Test with `lockBearings: true`, `distanceScaling: 'proportional'`, multi-loop networks, exact-circle/N-S/E-W/45° orientations, and cross-verify ellipses against `numpy.linalg.eigh` in `scripts/cross-verify-scipy.py`.
- Verify SOLO per `AGENTS.md` math batching policy.

## Acceptance Criteria
- [ ] `adjustNetwork` and `adjustTraverse` return `stats`, `errorEllipses` (omitting Fixed Points), and per-leg `redundancyNumber`/`wTest` under `'l2'`, and cleanly omit Gaussian stats under `'l1'`/`'huber'`.
- [ ] `errorEllipses` (`semiMajor`, `semiMinor`, `orientationDeg` clockwise from North `[0, 180)`, `confidence`) match independent `numpy.linalg.eigh` checks in `scripts/cross-verify-scipy.py`.
- [ ] `npm run typecheck && npm run build && npx vitest run --no-color && python3 scripts/cross-verify-scipy.py` all pass 100%.

## Completion checklist (do not skip)
- [ ] TDD failing tests first at agreed seam (`testing.md`)
- [ ] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [ ] Run `/verify-simon` via `invoke_subagent` (SOLO math pass) and record `Subagent ID` + `PASS`
- [ ] Set status per `Review:` tier (`auto` → `resolved`) & commit
