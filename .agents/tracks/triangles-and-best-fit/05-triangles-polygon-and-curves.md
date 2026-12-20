# 05 — Triangles, Polygon Best-Fit (`fitPolygon`), and Curve Fitting

- **Status:** ready-for-review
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
- [x] `adjustRightTriangle`, `fitPolygon`, `fitLinear`, `fitLinearL1`, `fitPolynomial`, and `fitNonlinear` implemented in pure ES2022 TypeScript (zero Node imports, zero runtime deps).
- [x] `fitPolygon` recovers exact rigid shift + rotation (including large rotations) and resists single-point blunders in `'l1'` mode.
- [x] Clear everyday-English runtime validation errors for plain JS and TS callers.
- [x] `npm run typecheck`, `npm run build`, and `npx vitest run --no-color` all pass 100%.

## Verification brake
- [x] Fresh `/verify-simon` subagent audit on `BASE_SHA..HEAD` — **PASS** (`Subagent ID: c_41305dac4a00fe77`, 2026-12-20; 83/83 tests passing, zero Node-only imports in `src/`, exact 2D Procrustes & clockwise-from-North math verified, zero blocking findings).

## Completion checklist (do not skip)
- [x] All acceptance criteria verified individually
- [x] Ticket `## Changes made` and `## Steps to verify` populated
- [x] Fresh `/verify-simon` `PASS` recorded in `## Verification brake`
- [x] `Status:` updated to `ready-for-review` (since `Review: batch`)

## Changes made 2026-12-20
**Why:** Complete the remaining v0.1 Layer 2 helpers (`adjustRightTriangle`, `fitPolygon`, `fitLinear`, `fitLinearL1`, `fitPolynomial`, `fitNonlinear`) on top of Ticket 03's universal zero-dependency solver, with full TS/JS runtime validation and Vitest coverage.

**Special things to note:**
- **IRLS damping warm-start fix in `src/core/solver.ts`:** Found a real convergence bottleneck during `fitLinearL1` testing: resetting `initialDamping` to `1e-3` on every outer IRLS pass forced ~12 inner LM steps per outer weight update, burning the default `maxIterations: 100` budget before IRLS could reject a gross outlier (`y = [2, 4, 6, 8, 100]` stalled at `slope: 7.22`). Warm-starting IRLS subproblems with `Math.min(normalized.initialDamping, MIN_DAMPING)` dropped it to 67 total iterations (`converged: true`, `slope: 2.008`, `intercept: -0.016`).
- **`fitPolygon` rotation convention:** Follows surveying **clockwise from North** convention (`e' = e cos θ + n sin θ + shiftEast`, `n' = -e sin θ + n cos θ + shiftNorth`), normalized to `(-180, 180]`, with `residual = fitted - target`. Initialized via closed-form 2D Kabsch / Procrustes before refining with `solveLeastSquares` + exact analytic Jacobian.
- **Residual sign convention:** Strictly `adjusted - observed` (or `fitted - target` for `fitPolygon` and `fitted - y` for curve fits) matching `GLOSSARY.md`.

**Change outline:**
- `src/triangles.ts` — `adjustRightTriangle({ a, b, c }, options?)` with positive-side validation and `adjust()` delegation.
- `src/fit-polygon.ts` — `fitPolygon({ measured, target }, options?)` with closed-form 2D Procrustes initial guess and exact-Jacobian `solveLeastSquares` refinement supporting per-point `tolerance` and `'l2'`/`'l1'`/`huber`.
- `src/fit-curves.ts` — `fitLinear`, `fitLinearL1`, `fitPolynomial` (Horner evaluation + Vandermonde Jacobian), and `fitNonlinear` with shared `{ x, y }` / `tolerances` validation and safe `R²` handling for constant `y`.
- `src/core/solver.ts` — warm-started `initialDamping` inside the IRLS loop so L1/Huber subproblems converge within default iteration budgets.
- `src/index.ts` — exported all new helpers and types.
- `tests/triangles.test.ts`, `tests/fit-polygon.test.ts`, `tests/fit-curves.test.ts` — full unit tests plus plain-JS import check against compiled `dist/index.js`.

## Steps to verify
1. Run `export PATH="/home/spark/.local/node22/bin:$PATH" && npm run typecheck && npm run build && npx vitest run --no-color`. Expect 0 type errors, clean build, and 7/7 test files (83/83 tests) passing.
2. Verify zero Node-only imports in `src/`: confirm `rg "(from ['\"]node:|require\(['\"]node:|from ['\"](fs|path|os|crypto|buffer|process)['\"])" src/` returns no matches.
3. Happy-path spot checks via `node --input-type=module`:
   - `fitLinearL1({ x: [1, 2, 3, 4, 5], y: [2, 4, 6, 8, 100] })` converges with `slope ≈ 2.008`, `intercept ≈ -0.016`.
   - `fitPolygon` with a 90° or 180° clockwise rotation recovers the exact shift and rotation with `distance ≈ 0`.
   - `adjustRightTriangle({ a: { value: 3, tolerance: 0.1 }, b: { value: 4.1, tolerance: 0.1 }, c: { value: 5, tolerance: 0 } })` locks `c = 5` and satisfies `a² + b² = c²`.
4. Error/edge-case spot checks: negative/zero/NaN triangle sides, mismatched `fitPolygon` array lengths or `< 2` points, negative tolerances, `fitPolynomial` with `degree < 0` or too few points, and constant `y` in `fitLinear` (`rSquared === 1`, no `NaN`).

## Code improvement opportunities
- **Exact L1 solver for linear/polynomial models (v0.2):** Smoothed IRLS achieves `slope ≈ 2.008` on `y = [2, 4, 6, 8, 100]` because `L1_SMOOTHING_EPS` softens the kink; an exact Simplex/Barrodale-Roberts LP solver (already noted in spec v0.2 backlog) would hit `slope === 2.000` exactly in a handful of pivots.
- **L1 `maxIterations` default on curved problems:** `adjustRightTriangle` with `loss: 'l1'` took ~105 total iterations (just over the default 100). A future solver pass could either give IRLS its own outer iteration budget or adaptively relax inner tolerances on early IRLS rounds.
- **Optional `jacobian(x, params)` overload for `fitNonlinear`:** Currently `fitNonlinear` accepts `jacobian(params) => number[][]` matching `solveLeastSquares`. Adding a per-point `(x, params) => number[]` helper would make analytic derivatives even nicer for users writing custom curves.
- Minor verifier note: destructure `x, y` explicitly out of `solverOptions` in `fitNonlinear()` (`src/fit-curves.ts:381`).
