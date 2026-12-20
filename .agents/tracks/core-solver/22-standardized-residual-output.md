# 22 — Expose `standardizedResidual` (`residual / tolerance`) Across Library Results

- **Status:** resolved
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
- [x] `standardizedResidual` / `standardizedResiduals` returned cleanly across all public solver functions, with `0` (never `NaN`/`Infinity`) for locked `tolerance: 0` entries.
- [x] `adjustTraverse` / `adjustNetwork` compute `standardizedResidual` using the effective tolerance (including `distanceScaling: 'proportional'`).
- [x] `README.md`, `docs/api.html`, `docs/learn-core.html`, and `docs/learn-loss.html` document `standardizedResidual` clearly and stay 100% aligned.
- [x] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run` all pass 100%.

## Completion checklist (do not skip)
- [x] TDD failing tests first at agreed seam (`testing.md`)
- [x] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [x] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [x] Set status per `Review:` tier (`auto` → `resolved`) & commit

## Changes made [2026-12-21]
- **Why:** Expose unitless `standardizedResidual` / `standardizedResiduals` (`residual / tolerance`, or `0` when locked with `tolerance === 0`) across all public solver functions so callers can spot blunders regardless of measurement units.
- **Special things to note:**
  - Normalized `-0` to `0` inside the shared helper so strict `Object.is` checks stay clean.
  - `adjustTraverse()` and `adjustNetwork()` divide by `desc.tolerance`, which already reflects `distanceScaling: 'proportional'` and `lockBearings: true`.
  - `fitPolygon()` reports `distance / tolerance` (always non-negative, or `0` when locked).
  - Strictly additive API change; `package.json` version remains `0.1.0`.
- **Change outline:**
  - `src/core/solver.ts`: added internal `computeStandardizedResidual(residual, tolerance)` helper.
  - `src/adjust.ts`: added `standardizedResiduals: number[]` to `AdjustResult` (both early-return all-free-locked and main return paths).
  - `src/surveying.ts`: added `standardizedResidual: number` to `MeasurementAdjustment` using effective `desc.tolerance`.
  - `src/triangles.ts`: added `standardizedResiduals: RightTriangleValues` to `RightTriangleResult`.
  - `src/fit-polygon.ts`: added `standardizedResidual: number` to `FitPolygonResidual`.
  - `src/fit-curves.ts`: added `standardizedResiduals: number[]` to `LinearFitResult`, `PolynomialFitResult`, and `NonlinearFitResult`.
  - `tests/{adjust,surveying,triangles,fit-polygon,fit-curves}.test.ts`: added unit tests covering unequal tolerances, default tolerances, `proportional` scaling, `lockBearings`, locked `tolerance: 0`, and degenerate all-locked branches.
  - `README.md`, `docs/api.html`, `docs/learn-core.html`, `docs/learn-loss.html`, and rebuilt `docs/lib/` via `npm run build:site`: documented `standardizedResidual` / `standardizedResiduals`, updated the Node 22 verbatim `adjust()` output, and linked Huber cutoff `k = 1.345`.

## Steps to verify
1. Run `export PATH="/home/spark/.local/node22/bin:$PATH" && npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run`.
2. In Node 22, import `adjust`, `adjustTraverse`, `adjustNetwork`, `adjustRightTriangle`, `fitPolygon`, `fitLinear`, `fitLinearL1`, `fitPolynomial`, and `fitNonlinear` from `./dist/index.js` and confirm:
   - Free measurements return `residual / tolerance` (same sign as `residual`, or `distance / tolerance` for `fitPolygon`).
   - Locked measurements (`tolerance: 0` or `lockBearings: true`) return `0` (never `-0`, `NaN`, or `Infinity`).
   - `adjustTraverse(..., { distanceScaling: 'proportional' })` divides each leg's distance residual by `distanceTolerance * (leg.distance / meanDistance)`.
3. Inspect `README.md`, `docs/api.html`, `docs/learn-core.html#standardized-residual`, and `docs/learn-loss.html#huber` to confirm wording and links.

## Verification brake
- **2026-12-21 — Dedicated fresh `/verify-simon` (Subagent ID: `c_2c4a25b41ba7b8ea`): `PASS`**
  - Audited full `49f8971..HEAD` working-tree diff (23 files, `386+ / 37-`).
  - Confirmed mathematical correctness, sign convention, locked `0` handling (zero `NaN`/`Infinity`/`-0`), effective tolerance under `distanceScaling: 'proportional'` and `lockBearings`, `fitPolygon` `distance / tolerance`, zero Node-only APIs in `src/`, and verbatim Node 22 docs examples against `dist/index.js`.
  - Full pipeline: `npm run typecheck`, `npm run build`, `npm run build:site`, `npx vitest run --no-color` (`19/19` test files, `318/318` tests), `npm pack --dry-run` (30 files, `54.9 kB`). Zero blocking findings.

## Code improvement opportunities
- Consider displaying `standardizedResidual` badges/highlights directly inside the interactive browser playground tables in a follow-up UI ticket.
- `fitPolygon()` could optionally expose per-axis standardized offsets if future callers need east vs. north blunder attribution separately from Euclidean `distance`.
- Optional minor: add a one-line call/return example to `computeStandardizedResidual` JSDoc in `src/core/solver.ts`.
