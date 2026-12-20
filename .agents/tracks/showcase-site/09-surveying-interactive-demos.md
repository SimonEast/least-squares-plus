# 09 — Interactive Surveying Calculators (Traverse & Multi-Loop Network)

- **Status:** ready-for-review
- **Type:** feature
- **Review:** gate
- **Track:** showcase-site
- **Blocked by:** 8
- **Created:** 2026-12-20

## Goal
Add live, paste-from-Excel **Traverse** (`adjustTraverse`) and **Multi-Loop Network** (`adjustNetwork`) calculators to the showcase website, computing adjustments, **Misclosure**, **Residuals**, and live 2D SVG plans instantly in the browser with one-click copy back to Excel.

## Global Constraints
- **100% Client-Side & Zero External Dependencies:** Powered directly by the browser ESM build of `least-squares-plus` and Ticket `08`'s shared paste/plot helpers.
- **Canonical Vocabulary:** Follow root `GLOSSARY.md` strictly (**Measurement**, **Tolerance**, **Residual**, **L2**, **L1**, **Bearing**, **D.MMSS**, **Station**, **Fixed Point**, **Leg**, **Traverse**, **Misclosure**, **Network**).
- **Everyday-English UI:** Clear labels, helpful inline tooltips (e.g., `tolerance: 0` locks a value; `0.01°` over `100 m` ≈ `0.0175 m` sideways movement), and friendly error callouts — never raw stack traces.
- **TDD First:** Test the calculator state/controller logic (preset loading, option toggles, TSV export formatting, error handling) in Vitest before wiring DOM events.

- **Shared Layout Sync:** Keep `docs/index.html` and `docs/api.html` header navigation and footer identical (until Ticket `11` extracts shared partials).

## Interfaces
- **Consumes:**
  - `adjustTraverse`, `adjustNetwork`, `dms`, `toDms` from `least-squares-plus`
  - `parseTablePaste`, `formatTsv`, `renderPlanPlot` from Ticket `08`
- **Produces:**
  - `runTraverseDemo(rawLegsText, options)` -> `{ ok, result?, svg?, tsv?, errors? }`
  - `runNetworkDemo(rawFixedText, rawLegsText, options)` -> `{ ok, result?, svg?, tsv?, errors? }`
  - Interactive **Traverse** and **Network** tabs mounted into the showcase site's playground section.

## What to Build
1. **Tab 1 — Traverse Calculator (`adjustTraverse`):**
   - Paste box for **Legs** (`Bearing`, `Distance`, optional `Bearing Tolerance`, `Distance Tolerance`) with 2 one-click sample presets:
     - *Closed 4-leg square traverse* (shows symmetric closure across all 4 legs)
     - *Open traverse between two Fixed Points* (shows `startPoint` / `endPoint` closure)
   - Controls:
     - Bearing input format toggle: `D.MMSS` (default for surveyors, e.g., `45.3015`) vs `Decimal degrees`
     - Method toggle: **L2 (Least Squares)** / **L1 (Least Absolute Error)** / **Huber**
     - `lockBearings` checkbox
     - `distanceScaling` toggle: `absolute` vs `proportional`
     - Default `bearingTolerance` & `distanceTolerance` inputs (with note that `0` in a row locks that measurement)
   - Instant outputs:
     - Before/After **Misclosure** summary cards (`East`, `North`, `Distance`, `Converged`, `Iterations`)
     - Live 2D SVG plan (`renderPlanPlot`) comparing unadjusted dead-reckoning path (dashed) vs adjusted closed traverse (solid)
     - Adjusted legs & **Residuals** table (`Observed`, `Adjusted`, `Residual`, in `D.MMSS` or decimal matching input toggle)
     - **Copy Results for Excel (TSV)** button
2. **Tab 2 — Multi-Loop Network Calculator (`adjustNetwork`):**
   - Two paste boxes: **Fixed Points** (`Station`, `East`, `North`) and **Legs** (`From`, `To`, `Bearing`, `Distance`, optional tolerances)
   - Pre-loaded flagship preset: **4-sided block with 2 cross-ties and a `0.50 m` blunder on one diagonal** — with a one-line callout inviting the user to flip **L2 → L1** and watch L1 isolate the blunder instead of smearing it across good legs!
   - Controls: `D.MMSS` vs `Decimal`, **L2** / **L1** / **Huber** / **Huber**, `lockBearings`, `distanceScaling` (`absolute` vs `proportional`), with sensible `maxIterations: 250` for L1 multi-loop convergence.
   - Instant outputs: Live 2D SVG network diagram (highlighting Fixed Points, cross-ties, and largest residual leg), adjusted Station coordinates table, adjusted Legs + Residuals table, and **Copy Results for Excel (TSV)** button.

3. **Expand Homepage Concept Cards (`docs/index.html`):** Rename "Four ideas to know before you start" to "Key ideas to know before you start" and add 2 concise cards (keeping an even 2×3 grid) explaining **Locking measurements (`tolerance: 0` & `lockBearings`)** and **Distance scaling (`absolute` vs `proportional`)** alongside the existing 4 cards (which already cover `L2`, `L1`, and `Huber`).

## In Scope / Out of Scope
- **In scope:** Traverse & Network interactive calculators, presets, instant re-computation on edit/paste, live SVG plots, TSV copy-back, and unit tests for the controller layer.
- **Out of scope:** Fenceline/Polygon, Curve Fitting, Right Triangle, and `adjust()` presets (Ticket `10`); saving/sharing links or file uploads (future v0.2).

## Review Focus (#1 Failure Mode & Edge Cases)
- **#1 Failure Mode:** Disconnected network pastes, typos in a **Fixed Point** name, or accidental `0` tolerance on conflicting legs causing unhandled exceptions that blank out the UI.
  - *Mitigated by:* Catching validation/solver errors in `runTraverseDemo` / `runNetworkDemo`, preserving the user's pasted text, and showing a clear inline banner with the exact row or station issue.
- **Implied Failure Modes Pinned to Tests:**
  1. **Flagship L1 vs L2 blunder preset:** Verify `runNetworkDemo` on the built-in 2-cross-tie blunder preset converges under both `'l2'` and `'l1'`, and produces a smaller residual on clean perimeter legs under `'l1'`.
  2. **Bearing `0° / 360°` boundary in `D.MMSS` mode:** Pasting `359.5400` and `0.0600` converts cleanly and outputs wrapped residuals (never `±360°`).
  3. **Bad paste / disconnected station:** Returns `{ ok: false, errors: [...] }` cleanly without throwing.
  4. **Copy-back TSV round-trip:** `formatTsv` output contains clean header + numeric columns matching the rendered table rows.

## Implementation Plan
1. Write failing Vitest tests in `tests/site-surveying-demos.test.ts` covering `runTraverseDemo` and `runNetworkDemo` (presets, `D.MMSS` toggle, `L2` vs `L1`, `lockBearings`, `distanceScaling`, error handling, TSV export).
2. Implement the pure controller module (`runTraverseDemo`, `runNetworkDemo`, and presets).
3. Mount the Traverse & Network tabs into the showcase site UI with responsive layout, paste boxes, toggles, SVG preview, residuals table, and copy-to-clipboard feedback.
4. Run `npm run typecheck`, `npm run build`, and `npx vitest run --no-color`, plus smoke-test the built HTML/JS bundle.

## Acceptance Criteria
- [x] Both **Traverse** and **Multi-Loop Network** tabs run 100% client-side in the browser with instant recalculation on paste or toggle change.
- [x] Built-in presets load cleanly and visually demonstrate symmetric traverse closure and `L1` vs `L2` blunder isolation.
- [x] Copy-back-to-Excel (TSV) works cleanly for both tabs.
- [x] `npm run typecheck`, `npm run build`, and `npx vitest run --no-color` all pass 100%.

## Changes made 2026-12-20
**Why:** Add live, paste-from-Excel Traverse and Multi-Loop Network calculators to the showcase site plus 2 new Key Ideas cards (`Locking measurements` and `Distance scaling`).

**Special things to note:**
- Built `docs/playground/surveying-demos.js` with zero `innerHTML`, zero `eval()`, and zero Node imports: SVG strings from `svg-plots.js` are parsed via `DOMParser` (`image/svg+xml`) and imported with `document.importNode`, and all tables/controls use `document.createElement` + `textContent`.
- Kept `docs/index.html` and `docs/api.html` header/footer identical; `docs/styles.css` keeps `.concepts-grid` as `repeat(2, minmax(0, 1fr))` so the 6 Key Ideas cards form an even 2×3 grid.
- Flagship Network preset (`block-blunder`) demonstrates clean blunder isolation under `L1` (`A-C: -0.4922 m`, perimeter legs `0.0000 m`) and `Huber` (`A-C: -0.4808 m`, perimeter legs `≤ 0.007 m`) versus smearing under `L2` (`A-C: -0.2394 m`, `B-C: +0.1437 m`).

**Change outline:**
- `docs/playground/surveying-demos.js` — pure controllers `runTraverseDemo(rawLegsText, options)` and `runNetworkDemo(rawFixedText, rawLegsText, options)`, `TRAVERSE_PRESETS`, `NETWORK_PRESETS`, and `mountSurveyingTabs(panelsContainer)`.
- `docs/index.html` — enabled **Traverse** and **Network** tabs in `#playground` and expanded **Four ideas** → **Key ideas to know before you start** (6 cards in 2×3 grid).
- `docs/main.js` — imports and calls `mountSurveyingTabs(playgroundCard)` before binding tab-switching listeners.
- `docs/styles.css` — added responsive styles for `.demo-presets`, `.demo-controls`, `.demo-split`, `.demo-textarea`, `.demo-error`, `.demo-metrics`, and `.demo-table`.
- `tests/site-surveying-demos.test.ts` — 19 TDD unit tests covering presets, `L2`/`L1`/`Huber`, `lockBearings`, `distanceScaling`, `0° / 360°` wrapping in `D.MMSS` mode, error handling, and TSV round-tripping.

## Steps to verify
1. Run `npm run serve` (or serve `docs/`) and open `index.html`.
2. Verify the **Key ideas to know before you start** section shows 6 cards in a 2×3 grid (including **Locking measurements** and **Distance scaling**).
3. Click the **Traverse** tab in `#playground`:
   - Confirm the *Closed 4-leg square* preset renders a North-up SVG plan (dashed observed + solid adjusted + red misclosure gap), Misclosure cards, and adjusted legs/residuals table.
   - Switch to *Open between 2 Fixed Points* and verify it closes onto `(1200, 2100)`.
   - Toggle `D.MMSS` ↔ `Decimal degrees`, `L2` / `L1` / `Huber`, `lockBearings`, and `Distance scaling`, then click **Copy Results for Excel (TSV)**.
   - Paste bad input (e.g., `abc\t100` or `45.7500\t100`) and confirm an inline error banner appears without erasing your pasted text.
4. Click the **Network** tab:
   - Observe the flagship 4-sided block + 2 cross-ties with `+0.50 m` blunder on `A–C`.
   - Switch **Method** from `L2` → `L1` → `Huber` and confirm `A–C` absorbs almost the entire blunder under `L1` (highlighted in red) while perimeter legs drop near `0.0000 m`.
   - Paste a disconnected station (e.g., `X\tY\t0\t50`) and confirm a friendly inline error banner displays without crashing the tab.
5. Check `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color` passes.

## Overseer note [2026-12-20]
- Strategic review (`Review: gate`): Clean, modular Traverse & Multi-Loop Network calculators with `L2`/`L1`/`Huber`, `D.MMSS`, `lockBearings`, `distanceScaling`, live 2D North-up SVG plans, and the 6 Key Ideas cards (2×3 grid). Flagship blunder preset cleanly demonstrates L1 blunder isolation vs L2 smearing. Combined with Ticket 10 on preview branch `agent/09-10-interactive-demos` for single-command CEO review via `npm run serve`.

## Verification brake
- [x] Fresh `/verify-simon` subagent audit (`c_45d88e8f9793ca6c`) on `ae20c2d..294faba`: **PASS** (`npm run typecheck`, `npm run build`, `npm run build:site`, `npx vitest run --no-color` — 12/12 files, 174/174 tests; `npm pack --dry-run` excludes `docs/` and `scripts/`; zero blocking findings).

## Code improvement opportunities
- Add a separate **Copy Stations TSV** button on the Network tab alongside the legs TSV button (`stationsTsv` is already returned by `runNetworkDemo`).
- Add editable `startPoint` / `endPoint` coordinate inputs on the Traverse tab for users pasting custom open traverses.
- Ticket 11 can extract shared header/footer partials across `docs/index.html` and `docs/api.html`.

## Completion checklist (do not skip)
- [x] TDD failing tests first at agreed seam (`testing.md`)
- [x] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [x] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [x] Set status per `Review:` tier (`gate` → `ready-for-review`) & commit

## Fixes (2026-12-20)

### Issues identified
1. **Result tables showed raw packed `D.MMSS` (`45.3015`) instead of human-readable `D° MM’ SS”` (`45° 30’ 15”`)**, including bearing residuals.
2. **Copy polish:** Rename user-facing `"Presets"` / `"Preset"` labels to `"Examples"` / `"Example"` and replace `"Pre-loaded..."` with `"The following example..."`.
3. **Hardening:** Check `!doc.querySelector('parsererror')` in `mountSvg()` alongside the Ticket 08 XML fix.

### Fix checklist
- [x] Added `formatDmsSeconds()`, `formatBearingDisplay()`, and `formatBearingResidualDisplay()` in `docs/playground/surveying-demos.js` (using `°`, `’`, `”`, whole seconds when exact or 1 decimal place for sub-second precision, and wrapping `0° / 360°` cleanly).
- [x] Kept `formatBearing()` / `formatBearingResidual()` numeric `D.MMSS` output in `*Tsv` fields so `formatTsv()` stays numeric for Excel paste round-tripping.
- [x] Updated `buildLegsTable()` header unit label from `D.MMSS` to `DMS` when `dmsMode` is enabled (decimal mode still shows `°` and decimal degrees).
- [x] Renamed `'Presets:'` → `'Examples:'`, `'Pre-loaded with...'` → `'The following example is...'`, and `'Reset preset'` → `'Reset example'` (keeping exported JS symbols `TRAVERSE_PRESETS` / `NETWORK_PRESETS` unchanged).
- [x] Added `!doc.querySelector('parsererror')` guard to `mountSvg()`.
- [x] Updated `tests/site-surveying-demos.test.ts` to assert strict XML 1.0 well-formedness, `D° MM’ SS”` table formatting (including `0° / 360°` wrapping and signed/zero residuals), decimal mode, and numeric TSV round-trip values.

### Fix verification
- [x] Fresh `/verify-simon` subagent audit (`c_e39676d31b1d4b9b`) on `947db2b..HEAD`: **PASS** (`13/13` test files, `194/194` tests passing; zero blocking findings).
- *Non-blocking opportunity:* Share the `totalTenths` → `(deg, min, sec)` decomposition helper between `formatBearingDisplay()` and `formatBearingResidualDisplay()`.
