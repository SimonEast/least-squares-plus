# 35 — Polish Existing 7 SVG Diagrams, Fix Legend Colors & Magnify Tiny Movements

- **Status:** resolved
- **Type:** docs
- **Review:** auto
- **Track:** docs-site
- **Created:** 2026-12-28
- **Source:** CEO approval (2026-12-28) — SVG diagram audit & visibility improvements

## Goal
Neaten up all 7 existing `<DocsVisual />` SVG diagrams in `docs/playground/docs-visuals.js` and `docs/playground/svg-plots.js` so every chart is visually consistent, legend colors are unmistakably distinct, labels never crowd each other, and tiny adjustment movements are genuinely visible on screen:
1. **Distinct Legend Palette (No Duplicate Reds!):**
   - Audit every `<DocsVisual />` legend and series color so no two series/markers on the same chart share red or near-identical hues. Specifically in `loss-slider`, separate `L2`, `Huber` (distinct dash + amber/purple), `L1` (forest green), and the outlier dot (bright red) with unmistakable contrast and distinct stroke patterns.
2. **Make Tiny Adjustment Movements Clearly Visible:**
   - On `traverse-closure` (`learn-surveying.md`) and `rigid-fenceline` (`learn-shapes.md`), tiny millimetre/centimetre shifts on a 100 m plan are hard to see at 1:1 scale. Add clearly labeled visual magnification — e.g., exaggerated displacement arrows (`Movements magnified ×N` badge/legend note) or a clean companion magnified residual bar / inset callout so switching `L2` vs `L1` or viewing misclosure visibly moves on screen.
3. **Polish All 7 Existing Visuals & Shared Card Styling:**
   - **Shared card style:** Align `createSvgRoot()` in `docs/playground/docs-visuals.js` with `svg-plots.js` (`border: 1px solid #d8dfda`, `border-radius: 10px`, matching font stack and muted `#526159` label color).
   - **`bell-curve-weights` (`math-bell-curve.md`):** Add compact shared legend (`Active tol`, `Ref 0.25 m`, `Sample r = +0.20 m`), add clear Y-axis captions (`density` vs `penalty`), and flip the right-panel callout text left (`text-anchor="end"`) when tight tolerances approach the right border.
   - **`taylor-zoom` (`math-linearization.md`):** Add a compact top legend (`y = x²`, tangent `y = 2x - 1`, `gap`), inset the orange gap bar slightly from the right border, and add faint crosshairs through `(1, 1)` plus minimal `x`/`y` axis labels.
   - **`rigid-fenceline` (`learn-shapes.md`):** Enable legend (`showLegend: true`) with title plan, fitted pegs, and bumped peg items; offset the `P3 offset` label clear of `P3 (bumped)`; add magnified movement arrows/bars so switching `L2` vs `L1` clearly shows the pegs shifting.
   - **`traverse-closure` (`learn-surveying.md`):** Add the `Misclosure` swatch to `renderPlanPlot`'s legend when `data.misclosure` is present; nudge the misclosure label below the midpoint into open space; add subtle direction arrows along legs (`A → B → C → D → A`) and clearly labeled magnified adjustment vectors.
   - **`loss-slider` (`learn-loss.md`):** Add a subtle hollow target ring at `(4, 9.0)` (true value) and distinct `Huber` dash so `Huber` and `L1` stay distinguishable even near `9.0`.
   - **`degree-slider` (`learn-curves.md`):** Add a faint dashed true parabola (`y = 1 + x²`) and a vertical dashed guide at `x = 0.5` with a small marker at `y = 1.25` so between-point wiggle stands out immediately.
   - **`zigzag-vs-matrix` (`math-matrices.md`):** Add `"equal-error contours"` label on an outer ellipse, an arrowhead on the `2D grid jump` vector, and number the first 2–3 zig-zag steps (`1`, `2`, `3`).
4. **Tests (`tests/docs-visuals.test.ts`):**
   - Keep pure DOM/SVG creation (`zero innerHTML/eval`), strict XML 1.0 parsing (`DOMParser`, zero `<parsererror>`), zero `NaN`/`Infinity`, and verify distinct legend colors + new annotations/magnification readouts in `tests/docs-visuals.test.ts`.

## Acceptance Criteria
- [x] Zero duplicate red/near-red legend colors on any `<DocsVisual />` diagram.
- [x] Tiny adjustment movements on `traverse-closure` and `rigid-fenceline` are visibly magnified/indicated with clear labels so toggling options produces an obvious visual change.
- [x] All 7 existing `<DocsVisual />` diagrams have clean legends, non-overlapping labels, and unified card borders/typography.
- [x] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color` all pass 100% with strict XML 1.0 valid SVGs.

## Completion checklist (do not skip)
- [x] TDD failing tests first at agreed seam (`testing.md`)
- [x] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [x] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [x] Set status per `Review:` tier (`auto` → `resolved`) & commit

## Changes made [2026-12-28]
- **Why:** Eliminate duplicate red colors across legends, unify card borders/typography across all 7 `<DocsVisual />` diagrams, declutter crowded labels, and make tiny adjustment movements unmistakably visible on screen.
- **Special things to note:**
  - `COLORS.danger` in `docs/playground/svg-plots.js` remains `#b42318` to preserve existing contracts in `tests/site-paste-and-plots.test.ts`; bright red `#dc2626` is passed explicitly via `point.color` / `station.color` for outlier markers and dots in `docs-visuals.js`.
  - Pure SVG polygon arrowheads (`renderArrowHead` / `appendArrowHead`) are used instead of `<defs><marker>` so multiple SVGs on the same page can never suffer ID collisions.
  - On `rigid-fenceline`, the magnified peg-offset bar strip extends the single `<svg>` `viewBox` downward (`640 × 428`) so `P1`–`P4` bars jump unmistakably when toggling `L2` vs `L1`, while keeping the 20 m × 10 m fenceline plan proportional.
- **Change outline:**
  - `docs/playground/svg-plots.js`: Added `renderArrowHead()`, `showArrows` leg direction arrowheads, `shiftVectors`, `scaleBadge`, misclosure label halo/offsets + optional `misclosure.color`, custom `station.color` & label offsets, `legendItems` + automatic `Misclosure` swatch in `renderPlanPlot()`; added `guides`, `markers`, `legendExtras`, `entry.opacity`, `pt.color`, and `data-role="outlier-point"` in `renderScatterPlot()`.
  - `docs/playground/docs-visuals.js`: Updated `VISUAL_COLORS` (`l2: #2563eb`, `huber: #d97706`, `l1: #0f6b53`, `outlier: #dc2626`, `ref: #64748b`, `muted: #526159`, `danger: #b42318`); aligned `createSvgRoot()` border/radius/font stack with `svg-plots.js`; updated all 7 diagram mounters (`loss-slider`, `degree-slider`, `traverse-closure`, `rigid-fenceline`, `bell-curve-weights`, `zigzag-vs-matrix`, `taylor-zoom`). Post-Pass-1 fixes: changed `rigid-fenceline` `'P3 offset'` line/label/legend swatch to amber `#d97706`, added real `×4` magnified `shiftVectors` for `P1`/`P2`/`P4` with truthful `Peg shifts ×4` badge and `"Peg offset comparison (0 – 2.00 m uniform bar scale):"` subtitle, and dropped the redundant 4th overlapping `shiftVector` on fixed station `A` in `traverse-closure`.
  - `tests/docs-visuals.test.ts`: Added 10 TDD assertions covering unified card styling, distinct non-duplicate colors in `loss-slider` and `rigid-fenceline` (5 unique swatches, zero `#b42318` duplicate red), legends, Y-axis captions, tight-tolerance callout flip, crosshairs, true parabola guide, leg arrows, exactly 3 moving-station shift vectors on `traverse-closure`, truthful `Peg shifts ×4` badge + uniform bar strip on `rigid-fenceline`, contour labels, step numbers, and jump arrowhead.

## Verification brake
- **2026-12-28 — Pass 1: FAIL** (`Subagent ID: c_fb15f763192b0271`):
  - [x] `[style]` Duplicate near-red legend colors on `rigid-fenceline` (`#dc2626` vs `#b42318`) — changed `'P3 offset'` line, label, and legend swatch to amber `#d97706` and added legend-color uniqueness test.
  - [x] `[spec]` Misleading `Offsets magnified ×20` badge and bar-strip subtitle on `rigid-fenceline` — added real `shiftMagnify = 4` `shiftVectors` for `P1`/`P2`/`P4` matching `Peg shifts ×4` badge and updated bar-strip subtitle to `"Peg offset comparison (0 – 2.00 m uniform bar scale):"`.
  - [x] `[ui]` Redundant 4th `shiftVectors[3]` overlapping `misclosure` (`A_end → A`) on `traverse-closure` — removed so only moving stations `B`, `C`, `D` show blue shift arrows.
- **2026-12-28 — Pass 2: PASS** (`Subagent ID: c_04f652eb84826b32`):
  - `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color`: **18/18 test files, 360/360 tests PASS**, strict XML 1.0 SVGs, zero `innerHTML`/`eval`, zero duplicate red legend colors across all 7 diagrams, truthful `Peg shifts ×4` badge & uniform bar strip verified.

## Steps to verify
1. Run `export PATH="/home/spark/.local/node22/bin:$PATH" && npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color` — confirm all tests pass with strict XML 1.0 SVGs.
2. Open the local VitePress site (`npm run serve`) and inspect each page:
   - `learn-loss.html` (`loss-slider`): Confirm `L2` (blue dashed), `Huber` (amber dashed), `L1` (teal solid), and the outlier dot (bright red) all have distinct colors, and the hollow ring marks `(4, 9.0)`. Drag the slider from `9` to `25`.
   - `learn-curves.html` (`degree-slider`): Confirm the faint dashed `y = 1 + x²` reference curve and the vertical dashed guide at `x = 0.5` with marker at `1.25` stay clearly visible as degree moves `1 → 6`.
   - `learn-surveying.html` (`traverse-closure`): Confirm `Misclosure` appears in the legend, leg arrows follow `A → B → C → D → A`, blue magnified shift arrows close moving stations `B`, `C`, `D` (without overlapping `A_end → A`), `Shifts ×180` badge is shown, and the misclosure label sits clearly below the midpoint.
   - `learn-shapes.html` (`rigid-fenceline`): Confirm the legend shows 5 distinct colors (`Title plan` muted gray, `Fitted pegs` teal, `Bumped peg` bright red, `P3 offset` amber, `Shift ×4` cobalt blue), `P3 offset` does not collide with `P3 (bumped)`, blue `×4` shift vectors match `Peg shifts ×4`, and toggling `L2` vs `L1` visibly shifts the `P1`–`P4` bars on the uniform `0 – 2.00 m` comparison strip.
   - `math-bell-curve.html` (`bell-curve-weights`): Confirm the compact legend, `density` / `penalty` Y-axis captions, and slide tolerance to `0.05 m` to confirm the capped callout flips left (`text-anchor="end"`).
   - `math-matrices.html` (`zigzag-vs-matrix`): Confirm `equal-error contours` label, numbered early steps `1`, `2`, `3`, and toggle to `2D grid jump` to confirm the arrowhead pointing into `(0, 0)`.
   - `math-linearization.html` (`taylor-zoom`): Confirm top legend, faint crosshairs through `(1, 1)`, `x` / `y` labels, and amber gap bar inset from the right border.

## Code improvement opportunities
- Consider adding a lightweight shared `renderLegend()` helper in `svg-plots.js` / `docs-visuals.js` to avoid hand-calculating `x` offsets in `bell-curve-weights` and `taylor-zoom`.
- Consider adding a small Playwright visual screenshot regression test for the 7 `<DocsVisual />` diagrams to catch label overlaps in real browser rendering beyond `happy-dom` XML checks.
