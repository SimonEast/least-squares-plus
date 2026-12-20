# 20 — Reusable Interactive & Static SVG Visuals in Learn Pages

- **Status:** ready
- **Type:** feature
- **Review:** auto
- **Track:** docs-site
- **Blocked by:** 19
- **Created:** 2026-12-21

## Goal
Bring the four most visual Learn chapters to life by reusing our existing zero-dependency SVG plot engine (`docs/playground/svg-plots.js`) and browser bundle (`docs/lib/index.js`) — giving readers clear visual diagrams and two hands-on interactive sliders where a picture teaches faster than a wall of numbers.

## What to Build
1. **Shared Lightweight Docs Visuals Module (`docs/playground/docs-visuals.js`):**
   - Pure browser ES module, zero external deps, zero `innerHTML`/`eval`/`new Function`/Node imports (uses `document.createElement` + `textContent` + `mountSvg` from `./svg-plots.js`).
   - Gracefully progressive: each figure container (`<div class="docs-figure" data-visual="...">`) renders cleanly when mounted, and can be tested in `happy-dom` + verified as strict XML 1.0!
2. **Four High-Impact Visuals:**
   - **`learn-loss.html` — Interactive L2 vs L1 vs Huber Outlier Slider (`data-visual="loss-slider"`):**
     - A slider lets the reader drag one point's `y` value (e.g., from `9` to `25`) and watch **L2**, **Huber**, and **L1** lines update live on an SVG plot (using real `fitLinear` / `fitLinearL1` from `docs/lib/index.js`) with compact live slope numbers below.
   - **`learn-curves.html` — Interactive Polynomial Degree Slider (`data-visual="degree-slider"`):**
     - A slider from degree `1` to `6` lets the reader watch `fitPolynomial()` fit a noisy curve live on an SVG plot — seeing degree `2–3` track smoothly and degree `5–6` start wiggling wildly between points.
   - **`learn-surveying.html` — Traverse Misclosure Before vs After SVG (`data-visual="traverse-closure"`):**
     - Clean SVG plot comparing the raw unclosed traverse (dashed) vs the adjusted closed traverse (solid) using real `adjustTraverse()` output, highlighting the misclosure gap.
   - **`learn-shapes.html` — Rigid Fenceline Fit with Bumped Peg SVG (`data-visual="rigid-fenceline"`):**
     - Clean SVG plot comparing the measured pegs (with one bumped peg highlighted) against the fitted rigid shape using real `fitPolygon()` output, with a compact `L2` vs `L1` toggle so readers can see L1 lock onto the good pegs!
3. **Styling & Tests:**
   - Add clean `.docs-figure` / `.docs-figure-controls` CSS in `docs/styles.css`.
   - Add `tests/docs-visuals.test.ts` (`happy-dom` + strict XML 1.0 parsing): mount all 4 visuals, confirm valid `<svg>` with zero `<parsererror>`, confirm sliders/toggles re-render with updated SVG output.

## Global Constraints
- Reuse `docs/playground/svg-plots.js` and `docs/lib/index.js` — no external charting libraries.
- Zero `innerHTML`, `eval()`, `new Function()`, or Node imports in `docs/`.
- Every SVG must pass strict XML 1.0 parsing (`DOMParser` + zero `<parsererror>`).
- Keep `docs/`, `scripts/`, and `site-partials/` excluded from `npm pack --dry-run`.

## Acceptance Criteria
- [ ] `docs/playground/docs-visuals.js` mounts all 4 figures cleanly on `learn-loss.html`, `learn-curves.html`, `learn-surveying.html`, and `learn-shapes.html`.
- [ ] Interactive sliders/toggles (`loss-slider`, `degree-slider`, `rigid-fenceline`) update the live SVG plots using real `docs/lib/index.js` calculations.
- [ ] `tests/docs-visuals.test.ts` verifies all 4 figures render valid XML 1.0 SVGs and respond to slider/toggle changes in `happy-dom`.
- [ ] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run` all pass 100%.

## Completion checklist (do not skip)
- [ ] TDD failing tests first (`tests/docs-visuals.test.ts`)
- [ ] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [ ] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [ ] Set status per `Review:` tier (`auto` → `resolved`) & commit
