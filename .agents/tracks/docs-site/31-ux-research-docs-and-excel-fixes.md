# 31 — UX Research Action Pack: Excel Columns, Tab Names, Native D.MMSS, `.mjs` Setup & ESL Polish

- **Status:** ready
- **Type:** fix
- **Review:** auto
- **Track:** docs-site
- **Created:** 2026-12-22
- **Source:** [UX User Research Report (2026-12-22)](../../reviews/ux-research-2026-12-22.md)

## Goal
Fix all clear, self-contained P0/P1/P2 findings from the clean-room `/ux-research` audit so both non-developer surveyors/students and JS/TS developers hit zero avoidable stumbling blocks:
1. **P0-2 (`docs/guide-excel.md`):** Fix the wrong Excel paste column order for **Fenceline Fit** (formerly listed as `Polygon` with 3 columns) to match the live 6-column parser (`Label, Measured East, Measured North, Target East, Target North, optional Tolerance`), and verify every calculator's column table matches `docs/playground/paste-tables.js` / `shapes-curves-demos.js` / `surveying-demos.js` verbatim.
2. **P1-2 (`docs/guide-excel.md`):** Explicitly note in Step 3 that the browser **Traverse** and **Network** calculators default to **`D.MMSS` (`45.3015`)** natively (with a toggle for decimal degrees), and that `dms()` / `toDms()` are only needed when writing JavaScript/TypeScript code.
3. **P1-3 (`docs/start-web.md`, `docs/guide-excel.md`):** Align all calculator tab names verbatim with the live homepage UI (`Line & Curve Fit`, `Traverse`, `Network`, `Fenceline Fit`, `Right Triangle`, `Formula Examples`).
4. **P1-1 & P2-5 (`README.md`, `docs/playground/code-snippet.js`):** Add a crisp 1-line `.mjs` / `"type": "module"` note under `README.md`'s Install & Import section, and prepend `// Run: npm install least-squares-plus  (save as adjust.mjs)` to generated **Show code** snippets in `docs/playground/code-snippet.js` (updating `tests/site-code-snippets.test.ts` accordingly).
5. **P2-2 & P2-3 (`docs/start-code.md`, `README.md`):** Standardize the jsDelivr CDN URL to `@0.1/+esm` in `docs/start-code.md` (matching `README.md` and `PlaygroundApp.vue`), and align `README.md`'s `dms(45.3015)` comment to exact Node 22 output (`45.504166666666656`).
6. **P2-1 (`docs/learn-why.md`, `docs/learn-core.md`, `docs/learn-loss.md`, `docs/learn-curves.md`, `docs/learn-shapes.md`):** Keep the warm tone while pairing recurring English idioms (*"wiggle room"*, *"creep in"*, *"shrugs off"*, *"yank"*, *"veers off"*, *"bumped peg"*) with clear, literal everyday wording on first mention so 16-year-old ESL readers never stumble.

## Acceptance Criteria
- [ ] `docs/guide-excel.md` lists exact live column orders for every calculator tab (including 6-column **Fenceline Fit**) and highlights built-in browser `D.MMSS` support.
- [ ] `docs/start-web.md` and `docs/guide-excel.md` use exact live homepage tab labels (`Line & Curve Fit`, `Traverse`, `Network`, `Fenceline Fit`, `Right Triangle`, `Formula Examples`).
- [ ] `README.md` documents `.mjs` / `"type": "module"` under Install & Import and matches Node 22 output for `dms(45.3015)`.
- [ ] `docs/start-code.md` uses the consistent `@0.1/+esm` CDN URL.
- [ ] `docs/playground/code-snippet.js` prepends a 1-line install/`.mjs` comment to generated snippets (with tests updated).
- [ ] Idioms in `docs/learn-*.md` are paired with clear literal wording on first mention while preserving all existing tests (`docs-perfect`, `docs-visuals`, `package-and-readme`, `site-*`).
- [ ] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color` pass 100%.

## Completion checklist (do not skip)
- [ ] TDD failing tests first at agreed seam (`testing.md`)
- [ ] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [ ] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [ ] Set status per `Review:` tier (`auto` → `resolved`) & commit
