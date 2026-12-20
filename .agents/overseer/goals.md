# Goals — least-squares-plus

> Bootstrapped 2026-12-20 (updated 2026-12-20 with Node+Browser & DynAdjust constraints).

## Core Purpose
Build a clean, ergonomic, well-tested TypeScript/JavaScript library for a range of least-squares and related mathematical adjustments—covering surveying networks (bearing + distance traverses/closures), triangles & trigonometry, best-fit curves/lines, and least absolute error (L1) adjustments—running in **both Node.js and browsers**, published to npm with a clear, friendly, accessible README and a one-pager showcase website.

## Strategic Goals
1. **Ergonomic, Multi-Domain Adjustment API:** Design a clear, approachable TS/JS API supporting surveying networks (bearing + distance with per-measurement tolerances/weights), triangle/trig adjustments, best-fit regression, and least absolute error (L1) solvers.
2. **Mathematically Sound & Well-Tested Solvers:** Evaluate and select (or implement) solvers that properly handle non-zero-residual surveying and statistical problems (addressing `ml-levenberg-marquardt`'s zero-residual stopping limitation), grounded in [GeoscienceAustralia/DynAdjust](https://github.com/GeoscienceAustralia/DynAdjust) math/geometric conventions for surveying while keeping the package lightweight and approachable for simpler everyday adjustments, backed by a thorough Vitest suite with known analytical/textbook benchmarks.
3. **Universal Node + Browser npm Package:** Ship clean, zero-Node-builtin ESM/TypeScript definitions with zero-bloat dependencies and clear runtime validation/error messages that run identically in Node.js and modern browsers.
4. **Accessible Documentation & One-Pager Website:** Provide a friendly, jargon-light README with practical examples and a polished interactive one-pager website (e.g., GitHub Pages) powered directly by the library in the browser.

## Explicit Non-Goals (For Now)
- Replicating full 3D continental geodetic/phased network complexity of DynAdjust (geoid undulations, plate motion, SINEX/DynaML parsers, national-scale phased segmentation) unless explicitly scoped later.
- Full desktop CAD / GIS suite or proprietary surveying file-format importers.
- Premature micro-optimizations at the expense of code clarity, mathematical transparency, and readability.

## Key Constraints
- **Universal Runtime (Node + Browser):** Zero Node-only runtime APIs (`fs`, `path`, `process`, `Buffer`, etc.) in `src/`; pure ES2022 TS/JS.
- **Gold-Standard Math Reference:** Align surveying math/geometric conventions (bearings, parametric station-coordinate adjustment, variance factor, standardized residuals, positional uncertainty) with `GeoscienceAustralia/DynAdjust` where applicable, without inheriting its enterprise complexity.
- **Clarity over cleverness:** Per `AGENTS.md`, keep code descriptive, readable, and well-commented so the math and assumptions are easy to follow.
- **Git & Push Policy:** Push `Review: auto` and `Review: batch` verified tickets directly to `main`; push `Review: gate` tickets on `agent/<slug>` branches and merge to `main` only after explicit CEO `"Approved"`. Never force-push `main`.
- **Tracker:** Use `.agents/tracks/` (`<track-slug>/<NN>-<slug>.md`, `map.md`, `spec.md`; standalone tasks in `.agents/tracks/general/`).

## What Success Looks Like
- Published npm package running identically in Node and browsers, with TypeScript types and high test coverage across surveying closures/networks, triangles/trig, best fit, and L1 adjustments.
- Clear, friendly README and live interactive one-pager demo/docs website.
- Clean solver architecture with documented accuracy, stopping criteria, and trade-offs.
