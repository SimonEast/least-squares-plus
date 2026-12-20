# 05 — Triangles, Polygon Best-Fit (`fitPolygon`), and Curve Fitting

- **Status:** ready
- **Type:** feature
- **Review:** batch
- **Track:** triangles-and-best-fit
- **Blocked by:** 3
- **Created:** 2026-12-20

## Goal
Implement the remaining v0.1 Layer 2 helpers on top of Ticket 03's core solver: `adjustRightTriangle`, `fitPolygon` (rigid shift + rotate best-fit for matching measured fencelines/points to title dimensions), and general best-fit helpers (`fitLinear`, `fitPolynomial`, `fitNonlinear`), running identically in Node and browsers for both TypeScript and plain JavaScript users.

## References (Read Before Coding)
- `GLOSSARY.md` (canonical terms: **Measurement**, **Tolerance**, **Residual**, **L2**, **L1**, **Convergence**)
- `.agents/tracks/architecture-and-solvers/spec.md` (Section 4)
- `.agents/overseer/goals.md`
- `src/core/solver.ts` and `src/adjust.ts`

## Scope & Requirements
1. **Right-Angle Triangle Helper (`src/triangles.ts`):**
   - `adjustRightTriangle({ a, b, c }, options?)` where each side accepts `number | { value: number; tolerance?: number }` (`tolerance: 0` locks that side).
   - Enforces `a² + b² = c²` cleanly using Ticket 03's `adjust()`, supporting `'l2'`, `'l1'`, and `{ type: 'huber', k }`.
   - Returns `{ values: { a, b, c }, residuals: { a, b, c }, cost, converged, stopReason, iterations }`.
   - Validates positive side lengths and clear runtime errors for plain JS callers.
2. **Rigid Shift + Rotate Polygon / Fenceline Best-Fit (`src/fit-polygon.ts`):**
   - `fitPolygon({ measured, target }, options?)` where:
     - `measured`: `Array<{ east: number; north: number; tolerance?: number }>` (at least 2 points; 3+ typical for street fencelines/corners).
     - `target`: `Array<{ east: number; north: number }>` (matching length, representing title corners/reference points).
   - Solves for the best rigid 2D transformation — **`shiftEast`**, **`shiftNorth`**, and **`rotationDeg`** (clockwise or counter-clockwise documented clearly; align with surveying clockwise-from-North convention and document it explicitly in JSDoc!) — that moves and rotates `measured` onto `target` without stretching lengths.
   - Smart initial guess: initialize with exact closed-form 2D Kabsch / Procrustes centroid + rotation angle so the solver starts right near the global optimum even for large rotations (e.g., 90° or 180°), then refine with `solveLeastSquares` so per-point `tolerance` and `'l1'` / `'huber'` outlier resistance work seamlessly!
   - Returns `{ shiftEast, shiftNorth, rotationDeg, fittedPoints, residuals, cost, converged, stopReason, iterations }` where each residual is `{ east, north, distance }`.
3. **General Best-Fit Lines & Curves (`src/fit-curves.ts`):**
   - `fitLinear({ x, y }, options?)`: returns `{ slope, intercept, predict(x), fitted, residuals, rSquared, cost, converged, stopReason, iterations }`. Supports `tolerances?` and `loss: 'l2' | 'l1' | { type: 'huber', k? }`. Also export `fitLinearL1(data, options?)` convenience alias.
   - `fitPolynomial({ x, y }, { degree, tolerances?, loss?, ... })`: returns `{ coefficients, predict(x), fitted, residuals, rSquared, cost, converged, stopReason, iterations }` (coefficients `[c0, c1, ..., c_degree]` for `c0 + c1*x + ...`).
   - `fitNonlinear({ x, y, model, initialParams, jacobian?, tolerances?, loss?, ... })`: returns `{ params, predict(x), fitted, residuals, cost, converged, stopReason, iterations }`.
4. **Exports & Tests (`src/index.ts`, `tests/`):**
   - Export all helpers and types cleanly from `src/index.ts`.
   - Add Vitest suites:
     - `tests/triangles.test.ts`: right triangle with equal tolerances, unequal tolerances, locked hypotenuse (`tolerance: 0`), locked leg, L1 mode, and invalid inputs.
     - `tests/fit-polygon.test.ts`: exact recovery of known shift + rotation (including 90° and 180° rotations), noisy street fenceline fit, and L1 blunder resistance where 1 badly-measured fence corner does not pull the rigid fit off the other 3–4 good corners.
     - `tests/fit-curves.test.ts`: linear, weighted linear, L1 linear with a gross outlier (`y = [2, 4, 6, 8, 100]` tracks `y = 2x`), quadratic polynomial, and nonlinear exponential fit, plus a plain-JS import test against compiled `dist/index.js`.
   - Verify zero Node-only imports in `src/`.

## Acceptance Criteria
- [ ] `adjustRightTriangle`, `fitPolygon`, `fitLinear`, `fitLinearL1`, `fitPolynomial`, and `fitNonlinear` implemented in pure ES2022 TypeScript (zero Node imports, zero runtime deps).
- [ ] `fitPolygon` recovers exact rigid shift + rotation (including large rotations) and resists single-point blunders in `'l1'` mode.
- [ ] Clear everyday-English runtime validation errors for plain JS and TS callers.
- [ ] `npm run typecheck`, `npm run build`, and `npx vitest run --no-color` all pass 100%.

## Verification brake
- [ ] Fresh `/verify-simon` subagent audit on `BASE_SHA..HEAD`.

## Completion checklist (do not skip)
- [ ] All acceptance criteria verified individually
- [ ] Ticket `## Changes made` and `## Steps to verify` populated
- [ ] Fresh `/verify-simon` `PASS` recorded in `## Verification brake`
- [ ] `Status:` updated to `ready-for-review` (since `Review: batch`)
