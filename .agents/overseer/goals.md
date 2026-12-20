# Goals — least-squares-plus

> Bootstrapped 2026-12-20 (as of `least-squares-plus@d862275`).

## Core Purpose
Build a clean, ergonomic, well-tested TypeScript/JavaScript library for a range of least-squares and related mathematical adjustments—covering surveying networks (bearing + distance traverses/closures), triangles & trigonometry, best-fit curves/lines, and least absolute error (L1) adjustments—published to npm with a clear, friendly, accessible README and a one-pager showcase website.

## Strategic Goals
1. **Ergonomic, Multi-Domain Adjustment API:** Design a clear, approachable TS/JS API supporting surveying networks (bearing + distance with per-measurement tolerances/weights), triangle/trig adjustments, best-fit regression, and least absolute error (L1) solvers.
2. **Mathematically Sound & Well-Tested Solvers:** Evaluate and select (or implement) solvers that properly handle non-zero-residual surveying and statistical problems (addressing `ml-levenberg-marquardt`'s zero-residual stopping limitation), backed by a thorough Vitest suite with known analytical/textbook benchmarks.
3. **Production-Ready npm Package:** Ship clean ESM/CJS/TypeScript definitions, zero-bloat dependencies, and clear runtime validation/error messages ready for npm publication.
4. **Accessible Documentation & One-Pager Website:** Provide a friendly, jargon-light README with practical examples and a polished one-pager website (e.g., GitHub Pages) so both surveyors and JS/TS developers can understand and try the library in minutes.

## Explicit Non-Goals (For Now)
- Full desktop CAD / GIS suite or proprietary surveying file-format importers (unless explicitly scoped later).
- Premature micro-optimizations at the expense of code clarity, mathematical transparency, and readability.

## Key Constraints
- **Clarity over cleverness:** Per `AGENTS.md`, keep code descriptive, readable, and well-commented so the math and assumptions are easy to follow.
- **Git & Push Policy:** Push `Review: auto` and `Review: batch` verified tickets directly to `main`; push `Review: gate` tickets on `agent/<slug>` branches and merge to `main` only after explicit CEO `"Approved"`. Never force-push `main`.
- **Tracker:** Use `.agents/tracks/` (`<track-slug>/<NN>-<slug>.md`, `map.md`, `spec.md`; standalone tasks in `.agents/tracks/general/`).

## What Success Looks Like
- Published npm package with TypeScript types and high test coverage across surveying closures/networks, triangles/trig, best fit, and L1 adjustments.
- Clear, friendly README and live one-pager demo/docs website.
- Clean solver architecture with documented accuracy, stopping criteria, and trade-offs.
