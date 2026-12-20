# 22 — Expose `standardizedResidual` (`residual / tolerance`) Across Library Results

- **Status:** ready
- **Type:** feature
- **Review:** auto
- **Track:** core-solver
- **Blocked by:** 21
- **Created:** 2026-12-21

## Goal
Return `standardizedResidual` (`residual / tolerance`, signed — or `0` when locked with `tolerance === 0`) across all adjustment and fitting results so users can spot blunders immediately regardless of units (e.g., `|standardizedResidual| > 2` or `3` flags an unusual jump whether the measurement is in metres, degrees, or volts), and keep `README.md`, `docs/api.html`, `docs/learn-core.html`, and `docs/learn-loss.html` aligned.

## What to Build
1. **Consistent Sign & Locked-Measurement Rule:**
   - For any free measurement (`tolerance > 0`): `standardizedResidual = residual / tolerance` (keeps the same sign as `residual`, matching `GLOSSARY.md` `adjusted - observed`).
   - For any locked measurement (`tolerance === 0`): `standardizedResidual = 0` (never `NaN` or `Infinity`).
   - For `fitPolygon` (2D vector residuals `{ east, north, distance }`): return `standardizedDistance` or `standardizedResidual` (`distance / tolerance`, `0` when locked) — clearly typed and documented.
2. **Public Return Types & Implementations (`src/`):**
   - `adjust()` (`src/adjust.ts`): add `standardizedResiduals: number[]` alongside `residuals: number[]`.
   - `adjustTraverse()` & `adjustNetwork()` (`src/surveying.ts`): add `standardizedResidual: number` on `MeasurementAdjustment` (so every leg's `bearing.standardizedResidual` and `distance.standardizedResidual` are right there!). Note: for `distanceScaling: 'proportional'`, use the effective scaled tolerance actually used by the solver so `standardizedResidual` matches the solver's weighting and Huber cutoff `k`!
   - `adjustRightTriangle()` (`src/triangles.ts`): add `standardizedResiduals: RightTriangleValues` (`{ a, b, c }`) alongside `residuals`.
   - `fitPolygon()` (`src/fit-polygon.ts`): add `standardizedResidual: number` (`distance / tolerance`, `0` if locked) on each `FitPolygonResidual`.
   - `fitLinear()`, `fitLinearL1()`, `fitPolynomial()`, `fitNonlinear()` (`src/fit-curves.ts`): add `standardizedResiduals: number[]` alongside `residuals: number[]`.
3. **Tests (`tests/`):**
   - TDD unit tests across `adjust`, `surveying` (including `proportional` distance scaling & `lockBearings`), `triangles` (including locked hypotenuse `tolerance: 0`), `fit-polygon`, and `fit-curves` (including default tolerance `1` and custom `tolerances` with `0`).
   - Assert zero `NaN` / `Infinity` values on locked measurements.
4. **Documentation & Website Sync Mandate (`AGENTS.md`):**
   - Update `README.md`, `docs/api.html`, `docs/learn-core.html` (define `standardizedResidual` with a clear everyday gloss: *"how many tolerances away a measurement moved — anything past ±2 or ±3 is worth checking for a blunder"*), and `docs/learn-loss.html` (tie directly to Huber's cutoff `k = 1.345`).
   - Run `npm run build:site` so `docs/lib/` and `docs/urls.txt` stay 100% synced.

## Global Constraints
- **1 ticket per fresh `/verify-simon` pass** (math/API change per `AGENTS.md` Verification Batching Policy!).
- Strictly additive, backwards-compatible public API change (all existing fields unchanged).
- Zero runtime dependencies; zero Node-only APIs in `src/`.

## Acceptance Criteria
- [ ] `standardizedResidual` / `standardizedResiduals` returned cleanly across all public solver functions, with `0` (never `NaN`/`Infinity`) for locked `tolerance: 0` entries.
- [ ] `adjustTraverse` / `adjustNetwork` compute `standardizedResidual` using the effective tolerance (including `distanceScaling: 'proportional'`).
- [ ] `README.md`, `docs/api.html`, `docs/learn-core.html`, and `docs/learn-loss.html` document `standardizedResidual` clearly and stay 100% aligned.
- [ ] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run` all pass 100%.

## Completion checklist (do not skip)
- [ ] TDD failing tests first at agreed seam (`testing.md`)
- [ ] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [ ] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [ ] Set status per `Review:` tier (`auto` → `resolved`) & commit
