# 08 — Shared Excel Paste/Copy & SVG Plot Engine (Interactive Demo Foundation)

- **Status:** ready-for-review
- **Type:** feature
- **Review:** batch
- **Track:** showcase-site
- **Blocked by:** 7
- **Created:** 2026-12-20

## Goal
Build the shared, framework-free client-side foundation that powers all interactive browser calculators on the showcase site: a resilient **Excel/spreadsheet paste & copy-back engine** (`parseTablePaste`, `formatTsv`) and a lightweight **SVG Plot Engine** (`renderPlanPlot`, `renderScatterPlot`, `renderTrianglePlot`) with zero runtime dependencies and full Vitest unit coverage.

## Global Constraints
- **100% Client-Side & Zero External Dependencies:** Pure ES2022 browser JavaScript/TypeScript; no backend, no CDN charting libraries, no `eval()` or `new Function`.
- **Canonical Vocabulary:** Follow root `GLOSSARY.md` strictly (**Measurement**, **Tolerance**, **Residual**, **Bearing**, **D.MMSS**, **Station**, **Fixed Point**, **Leg**, **Traverse**, **Misclosure**, **Network**).
- **Safe SVG Rendering:** Build SVG elements/strings with escaped text and validated finite numbers (never inject raw user strings into `innerHTML`).
- **TDD First:** Write failing Vitest unit tests for the paste parser, TSV formatter, and SVG geometry/viewport projections before implementing the modules.

## Interfaces
- **Consumes:**
  - `dms`, `toDms` from `least-squares-plus` (for optional `D.MMSS` column parsing/formatting)
  - Site layout/CSS tokens established in Ticket `07` (`docs/` or `site/` — align to the exact folder Ticket `07` creates)
- **Produces:**
  - `parseTablePaste(rawText, schema) -> { rows: ParsedRow[], errors: RowParseError[], delimiter: 'tab' | 'comma' | 'whitespace', skippedHeader: boolean }`
  - `formatTsv(headers, rows) -> string` (Excel-ready tab-separated text with CRLF/LF clean rows)
  - `renderPlanPlot(data, options?) -> string` (responsive SVG string for 2D Easting/Northing traverses, networks, and fenceline overlays — before vs after, station labels, fixed-point markers, misclosure vector, legend)
  - `renderScatterPlot(data, options?) -> string` (responsive SVG string for `(x, y)` scatter points, fitted line/curve polyline, and residual drop-lines)
  - `renderTrianglePlot(data, options?) -> string` (responsive SVG string for observed vs adjusted right triangle with side labels and right-angle square)

## What to Build
1. **Excel Paste & Copy Engine (`site/lib/table-paste.ts` or `js` matching Ticket 07's structure):**
   - Auto-detects tab (Excel/Google Sheets default), comma (CSV), or multi-space delimiters.
   - Detects and skips an optional header row (when the first non-empty row contains non-numeric text labels in numeric columns).
   - Ignores trailing blank lines and trims whitespace; handles Windows `\r\n` and macOS/Linux `\n`.
   - Supports optional unit/symbol stripping on numeric fields (e.g., `100.2m` → `100.2`, `45°` → `45`) and optional `D.MMSS` bearing mode (`dms()`).
   - Returns structured per-row errors (`{ rowNumber, column, rawValue, message }`) in everyday English instead of throwing on the first bad cell so the UI can highlight exact broken rows.
   - `formatTsv(headers, rows)` produces clean tab-separated output that pastes straight back into Excel without mangling numbers.
2. **Lightweight SVG Plot Engine (`site/lib/svg-plots.ts`):**
   - Pure-function SVG builders returning clean, accessible `<svg viewBox="...">` markup (easy to unit-test in Node/Vitest without a headless browser!).
   - **`renderPlanPlot`**: Equal-aspect 2D Easting (X-right) / Northing (Y-up!) projection with automatic padding, optional grid/scale bar, before-adjustment dashed lines, after-adjustment solid lines, distinct markers for **Fixed Points** (triangle/square) vs free **Stations** (circle), optional highlighted **Misclosure** gap or blunder leg, and clean non-overlapping labels.
   - **`renderScatterPlot`**: Auto-scaled `(x, y)` axes with tick labels, observed data dots, smooth fitted curve polyline, and subtle vertical **Residual** bars.
   - **`renderTrianglePlot`**: Proportional right-triangle diagram showing observed (dashed) vs adjusted (solid) sides `a`, `b`, `c` and the `90°` corner marker.
   - **Degenerate-input guard**: Never emits `NaN`, `Infinity`, or zero-width `viewBox` when all points are identical, collinear, or empty (falls back to a polite empty-state SVG message).

## In Scope / Out of Scope
- **In scope:** Reusable parser, TSV formatter, pure-function SVG plotters, clipboard copy helper wrapper, and comprehensive Vitest unit tests.
- **Out of scope:** Wiring the individual calculator tabs and HTML forms (handled in Ticket `09` and Ticket `10`); interactive pan/zoom/drag inside SVG plots (keep plots crisp, responsive, and lightweight for v0.1).

## Review Focus (#1 Failure Mode & Edge Cases)
- **#1 Failure Mode:** Messy real-world Excel pastes (header rows, trailing blank lines, mixed commas/tabs, `D.MMSS` bearings like `45.3015` vs decimal degrees, or accidental text in a numeric cell) causing silent `NaN`s or cryptic errors.
  - *Mitigated by:* Dedicated `parseTablePaste()` with strict finite-number checks and row-indexed errors.
- **Implied Failure Modes Pinned to Tests:**
  1. **Inverted Northing axis in SVG:** SVG Y grows downward while surveying **North** grows upward — pin a unit test verifying a point with larger `north` gets a *smaller* SVG `y` coordinate.
  2. **Zero-span bounding box (`NaN` in `viewBox`):** All points at the exact same `(east, north)` or identical `x` values — pin a test asserting zero `NaN`/`Infinity` in returned SVG.
  3. **XSS / HTML injection via pasted station names:** A station named `<script>alert(1)</script>` — pin a test verifying `<`, `>`, `&`, `"` are XML-escaped in SVG output.
  4. **Mixed delimiters & trailing blanks from Excel:** CRLF lines with trailing empty tabs (`100\t200\t\r\n\r\n`) — pin a test verifying clean row count and zero phantom errors.
  5. **`D.MMSS` vs decimal toggle:** Verify `45.3015` parses as `45.504166...°` when `dmsMode: true` and `45.3015°` when `dmsMode: false`.

## Implementation Plan
1. Align output folder/build setup with Ticket `07`'s showcase site layout.
2. Write failing Vitest tests in `tests/site-paste-and-plots.test.ts` covering all 5 failure modes above plus happy paths for `parseTablePaste`, `formatTsv`, `renderPlanPlot`, `renderScatterPlot`, and `renderTrianglePlot`.
3. Implement `parseTablePaste` + `formatTsv` and confirm parser tests pass.
4. Implement `renderPlanPlot`, `renderScatterPlot`, and `renderTrianglePlot` and confirm all SVG tests pass.
5. Run `npm run typecheck`, `npm run build`, and `npx vitest run --no-color`.

## Acceptance Criteria
- [x] `parseTablePaste()` handles TSV, CSV, optional headers, CRLF, trailing blank lines, optional `D.MMSS` conversion, and returns clear row-level errors without throwing on messy input.
- [x] `formatTsv()` generates clean tab-separated text ready to paste back into Excel.
- [x] `renderPlanPlot()`, `renderScatterPlot()`, and `renderTrianglePlot()` render valid, XML-escaped, North-up SVG with zero `NaN`/`Infinity` even on degenerate inputs.
- [x] All new and existing Vitest tests pass (`npm run typecheck`, `npm run build`, `npx vitest run --no-color`).

## Changes made (2026-12-20)
- **Why:** Tickets 09 and 10 need a shared, zero-dependency browser paste/copy parser and SVG plot engine that handle messy Excel inputs and render safe North-up surveying/curve-fitting plots.
- **Special things to note:**
  - Pure ES2022 browser modules live under `docs/playground/` and import `dms` via subpath-safe relative ESM (`../lib/index.js`).
  - Zero Node APIs, zero external dependencies, zero `eval()`/`new Function`, and strict XML escaping (`&`, `<`, `>`, `"`, `'`) on all SVG text and attributes.
  - Rows with any parse error are excluded from `rows` while every broken cell is reported in `errors` (using 1-based non-empty line numbers).
- **Change outline:**
  - `docs/playground/table-paste.js` — exports:
    - `parseTablePaste(rawText, schema)` where `schema` is `{ columns: Array<{ key, label?, type?: 'string' | 'number' | 'bearing' | 'boolean', required?, defaultValue?, dmsMode?, stripUnits?, min?, max? }>, dmsMode?: boolean, delimiter?: 'tab' | 'comma' | 'whitespace', skipHeader?: 'auto' | boolean }` → `{ rows, errors, delimiter, skippedHeader }`.
    - `formatTsv(headers, rows)` accepting array rows or object rows keyed by `headers` → clean LF tab-separated string with tabs/newlines sanitized inside cells.
  - `docs/playground/svg-plots.js` — exports:
    - `renderPlanPlot(data, options?)` where `data` is `{ stations: [{ id, east, north, fixed? }], observedStations?, observedLegs?, adjustedLegs?, misclosure?: { from, to, label? }, polygon?: { observed?, adjusted? } }`, and `options` is `{ width, height, padding, title, showGrid, showLabels, showLegend, emptyMessage }`.
    - `renderScatterPlot(data, options?)` where `data` is `{ points: [{ x, y, label?, outlier? }], curve?: [{ x, y }] }`, and `options` is `{ width, height, padding, title, xLabel, yLabel, showGrid, showResiduals, emptyMessage }`.
    - `renderTrianglePlot(data, options?)` where `data` is `{ observed?: { a, b, c? }, adjusted: { a, b, c? } }`, and `options` is `{ width, height, padding, title, labels?: { a, b, c }, unit, emptyMessage }`.
  - `tests/site-paste-and-plots.test.ts` — 18 Vitest unit tests covering all 5 failure modes from `## Review Focus` plus happy paths and degenerate inputs.

## Steps to verify
1. Run `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color`.
   - Confirm `tests/site-paste-and-plots.test.ts` passes all 18 tests and all 11 test files (155 tests) pass.
2. Run `npm pack --dry-run` and confirm neither `docs/` nor `scripts/` appears in the tarball.
3. Spot-check the edge cases covered in `tests/site-paste-and-plots.test.ts`:
   - North-up Y inversion (`NORTH` station has a smaller SVG `y` than `SOUTH`).
   - Zero-span bounding box (identical station coords / identical scatter coords / zero-or-negative triangle sides) emits zero `NaN`/`Infinity`.
   - XSS escaping (`<script>alert("xss")</script> & 'test'` is XML-escaped in station labels and titles).
   - Excel CRLF + trailing empty tabs (`100\t200\t\r\n\r\n`) produce clean row counts and zero phantom errors.
   - `45.3015` parses as `45.504166...` when `dmsMode: true` and `45.3015` when `dmsMode: false`.

## Code improvement opportunities
- Add a small browser clipboard helper (`copyTsvToClipboard(headers, rows)`) in `docs/playground/` when Tickets 09/10 wire up the Copy buttons, with fallback for non-HTTPS contexts.
- Add an optional `showScaleBar` option to `renderPlanPlot()` once real-world traverse/network demos in Ticket 09 validate preferred bar intervals.
- Consider adding a `formatNumber(value, decimals)` or optional `toDms()` export helper in `table-paste.js` if Tickets 09/10 need repeated DMS formatting on TSV copy-back.

- (Low, from `/verify-simon`) Share `safeW`/`safeH` positive-dimension guards between `renderEmptySvg()` and `wrapSvg()` in `docs/playground/svg-plots.js`.

## Verification brake
- [x] Fresh `/verify-simon` subagent audit (`c_13223d9dcc27dc55`) on `c9f5ffd..88a2d31`: **PASS** (`npm run typecheck`, `npm run build`, `npm run build:site`, `npx vitest run --no-color` — 11/11 files, 155/155 tests; `npm pack --dry-run` excludes `docs/` and `scripts/`; zero blocking findings).

## Completion checklist (do not skip)
- [x] TDD failing tests first at agreed seam (`testing.md`)
- [x] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [x] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [x] Set status per `Review:` tier (`batch` → `ready-for-review`) & commit

## Fixes (2026-12-20)

### Issue identified
- **SVG diagrams broken across all tabs (critical bug):** Every generated SVG failed `DOMParser().parseFromString(svgString, 'image/svg+xml')` with a `<parsererror>` (`not well-formed (invalid token)`).

### Reproduction & root cause
- **Repro:** Call `renderTrianglePlot({ adjusted: { a: 3, b: 4, c: 5 } })` and inspect the opening `<svg>` tag:
  `style="width:100%;height:auto;display:block;font-family:system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;background:#ffffff;..."`
- **Root cause:** `FONT_FAMILY` in `docs/playground/svg-plots.js` contained unescaped double quotes (`"Segoe UI"`) and was interpolated raw into double-quoted XML `style="..."` attributes in both `wrapSvg()` and `renderEmptySvg()`.
- **Why it crept in undetected:** `tests/site-paste-and-plots.test.ts` checked `<svg` / `</svg>`, `viewBox`, and `NaN`/`Infinity` with regexes instead of parsing generated SVG strings with a strict XML parser.

### Fix checklist
- [x] Replace `"Segoe UI"` with `'Segoe UI'` in `FONT_FAMILY` in `docs/playground/svg-plots.js`.
- [x] Escape the full `style` attribute value via `escapeXml()` via a shared `rootSvgStyle()` helper in both `wrapSvg()` and `renderEmptySvg()`.
- [x] Audit the rest of `docs/playground/svg-plots.js` (all dynamic text/attributes go through `escapeXml()`, all numbers through `fmt()`, all colors from `COLORS`).
- [x] Harden `mountSvg()` in both `docs/playground/surveying-demos.js` and `docs/playground/shapes-curves-demos.js` to check `!doc.querySelector('parsererror')` before importing the SVG node.
- [x] Add strict XML 1.0 well-formedness validation (`xml.etree.ElementTree.fromstring` via `execFileSync('python3', ...)`) across `tests/site-paste-and-plots.test.ts`, `tests/site-surveying-demos.test.ts`, and `tests/site-shapes-curves-demos.test.ts`.

### Process reflection
- String-based SVG/XML tests that only use `.toContain('<svg')` miss attribute-quoting errors that break real browsers' strict `image/svg+xml` parser. Always validate generated XML/SVG markup with a real XML parser in unit tests (zero-dep `python3` `ET.fromstring` works reliably in Node CI).


### Fix verification
- [x] Fresh `/verify-simon` subagent audit (`c_e39676d31b1d4b9b`) on `947db2b..HEAD`: **PASS** (`13/13` test files, `194/194` tests passing; strict XML 1.0 verified; zero blocking findings).
- *Non-blocking opportunity:* Extract duplicated `expectWellFormedXml()` test helper into a shared test utility.
