# 31 — UX Research Action Pack: Excel Columns, Tab Names, Native D.MMSS, `.mjs` Setup & ESL Polish

- **Status:** resolved
- **Type:** fix
- **Review:** auto
- **Track:** docs-site
- **Created:** 2026-12-22
- **Source:** [UX User Research Report (2026-12-22)](../../reviews/ux-research-2026-12-22.md)

## Goal
Fix all clear, self-contained P0/P1/P2 findings from the clean-room `/ux-research` audit so both non-developer surveyors/students and JS/TS developers hit zero avoidable stumbling blocks:
1. **P0-2 (`docs/guide-excel.md`):** Fix the wrong Excel paste column order for **Fenceline Fit** (formerly listed as `Polygon` with 3 columns) to match the live 6-column parser (`Label, Measured East, Measured North, Target East, Target North, optional Tolerance`), and verify every calculator's column table matches `docs/playground/table-paste.js` / `shapes-curves-demos.js` / `surveying-demos.js` verbatim.
2. **P1-2 (`docs/guide-excel.md`):** Explicitly note in Step 3 that the browser **Traverse** and **Network** calculators default to **`D.MMSS` (`45.3015`)** natively (with a toggle for decimal degrees), and that `dms()` / `toDms()` are only needed when writing JavaScript/TypeScript code.
3. **P1-3 (`docs/start-web.md`, `docs/guide-excel.md`):** Align all calculator tab names verbatim with the live homepage UI (`Line & Curve Fit`, `Traverse`, `Network`, `Fenceline Fit`, `Right Triangle`, `Formula Examples`).
4. **P1-1 & P2-5 (`README.md`, `docs/playground/code-snippet.js`):** Add a crisp 1-line `.mjs` / `"type": "module"` note under `README.md`'s Install & Import section, and prepend `// Run: npm install least-squares-plus  (save as adjust.mjs)` to generated **Show code** snippets in `docs/playground/code-snippet.js` (updating `tests/site-code-snippets.test.ts` accordingly).
5. **P2-2 & P2-3 (`docs/start-code.md`, `README.md`):** Standardize the jsDelivr CDN URL to `@0.1/+esm` in `docs/start-code.md` (matching `README.md` and `PlaygroundApp.vue`), and align `README.md`'s `dms(45.3015)` comment to exact Node 22 output (`45.504166666666656`).
6. **P2-1 (`docs/learn-why.md`, `docs/learn-core.md`, `docs/learn-loss.md`, `docs/learn-curves.md`, `docs/learn-shapes.md`):** Keep the warm tone while pairing recurring English idioms (*"wiggle room"*, *"creep in"*, *"shrugs off"*, *"yank"*, *"veers off"*, *"bumped peg"*) with clear, literal everyday wording on first mention so 16-year-old ESL readers never stumble.

## Acceptance Criteria
- [x] `docs/guide-excel.md` lists exact live column orders for every calculator tab (including 6-column **Fenceline Fit**) and highlights built-in browser `D.MMSS` support.
- [x] `docs/start-web.md` and `docs/guide-excel.md` use exact live homepage tab labels (`Line & Curve Fit`, `Traverse`, `Network`, `Fenceline Fit`, `Right Triangle`, `Formula Examples`).
- [x] `README.md` documents `.mjs` / `"type": "module"` under Install & Import and matches Node 22 output for `dms(45.3015)`.
- [x] `docs/start-code.md` uses the consistent `@0.1/+esm` CDN URL.
- [x] `docs/playground/code-snippet.js` prepends a 1-line install/`.mjs` comment to generated snippets (with tests updated).
- [x] Idioms in `docs/learn-*.md` are paired with clear literal wording on first mention while preserving all existing tests (`docs-perfect`, `docs-visuals`, `package-and-readme`, `site-*`).
- [x] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color` pass 100%.

## Completion checklist (do not skip)
- [x] TDD failing tests first at agreed seam (`testing.md`)
- [x] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [x] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [x] Set status per `Review:` tier (`auto` → `resolved`) & commit

## Changes made 2026-12-22
- **Why:** Fix the self-contained P0/P1/P2 findings from the UX research audit so spreadsheet users, ESL learners, and Node.js/browser developers match the live parsers, tab labels, module setup, and exact Node 22 outputs.
- **Special things to note:**
  - Verified live Excel paste schemas directly against `docs/playground/table-paste.js`, `docs/playground/shapes-curves-demos.js`, and `docs/playground/surveying-demos.js`.
  - Kept `src/` and `docs/.vitepress/config.mts` untouched as instructed (reserved for Ticket 32).
- **Change outline:**
  - `docs/guide-excel.md`: Updated tab labels and column orders verbatim (`Line & Curve Fit`, `Traverse`, `Network` with separate Fixed Points & Legs paste boxes, and 6-column `Fenceline Fit`: `Label, Measured East, Measured North, Target East, Target North, Tolerance`), and clarified in Step 3 that browser `Traverse` and `Network` default to `D.MMSS` (`45.3015`) natively with a toggle for decimal degrees while `dms()`/`toDms()` are only needed in JS/TS code.
  - `docs/start-web.md`: Aligned all 6 calculator tab names verbatim with `PlaygroundApp.vue` (`Line & Curve Fit`, `Traverse`, `Network`, `Fenceline Fit`, `Right Triangle`, `Formula Examples`).
  - `docs/start-code.md`: Standardized the jsDelivr CDN URL from `@0.1.0/+esm` to `@0.1/+esm`.
  - `README.md`: Added a 1-line `.mjs` / `"type": "module"` note under **Install and import**, and aligned the `dms(45.3015)` comment to exact Node 22 output (`45.504166666666656`).
  - `docs/playground/code-snippet.js`: Added shared `SNIPPET_INSTALL_HEADER` (`// Run: npm install least-squares-plus  (save as adjust.mjs)`) to all 6 snippet builders (`buildTriangleSnippet`, `buildPolygonSnippet`, `buildCurveSnippet` across all 4 branches, `buildFormulaSnippet`, `buildTraverseSnippet`, `buildNetworkSnippet`).
  - `docs/learn-why.md`, `docs/learn-core.md`, `docs/learn-loss.md`, `docs/learn-curves.md`, `docs/learn-shapes.md`: Paired recurring English idioms (`creep in`, `wiggle room`, `bumped peg`, `yank`, `shrugs off`, `veers off`) with clear literal wording on first mention.
  - `tests/site-code-snippets.test.ts`, `tests/docs-perfect.test.ts`, `tests/package-and-readme.test.ts`: Added TDD assertions for every acceptance criterion above.

## Steps to verify
1. Run `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color` and confirm 18/18 test files (330/330 tests) pass.
2. Open `docs/guide-excel.md` and compare the Step 1 table row-by-row with the live playground tabs (`Line & Curve Fit`, `Traverse`, `Network`, `Fenceline Fit`), including pasting the 6-column `POLYGON_PRESET_TEXT` order into **Fenceline Fit**.
3. Open `docs/guide-excel.md` Step 3 and verify it states that browser **Traverse** and **Network** default to `D.MMSS` natively (with decimal toggle) and `dms()`/`toDms()` are only needed in code.
4. Open any calculator on the built site, expand **Show code**, and verify line 1 reads `// Run: npm install least-squares-plus  (save as adjust.mjs)`.
5. Check `README.md` (`.mjs` / `"type": "module"` note + `45.504166666666656` comment), `docs/start-code.md` (`@0.1/+esm`), `docs/start-web.md` (all 6 live tab names), and `docs/learn-*.md` (literal idiom glosses).

## Verification brake
- **2026-12-22:** Fresh `/verify-simon` audit (`Subagent ID: c_54f02429517790cd`) returned **PASS** (`BASE_SHA: 6b3f2a6`). Verified every Excel paste column schema against live parsers, verified native `D.MMSS` default, exact live tab names, Node 22 `dms(45.3015) = 45.504166666666656`, `@0.1/+esm` CDN tag, `SNIPPET_INSTALL_HEADER` valid ESM syntax across all builders, zero `"Plain English"` matches, untouched `src/` & `config.mts`, and `18/18` test files (`330/330` tests) passing.

## Code improvement opportunities
- `tests/package-and-readme.test.ts` currently asserts the literal string `'45.504166666666656'` for `dms(45.3015)`; optionally importing `dms` directly from `dist/index.js` would keep the check automatically synced if formatting/precision ever changes.
- `docs/guide-excel.md` Step 3 has a slight wording repetition (`"only needed when writing JavaScript/TypeScript code"`) that can be tightened in a future copy pass.
