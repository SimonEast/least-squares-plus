# 18 — Docs Content Part 3: Guides, Complete Reference (`api.html`) & Automated Coverage

- **Status:** resolved
- **Type:** docs
- **Review:** auto
- **Track:** docs-site
- **Blocked by:** 17
- **Created:** 2026-12-20

## Goal
Complete the `/perfect-docs` site with two task-oriented Guides (**Excel Data Workflow** and **Real-World Case Studies**), upgrade `docs/api.html` to cover **every single public runtime export, option, parameter, return field, and error condition** with Learn cross-links, tighten `tests/docs-perfect.test.ts` to enforce 100% export coverage, and link the new documentation cleanly from `README.md` and `docs/index.html`.

## Pages to Create / Upgrade
1. **`docs/guide-excel.html` (`data-page="guide-excel"`)** — *Guide: Cleaning Up Excel Data (and Moving to Code)*
   - Step-by-step spreadsheet workflow: preparing clean tab-separated columns, copying/pasting into the calculators, handling `D.MMSS` vs decimal degrees, locking rows with tolerance `0`, copying adjusted results back to Excel, spotting blunders by sorting residuals, and deciding when to switch to a repeatable Node.js script via **Show code**.
2. **`docs/guide-cases.html` (`data-page="guide-cases"`)** — *Guide: Real-World Case Studies (Surveying & Beyond)*
   - 4 worked, end-to-end case studies executed against `dist/index.js` in Node 22:
     1. **Closed boundary traverse with one shaky long leg** (surveying — `adjustTraverse`, `distanceScaling: 'proportional'`, `dms`).
     2. **Thermistor / sensor calibration curve** (engineering/lab — `fitPolynomial`, comparing degrees 2, 3, and 5, showing overfitting in action).
     3. **Fenceline & building set-out with one bumped peg** (construction/surveying — `fitPolygon` comparing `l2` vs `huber` vs `l1`).
     4. **Everyday pricing / fuel-economy dataset with one data-entry typo** (research/general — `fitLinear` vs `fitLinearL1` vs `huber`).
3. **Upgrade `docs/api.html` (`data-page="api"`)** — *Complete Reference*
   - Ensure every runtime export in `src/index.ts` has its own `id="<exportName>"` entry (`VERSION`, `adjust`, `dms`, `toDms`, `adjustTraverse`, `adjustNetwork`, `adjustRightTriangle`, `fitPolygon`, `fitLinear`, `fitLinearL1`, `fitNonlinear`, `fitPolynomial`).
   - Document every option/parameter (`loss`, `k`, `maxIterations`, `costTolerance`, `stepTolerance`, `gradientTolerance`, `lockBearings`, `distanceScaling`, `degree`, `tolerances`, `initialParams`, etc.), exact return values, thrown validation errors, and link every entry back to its concept home in Learn!
4. **Update `README.md` & `docs/index.html`:**
   - Add a clean link in `README.md` pointing to the new Learn & Guides documentation (`start-code.html`, `learn-why.html`, `guide-cases.html`).
   - Ensure `docs/index.html` links smoothly into the new docs.
5. **Enforce Full Export Coverage in `tests/docs-perfect.test.ts`:**
   - Assert every runtime export in `src/index.ts` has an `#exportName` heading anchor in `docs/api.html`, and every entry links back to at least one `learn-*.html` page.

## Global Constraints
- High-school-maths clarity; short declarative sentences; follow `GLOSSARY.md` strictly; never write `"Plain English"`.
- Every case-study code example verified by executing it against `dist/index.js` in Node 22!

## Acceptance Criteria
- [ ] `docs/guide-excel.html`, `docs/guide-cases.html`, and upgraded `docs/api.html` built cleanly via `npm run build:site`.
- [ ] Every runtime export in `src/index.ts` has a complete entry in `docs/api.html` with parameters, return fields, errors, and Learn cross-links.
- [ ] `tests/docs-perfect.test.ts` enforces 100% runtime export coverage, internal link/anchor integrity, Learn cross-links, and `docs/urls.txt` parity.
- [ ] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run` all pass 100%.

## Completion checklist (do not skip)
- [x] Write pages + verify case studies in Node 22
- [x] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [x] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [x] Set status per `Review:` tier (`auto` → `resolved`) & commit

## Changes made [2026-12-20]
- **Why:** Complete the `/perfect-docs` site with task-oriented Guides (`guide-excel.html`, `guide-cases.html`), full Reference coverage of all 12 runtime exports (`api.html`), `README.md` doc links, and strict automated enforcement in `tests/docs-perfect.test.ts` and `tests/site-smoke.test.ts`.
- **Special things to note:**
  - Every worked numeric case study in `docs/guide-cases.html` was executed directly in Node 22 against `dist/index.js` and copied verbatim.
  - Preserved the exact Huber description phrase in `docs/api.html` (`blends L2 for small errors with L1 past cutoff <code>k = 1.345</code>`) asserted by `tests/site-dom-integration.test.ts`.
  - Zero edits were made to `src/`; `docs/lib/` and `docs/urls.txt` were cleanly regenerated via `npm run build:site`.
- **Change outline:**
  - Added `docs/guide-excel.html` (`data-page="guide-excel"`) covering tab-separated Excel columns, pasting, `D.MMSS` vs decimal degrees, locking with `0`, sorting Residuals to spot blunders, and graduating to Node.js via **Show code**.
  - Added `docs/guide-cases.html` (`data-page="guide-cases"`) with 4 anchored case studies (`#case-traverse`, `#case-calibration`, `#case-fenceline`, `#case-pricing`) verified against `dist/index.js`.
  - Upgraded `docs/api.html` (`data-page="api"`) so all 12 runtime exports (`VERSION`, `adjust`, `dms`, `toDms`, `adjustTraverse`, `adjustNetwork`, `adjustRightTriangle`, `fitPolygon`, `fitLinear`, `fitLinearL1`, `fitPolynomial`, `fitNonlinear`) have `<h3 id="<exportName>">` entries with exact signatures, parameters/options, return fields, thrown validation errors, and `./learn-*.html` cross-links.
  - Added a concise **Full Documentation** section to `README.md`.
  - Cleared `PENDING_PAGES` and `PENDING_EXPORTS` in `tests/docs-perfect.test.ts` and `pendingDocsPages` in `tests/site-smoke.test.ts`, and added a test enforcing that every runtime export entry in `docs/api.html` links back to at least one `learn-*.html` page.

## Steps to verify
1. Run `export PATH="/home/spark/.local/node22/bin:$PATH" && npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run` and confirm 17/17 test files (279/279 tests) pass and `npm pack` excludes `docs/` and `scripts/`.
2. Open `docs/guide-excel.html`, `docs/guide-cases.html`, and `docs/api.html` via `npm run serve` (or a local HTTP server).
3. Verify sidebar active state and prev/next pagination links connect `learn-shapes.html` → `guide-excel.html` → `guide-cases.html` → `api.html`.
4. Spot-check the 4 case-study anchor links (`#case-traverse`, `#case-calibration`, `#case-fenceline`, `#case-pricing`) and jump links on `docs/api.html` for all 12 exports.

## Code improvement opportunities
- Consider adding an automated check in `tests/docs-perfect.test.ts` that verifies inline `<code>exportName</code>` mentions in Learn and Guides are wrapped in `<a href="./api.html#exportName">`, matching the full cross-link rule in `perfect-docs/links.md`.
- Consider extracting and executing the `<pre class="code-block">` JavaScript snippets in `docs/guide-cases.html` automatically in Vitest (similar to `tests/package-and-readme.test.ts`) so future solver tweaks cannot silently drift guide output tables.

## Verification brake
- **2026-12-20 — PASS (Batched Tickets 15–18)** (`Subagent ID: c_6bd8d6ec42ed064b`): Independent `/verify-simon` + `/perfect-docs` technical accuracy & low-jargon style audit against `2798302..HEAD` confirmed zero blocking issues, 9/9 worked JS examples matched Node 22 verbatim, 100% export coverage & Learn cross-links, `17/17` Vitest files / `279/279` tests passing, and `npm pack --dry-run` clean (30 files / `53.5 kB`). Low-jargon polish feedback applied before merge.
