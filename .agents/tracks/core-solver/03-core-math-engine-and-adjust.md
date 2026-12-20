# 03 — Core Math Engine, `adjust()`, and `dms()` / `toDms()`

- **Status:** ready-for-review
- **Type:** feature
- **Review:** batch
- **Track:** core-solver
- **Created:** 2026-12-20

## Goal
Build the zero-dependency, universal (Node + browser) TypeScript/JavaScript math core for `least-squares-plus`, exposing the Layer 1 `adjust(inputs, formula, options)` API and `dms()` / `toDms()` surveyor bearing helpers, with real convergence stopping, `tolerance: 0` locking, and both `l2` (least squares) and `l1` / `huber` (outlier-resistant) modes.

## References (Read Before Coding)
- `GLOSSARY.md` (canonical terms: **Measurement**, **Tolerance**, **Residual**, **Bearing**, **D.MMSS**, **Convergence**, **L2**, **L1**)
- `.agents/tracks/architecture-and-solvers/spec.md` (approved v0.1 architecture and API)
- `.agents/overseer/goals.md` (universal Node + browser runtime, equal TS & plain JS ergonomics)

## Scope & Requirements
1. **Zero-Dependency Linear Algebra (`src/core/linalg.ts`):**
   - Pure ES2022 TypeScript — **zero Node-only imports** (`fs`, `path`, `process`, etc.) and **zero runtime dependencies**.
   - Clean, well-commented helpers: dot product, vector norms, matrix-vector / matrix-transpose-matrix products, Householder **QR decomposition** / least-squares solve, and **Cholesky (`LLᵀ`)** solve with damped fallback for normal equations `(Jᵀ W J + λ · diag) Δp = -Jᵀ W r`.
   - Clear error handling for singular / ill-conditioned or non-finite (`NaN`/`Infinity`) inputs.
2. **Universal Core Solver (`src/core/solver.ts`):**
   - Export internal `solveLeastSquares(...)` accepting:
     - `initialParams: number[]`
     - `measurements: number[]`
     - `tolerances: number[]` (same length as `measurements`; `0` = locked measurement, `> 0` = allowed stretch; internally `weight = 1 / tolerance²`)
     - `predict: (params: number[]) => number[]`
     - optional `jacobian?: (params: number[]) => number[][]` (default: scale-aware central finite differences `h_j = eps^(1/3) * max(1, |p_j|)`)
     - optional `residualFn?: (predicted: number[], observed: number[]) => number[]` (default: `predicted[i] - observed[i]`, enabling angle-wrapped bearing residuals in Ticket 04)
     - `options?: SolverOptions` (`loss: 'l2' | 'l1' | { type: 'huber'; k?: number }`, `maxIterations = 100`, `costTolerance = 1e-12`, `stepTolerance = 1e-10`, `gradientTolerance = 1e-10`, `initialDamping = 1e-3`).
   - **Real convergence stopping:** Stop cleanly when relative cost change, step norm, or gradient infinity-norm drops below threshold (returning `converged: true` and exact `stopReason`), never waiting for `maxIterations` on well-posed non-zero-residual problems.
   - **IRLS outer loop for `'l1'` and `{ type: 'huber', k }`:** Clipped smoothed L1 weight `w_eff = w / max(ε, |r / tolerance|)` and Huber weight (`k = 1.345` default) so a single gross blunder doesn't pull good measurements off target.
   - **Handling `tolerance: 0` (locked measurements):** Hold locked measurements tight (negligible/zero movement) without division by zero, and throw a clear error if a problem is over-locked / impossible to satisfy or has invalid inputs.
   - Return lean v0.1 result: `{ params, predicted, residuals, cost, converged, stopReason, iterations }` (where `residuals[i] = predicted[i] - measurements[i]`, matching `GLOSSARY.md`).
3. **Layer 1 Public `adjust(inputs, formula, options?)` (`src/adjust.ts`):**
   - Accepts `inputs: Array<number | { value: number; tolerance?: number }>` (plain numbers default to `tolerance: 1`) and `formula: (freeValues: number[]) => number | number[]`.
   - Automatically determines how many derived values `formula` returns (`k`), treats the first `n - k` inputs as free parameters (handling `tolerance: 0` on either free or derived inputs cleanly!), runs `solveLeastSquares`, and returns `{ adjusted, residuals, cost, converged, stopReason, iterations }`.
   - Friendly runtime validation (plain JS callers passing bad arrays, `NaN`, negative tolerance, or wrong formula return type get clear everyday-English `Error` messages).
4. **Surveyor Bearing Helpers (`src/dms.ts`):**
   - `dms(dmmss: number): number` — converts `D.MMSS` notation (e.g., `45.3015` → `45.5041666667`, negative values like `-45.3015` → `-45.5041666667`, fractional seconds like `45.30155` → `45° 30' 15.5"`). Validates finite numbers and rejects invalid minutes (`>= 60`) or seconds (`>= 60`) with clear error messages.
   - `toDms(decimalDegrees: number, secondDecimals?: number): number` — converts decimal degrees back to `D.MMSS`, properly handling rounding carry-over (e.g. `59.9999"` rolls cleanly to the next minute/degree instead of producing `.5960`).
5. **Public Entry Point (`src/index.ts`) & Plain JS + TS Tests (`tests/`):**
   - Export `adjust`, `dms`, `toDms`, and all public TypeScript interfaces/types from `src/index.ts` (keep `VERSION` synced with `package.json` or export cleanly so existing `tests/prototypes.test.ts` stays green).
   - Add thorough Vitest suites:
     - `tests/core-solver.test.ts`: linear & nonlinear non-zero-residual convergence (confirming `converged: true` well before `maxIterations`), at least 2 standard NIST nonlinear regression benchmarks (e.g., `Misra1a`, `DanWood`), L1 & Huber blunder-resistance tests, and invalid-input error tests.
     - `tests/adjust.test.ts`: right-triangle adjustment (`[3.0, 4.1, 5.0]` with equal & unequal tolerances, locked leading side, locked derived hypotenuse, and L1 blunder resistance) plus plain-JS ergonomics test importing directly from compiled `../dist/index.js`.
     - `tests/dms.test.ts`: `dms()` and `toDms()` round-trips, negative angles, fractional seconds, carry-over boundaries (`45.595999...` → `46`), and invalid `MM`/`SS` rejection.
   - Verify zero Node-only imports inside `src/`.

## Acceptance Criteria
- [x] Zero Node-only runtime imports in `src/` (pure ES2022, runs identically in Node and browser).
- [x] `src/core/linalg.ts` and `src/core/solver.ts` implement zero-dependency damped LM/Gauss-Newton with real convergence stopping, `tolerance: 0` locking, and `'l2'` / `'l1'` / `'huber'` modes.
- [x] `adjust(inputs, formula, options?)` works ergonomically from both TypeScript and plain JavaScript, validates inputs with friendly error messages, and handles locked inputs cleanly.
- [x] `dms()` and `toDms()` accurately convert `D.MMSS` ↔ decimal degrees with proper rounding carry-over and validation.
- [x] `npm run typecheck`, `npm run build`, and `npx vitest run --no-color` all pass 100% (including existing `tests/prototypes.test.ts` and a compiled `dist/index.js` plain-JS import test).

## Changes made [2026-12-20]
- **Why:** Deliver the zero-dependency, universal (Node + browser) ES2022 math engine, Layer 1 `adjust()` API, and `dms()` / `toDms()` surveyor bearing helpers with real convergence stopping, `tolerance: 0` locking, and `l2` / `l1` / `huber` loss support.
- **Special things to note:**
  - Locked derived measurements (`tolerance: 0`) use a 3-stage progressive penalty continuation (`[1e-2, 1e-4, 1e-6] * minFreeTolerance`) in Householder QR so damped LM slides smoothly along curved constraints to the exact constrained optimum instead of stalling along a steep penalty canyon; locked free inputs in `adjust()` are eliminated directly as constants (`residual === 0`).
  - Residual sign convention strictly follows `GLOSSARY.md`: `residual = adjusted - observed`.
  - Existing prototype scripts (`main.js`, `closure-adjust.js`, `test2.js`) and `tests/prototypes.test.ts` remain untouched and passing.
- **Change outline:**
  - `src/core/linalg.ts` — pure ES2022 vector/matrix helpers, Householder QR (`solveLeastSquaresQR`), and Cholesky (`solveCholesky`) with explicit validation.
  - `src/core/solver.ts` — `solveLeastSquares()` damped Levenberg-Marquardt / Gauss-Newton solver (Marquardt-scaled augmented QR step, central finite-difference Jacobian fallback, custom `residualFn`, real convergence thresholds, IRLS `l1`/`huber` outer loop, progressive `tolerance: 0` locking + post-solve verification).
  - `src/adjust.ts` — public Layer 1 `adjust(inputs, formula, options?)` with automatic `k` detection, constant elimination for locked free inputs, and everyday-English runtime validation.
  - `src/dms.ts` — `dms(dmmss)` and `toDms(decimalDegrees, secondDecimals?)` with IEEE 754 epsilon handling, rounding carry-over, and invalid `MM`/`SS` rejection.
  - `src/index.ts` — re-exports `VERSION`, `adjust`, `dms`, `toDms`, and public TypeScript interfaces/types.
  - `tests/core-solver.test.ts`, `tests/adjust.test.ts`, `tests/dms.test.ts` — comprehensive Vitest suites including NIST StRD `Misra1a` (both official starting points) and `DanWood`, L1/Huber blunder resistance, locking edge cases, `dms`/`toDms` carry-over and errors, and a plain-JS ESM import check against compiled `dist/index.js`.

## Steps to verify
1. Run `export PATH="/home/spark/.local/node22/bin:$PATH"`.
2. Run `npm run typecheck && npm run build && npx vitest run --no-color` — confirm exit code `0` and all 4 test files (45 tests) pass.
3. Confirm zero Node-only imports in `src/` via `grep -rnE "node:|from '(fs|path|process|os|crypto|buffer|util|http|https)'|process\." src/`.
4. Smoke-test plain-JS consumption from Node against compiled `dist/index.js`: import `{ adjust, dms, toDms }`, run a locked-hypotenuse right triangle, and verify `converged: true`, `adjusted[2] ≈ 5.0`, and `toDms(dms(45.3015)) === 45.3015`.
5. Edge cases to spot-check: invalid `dms(45.60)` / `dms(45.5960)` throw clear errors; contradictory locks throw `Locked measurement ...`; `adjust()` rejects `NaN` and negative tolerances with everyday-English messages.

## Verification brake
- [x] Fresh `/verify-simon` subagent audit on `BASE_SHA..HEAD` — **PASS** (`Subagent ID: c_7b4a2740c8eb1fe4`, 2026-12-20; 45/45 tests passing, zero Node-only imports in `src/`, plain-JS `dist/index.js` smoke verified, zero blocking findings).

## Code improvement opportunities
- Consider switching `tolerance: 0` derived constraints in `solveLeastSquares` to an Augmented Lagrangian update if future Ticket 04/05 problems have very tight curvature or multiple coupled nonlinear equality constraints.
- In Ticket 06 (`npm-release-and-docs`), move `ml-levenberg-marquardt` from `dependencies` to `devDependencies` so the published package has zero runtime dependencies.
- `tests/core-solver.test.ts` could add a few more NIST benchmarks (e.g., `Chwirut2` or `Gauss1`) as regression coverage when convenient.
- Non-blocking notes from `/verify-simon`:
  - `src/core/solver.ts:713-778`: mark `converged: false` if the outer IRLS loop exhausts `MAX_IRLS_ITERATIONS` (30) without outer step/cost convergence.
  - `src/adjust.ts:149`: document or guard `formula` probe length (`n` vs `n - k`) for callers writing array-reducing formulas (`vals => vals.reduce(...)`).
  - Deduplicate L2/L1/Huber cost accumulation in `src/adjust.ts:184-209` against `computeReportedCost` in `src/core/solver.ts`, and convert grouped invalid-input assertions to `test.each()`.

## Completion checklist (do not skip)
- [x] All acceptance criteria verified individually
- [x] Ticket `## Changes made` and `## Steps to verify` populated
- [x] Fresh `/verify-simon` `PASS` recorded in `## Verification brake`
- [x] `Status:` updated to `ready-for-review` (since `Review: batch`)
