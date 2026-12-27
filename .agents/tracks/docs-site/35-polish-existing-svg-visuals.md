# 35 — Polish Existing 7 SVG Diagrams, Fix Legend Colors & Magnify Tiny Movements

- **Status:** ready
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
- [ ] Zero duplicate red/near-red legend colors on any `<DocsVisual />` diagram.
- [ ] Tiny adjustment movements on `traverse-closure` and `rigid-fenceline` are visibly magnified/indicated with clear labels so toggling options produces an obvious visual change.
- [ ] All 7 existing `<DocsVisual />` diagrams have clean legends, non-overlapping labels, and unified card borders/typography.
- [ ] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color` all pass 100% with strict XML 1.0 valid SVGs.

## Completion checklist (do not skip)
- [ ] TDD failing tests first at agreed seam (`testing.md`)
- [ ] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [ ] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [ ] Set status per `Review:` tier (`auto` → `resolved`) & commit
