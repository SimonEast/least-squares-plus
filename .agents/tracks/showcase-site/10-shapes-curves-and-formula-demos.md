# 10 — Interactive Demos: Fenceline Fit, Curves, Right Triangle & Formula Presets

- **Status:** ready-for-review
- **Type:** feature
- **Review:** gate
- **Track:** showcase-site
- **Blocked by:** 8
- **Created:** 2026-12-20

## Goal
Complete the showcase site's interactive playground with live browser demos for the remaining adjustment families — **Fenceline / Polygon Fit** (`fitPolygon`), **Line & Curve Fit** (`fitLinear`, `fitLinearL1`, `fitPolynomial`), **Right Triangle** (`adjustRightTriangle`), and **Safe Formula Presets** (`adjust()` with built-in presets and zero `eval()`) — all sharing Ticket `08`'s paste/copy and SVG plot engine.

## Global Constraints
- **100% Client-Side & Zero `eval()` / `new Function`:** Formula presets use pre-written, static TypeScript/JS functions only — never evaluate arbitrary user strings.
- **Canonical Vocabulary:** Follow root `GLOSSARY.md` strictly (**Measurement**, **Tolerance**, **Residual**, **L2**, **L1**, **Convergence**).
- **Consistent UX with Ticket `09`:** Same paste-from-Excel UX, inline row-error banners, live SVG preview, residuals table, and one-click **Copy Results for Excel (TSV)** button.
- **TDD First:** Test each demo's controller function in Vitest before wiring DOM controls.

- **Shared Layout Sync:** Keep `docs/index.html` and `docs/api.html` header navigation and footer identical (until Ticket `11` extracts shared partials).

## Interfaces
- **Consumes:**
  - `fitPolygon`, `fitLinear`, `fitLinearL1`, `fitPolynomial`, `adjustRightTriangle`, `adjust` from `least-squares-plus`
  - `parseTablePaste`, `formatTsv`, `renderPlanPlot`, `renderScatterPlot`, `renderTrianglePlot` from Ticket `08`
- **Produces:**
  - `runPolygonFitDemo(rawPointsText, options)` -> `{ ok, result?, svg?, tsv?, errors? }`
  - `runCurveFitDemo(rawXYText, options)` -> `{ ok, result?, svg?, tsv?, errors? }`
  - `runTriangleDemo(inputs, options)` -> `{ ok, result?, svg?, errors? }`
  - `runFormulaPresetDemo(presetId, values, tolerances, options)` -> `{ ok, result?, errors? }`
  - Four interactive tabs mounted alongside Ticket `09`'s Traverse & Network tabs.

## What to Build
1. **Tab 3 — Fenceline / Polygon Best-Fit (`fitPolygon`):**
   - Paste box for paired coordinates (`Label`, `Measured East`, `Measured North`, `Title/Target East`, `Title/Target North`, optional `Tolerance`).
   - Built-in preset: *5-post boundary fence with 1 knocked-over post* — toggling **L2** / **L1** / **Huber** / **Huber** immediately shows L1 snapping the 4 good posts onto the title boundary and flagging the bent post!
   - Outputs: shift (`deltaEast`, `deltaNorth`), rotation (`rotationDegrees`), live 2D SVG overlay (`renderPlanPlot`), per-point residuals table, and **Copy for Excel (TSV)**.
2. **Tab 4 — Line & Curve Fit (`fitLinear`, `fitLinearL1`, `fitPolynomial`):**
   - Paste box for two columns (`x`, `y`, optional `Tolerance`).
   - Built-in presets: *Noisy line with one outlier* (L2 vs L1 showcase) and *Curved sensor calibration* (Polynomial degree 2–4).
   - Controls: Model selector (`Linear L2`, `Linear L1`, `Polynomial` with degree slider `2..4`).
   - Outputs: Equation summary (`slope`, `intercept`, or polynomial coefficients), `R²` / cost, live SVG scatter + fitted curve (`renderScatterPlot`), residuals table, and **Copy for Excel (TSV)**.
3. **Tab 5 — Right Triangle Playground (`adjustRightTriangle`):**
   - Simple 3-row input card (`Side a`, `Side b`, `Hypotenuse c`) with individual **Tolerance** inputs (set `0` to lock a side) and **L2** / **L1** / **Huber** toggle.
   - Pre-loaded with the classic `3.0, 4.1, 5.0` example from the README.
   - Outputs: Live SVG triangle sketch (`renderTrianglePlot`) + adjusted values and **Residuals** table.
4. **Tab 6 — Custom Formula Presets (`adjust()` — No `eval()`):**
   - Dropdown of 3 safe, pre-built formulas showing how Layer 1 `adjust(inputs, formula)` works without executing arbitrary user text:
     1. **Right Triangle (`a² + b² = c²`)** — matches the README intro.
     2. **Rectangle Area & Perimeter** — adjust measured `width`, `height`, `area`, and `perimeter` together.
     3. **Simple Elevation Loop (`dh1 + dh2 + dh3 = 0`)** — leveling loop closure with individual leg tolerances.
   - Displays the read-only JS formula snippet next to editable **Measurement** & **Tolerance** inputs + **L2** / **L1** / **Huber** toggle, so developers immediately see how to write their own `adjust()` call in code.

## In Scope / Out of Scope
- **In scope:** All 4 tabs, built-in presets, live SVG plots, TSV copy-back (for tabular demos), read-only formula display, and Vitest controller tests.
- **Out of scope:** Free-text user-typed JS formula execution (`eval()` / `new Function` — intentionally excluded for security and simplicity); nonlinear custom equation parser (`fitNonlinear` stays documented as a code example).

## Review Focus (#1 Failure Mode & Edge Cases)
- **#1 Failure Mode:** Polynomial degree exceeding available distinct `x` points (e.g., user selects degree 4 with only 3 pasted rows) or fewer than 2 points pasted into `fitPolygon`, causing solver/matrix errors.
  - *Mitigated by:* Validating minimum row counts (`>= 2` for polygon/linear, `>= degree + 1` for polynomial) in the controller before calling the library, returning a clear everyday-English hint.
- **Implied Failure Modes Pinned to Tests:**
  1. **Outlier preset (`fitPolygon` & `fitLinearL1`):** Verify `L1` achieves tighter residuals on the clean points than `L2` on both built-in outlier presets.
  2. **Polynomial degree guard:** Passing 3 points with `degree: 4` returns `{ ok: false, errors: [...] }` cleanly without throwing.
  3. **All sides locked in Right Triangle:** Passing `tolerance: 0` on all 3 sides returns cleanly without crashing or `NaN`.
  4. **Zero `eval` / `new Function` check:** Static scan test confirming no `eval(` or `new Function` exists anywhere in the site scripts.

## Implementation Plan
1. Write failing Vitest tests in `tests/site-shapes-curves-demos.test.ts` covering all 4 controllers (`runPolygonFitDemo`, `runCurveFitDemo`, `runTriangleDemo`, `runFormulaPresetDemo`) and all edge cases above.
2. Implement the pure controller module and safe presets.
3. Mount Tabs 3–6 into the showcase site's playground alongside Ticket `09`'s tabs.
4. Run `npm run typecheck`, `npm run build`, and `npx vitest run --no-color`.

## Acceptance Criteria
- [x] Fenceline Fit, Line & Curve Fit, Right Triangle, and Safe Formula Presets tabs all run 100% client-side with instant recalculation and live SVG plots.
- [x] Zero `eval()` or `new Function` anywhere in the codebase.
- [x] Copy-back-to-Excel (TSV) works cleanly on Fenceline Fit and Line & Curve Fit.
- [x] `README.md` updated to link directly to the live interactive demos (`https://simoneast.github.io/least-squares-plus/#playground`).
- [x] `npm run typecheck`, `npm run build`, and `npx vitest run --no-color` all pass 100%.

## Changes made 2026-12-20
- **Why:** Complete the showcase site's interactive playground with live client-side demos for Fenceline Fit, Line & Curve Fit, Right Triangle (L2/L1/Huber + dynamic SVG), and Safe Formula Presets, plus a direct `#playground` link in `README.md`.
- **Special things to note:**
  - Zero dynamic code execution (`eval` / `new Function`), zero `innerHTML` / `outerHTML`, and zero Node imports across `docs/`. SVG markup from `svg-plots.js` is parsed via `DOMParser` and imported via `document.importNode`.
  - When all three sides of the Right Triangle are locked (`tolerance: 0`), `runTriangleDemo()` short-circuits cleanly without calling into the solver, returning the unchanged sides, zero residuals, closure error, and SVG diagram (`stopReason: 'all-locked'`).
  - `docs/index.html` and `docs/api.html` header navigation and footer remain identical.
- **Change outline:**
  - `docs/playground/shapes-curves-demos.js`: pure controllers (`runPolygonFitDemo`, `runCurveFitDemo`, `runTriangleDemo`, `runFormulaPresetDemo`), presets (`TRIANGLE_DEFAULT`, `POLYGON_PRESET_TEXT`, `CURVE_PRESETS`, `FORMULA_PRESETS`), and DOM mounters (`mountShapesCurvesTabs`).
  - `docs/index.html`: enabled Fenceline Fit, Line & Curve Fit, and Formula Presets tabs alongside Right Triangle, added `#tri-loss-host` and `#tri-figure`, and added matching tabpanel containers.
  - `docs/main.js`: replaced inline triangle solver with `mountShapesCurvesTabs(playgroundEl)` while preserving strict empty-input guard (`readRequiredNumber`).
  - `docs/styles.css`: added toolbar, segmented loss toggle, split layout, textarea, select, outlier highlight, and responsive breakpoint styles.
  - `README.md`: added direct link to `https://simoneast.github.io/least-squares-plus/#playground` near the top.
  - `tests/site-shapes-curves-demos.test.ts`: 19 Vitest tests covering all 4 controllers, L1 vs L2 vs Huber presets, polynomial degree & duplicate-`x` guards, all-sides-locked triangle, static security scan, and README link.

## Steps to verify
1. Run `npm run serve` and open `docs/index.html#playground` in a browser.
2. **Right Triangle tab:** Toggle `L2`, `L1`, and `Huber` on the default `3.0 / 4.1 / 5.0` triangle and confirm the SVG diagram and residuals update live. Set all three tolerances to `0` and verify it displays `All 3 sides locked` with no error or `NaN`.
3. **Fenceline Fit tab:** Confirm the 5-post preset loads with P5 highlighted as an outlier under `L1`. Switch between `L2`, `L1`, and `Huber` to compare the shift/rotation and residual distances, then click **Copy results for Excel (TSV)**.
4. **Line & Curve Fit tab:** Confirm the outlier line preset snaps to `y = 2x + 1` under `Linear L1` vs getting pulled under `Linear L2`. Click **Curved calibration preset**, switch model to **Polynomial curve**, drag the degree slider `2..4`, and test pasting only 3 rows with degree 4 to verify the friendly error banner.
5. **Formula Presets tab:** Switch between all three static presets (`Right Triangle`, `Rectangle Area & Perimeter`, `Simple Elevation Loop`), toggle `L2`/`L1`/`Huber`, and edit values/tolerances to verify live updates beside the read-only JS snippet.

## Code improvement opportunities
- Once Ticket `09` (Traverse & Network tabs) merges, verify tab bar wrapping on narrow mobile screens and extract the shared `createLossToggle` and `mountSvg` DOM helpers into a tiny shared UI module under `docs/playground/`.
- Consider handling the `all-locked` (`tolerance: 0` on every input) case directly inside `src/adjust.ts` so both library callers and browser demos get identical behavior without a wrapper guard.

## Overseer note [2026-12-20]
- Strategic review (`Review: gate`): Completes all 6 interactive browser calculators (Fenceline Fit, Line & Curve Fit, Right Triangle with `L2`/`L1`/`Huber` + dynamic SVG, and Safe Formula Presets with zero `eval()`) plus the `README.md` `#playground` link. Combined with Ticket 09 on preview branch `agent/09-10-interactive-demos` for single-command CEO review via `npm run serve`.

## Verification brake
- [x] Fresh `/verify-simon` subagent audit (`c_c57a8b4e47ea21d3`) on `ae20c2d..6555fb2`: **PASS** (`npm run typecheck`, `npm run build`, `npm run build:site`, `npx vitest run --no-color` — 12/12 files, 174/174 tests; `npm pack --dry-run` excludes `docs/` and `scripts/`; zero blocking findings).

## Completion checklist (do not skip)
- [x] TDD failing tests first at agreed seam (`testing.md`)
- [x] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [x] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [x] Set status per `Review:` tier (`gate` → `ready-for-review`) & commit

## Fixes (2026-12-20)

### Issues identified
1. **Copy polish:** Rename user-facing `"Presets"` / `"Preset"` labels, buttons, tab titles, and headings to `"Examples"` / `"Example"`.
2. **Hardening:** Check `!parsed.querySelector('parsererror')` in `mountSvg()` alongside the Ticket 08 XML fix.
3. **CSS `[hidden]` bug (Line & Curve Fit degree slider visible in Linear mode):** `.demo-inline-field { display: inline-flex; }` overrode `degreeWrap.hidden = model !== 'polynomial'`, leaving the **Degree** slider visible when a Linear model was selected.

### Fix checklist
- [x] Renamed `Formula Presets` → `Formula Examples` in `docs/index.html`.
- [x] Renamed `'Reset 5-post preset'` → `'Reset 5-post example'`, `'Outlier line preset'` → `'Outlier line example'`, `'Curved calibration preset'` → `'Curved calibration example'`, `'Safe formula presets (adjust())'` → `'Formula examples (adjust())'`, and `'Preset:'` → `'Example:'` in `docs/playground/shapes-curves-demos.js` (keeping exported JS symbols `CURVE_PRESETS`, `FORMULA_PRESETS`, `runFormulaPresetDemo` unchanged).
- [x] Added `!parsed.querySelector('parsererror')` guard to `mountSvg()`.
- [x] Added strict XML 1.0 well-formedness validation (`expectWellFormedXml`) to Polygon, Curve, and Triangle tests in `tests/site-shapes-curves-demos.test.ts`.
- [x] Added global `[hidden] { display: none !important; }` rule near the top of `docs/styles.css` and a test assertion in `tests/site-shapes-curves-demos.test.ts` verifying it.


### Fix verification
- [x] Fresh `/verify-simon` subagent audit (`c_e39676d31b1d4b9b`) on `947db2b..HEAD`: **PASS** (`13/13` test files, `194/194` tests passing; zero blocking findings).
- *Non-blocking opportunity:* Update unreachable direct-call error message `'Unknown formula preset ...'` in `docs/playground/shapes-curves-demos.js` to `'example'` when next touching that file.
