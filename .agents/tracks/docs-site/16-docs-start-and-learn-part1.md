# 16 — Docs Content Part 1: Quick Starts + Learn Chapters 1–3

- **Status:** ready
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
- [ ] Write pages + verify examples in Node 22
- [ ] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [ ] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [ ] Set status per `Review:` tier (`auto` → `resolved`) & commit
