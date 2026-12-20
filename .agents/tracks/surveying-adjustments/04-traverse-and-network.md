# 04 — Surveying Adjustments (`adjustTraverse` & `adjustNetwork`)

- **Status:** ready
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
- [ ] `adjustTraverse` and `adjustNetwork` implemented in pure ES2022 TypeScript (zero Node imports, zero runtime deps).
- [ ] Symmetric closure verified on closed traverses, open traverses, and multi-loop networks with cross-ties.
- [ ] `tolerance: 0`, `lockBearings: true`, `distanceScaling: 'absolute' | 'proportional'`, `0°/360°` wrapping, and `'l1'`/`'l2'` modes all verified by tests.
- [ ] `npm run typecheck`, `npm run build`, and `npx vitest run --no-color` all pass 100%.

## Verification brake
- [ ] Fresh `/verify-simon` subagent audit on `BASE_SHA..HEAD`.

## Completion checklist (do not skip)
- [ ] All acceptance criteria verified individually
- [ ] Ticket `## Changes made` and `## Steps to verify` populated
- [ ] Fresh `/verify-simon` `PASS` recorded in `## Verification brake`
- [ ] `Status:` updated to `ready-for-review` (since `Review: batch`)
