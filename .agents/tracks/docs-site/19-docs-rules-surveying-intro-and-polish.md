# 19 — Docs Rules, Surveying Intro Page, Core Concept Polish & Mobile Paste Flexibility

- **Status:** ready
- **Type:** docs
- **Review:** auto
- **Track:** docs-site
- **Blocked by:** none
- **Created:** 2026-12-21

## Goal
Apply CEO's docs review feedback cleanly across the site: wire `.agents/docs-rules.md` into `AGENTS.md`, remove redundant boilerplate (`"What this assumes: nothing."` and `"What this unlocks"` boxes), add a search-friendly **`docs/using-least-squares-in-surveying.html`** intro page, enrich Learn explanations (L2 ≈ mean / L1 ≈ median, why L2 beats L1 on clean data, `cost`/`score`, common textbook synonyms, why a right triangle is a curved/non-linear problem, duplicate measurements), and make comma/space input effortless for mobile/desktop users (including mixed-delimiter paste handling).

## What to Build
1. **Docs Rules Integration (`AGENTS.md`):**
   - Add a one-line pointer under `## Documentation & Website Sync Mandate` to `.agents/docs-rules.md` so every future docs edit and verifier checks against it.
2. **Remove Boilerplate Across Docs (`docs/*.html`):**
   - Remove `"What this assumes: nothing."` callouts from `docs/start-web.html` and `docs/start-code.html`.
   - Remove `"What this unlocks"` callout boxes across all `docs/learn-*.html` pages (replace with natural one-line transitions or let prev/next pagination handle it).
   - Feel free to tighten any stiff wording you encounter while editing.
3. **New Search-Friendly Intro Page (`docs/using-least-squares-in-surveying.html`, `data-page="using-least-squares-in-surveying"`):**
   - Title & `<h1>`: **Using Least Squares in Surveying**
   - Friendly, low-maths overview aimed at surveyors searching Google: why field measurements never close to exact zero, how weighted least squares (L2) and blunder-resistant L1/Huber clean up traverses, multi-loop networks, and fencelines, with clear links out to the online calculators (`index.html#playground`), `learn-why.html`, `learn-core.html`, `learn-loss.html`, `learn-surveying.html`, `learn-shapes.html`, `guide-excel.html`, and `guide-cases.html#case-traverse`.
   - Add it to `DOCS_NAV` in `scripts/build-site.mjs` and `site-partials/docs-sidebar.html` (under **Guides** or **Quick Starts**).
4. **Concept Enrichments (following `.agents/docs-rules.md`):**
   - **Common textbook synonyms:** Briefly note in `learn-core.html` (and `using-least-squares-in-surveying.html`) that a **Measurement** is sometimes called an *observation*, a **Bearing** an *azimuth*, and a **Fixed Point** a *control point*, while keeping our `GLOSSARY.md` terms everywhere else.
   - **Define `cost` and `"score"` clearly** in `learn-core.html` (`cost` *is* the solver's total weighted disagreement score; smaller = closer agreement; `0` = exact fit).
   - **Why a right triangle is a "curved" (non-linear) problem:** Add a short, intuitive note (or collapsible `<details class="docs-aside">`) in `learn-core.html` / `learn-shapes.html` explaining that even though triangle sides are straight, squaring them in `a² + b² = c²` curves the relationship (like `y = x²`), so the solver takes a few small steps.
   - **L2 ≈ mean, L1 ≈ median + Why L2 beats L1 on clean data:** In `learn-loss.html`, clearly state that on a single repeated measurement L2 literally equals the **mean** (average) and L1 literally equals the **median** (middle value), and add a short section explaining why **L2 is better than L1 once blunders are removed** (uses every reading smoothly, lowest scatter, unique smooth answer vs L1's sensitivity to middle-point ties).
   - **Duplicate measurements (entering an input twice):** Add a clear, practical section in `learn-core.html` (or `guide-excel.html` with a link from `learn-core.html`) explaining exactly when measuring/entering an input twice works directly (`adjustNetwork`, `fitLinear`/`fitPolynomial`/`fitNonlinear`, `adjust`) and when it does NOT (`adjustTraverse` chains legs sequentially; `adjustRightTriangle` takes one `{ a, b, c }` object; `fitPolygon` pairs 1-to-1 with `plan` corners — average first or switch to `adjustNetwork`/`adjust`).
5. **Mobile & Desktop Non-Tab Input Support (`docs/playground/table-paste.js`, `docs/guide-excel.html`, playground hints):**
   - Confirm/harden `table-paste.js` so **mixed delimiters** work seamlessly (e.g. a user pastes tab-separated rows from Excel, then types a new row at the bottom on iPhone or desktop using commas or spaces — per-line delimiter fallback!). Add TDD unit tests in `tests/site-paste-and-plots.test.ts`.
   - Note clearly in `docs/guide-excel.html` and `docs/start-web.html` (and calculator paste placeholders if helpful) that **commas or spaces work just as well as tabs** — no Tab key needed on iPhone or desktop!

## Global Constraints
- Zero `innerHTML` / `eval` / `new Function` / Node imports in `docs/`.
- Do not edit `src/` math or public APIs in this ticket.
- Verify all worked JS examples against `dist/index.js` in Node 22.

## Acceptance Criteria
- [ ] `AGENTS.md` references `.agents/docs-rules.md`.
- [ ] Zero occurrences of `"What this assumes: nothing"` or `"What this unlocks"` in `docs/*.html`.
- [ ] `docs/using-least-squares-in-surveying.html` exists, is in `DOCS_NAV` + sidebar, and links cleanly to calculators, Learn, Excel guide, and Case Studies.
- [ ] `learn-loss.html`, `learn-core.html`, `learn-shapes.html`, and `guide-excel.html` cover L2≈mean/L1≈median, why L2 beats L1 on clean data, `cost`/score, textbook synonyms, why right triangles are non-linear, duplicate measurements, and comma/space input tips.
- [ ] `docs/playground/table-paste.js` handles mixed tab + comma/space rows cleanly with unit tests in `tests/site-paste-and-plots.test.ts`.
- [ ] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run` all pass 100%.

## Completion checklist (do not skip)
- [ ] TDD failing tests first (`table-paste.js` mixed delimiters + docs rules assertions)
- [ ] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [ ] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [ ] Set status per `Review:` tier (`auto` → `resolved`) & commit
