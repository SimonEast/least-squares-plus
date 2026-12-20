# 01 — Solver Evaluation & Public API Discovery

- **Status:** ready-for-review
- **Type:** research
- **Review:** gate
- **Track:** architecture-and-solvers
- **Created:** 2026-12-20

## Goal
Research and recommend the mathematical solver architecture and ergonomic TypeScript/JavaScript public API for `least-squares-plus`, covering all four target adjustment domains:
1. **Surveying networks & traverses** (bearing + distance legs, closed traverses, open traverses between known control points, multi-loop networks, per-measurement tolerances/weights, fixed/held measurements).
2. **Triangles & trigonometry** (weighted side/angle adjustments, e.g., Pythagorean/general triangle closures).
3. **Best-fit curves & lines** (linear, polynomial, and general nonlinear weighted least squares).
4. **Least absolute error (L1) adjustments** (outlier-resistant / robust fitting & adjustment).

## Context & Known Constraints
- Existing prototypes (`main.js`, `closure-adjust.js`, `test2.js`, `docs/closure plan.md`) use `ml-levenberg-marquardt`, which has two known limitations:
  1. It targets zero-residual convergence, so surveying adjustments (which rarely reach zero residual) effectively stop only at `maxIterations`.
  2. In `closure-adjust.js`, deriving the final leg analytically enforces exact closure but makes the final leg asymmetric (absorbing extra adjustment under equal tolerances).
- Target deliverable is an npm-published TS/JS library with zero-bloat dependencies, clear/readable math (clarity > cleverness per `AGENTS.md`), friendly README, and a one-pager showcase website.

## Research Questions to Answer
1. **Core WLS / Nonlinear Least Squares Solver:** Should we implement a clean, zero-dependency (or minimal-dependency) weighted Gauss-Newton / Levenberg-Marquardt solver in TypeScript with proper convergence criteria (step norm, gradient norm, relative cost change, damped LM fallback, covariance/standard-error matrix output) instead of `ml-levenberg-marquardt`? Compare build-your-own vs. existing npm packages.
2. **Constrained Adjustments (Surveying Closures & Networks):** Compare **Parametric adjustment (solving for unknown station coordinates `E, N` directly from all bearing + distance observations symmetrically)** vs. **Condition equations / Lagrange multipliers** vs. **Derived-final-leg elimination**. Show how symmetric adjustment solves the final-leg asymmetry problem cleanly and scales from a 3-leg triangle to full multi-loop surveying networks.
3. **L1 (Least Absolute Error) Solver:** Compare IRLS (Iteratively Reweighted Least Squares — Huber / L1 with epsilon smoothing) vs. simplex / linear programming for linear L1 and nonlinear L1 adjustments, weighing accuracy, code simplicity, and bundle size.
4. **Ergonomic Public API Design:** Propose a cohesive, beginner-friendly TS/JS API with concrete code examples for all 4 domains, consistent input/output shapes (adjusted values, residuals, weights/sigmas, convergence diagnostics, optional standard errors), and clear TypeScript types.
5. **Roadmap / Track Breakdown:** Propose a clean sequence of implementation tickets to reach v0.1 / v1.0 on npm + one-pager site.

## Acceptance Criteria
- [x] Written research & architecture proposal saved to `.agents/tracks/architecture-and-solvers/spec.md` (linked from this ticket).
- [x] Includes an **Executive Summary + Action Steps** section at the top in clear, everyday language.
- [x] Compares solver options with concrete trade-offs (convergence on non-zero residuals, symmetry for traverse closure, bundle size, TypeScript ergonomics, maintenance burden).
- [x] Proposes concrete TypeScript API signatures and usage examples for all 4 domains (surveying traverse/network, triangles/trig, best fit, L1).
- [x] Recommends a clear next-ticket sequence for implementation.

## Changes made 2026-12-20
- **Why:** Establish a clear, zero-bloat solver architecture and ergonomic TypeScript/JavaScript API blueprint before building out the `least-squares-plus` npm library.
- **Special things to note:**
  - Discovered a concrete unit-mismatch bug in `closure-adjust.js` (`tolerancePower = 1` produces `1/σ` weights instead of the `1/σ²` documented in its own comment).
  - Clarified why `closure-adjust.js` feels asymmetric (initial misclosure on derived leg, unscaled forward finite differences, unit mismatch, and early stopping) in addition to its structural inability to scale to multi-loop networks.
  - Noted a residual sign mismatch between `main.js` (computes `adjusted - obs`, logs `"obs - adjusted"`) and `test2.js` (`obs - adjusted`).
  - Research-only ticket: no runtime code or `package.json` files were modified.
- **Change outline:**
  - Added `.agents/tracks/architecture-and-solvers/spec.md` with plain-language **Executive Summary + Action Steps**, prototype findings table, and detailed answers to all 5 research questions (core WLS/LM solver comparison, parametric vs. condition vs. derived-leg surveying adjustments, IRLS vs. Simplex L1 comparison, concrete TS API types/examples for all 4 domains, and Ticket 02–08 roadmap).
  - Updated this ticket's `Status:` to `claimed` and populated the living audit log.

## Steps to verify
1. Open `.agents/tracks/architecture-and-solvers/spec.md` and read the **Executive Summary + Action Steps** section to confirm it is clear and jargon-free.
2. Confirm all 5 research questions from this ticket are thoroughly answered with concrete trade-off tables:
   - Section 1: Core WLS / LM solver (build-your-own zero-dep TS vs. `ml-levenberg-marquardt`, `@mytskine/curve-fitting`, `numopt-js`).
   - Section 2: Surveying network adjustment (parametric station-coordinate vs. condition/Lagrange vs. derived-final-leg).
   - Section 3: L1 / robust solver (IRLS Huber/smoothed L1 vs. Simplex LP).
   - Section 4: Ergonomic TS API types and usage examples for all 4 domains (`adjustTraverse`/`adjustNetwork`, `adjustRightTriangle`/`adjustTriangle`, `fitLinear`/`fitPolynomial`/`fitNonlinear`, `loss: 'l1' | { type: 'huber' }`).
   - Section 5: Ticket 02–08 roadmap with dependencies and review tiers.
3. Spot-check the prototype findings against `closure-adjust.js` lines 55 & 74–81, `main.js` lines 72 & 76, `test2.js` line 70, and `package-lock.json` dependency tree.
4. Check `git status` and `git log -n 2` to confirm only Ticket 01 and `spec.md` were changed on branch `agent/01-solver-api-discovery`.

## Code improvement opportunities
- Fix or document the `tolerancePower = 1` vs `1/σ²` discrepancy in `closure-adjust.js` when Ticket 02 adds baseline regression tests (preserve current behavior first for baseline, then verify the new `adjustTraverse` against the true `1/σ²` optimum).
- Include standard NIST nonlinear regression benchmark datasets (e.g., `Misra1a`, `Chwirut2`, `DanWood`) in Ticket 03's Vitest suite to validate non-zero-residual LM convergence quantitatively.
- Post-v0.1 candidate: evaluate an optional exact Barrodale-Roberts Simplex solver for linear L1 if users request exact vertex solutions without ε-smoothing.
- Minor polish items from `/verify-simon` (to clean up on gate merge or in Tickets 03–05):
  - `spec.md:102`: `ml-levenberg-marquardt`'s default `gradientDifference` is `10e-2` (`0.1`, ~`0.175 m` on a 100 m leg), 10× larger than the `1e-2` cited.
  - `spec.md:29–34` vs `343–352`: align Action Steps ticket numbers (`04–07`, `08–09`) with the Section 5 Roadmap table (`03–08`).
  - `spec.md:44`: clarify `1 direct + 5 transitive = 6 total runtime packages`.
  - Tickets 03–05 watch-outs: align smoothed L1 weight formula (`1/√(r²+ε²)` vs clipped Huber `1/max(ε, |r|)`), clarify unweighted `J` in `(Jᵀ W J)⁻¹`, note rotational datum for distance-only networks, and define an explicit `TraverseResult` interface.

## Overseer note [2026-12-20]
- Strategic alignment check against `goals.md`: **Strong fit.** Replacing `ml-levenberg-marquardt` with a ~200–250-line zero-dependency damped LM/Gauss-Newton solver directly solves the non-zero-residual stopping flaw, eliminates 6 runtime dependencies, and gives us standard errors + IRLS L1 cleanly. Switching surveying closures to parametric station coordinates solves both the final-leg asymmetry and multi-loop network scaling without architectural lock-in. Ready for CEO `"Approved"` on the solver & API direction.

## Verification brake
- [x] Fresh `/verify-simon` subagent review of `spec.md` against acceptance criteria — **PASS** (`Subagent ID: c_fc62f23dfe9f81de`, 2026-12-20, zero blocking findings; minor polish items recorded above).

## Completion checklist (do not skip)
- [x] `.agents/tracks/architecture-and-solvers/spec.md` written with Executive Summary + Action Steps
- [x] Ticket `## Changes made` and `## Steps to verify` updated
- [x] Fresh `/verify-simon` `PASS` recorded in `## Verification brake`
- [x] `Status:` updated to `ready-for-review` (since `Review: gate`)
