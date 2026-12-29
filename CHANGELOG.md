# Changelog

All notable changes to **Least Squares Plus** (`least-squares-plus`) will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0/).

## [Unreleased]

## [1.1.1] - 2026-12-29

### Changed
- Reordered `README.md` to match the website homepage, leading with line and curve fitting (`fitLinear`, `fitLinearL1`, `fitPolynomial`, `fitNonlinear`) before surveying traverses, networks, `dms()`/`toDms()`, rigid fenceline/polygon fitting, right-angle triangles, and `adjust()`.
- Updated the opening quick-peek snippet, import order, and jsDelivr HTML CDN example in `README.md` to lead with `fitLinear()` / `fitLinearL1()`, and polished copy and framing per `docs-craft-simon`.
- Bumped package version and `VERSION` export from `1.1.0` to `1.1.1`.

## [1.1.0] - 2026-12-28

### Added
- **Core statistical primitives (`src/core/stats.ts`)**: Zero-dependency Lanczos `logGamma`, regularized incomplete gamma (`P`/`Q`), chi-square `pValue` and critical bounds, two-tailed global chi-square variance-factor test, analytic 2D eigendecomposition error ellipses, and per-observation leverage, local redundancy number, and Baarda data-snooping `wTest`.
- **Additive `result.stats`, `redundancyNumbers`, and `wTests` across every solver and helper**: Added `stats` (`degreesOfFreedom`, `covarianceScale`, `varianceFactor`, `sigma0`, `chiSquare`, `covariance`, `standardErrors`), `redundancyNumbers`, and `wTests` to `adjust()`, `adjustRightTriangle()`, `adjustTraverse()`, `adjustNetwork()`, `fitPolygon()`, `fitLinear()`, `fitPolynomial()`, and `fitNonlinear()` under `'l2'` loss (with clean omission under `'l1'`/`'huber'` or when `df <= 0` for `'a-posteriori'`).
- **2D surveying error ellipses & per-leg blunder checks**: Added `errorEllipses` (`semiMajor`, `semiMinor`, `orientationDeg` clockwise from North, `confidence`) to `adjustNetwork()` (keyed by free Station name, omitting Fixed Points) and `adjustTraverse()` (array aligned to `points`, `null` at Fixed Points), plus `bearingRedundancyNumber`, `bearingWTest`, `distanceRedundancyNumber`, and `distanceWTest` on each leg.
- **New `SolverOptions` fields & exported TypeScript types**: Added `covarianceScale` (`'a-priori'` default, `'a-posteriori'` optional) and `confidence` (`0.95` default), and exported `AdjustmentStats`, `ChiSquareTestResult`, `CovarianceScale`, `ErrorEllipse2D`, `RightTriangleNullableValues`, `LinearFitStandardErrors`, `FitPolygonStandardErrors`, and `FitPolygonPointStat`.
- **Playground error ellipses & fit summary (`docs/playground/`)**: Rendered optional magnified 95% error ellipses (purple `#7c3aed`, with truthful `95% ellipses ×N` badge and toggle) plus `σ₀` and `χ²` pass/fail metric cards on the Traverse and Network calculators.

### Changed
- Bumped package version and `VERSION` export from `1.0.0` to `1.1.0`.
- Updated `README.md`, `docs/api.md`, `docs/learn-core.md`, `docs/learn-surveying.md`, and `docs/math-robust-diagnostics.md` with verified Node 22 outputs and removed obsolete "not yet included" uncertainty notes.

## [1.0.0] - 2026-12-22

### Added
- **Standardized residuals across every solver and helper**: Added signed `standardizedResiduals` / `standardizedResidual` (`residual / tolerance`, or `0` for locked measurements) to `adjust()`, `adjustRightTriangle()`, `adjustTraverse()`, `adjustNetwork()`, `fitPolygon()`, `fitLinear()`, `fitLinearL1()`, `fitPolynomial()`, and `fitNonlinear()` so blunder checks work consistently across units.
- **Independent NumPy & SciPy cross-verification**: Added a 17-case automated cross-library check (`scripts/cross-verify-scipy.py` and `tests/cross-library-verification.test.ts`) verifying all 7 solver domains against NumPy 2.1.3 and SciPy 1.15.2.
- **VitePress documentation & interactive calculator site (`docs/`)**:
  - Replaced the static two-page site with a full VitePress site featuring Quick Starts, 6 progressive Learn chapters, Excel/Case-Study/Surveying guides, interactive `<DocsVisual />` diagrams, local search, bold headings, custom favicon, and dark mode (`appearance: true`).
  - Accessible Tab/Esc paste handling, live **Show code** snippet previews matching the active calculator state, and clean-room UX improvements including the top-nav **Learn** dropdown (**Start & Guides** + **Concepts**) and task-first homepage hero lead copy.

### Changed
- Promoted package and `VERSION` export from `0.1.0` to `1.0.0`, aligning jsDelivr CDN examples to `@1/+esm` and updating `docs/start-code.md` with verbatim Node 22 output including `standardizedResiduals`.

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

[Unreleased]: https://github.com/SimonEast/least-squares-plus/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/SimonEast/least-squares-plus/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/SimonEast/least-squares-plus/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/SimonEast/least-squares-plus/compare/v0.1.0...v1.0.0
[0.1.0]: https://github.com/SimonEast/least-squares-plus/releases/tag/v0.1.0
