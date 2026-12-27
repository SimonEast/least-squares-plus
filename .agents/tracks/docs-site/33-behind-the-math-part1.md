# 33 — "Behind the Math" Part 1: Interactive Visuals & Articles 1–3

- **Status:** resolved
- **Type:** docs
- **Review:** auto
- **Track:** docs-site
- **Created:** 2026-12-27
- **Source:** CEO directive (2026-12-27) — "Behind the Math" follow-on section (`math-*.html`)

## Goal
Build the first half of the new **"Behind the Math"** follow-on section — explaining how least squares is actually calculated behind the scenes for curious readers who want deeper understanding beyond everyday usage:
1. **Tone & Style (MathsIsFun.com inspired + `/perfect-docs` + `.agents/docs-rules.md`):**
   - Warm, clear, approachable, step-by-step explanations using small, friendly worked numbers you can check in your head (like 2, 3, 5).
   - Lead with everyday intuition and visual thinking; keep big math formulas to a minimum in the main flow, tucking formal notation, algebraic derivations, and equations inside VitePress `::: details` collapsible blocks.
   - Follow `GLOSSARY.md` strictly (`Measurement`, `Tolerance`, `Residual`, `Bearing`, `D.MMSS`, `Station`, `Fixed Point`, `Leg`, `Traverse`, `Misclosure`, `Network`). Mention textbook equivalents once when helpful (e.g., *normal distribution*, *maximum likelihood*, *Jacobian*, *normal equations*, *QR decomposition*), then stick to everyday terms. Never use the phrase `"Plain English"`.
   - Zero boilerplate filler (`"What this assumes"`, `"What this unlocks"`). Verify any JS/Node snippet outputs verbatim against `dist/index.js` on Node 22.
2. **Three New Interactive `<DocsVisual />` SVG Diagrams (`docs/playground/docs-visuals.js`):**
   - `bell-curve-weights`: Interactive slider adjusting a measurement's **Tolerance** (e.g. tight `0.05` vs loose `0.50`) showing how the bell curve narrows/widens and how the squared penalty `(residual / tolerance)²` rises sharply for tight measurements vs gently for loose ones.
   - `zigzag-vs-matrix`: Interactive toggle or step slider comparing **1D Array Nudging (Gradient Descent)** zig-zagging slowly down a tilted elliptical contour valley vs **2D Grid Jump (Matrix / QR)** jumping straight to the valley floor in 1–2 coordinated steps.
   - `taylor-zoom`: Interactive zoom slider zooming into a smooth curve (e.g. $y = x^2$ or a circular arc) around a point alongside its straight tangent line, showing visually how the gap between the curve and the straight-line approximation shrinks to nearly zero up close (Taylor's first-order expansion).
   - All 3 visuals must use pure zero-dependency DOM/SVG creation (`document.createElementNS`, zero `innerHTML`/`eval`), pass strict XML 1.0 parsing (`DOMParser` with zero `<parsererror>`), and work cleanly inside the `.docs-figure` light-surface card in both light and dark modes.
3. **Articles 1–3 (`docs/math-bell-curve.md`, `docs/math-matrices.md`, `docs/math-solving-linear.md`):**
   - **`docs/math-bell-curve.md`** — *1. Why Squaring Works: The Bell Curve*: Why squaring residuals isn't an arbitrary rule; how many small independent measurement errors pile up into a bell curve (*normal distribution*); why picking the "most likely" true value (*maximum likelihood*) mathematically turns into minimizing the sum of squared residuals; how **Tolerances** act as weights that put different units (metres and degrees) onto one shared scale. Embed `<DocsVisual name="bell-curve-weights" />`.
   - **`docs/math-matrices.md`** — *2. Do You Really Need Matrices?*: Directly answers whether matrices are mandatory! Walks through: (a) a straight line solved with four simple running totals in a single `for` loop (no matrices, no iterations), (b) pure 1D array + loop nudging (*gradient descent* / *coordinate descent*) and why it zig-zags when unknowns are coupled (like stations in a surveying traverse), and (c) demystifying a matrix as nothing more than a 2D spreadsheet grid (`number[][]`, just like `src/core/linalg.ts` uses) that lets the solver coordinate every unknown in one jump. Embed `<DocsVisual name="zigzag-vs-matrix" />`.
   - **`docs/math-solving-linear.md`** — *3. Solving Flat Problems: Normals & QR*: How a flat (*linear*) least-squares problem forms a smooth bowl whose bottom has zero slope; what textbook "normal equations" (*the normals*, $J^T J \Delta p = -J^T r$) mean in everyday terms with a tiny 2-unknown worked example; solving a triangular table from bottom to top (*back-substitution*); and why `least-squares-plus` (`src/core/linalg.ts` & `src/core/solver.ts`) uses **Householder QR** (rotating the grid into a triangle directly instead of squaring it) so locked values (`tolerance: 0`) and mixed tolerances stay accurate.
4. **Tests (`tests/docs-visuals.test.ts`):**
   - TDD first: add tests verifying all 3 new `<DocsVisual />` visuals mount cleanly in `happy-dom`, produce valid XML 1.0 SVG (`zero <parsererror>`), and respond interactively to their sliders/controls.
   - Note: Sidebar/nav wiring and `tests/docs-perfect.test.ts` parity for all 6 `math-*.md` pages happen in Ticket 34 right after Articles 4–6 are written. Keep internal links inside Articles 1–3 valid (or only link to existing pages + `math-bell-curve.html`, `math-matrices.html`, `math-solving-linear.html` so `npm run build:site` has zero dead links right now; Ticket 34 will add the forward link from Article 3 → Article 4).

## Acceptance Criteria
- [x] `docs/playground/docs-visuals.js` implements `bell-curve-weights`, `zigzag-vs-matrix`, and `taylor-zoom` with zero `innerHTML`/`eval` and strict XML 1.0 valid SVGs.
- [x] `tests/docs-visuals.test.ts` covers mounting, strict XML 1.0 parsing, and interactive slider/toggle updates for all 3 new visuals.
- [x] `docs/math-bell-curve.md`, `docs/math-matrices.md`, and `docs/math-solving-linear.md` are written in friendly, step-by-step MathsIsFun-inspired everyday prose with small worked examples, textbook terms defined gently once, and big formulas tucked inside `::: details` blocks.
- [x] All code/numeric examples match verified Node 22 outputs; zero boilerplate filler and zero `"Plain English"` phrasing.
- [x] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color` all pass 100% with zero dead links.

## Completion checklist (do not skip)
- [x] TDD failing tests first at agreed seam (`testing.md`)
- [x] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [x] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [x] Set status per `Review:` tier (`auto` → `resolved`) & commit

## Changes made [2026-12-27]
- **Why:** Deliver the first half of the "Behind the Math" docs section with three reusable interactive `<DocsVisual />` SVG diagrams and Articles 1–3 written in friendly, everyday step-by-step prose.
- **Special things to note:**
  - All three new SVGs (`bell-curve-weights`, `zigzag-vs-matrix`, `taylor-zoom`) are built strictly via `document.createElementNS('http://www.w3.org/2000/svg', ...)` with zero `innerHTML`/`eval`/Node imports and pass strict XML 1.0 `DOMParser` validation.
  - Worked JS examples in `docs/math-matrices.md` and `docs/math-solving-linear.md` were executed verbatim against `dist/index.js` on Node 22.14.0.
  - Sidebar/nav wiring, `tests/docs-perfect.test.ts` parity, and embedding `taylor-zoom` in Article 4 remain intentionally deferred to Ticket 34 as scoped.
- **Change outline:**
  - `docs/playground/docs-visuals.js`: added `svgEl`/`createSvgRoot` helpers and `mountBellCurveWeights`, `mountZigzagVsMatrix`, `mountTaylorZoom`, registered in `VISUAL_MOUNTERS`.
  - `docs/math-bell-curve.md`: Article 1 (*Why Squaring Works: The Bell Curve*) embedding `<DocsVisual name="bell-curve-weights" />`.
  - `docs/math-matrices.md`: Article 2 (*Do You Really Need Matrices?*) embedding `<DocsVisual name="zigzag-vs-matrix" />`.
  - `docs/math-solving-linear.md`: Article 3 (*Solving Flat Problems: Normals & QR*) referencing `src/core/linalg.ts` and `src/core/solver.ts` accurately.
  - `tests/docs-visuals.test.ts`: TDD coverage for mounting, strict XML 1.0 SVG parsing, interactive slider/toggle behavior, and Article 1–2 embeds.

## Steps to verify
1. Run `export PATH="/home/spark/.local/node22/bin:$PATH" && npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color` and confirm zero errors and all 344 tests pass.
2. Run `npm run serve` and open:
   - `/least-squares-plus/math-bell-curve.html`: slide Tolerance from `0.05 m` to `0.50 m` and verify the bell curve widens while the squared penalty at `+0.20 m` drops from `16.00` to `0.16`.
   - `/least-squares-plus/math-matrices.html`: step through `1D nudging` (1–12) to watch the zig-zag path across the tilted contours, then toggle `2D grid jump` to verify the single straight jump to `(0, 0)` and that the step slider disables cleanly.
   - `/least-squares-plus/math-solving-linear.html`: verify readability, collapsible `::: details` math breakdown, and valid internal links in both light and dark mode.

## Verification brake
- **Pass 1 (`c_950ecb6b834f20a2`, 2026-12-27):** `PASS` — 0 blocking findings. Verified pure DOM/SVG creation (`zero innerHTML/eval`), strict XML 1.0 SVGs and interactive controls for `bell-curve-weights`, `zigzag-vs-matrix`, and `taylor-zoom`, verbatim Node 22 JS snippet matches against `dist/index.js`, accurate `src/core/linalg.ts` & `src/core/solver.ts` technical claims, zero `"Plain English"` or boilerplate filler, VitePress build (`6.04s`, 0 dead links), and `18/18` test files (`344/344` tests).

## Code improvement opportunities
- Once Ticket 34 adds Articles 4–6, consider adding a shared axis/grid helper in `docs/playground/docs-visuals.js` if the remaining visuals also need simple Cartesian panels.
- In `docs/math-matrices.md` and `docs/math-solving-linear.md`, consider checking whether `tests/site-code-snippets.test.ts` should execute the new `math-*.md` snippets automatically in Ticket 34.
