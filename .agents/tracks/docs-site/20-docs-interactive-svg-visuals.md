# 20 — Reusable Interactive & Static SVG Visuals in Learn Pages

- **Status:** resolved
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
- [x] `docs/playground/docs-visuals.js` mounts all 4 figures cleanly on `learn-loss.html`, `learn-curves.html`, `learn-surveying.html`, and `learn-shapes.html`.
- [x] Interactive sliders/toggles (`loss-slider`, `degree-slider`, `rigid-fenceline`) update the live SVG plots using real `docs/lib/index.js` calculations.
- [x] `tests/docs-visuals.test.ts` verifies all 4 figures render valid XML 1.0 SVGs and respond to slider/toggle changes in `happy-dom`.
- [x] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run` all pass 100%.

## Completion checklist (do not skip)
- [x] TDD failing tests first (`tests/docs-visuals.test.ts`)
- [x] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [x] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [x] Set status per `Review:` tier (`auto` → `resolved`) & commit

## Changes made [2026-12-21]
**Why:** Embed four zero-dependency interactive/static SVG figures into the core Learn chapters so readers can see loss behavior, overfitting, traverse misclosure, and rigid polygon alignment visually rather than only in tables.

**Special things to note:**
- Zero `innerHTML`, `eval()`, `new Function()`, or Node imports in `docs/playground/docs-visuals.js`; all SVGs are mounted via `DOMParser(..., 'image/svg+xml')` and `document.importNode`.
- `traverse-closure` magnifies the `0.0901 m` misclosure gap `180×` visually (and labels this clearly in both the caption and live summary) because a sub-decimetre gap on a `100 m × 80 m` block would otherwise be under 1 px wide.
- `rigid-fenceline` uses a `2.0 m` bumped peg (labeled as exaggerated in the caption) so the L2 tilt vs L1 lock-on is unmistakably clear at a glance.
- `degree-slider` uses 7 noisy readings around `y = 1 + x²` so all degrees `1` through `6` are valid inputs to `fitPolynomial()`.

**Change outline:**
- `tests/docs-visuals.test.ts`: TDD `happy-dom` suite verifying strict XML 1.0 SVG parsing (zero `<parsererror>`, zero `NaN`/`Infinity`), slider/toggle interactivity for `loss-slider`, `degree-slider`, and `rigid-fenceline`, `traverse-closure` markers, HTML wiring on all 4 Learn pages, and security hygiene.
- `docs/playground/svg-plots.js`: Backwards-compatible support for optional `data.curves` (multi-curve overlay + inline legend) and `options.yDomain` in `renderScatterPlot()`, plus `station.outlier` marker highlighting in `renderPlanPlot()`.
- `docs/playground/docs-visuals.js`: New pure browser ES module mounting all 4 figures using `docs/lib/index.js` and `svg-plots.js`.
- `docs/styles.css`: Added `.docs-figure-wrap`, `.docs-figure`, `.docs-figure-controls`, `.docs-figure-btn`, `.docs-figure-summary`, `.docs-figure-metric`, `.docs-figure-swatch`, and `.docs-figure-error`.
- `docs/learn-loss.html`, `docs/learn-curves.html`, `docs/learn-surveying.html`, `docs/learn-shapes.html`: Embedded `<figure class="docs-figure-wrap">` containers and loaded `./playground/docs-visuals.js`.

## Steps to verify
1. Run `export PATH="/home/spark/.local/node22/bin:$PATH" && npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run`.
2. Serve `docs/` locally (`npm run serve` or `node scripts/serve-docs.mjs`) and inspect all four pages:
   - `learn-loss.html`: Drag the outlier slider from `9.0` to `25.0` and click `Reset (19.0)`. Confirm L2 tilts sharply while L1 stays anchored on the clean points and slope metrics update live.
   - `learn-curves.html`: Slide polynomial degree from `1` to `6`. Confirm degree `2` matches smoothly and degree `5–6` hits dots while wiggling between them.
   - `learn-surveying.html`: Confirm the dashed raw traverse, solid adjusted loop, and red misclosure gap vector display cleanly with the `180×` magnification note.
   - `learn-shapes.html`: Toggle `L2 (Least Squares)` vs `L1 (Least Absolute Error)`. Confirm L2 tilts the rectangle away from the dashed title plan while L1 locks P1, P2, and P4 onto it.
3. Check the browser console for zero errors and confirm `docs/`, `scripts/`, and `site-partials/` are absent from `npm pack --dry-run`.

## Code improvement opportunities
- Extract the shared `mountSvg()` helper (currently duplicated in `surveying-demos.js`, `shapes-curves-demos.js`, and `docs-visuals.js`) into `docs/playground/svg-plots.js` if touched again in a future cleanup ticket.
- Add optional `legendItems` customization to `renderPlanPlot()` so `rigid-fenceline` can show an in-SVG dashed/solid legend matching the other plan plots.

## Verification brake
- **2026-12-21 — PASS (Batched Tickets 19, 20 & 23)** (`Subagent ID: c_92488c345b025ae9`): Independent `/verify-simon` audit against `c3b0c14..HEAD` confirmed all Acceptance Criteria across Tickets 19, 20, and 23, zero `src/` edits, zero `innerHTML`/`eval`/Node imports in `docs/`, zero boilerplate/leaked placeholders, strict XML 1.0 SVG parsing + live slider interactivity, cleanly scoped `docs/api.html` CSS, `18/18` Vitest files / `296/296` tests passing, and `npm pack --dry-run` clean (30 files / `53.5 kB`).
