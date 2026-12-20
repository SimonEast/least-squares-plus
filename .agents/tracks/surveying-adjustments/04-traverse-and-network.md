# 04 — Surveying Adjustments (`adjustTraverse` & `adjustNetwork`)

- **Status:** ready-for-review
- **Type:** feature
- **Review:** batch
- **Track:** surveying-adjustments
- **Blocked by:** 3
- **Created:** 2026-12-20

## Goal
Implement 2D planar Easting/Northing surveying adjustments (`adjustTraverse` for single loops/chains and `adjustNetwork` for multi-loop networks with cross-ties) on top of Ticket 03's core solver, aligned with `GeoscienceAustralia/DynAdjust`'s parametric station-coordinate math while staying lightweight and approachable in both Node and browsers.

## References (Read Before Coding)
- `GLOSSARY.md` (use **Measurement**, **Tolerance**, **Residual**, **Bearing**, **D.MMSS**, **Station**, **Fixed Point**, **Leg**, **Traverse**, **Misclosure**, **Network** strictly)
- `.agents/tracks/architecture-and-solvers/spec.md` (Sections 2 & 4)
- `.agents/overseer/goals.md` (universal Node + browser runtime, equal TS & plain JS ergonomics)
- `src/core/solver.ts` and `src/dms.ts`

## Scope & Requirements
1. **Parametric Station-Coordinate Network Adjustment (`adjustNetwork` in `src/surveying.ts`):**
   - Accepts `{ fixedPoints: Record<string, Point2D>, initialPoints?: Record<string, Point2D>, legs: NetworkLegInput[] }` and optional `NetworkOptions` (`loss`, `lockBearings`, `distanceScaling`, plus `SolverOptions`).
   - Each leg: `{ from, to, bearing?, distance?, bearingTolerance?, distanceTolerance? }`.
   - **Auto-starting coordinates:** Automatically compute initial `(east, north)` guesses for unknown **Stations** via BFS/DFS dead-reckoning from known **Fixed Points** (so users never have to type starting coordinates for connected networks).
   - **Exact analytic Jacobian** for both distance (`∂d/∂E_B = ΔE/d`, `∂d/∂N_B = ΔN/d`) and bearing (`∂θ_deg/∂E_B = (180/π)(ΔN/d²)`, `∂θ_deg/∂N_B = (180/π)(-ΔE/d²)`), negated for station `from`.
   - **Angle-wrapped bearing residuals:** Use custom `residualFn` wrapping bearing differences cleanly into `[-180, 180)` across `0° / 360°`.
   - **Locking:**
     - `fixedPoints` held exact (omitted from unknown parameters).
     - `bearingTolerance: 0` or `distanceTolerance: 0` locks individual measurements cleanly.
     - `lockBearings: true` shorthand locks all bearings so only distances adjust.
   - **Distance-scaling toggle (`distanceScaling: 'absolute' | 'proportional'`, default `'absolute'`):**
     - `'absolute'`: each leg uses its `distanceTolerance` as given.
     - `'proportional'`: scales distance tolerance proportionally with leg length (using the mean leg length as reference scale, so a 200 m leg flexes 2× as much as a 100 m leg while preserving the overall magnitude of the user's tolerance).
   - **Clear runtime validation:** Guard against zero-length legs, disconnected components with no fixed point, empty legs, invalid/negative tolerances, or under-constrained setups (e.g., distance-only network with only 1 fixed point and no bearings) with friendly everyday-English errors.
   - Return `{ points, legs, cost, converged, stopReason, iterations }` (with each leg's `{ observed, adjusted, residual }` where `residual = adjusted - observed`).
2. **Single-Loop Traverse Wrapper (`adjustTraverse` in `src/surveying.ts`):**
   - Thin, ergonomic wrapper around `adjustNetwork`: accepts an ordered array of `{ bearing, distance, bearingTolerance?, distanceTolerance? }` plus `TraverseOptions` (`lockBearings`, `distanceScaling`, `startPoint?`, `endPoint?`, `loss`, `SolverOptions`).
   - Closed loop by default (auto-names stations `P1..Pn`, holds `P1` at `startPoint ?? { east: 0, north: 0 }`, last leg closes back to `P1`). If `endPoint` is provided, treats it as an open traverse between `startPoint` and `endPoint`.
   - Computes and returns `misclosureBefore` (`{ east, north, distance }`) from raw dead-reckoning and `misclosureAfter` (which is `0` / machine-precision zero because station coordinates are single-valued) alongside `legs`, `points`, `cost`, `converged`, `stopReason`, `iterations`.
3. **Exports & Tests (`src/index.ts`, `tests/surveying.test.ts`):**
   - Export `adjustTraverse`, `adjustNetwork`, and all surveying types from `src/index.ts`.
   - Test suite covering:
     - Symmetric 4-leg square traverse (equal tolerances → all 4 legs share the misclosure symmetrically, fixing `closure-adjust.js`'s asymmetry).
     - Bearing crossing `0° / 360°` (e.g. `359.9°` and `0.1°`) with smooth wrapped residuals.
     - `lockBearings: true` (all adjusted bearings equal observed bearings; only distances adjust).
     - Locking a single leg's bearing + distance (`bearingTolerance: 0, distanceTolerance: 0`).
     - `distanceScaling: 'proportional'` vs `'absolute'` (verifying a 200 m leg adjusts ~2× as much as a 100 m leg under `'proportional'`, and equally under `'absolute'`).
     - Multi-loop network: 4-sided block with 1 and 2 cross-ties across the middle (both `l2` and `l1` with a gross blunder on one leg).
     - `dms()` integration with `adjustTraverse` and plain-JS import test from compiled `dist/index.js`.
     - Zero Node-only imports in `src/`.

## Acceptance Criteria
- [x] `adjustTraverse` and `adjustNetwork` implemented in pure ES2022 TypeScript (zero Node imports, zero runtime deps).
- [x] Symmetric closure verified on closed traverses, open traverses, and multi-loop networks with cross-ties.
- [x] `tolerance: 0`, `lockBearings: true`, `distanceScaling: 'absolute' | 'proportional'`, `0°/360°` wrapping, and `'l1'`/`'l2'` modes all verified by tests.
- [x] `npm run typecheck`, `npm run build`, and `npx vitest run --no-color` all pass 100%.

## Changes made [2026-12-20]
- **Why:** Implement 2D planar Easting/Northing parametric station-coordinate surveying adjustments (`adjustNetwork` and `adjustTraverse`) on top of Ticket 03's core Levenberg-Marquardt / IRLS solver, supporting multi-loop blocks with cross-ties, angle-wrapped bearings, locking, and proportional distance scaling.
- **Special things to note:**
  - Residual sign convention strictly follows `GLOSSARY.md`: `residual = adjusted - observed` (with bearing differences wrapped into `[-180, 180)` across `0° / 360°`).
  - Default `maxIterations` (`100`) may be tight for multi-loop `l1` IRLS networks with large gross blunders; passing `maxIterations: 250` allows IRLS to reach full convergence.
  - All-fixed Networks (0 free Stations) bypass the iterative solver while reusing `normalizeOptions()` and `computeReportedCost()` from `src/core/solver.ts` so `options` validation (including `loss` and Huber `k`) and `'l2'` / `'l1'` / `'huber'` cost reporting match the main solver path exactly.
  - Distance-only Networks with only 1 Fixed Point and no Bearing Measurements are rejected with a clear rotational under-constraint message.
- **Change outline:**
  - Added `src/surveying.ts` (`adjustNetwork`, `adjustTraverse`, exact analytic bearing/distance Jacobian, BFS dead-reckoning for unknown Stations, `lockBearings`, `distanceScaling: 'absolute' | 'proportional'`, runtime validation, and surveying types).
  - Exported `adjustNetwork`, `adjustTraverse`, and all surveying types from `src/index.ts`.
  - Added `tests/surveying.test.ts` (19 tests covering symmetric square traverse, `0° / 360°` wrapping, `lockBearings: true`, single-leg `0` locking, `distanceScaling`, `dms()` integration, 1 & 2 cross-tie blocks under `l2` and `l1` blunder isolation, all-fixed Network, validation error matrix, plain-JS `dist/index.js` import, and zero Node-only imports check).

## Steps to verify
1. Run `export PATH="/home/spark/.local/node22/bin:$PATH" && npm run typecheck && npm run build && npx vitest run --no-color` — verify zero TypeScript errors and all 5 test files (64 tests) pass.
2. Spot-check happy paths in `tests/surveying.test.ts`:
   - 4-leg square traverse distributes misclosure symmetrically (North/South distance residuals equal and opposite; East/West bearing residuals equal and opposite).
   - `359.9°` and `0.1°` bearings wrap smoothly across `0° / 360°` without `±360°` jumps.
   - `lockBearings: true` holds all bearings exact; `bearingTolerance: 0, distanceTolerance: 0` holds a single leg exact.
   - `distanceScaling: 'proportional'` flexes a 200 m leg more than a 100 m leg, while `'absolute'` splits equally.
   - 4-sided block with 2 cross-ties under `l1` isolates a `0.50 m` diagonal blunder far better than `l2`.
3. Verify plain-JS import against compiled `dist/index.js` and confirm `src/surveying.ts` has zero Node-only imports.

## Code improvement opportunities
- Consider increasing the default `maxIterations` for `'l1'` / Huber IRLS runs in `src/core/solver.ts` (or allocating an outer IRLS budget separate from inner LM steps) so multi-loop networks with gross blunders converge cleanly without callers needing to pass `maxIterations: 250`.
- For single-leg/multi-leg bearing+distance traverses where both `bearingTolerance` and `distanceTolerance` are equal numeric values, document in the README that `0.01°` over a `100 m` leg equals `~0.0175 m` lateral swing so surveyors aren't surprised when bearings flex more than distances on long legs.
- (Low, from `/verify-simon`) Validate `options !== null` explicitly in `adjustNetwork` / `adjustTraverse` so passing `null` from plain JS throws an everyday-English error instead of a generic `TypeError`.
- (Low, from `/verify-simon`) Keep documented that locked measurements (`tolerance: 0`) do not contribute to reported `cost` on either the main solver path or the all-fixed fast path.

## Verification brake
- [x] Fresh `/verify-simon` subagent audit on `8e0eefb..2d058f8`:
  - Pass 1 (`c_3da11353af1539f7`): `FAIL` on 1 blocking bug (all-fixed fast path bypassed `options.loss` validation and returned L2 cost for Huber). Fixed in `2d058f8` by reusing `normalizeOptions()` and `computeReportedCost()` from `src/core/solver.ts` + adding Huber/invalid-loss tests.
  - Pass 2 (`c_7ac59907cd99195b`): **PASS** (`npm run typecheck`, `npm run build`, `npx vitest run --no-color` — 5/5 files, 64/64 tests, zero blocking findings, zero Node-only imports).

## Completion checklist (do not skip)
- [x] All acceptance criteria verified individually
- [x] Ticket `## Changes made` and `## Steps to verify` populated
- [x] Fresh `/verify-simon` `PASS` recorded in `## Verification brake`
- [x] `Status:` updated to `ready-for-review` (since `Review: batch`)
