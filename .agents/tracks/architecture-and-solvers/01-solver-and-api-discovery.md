# 01 — Solver Evaluation & Public API Discovery

- **Status:** ready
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
- [ ] Written research & architecture proposal saved to `.agents/tracks/architecture-and-solvers/spec.md` (linked from this ticket).
- [ ] Includes an **Executive Summary + Action Steps** section at the top in clear, everyday language.
- [ ] Compares solver options with concrete trade-offs (convergence on non-zero residuals, symmetry for traverse closure, bundle size, TypeScript ergonomics, maintenance burden).
- [ ] Proposes concrete TypeScript API signatures and usage examples for all 4 domains (surveying traverse/network, triangles/trig, best fit, L1).
- [ ] Recommends a clear next-ticket sequence for implementation.

## Verification brake
- [ ] Fresh `/verify-simon` subagent review of `spec.md` against acceptance criteria.

## Completion checklist (do not skip)
- [ ] `.agents/tracks/architecture-and-solvers/spec.md` written with Executive Summary + Action Steps
- [ ] Ticket `## Changes made` and `## Steps to verify` updated
- [ ] Fresh `/verify-simon` `PASS` recorded in `## Verification brake`
- [ ] `Status:` updated to `ready-for-review` (since `Review: gate`)
