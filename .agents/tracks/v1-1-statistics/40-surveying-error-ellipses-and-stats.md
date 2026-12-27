# 40 — Surveying 2D Error Ellipses, `stats` & Baarda `wTest` (`adjustNetwork`, `adjustTraverse`)

- **Status:** resolved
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
- [x] `adjustNetwork` and `adjustTraverse` return `stats`, `errorEllipses` (omitting Fixed Points), and per-leg `redundancyNumber`/`wTest` under `'l2'`, and cleanly omit Gaussian stats under `'l1'`/`'huber'`.
- [x] `errorEllipses` (`semiMajor`, `semiMinor`, `orientationDeg` clockwise from North `[0, 180)`, `confidence`) match independent `numpy.linalg.eigh` checks in `scripts/cross-verify-scipy.py`.
- [x] `npm run typecheck && npm run build && npx vitest run --no-color && python3 scripts/cross-verify-scipy.py` all pass 100%.

## Completion checklist (do not skip)
- [x] TDD failing tests first at agreed seam (`testing.md`)
- [x] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [x] Run `/verify-simon` via `invoke_subagent` (SOLO math pass) and record `Subagent ID` + `PASS`
- [x] Set status per `Review:` tier (`auto` → `resolved`) & commit

## Changes made [2026-12-28]
**Why:** Expose additive v1.1 statistical diagnostics (`stats`), 2D confidence `errorEllipses`, and per-leg redundancy/Baarda `wTest` fields on `adjustNetwork()` and `adjustTraverse()` using the Ticket 38 solver and statistics primitives.

**Special things to note:**
- Fixed Points are strictly omitted from `adjustNetwork().stats.standardErrors` and `adjustNetwork().errorEllipses`; in `adjustTraverse()`, `errorEllipses` is aligned 1-to-1 with `points` and uses `null` at Fixed Points (`points[0]`, and `points[N]` on open traverses).
- Under `'l1'` and `'huber'` losses, `stats` contains only `{ degreesOfFreedom }`, `errorEllipses` is omitted (`undefined`), and all per-leg redundancy/wTest fields are `null`.
- All-fixed networks (`freeStationNames.length === 0`) validate `covarianceScale` and `confidence` via `normalizeOptions()`, compute global chi-square/variance-factor stats when `df > 0` under `'l2'`, omit `errorEllipses`, and report `redundancyNumber = 1` and `wTest = residual / tol` for free observations (`null` for locked observations).
- `docs/` and `README.md` are synced in Ticket 41.

**Change outline:**
- `src/surveying.ts` — imported `computeChiSquareTest`, `computeErrorEllipse2D`, `AdjustmentStats`, `ErrorEllipse2D`; extended `NetworkLegResult`, `NetworkResult`, `TraverseLegResult`, `TraverseResult`; forwarded `covarianceScale` and `confidence` through `adjustNetwork()` and `adjustTraverse()`; mapped free-station `standardErrors`, `errorEllipses`, and per-leg `bearingRedundancyNumber` / `bearingWTest` / `distanceRedundancyNumber` / `distanceWTest`; handled zero-free-stations cleanly.
- `tests/surveying.test.ts` — added 11 TDD tests covering `adjustNetwork` and `adjustTraverse` v1.1 stats, `a-priori`/`a-posteriori`, `confidence: 0.99`, `lockBearings: true`, `distanceScaling: 'proportional'`, N-S/E-W/45°/circle ellipse orientations, `l1`/`huber` omission, and zero-free-stations validation.
- `scripts/cross-verify-scipy.py` — added end-to-end NumPy/SciPy verification for `traverseAbs`, `traverseAbsPost` (`0.99`), `traverseProp`, `traverseLockBearings`, `network`, and `networkPost` (`0.99`) against `numpy.linalg.eigh`, `numpy.linalg.inv` / SVD null-space, and `scipy.stats.chi2`.

## Steps to verify
1. Run `export PATH="/home/spark/.local/node22/bin:$PATH" && npm run typecheck && npm run build && npm run build:site`.
2. Run `npx vitest run --no-color` — verify all 19 test files / 451 tests pass (including `tests/surveying.test.ts`).
3. Run `python3 scripts/cross-verify-scipy.py` — verify all 6 new surveying v1.1 cases pass with max delta `<= 1.423e-08` (`traverseAbs`, `traverseAbsPost`, `traverseProp`, `traverseLockBearings`, `network`, `networkPost`).
4. Spot-check edge cases in Node:
   - `adjustNetwork` with all stations fixed and `confidence: 1.5` throws a clear validation error.
   - `adjustTraverse` with `endPoint` has `errorEllipses[0] === null` and `errorEllipses[N] === null`, with valid ellipses in between.
   - `adjustNetwork` / `adjustTraverse` with `lockBearings: true` return `bearingRedundancyNumber: null` and `bearingWTest: null` on every leg.

## Verification brake
- **2026-12-28 — Fresh SOLO `/verify-simon` PASS** (`Subagent ID: c_04fbf518ed142922`):
  - `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && python3 scripts/cross-verify-scipy.py`: **19/19 test files, 451/451 tests PASS**, `traverseAbs` `3.819e-14`, `traverseAbsPost` `9.415e-14`, `traverseProp` `2.729e-13`, `traverseLockBearings` `1.423e-08`, `network` `2.842e-14`, `networkPost` `3.197e-14`.
  - Fixed Points strictly omitted from `adjustNetwork` `errorEllipses`/`standardErrors` and `null` in `adjustTraverse`; zero runtime dependencies, zero Node-only APIs in `src/`.

## Code improvement opportunities
- Docs/playground examples for `errorEllipses` and `bearingWTest` / `distanceWTest` are synced in Ticket 41.
- `adjustNetwork` initializes `bearingRedundancyNumber` / `distanceRedundancyNumber` and corresponding `wTest` fields to `null` even when a leg omits that measurement type; a future API review could clarify whether absent measurements should instead leave those keys omitted (matching `bearing?` / `distance?`).
