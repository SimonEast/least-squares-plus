# 16 — Docs Content Part 1: Quick Starts + Learn Chapters 1–3

- **Status:** resolved
- **Type:** docs
- **Review:** auto
- **Track:** docs-site
- **Blocked by:** 15
- **Created:** 2026-12-20

## Goal
Write the first 5 progressive, high-school-maths-friendly documentation pages following `/perfect-docs`: two Quick Starts (**Online Calculators** and **First Script with zero Node/npm background**) plus **Learn 1–3** (**Why Measurements Disagree**, **Measurements/Tolerances/Residuals/Convergence**, and **L2 vs L1 vs Huber**).

## Pages to Create
1. **`docs/start-web.html` (`data-page="start-web"`)** — *Quick Start: Online Calculators*
   - Zero install. Opening the right tab, pasting from Excel, reading residuals, switching loss modes, tapping **Show code** when ready. Links every concept to Learn and every export to `api.html`.
2. **`docs/start-code.html` (`data-page="start-code"`)** — *Quick Start: Running Your First Script (No Prior Coding Needed)*
   - Assumes reader has **never** installed Node.js or npm. Clear step-by-step: installing Node 22 LTS, opening a terminal, creating a folder, `npm init -y`, `npm install least-squares-plus`, saving `adjust.mjs` (copied from **Show code**), running `node adjust.mjs`. Plus a zero-install browser `<script type="module">` jsDelivr CDN option.
3. **`docs/learn-why.html` (`data-page="learn-why"`)** — *1. Why Measurements Disagree*
   - Problem-first arc (the only page that "sells"). Everyday examples: measuring a boundary twice, weighing ingredients, timing a sensor. Why averaging one number works — and why you need least squares when multiple measurements have to agree at once (like sides of a triangle or angles of a loop). No intimidating equations.
4. **`docs/learn-core.html` (`data-page="learn-core"`)** — *2. Measurements, Tolerances, Residuals & Convergence*
   - Unlocking concepts with stable heading anchors: `#measurement`, `#tolerance`, `#locking`, `#residual`, `#redundancy` (why you need more measurements than unknowns), `#convergence` (`converged`, `stopReason`, `costTolerance`, `stepTolerance`, `gradientTolerance`, `maxIterations`). Collapsible `<details>` Aside for readers curious about how the solver takes small downhill steps (Levenberg-Marquardt intuitive explanation — zero matrices required!).
5. **`docs/learn-loss.html` (`data-page="learn-loss"`)** — *3. L2 vs L1 vs Huber: Handling Noise and Blunders*
   - Tug-of-war analogy for **L2** (squaring exaggerates big misses — great for tiny random noise, bad for one typo), **L1** (equal tug regardless of distance — ignores blunders), and **Huber** (L2 for small misses, capped L1 pull past cutoff `k`, default `1.345`). Concrete side-by-side numbers comparing all three on a small dataset with one obvious typo (verified in Node 22!). Examples across surveying, lab sensors, and everyday data.

## Global Constraints
- High-school-maths clarity; short declarative sentences; follow `GLOSSARY.md` strictly; never write `"Plain English"`.
- Problem-first arc on every Learn chapter; zero forward mentions (every concept introduced before use); collapsible `<details>` Asides for extra depth.
- Every inline export mention links to `api.html#<exportName>`.
- Every numeric code example verified by executing it against `dist/index.js` in Node 22!

## Acceptance Criteria
- [ ] All 5 HTML pages built cleanly via `npm run build:site` with shared header, sidebar, footer, and prev/next navigation.
- [ ] Every worked numeric example verified by running it against `dist/index.js` in Node 22.
- [ ] Zero broken internal links/anchors; `tests/docs-perfect.test.ts` and full test suite pass 100%.

## Completion checklist (do not skip)
- [x] Write pages + verify examples in Node 22
- [x] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [x] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [x] Set status per `Review:` tier (`auto` → `resolved`) & commit

## Changes made [2026-12-20]
- **Why:** Provide the two zero-barrier Quick Starts and the first three high-school-maths Learn chapters so readers can go from zero install to understanding Measurements, Tolerances, Residuals, Convergence, and L2/L1/Huber loss selection.
- **Special things to note:**
  - Every worked numeric JavaScript example was executed directly in Node 22 against `dist/index.js` and its exact outputs were copied verbatim into the docs (including the 1D room-width example with `tolerance: 0.02` so Huber visibly caps the typo instead of falling inside `k * 1`).
  - Added minimal `id="<exportName>"` anchor attributes on the existing `<h3>`/`<code>` headings in `docs/api.html` (`adjust`, `adjustRightTriangle`, `adjustTraverse`, `adjustNetwork`, `fitPolygon`, `dms`, `toDms`, `fitLinear`, `fitLinearL1`, `fitPolynomial`, `fitNonlinear`) so every `api.html#<exportName>` cross-link resolves strictly in `tests/docs-perfect.test.ts` ahead of Ticket 18's full Reference upgrade.
  - Replaced `"shot"` with `"reading"` in `docs/learn-loss.html` to adhere strictly to `GLOSSARY.md`.
- **Change outline:**
  - Created `docs/start-web.html`, `docs/start-code.html`, `docs/learn-why.html`, `docs/learn-core.html`, `docs/learn-loss.html`.
  - Added matching `id` anchors in `docs/api.html`.
  - Regenerated shared partials and `docs/urls.txt` via `npm run build:site`.
  - Removed the 5 created pages from `PENDING_PAGES` (`tests/docs-perfect.test.ts`) and `pendingDocsPages` (`tests/site-smoke.test.ts`).

## Steps to verify
1. Run `export PATH="/home/spark/.local/node22/bin:$PATH" && npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color` — expect 17/17 test files (278/278 tests) passing.
2. Open the local site (`npm run serve`) and click through:
   - **Quick Starts:** `start-web.html` (check calculator table links and `api.html#...` anchors) and `start-code.html` (check collapsible troubleshooting aside and jsDelivr CDN snippet).
   - **Learn 1–3:** `learn-why.html`, `learn-core.html` (check anchors `#measurement`, `#tolerance`, `#locking`, `#residual`, `#redundancy`, `#convergence`, and the Levenberg-Marquardt `<details class="docs-aside">`), and `learn-loss.html` (check L2/L1/Huber room-width and sensor-line comparison tables).
3. On mobile width (`< 900px`), confirm the `Documentation menu` collapsible sidebar and prev/next pagination cards render and navigate cleanly.

## Code improvement opportunities
- When Ticket 18 upgrades `docs/api.html` to dedicated per-export entries, move the temporary inline `id="fitLinear"` / `id="fitLinearL1"` / `id="dms"` / `id="toDms"` attributes onto their dedicated `<h2>`/`<h3>` Reference headings and clear `PENDING_EXPORTS` in `tests/docs-perfect.test.ts`.
- Consider adding an automated Vitest check that extracts and executes the JS code blocks from `learn-*.html` and `start-code.html` directly against `dist/index.js` so future solver changes cannot drift from the documented numbers.

## Verification brake
- **2026-12-20 — PASS (Batched Tickets 15–18)** (`Subagent ID: c_6bd8d6ec42ed064b`): Independent `/verify-simon` + `/perfect-docs` technical accuracy & low-jargon style audit against `2798302..HEAD` confirmed zero blocking issues, 9/9 worked JS examples matched Node 22 verbatim, 100% export coverage & Learn cross-links, `17/17` Vitest files / `279/279` tests passing, and `npm pack --dry-run` clean (30 files / `53.5 kB`). Low-jargon polish feedback applied before merge.
