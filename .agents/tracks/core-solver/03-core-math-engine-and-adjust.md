# 03 — Core Math Engine, `adjust()`, and `dms()` / `toDms()`

- **Status:** ready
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
- [ ] Zero Node-only runtime imports in `src/` (pure ES2022, runs identically in Node and browser).
- [ ] `src/core/linalg.ts` and `src/core/solver.ts` implement zero-dependency damped LM/Gauss-Newton with real convergence stopping, `tolerance: 0` locking, and `'l2'` / `'l1'` / `'huber'` modes.
- [ ] `adjust(inputs, formula, options?)` works ergonomically from both TypeScript and plain JavaScript, validates inputs with friendly error messages, and handles locked inputs cleanly.
- [ ] `dms()` and `toDms()` accurately convert `D.MMSS` ↔ decimal degrees with proper rounding carry-over and validation.
- [ ] `npm run typecheck`, `npm run build`, and `npx vitest run --no-color` all pass 100% (including existing `tests/prototypes.test.ts` and a compiled `dist/index.js` plain-JS import test).

## Verification brake
- [ ] Fresh `/verify-simon` subagent audit on `BASE_SHA..HEAD`.

## Completion checklist (do not skip)
- [ ] All acceptance criteria verified individually
- [ ] Ticket `## Changes made` and `## Steps to verify` populated
- [ ] Fresh `/verify-simon` `PASS` recorded in `## Verification brake`
- [ ] `Status:` updated to `ready-for-review` (since `Review: batch`)
