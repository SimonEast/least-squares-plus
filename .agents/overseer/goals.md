# Goals — least-squares-plus

> Bootstrapped 2026-12-20 (updated 2026-12-20 with Node+Browser, equal TS/JS ergonomics, and DynAdjust reference).

## Core Purpose
Build a clean, ergonomic, well-tested TypeScript/JavaScript library (`least-squares-plus`) for a range of least-squares and related mathematical adjustments—covering surveying networks (bearing + distance traverses/closures), triangles & trigonometry, rigid polygon/fenceline best-fit, best-fit curves/lines, and least absolute error (L1) adjustments—running identically in **both Node.js and browsers** and feeling equally comfortable for **both TypeScript and plain JavaScript** users, published to npm with a clear, friendly, accessible README and a one-pager showcase website.

## Strategic Goals
1. **Ergonomic, Multi-Domain Adjustment API (TS & Plain JS Equally):** Two-layer design — a core `adjust(inputs, formula, options)` plus friendly domain helpers (`adjustRightTriangle`, `adjustTraverse`, `adjustNetwork`, `fitPolygon`, `fitLinear`/`fitPolynomial`/`fitNonlinear`, `dms`/`toDms`), using plain objects/arrays and clear runtime validation so plain JS users enjoy the same smooth experience as TypeScript users.
2. **Mathematically Sound & Well-Tested Solvers:** Zero-dependency damped Levenberg-Marquardt / Gauss-Newton + IRLS (`l1`/`huber`) solver with real convergence stopping (no `maxIterations`-only bug), grounded in [GeoscienceAustralia/DynAdjust](https://github.com/GeoscienceAustralia/DynAdjust) 2D planar surveying conventions while keeping the package lightweight and approachable, backed by Vitest tests and textbook/NIST benchmarks.
3. **Universal Node + Browser npm Package:** Ship clean, zero-Node-builtin ESM + `.d.ts` definitions with zero runtime dependencies (once legacy prototypes are retired/decoupled) that run identically in Node.js and modern browsers.
4. **Accessible Documentation & One-Pager Website:** Provide a friendly, everyday-English README with practical examples in both JS and TS, plus a polished interactive one-pager website (GitHub Pages) powered directly by the library in the browser.

## Explicit Non-Goals (For Now)
- Replicating full 3D continental geodetic/phased network complexity of DynAdjust (geoid undulations, plate motion, SINEX/DynaML parsers, national-scale phased segmentation) unless explicitly scoped later.
- Full desktop CAD / GIS suite or proprietary surveying file-format importers.
- Premature micro-optimizations at the expense of code clarity, mathematical transparency, and readability.

## Key Constraints
- **Universal Runtime (Node + Browser):** Zero Node-only runtime APIs (`fs`, `path`, `process`, `Buffer`, etc.) in `src/`; pure ES2022 TS/JS.
- **Equal TS & Plain JS Comfort:** Plain objects/arrays, sensible defaults, and clear runtime input validation (never rely solely on TS compile-time types to catch bad inputs).
- **Canonical Vocabulary:** Follow root `GLOSSARY.md` strictly (`Measurement`, `Tolerance`, `Residual`, `Bearing`, `D.MMSS`, `Station`, `Fixed Point`, `Leg`, `Traverse`, `Misclosure`, `Network`).
- **Gold-Standard Math Reference:** Align surveying math/geometric conventions with `GeoscienceAustralia/DynAdjust` (2D planar Easting/Northing for v0.1; error ellipses & chi-square deferred to v0.2).
- **Clarity over cleverness:** Per `AGENTS.md`, keep code descriptive, readable, and well-commented so the math and assumptions are easy to follow.
- **Git & Push Policy:** Push `Review: auto` and `Review: batch` verified tickets directly to `main`; push `Review: gate` tickets on `agent/<slug>` branches and merge to `main` only after explicit CEO `"Approved"`. Never force-push `main`.

## What Success Looks Like
- Published `least-squares-plus` npm package running identically in Node and browsers, comfortable in both plain JS and TS, with high test coverage across traverses, networks, triangles, polygon best-fit, curves, and L1 adjustments.
- Clear, friendly README and live interactive one-pager demo/docs website.
