# 18 — Docs Content Part 3: Guides, Complete Reference (`api.html`) & Automated Coverage

- **Status:** ready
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
- [ ] Write pages + verify case studies in Node 22
- [ ] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [ ] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [ ] Set status per `Review:` tier (`auto` → `resolved`) & commit
