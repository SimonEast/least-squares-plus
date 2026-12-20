# 12 — Playground UX Polish, Tab Order, Highest-Power Polynomials & Live "Show code"

- **Status:** ready
- **Type:** feature
- **Review:** auto
- **Track:** showcase-site
- **Blocked by:** none
- **Created:** 2026-12-20

## Goal
Implement the CEO's post-launch polish batch across the showcase site playground: fix mobile header left padding, reorder demo tabs by most likely usage (**Line & Curve Fit** first), raise the polynomial degree slider cap from 4 to 6, display polynomial equations highest-power-first (matching standard math/Excel notation), and add a collapsible live **Show code** panel (with **Copy code**) to all 6 calculators.

## Global Constraints
- **100% Client-Side, Zero `eval()` / `innerHTML` / Node Imports:** All DOM construction uses `document.createElement` + `textContent` (+ `DOMParser` with `parsererror` guard for SVG).
- **Documentation & Website Sync Mandate (`AGENTS.md`):** Check `README.md`, `docs/index.html`, and `docs/api.html` — keep wording aligned if any descriptions/order change (JS `coefficients` array stays ascending `[c0, c1, c2, ...]` and clearly documented).
- **Shared Layout Sync:** Keep `docs/index.html` and `docs/api.html` header navigation and footer identical.
- **TDD First:** Add/update Vitest + `happy-dom` assertions covering every change below.

## What to Build
1. **Mobile Header Padding (`docs/styles.css`):**
   - Inside `@media (max-width: 600px)`, change `.header-inner { padding: 10px 0; }` to `padding-block: 10px;` so `.container`'s `padding: 0 16px;` is preserved on both left and right edges.
2. **Reorder Playground Tabs (`docs/index.html`):**
   - New order (and **Line & Curve Fit** active by default with `aria-selected="true"` and its panel visible / not `hidden`; all other panels `hidden`):
     1. **Line & Curve Fit** (`calc-tab-curves` / `calc-panel-curves`)
     2. **Traverse** (`calc-tab-traverse` / `calc-panel-traverse`)
     3. **Network** (`calc-tab-network` / `calc-panel-network`)
     4. **Fenceline Fit** (`calc-tab-polygon` / `calc-panel-polygon`)
     5. **Right Triangle** (`calc-tab-triangle` / `calc-panel-triangle`)
     6. **Formula Examples** (`calc-tab-formulas` / `calc-panel-formulas`)
3. **Polynomial Degree Slider 2–6 (`docs/playground/shapes-curves-demos.js`):**
   - Raise `#curve-degree-slider` `max` from `'4'` to `'6'` and update validation/copy text (`"degree 2–6"` / `"between 2 and 6"`).
   - Keep the `distinctXCount < degree + 1` guard intact so degree 5/6 clearly prompt for at least 6/7 distinct `x` points.
4. **Polynomial Equations Highest-Power-First (`docs/playground/shapes-curves-demos.js`):**
   - Update `formatPolynomialEquation(coefficients)` to loop from `coefficients.length - 1` down to `0` so displayed equations read e.g. `y = −0.026x³ + 0.360x² + 0.787x + 1.199` and lines read `y = 2.000x + 1.000`.
   - Keep the JS `coefficients` array ascending `[c0, c1, c2, ...]` unchanged.
   - Update any existing test assertions expecting lowest-first string order.
5. **Live "Show code" Panel on All 6 Tabs (`docs/playground/code-snippet.js` or shared helper):**
   - Create a tiny shared helper (e.g. `createShowCodeWidget(getSnippet)` in `docs/playground/surveying-demos.js` & `shapes-curves-demos.js`, or a dedicated `docs/playground/code-snippet.js` ES module with zero deps) rendering a compact **Show code** toggle button that expands/collapses a dark `<pre><code>` box with a **Copy code** button.
   - Dynamically generate valid, ready-to-paste ES module JS code importing from `'least-squares-plus'` reflecting the user's **current** inputs, tolerances, `loss` mode, `lockBearings`, `distanceScaling`, `dms()` vs decimal bearings, and polynomial `degree` across all 6 calculators:
     - **Line & Curve Fit** (`fitLinear`, `fitLinearL1`, `fitPolynomial`)
     - **Traverse** (`adjustTraverse`, `dms`)
     - **Network** (`adjustNetwork`, `dms`)
     - **Fenceline Fit** (`fitPolygon`)
     - **Right Triangle** (`adjustRightTriangle`)
     - **Formula Examples** (`adjust`) — note: Formula Examples already shows a read-only snippet; upgrade it to reflect the user's live edited values, tolerances, and `loss` mode inside the same **Show code** widget (or live-updating code block).
   - Keep the panel collapsed by default (`hidden`) so the calculator UI stays clean, and refresh the snippet automatically whenever inputs/toggles change while open (or on open).
6. **Tests (`tests/`):**
   - Update `tests/site-shapes-curves-demos.test.ts` (highest-power-first equation strings, degree slider `max="6"`, degree 6 guard message).
   - Update `tests/site-dom-integration.test.ts` (`happy-dom`): verify tab order starts with **Line & Curve Fit** (`aria-selected="true"`), mobile `.header-inner` does not reset horizontal padding to `0`, and every one of the 6 tabs has a working **Show code** button that reveals a non-empty `'least-squares-plus'` JS snippet updating when controls change.

## Acceptance Criteria
- [ ] Mobile portrait `.header-inner` preserves `16px` left/right padding from `.container`.
- [ ] Tabs appear in order: Line & Curve Fit, Traverse, Network, Fenceline Fit, Right Triangle, Formula Examples (with Line & Curve Fit active by default).
- [ ] Polynomial degree slider ranges `2` to `6`, with friendly `distinctXCount` guard.
- [ ] Displayed polynomial and linear equations render highest-power-first (`y = mx + b`, `ax³ + bx² + cx + d`).
- [ ] All 6 tabs include a working **Show code** toggle + **Copy code** button generating live ES module JS reflecting current inputs and options.
- [ ] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run` all pass 100%.

## Completion checklist (do not skip)
- [ ] TDD failing tests first at agreed seam (`testing.md`)
- [ ] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [ ] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [ ] Set status per `Review:` tier (`auto` → `resolved`) & commit
