# Changelog

All notable changes to **Least Squares Plus** (`least-squares-plus`) will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0/).

## [Unreleased]

## [0.1.0] - 2026-12-20

### Added
- **Universal zero-dependency adjustment engine (`src/core/`)**: Pure ES2022 TypeScript/JavaScript solver running identically in Node.js and modern browsers with zero Node builtins and zero runtime dependencies (`sideEffects: false`, full `.d.ts` definitions).
  - Weighted damped Levenberg-Marquardt / Gauss-Newton solver with real convergence stopping (`cost-tolerance`, `step-tolerance`, `gradient-tolerance`) rather than relying on `maxIterations`.
  - Iteratively Reweighted Least Squares (IRLS) supporting **L2 (Least Squares)**, **L1 (Least Absolute Error)** for blunder isolation, and **Huber** robust loss.
- **Layer 1 general-purpose adjustment API (`adjust()`)**: Adjust arbitrary measurements with individual tolerances (`tolerance: 0` locks a value) against any custom residual formula.
- **Layer 2 domain helpers**:
  - **Surveying (`adjustTraverse()`, `adjustNetwork()`, `dms()`, `toDms()`)**: 2D planar Easting/Northing closed and open traverses, multi-loop networks with cross-ties, `D.MMSS` bearing conversion, `lockBearings`, and `absolute` vs `proportional` distance scaling.
  - **Triangles (`adjustRightTriangle()`)**: Right-angle triangle adjustment with per-side tolerances and locking.
  - **Shapes (`fitPolygon()`)**: Rigid 2D polygon / fenceline best-fit (translation + rotation) with L2, L1, and Huber support.
  - **Lines & Curves (`fitLinear()`, `fitLinearL1()`, `fitPolynomial()`, `fitNonlinear()`)**: Weighted linear, robust L1 linear, polynomial, and general nonlinear curve fitting.
- **Documentation & Interactive Showcase Website (`docs/`)**:
  - Friendly everyday-English `README.md` with JavaScript, TypeScript, and browser jsDelivr CDN examples.
  - Two-page GitHub Pages website (`docs/index.html` + `docs/api.html`) powered directly by the library in the browser (`docs/lib/`), featuring 6 live interactive calculators (**Right Triangle**, **Traverse**, **Network**, **Fenceline Fit**, **Line & Curve Fit**, **Formula Examples**) with Excel TSV paste/copy, live SVG diagrams, `D° MM’ SS”` bearing display, and `L2`/`L1`/`Huber` toggles.
  - Zero-dependency local preview server (`npm run serve`) and release runbook (`docs/RELEASE.md`).
- **Automated Test Suite**: 14 test files / 210 tests covering core math, surveying traverses and networks, triangles, polygons, curves, packaging, strict XML 1.0 SVG validation, and `happy-dom` browser DOM integration.

[Unreleased]: https://github.com/SimonEast/least-squares-plus/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/SimonEast/least-squares-plus/releases/tag/v0.1.0
