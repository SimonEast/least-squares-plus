# 26 — Wrap Interactive Calculators & Visuals and Migrate All 13 Pages to VitePress Markdown

- **Status:** resolved
- **Type:** feature
- **Review:** auto
- **Track:** docs-site
- **Blocked by:** 25
- **Created:** 2026-12-22

## Goal
Wrap the existing vanilla interactive playground and Learn-page SVG visuals in thin `<ClientOnly>` + `onMounted()` Vue components (`PlaygroundApp.vue` and `DocsVisual.vue`), switch `docs/playground/*.js` imports to the `'least-squares-plus'` alias, and convert all 13 HTML pages (`index`, `api`, `start-*`, `learn-*`, `guide-*`, `using-least-squares-in-surveying`) into clean VitePress Markdown — preserving every live `.html` URL, `#anchor` ID, and `.api-entry` card layout.

## Reference
- Research report: `.agents/tracks/docs-site/vitepress-migration-research.md`
- Documentation standards: `.agents/docs-rules.md` and `../.agents/skills/perfect-docs-simon/SKILL.md`

## What to Build
1. **Library Import Alias Switch (`docs/playground/*.js`):**
   - Update `surveying-demos.js`, `shapes-curves-demos.js`, `table-paste.js`, and `docs-visuals.js` to import from `'least-squares-plus'` instead of `'../lib/index.js'`.
   - Keep `docs/playground/*.js` free of literal `eval(` or `innerHTML` (even in comments).
2. **Global `<DocsVisual>` Wrapper (`docs/.vitepress/theme/components/DocsVisual.vue`):**
   - Wrap `<div class="docs-figure" :data-visual="name"></div>` inside `<ClientOnly>` and call `mountDocsVisuals(host.value)` in `onMounted()`.
   - Register `DocsVisual` globally in `docs/.vitepress/theme/index.ts`.
3. **Homepage `<PlaygroundApp>` Wrapper (`docs/.vitepress/theme/components/PlaygroundApp.vue`):**
   - Wrap the homepage hero (including `#version-badge` pill synced to `VERSION`), the 5 calculator tabs (including `#calc-panel-triangle` static SVG/table markup), and the `#developers` quick-install tabs inside `<ClientOnly>` + `onMounted()`, mounting `mountSurveyingTabs`, `mountShapesCurvesTabs`, `[data-tab-widget]` tab switching, copy buttons, and accessible `Tab` + `Esc` hints.
   - Create `docs/index.md` with `layout: page` rendering `<PlaygroundApp />`.
4. **Convert All 12 Documentation Pages to Markdown (`docs/*.md`):**
   - Convert `start-web`, `start-code`, `learn-why`, `learn-core`, `learn-loss`, `learn-curves`, `learn-surveying`, `learn-shapes`, `guide-excel`, `guide-cases`, `using-least-squares-in-surveying`, and `api` to `.md`.
   - Convert `<details class="docs-aside">` → native `::: details ...`, `<div class="docs-callout is-tip|is-warn">` → native `::: tip` / `::: warning`, and `<div data-visual="...">` → `<DocsVisual name="..." />`.
   - Preserve every existing `#anchor` ID so zero internal or external links break.
   - In `docs/api.md`, set `pageClass: api-page`, preserve `<article class="api-entry">` + `<h3 id="<export>">` structure and quick-jump 2×2 grid, and use fenced `ts` code blocks for Shiki highlighting.
   - Remove the old hand-authored `docs/*.html`, `docs/main.js`, and `docs/styles.css`.
5. **Verify VitePress Build & URL Parity:**
   - Run `npx vitepress build docs` and confirm zero dead links, zero SSR errors, and all 13 expected `.html` files present in `docs/.vitepress/dist/`.

## Acceptance Criteria
- [x] `DocsVisual.vue` and `PlaygroundApp.vue` mount cleanly in `<ClientOnly>` + `onMounted()` with zero SSR crashes.
- [x] All 13 pages converted to `docs/*.md` preserving every `#anchor` ID and `.html` output filename in `docs/.vitepress/dist/`.
- [x] `npx vitepress build docs` passes with zero dead links and zero warnings/errors.

## Completion checklist (do not skip)
- [x] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [x] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [x] Set status per `Review:` tier (`auto` → `resolved`) & commit

## Changes made [2026-12-22]
- **Why:** Wrap the vanilla interactive playground calculators and Learn-page SVG visuals in thin `<ClientOnly>` + `onMounted()` Vue components, switch playground imports to the `'least-squares-plus'` alias, and migrate all 13 HTML pages to VitePress Markdown preserving live `.html` URLs and `#anchor` IDs.
- **Special things to note:**
  - `PlaygroundApp.vue` and `DocsVisual.vue` both wait for `nextTick()` inside `onMounted()` (and watch the host template ref) so `<ClientOnly>` children are reliably mounted in the DOM on both initial load and SPA navigation.
  - All 12 `docs/api.md` export signatures use fenced `ts` code blocks (Shiki-highlighted inside `<article class="api-entry">`), and all `#non-linear` / `#accuracy-and-shortcuts` anchor IDs in `docs/learn-core.md` are preserved via `<div id="..."></div>` immediately above their `::: details` blocks.
- **Change outline:**
  - Updated imports from `'../lib/index.js'` to `'least-squares-plus'` in `docs/playground/table-paste.js`, `surveying-demos.js`, `shapes-curves-demos.js`, and `docs-visuals.js`.
  - Created `docs/.vitepress/theme/components/DocsVisual.vue` and `PlaygroundApp.vue`; registered both globally in `docs/.vitepress/theme/index.ts`.
  - Created `docs/index.md` (`layout: page`, renders `<PlaygroundApp />`) and converted all 12 documentation pages (`start-web.md`, `start-code.md`, `learn-why.md`, `learn-core.md`, `learn-loss.md`, `learn-curves.md`, `learn-surveying.md`, `learn-shapes.md`, `guide-excel.md`, `guide-cases.md`, `using-least-squares-in-surveying.md`, `api.md`).
  - Removed legacy `docs/*.html`, `docs/main.js`, and `docs/styles.css`.

## Steps to verify
1. Run `export PATH="/home/spark/.local/node22/bin:$PATH" && npm run typecheck && npm run build && npx vitepress build docs` — confirm exit code `0`, zero dead links, and zero SSR errors.
2. Confirm all 13 expected `.html` pages exist in `docs/.vitepress/dist/` (`index.html`, `api.html`, `start-web.html`, `start-code.html`, `learn-why.html`, `learn-core.html`, `learn-loss.html`, `learn-curves.html`, `learn-surveying.html`, `learn-shapes.html`, `guide-excel.html`, `guide-cases.html`, `using-least-squares-in-surveying.html`).
3. Run `npx vitepress preview docs` and check homepage calculators, Learn SVG visuals across SPA transitions, and `api.html` card/Shiki styling.

## Verification brake
- **2026-12-22 — Batched fresh `/verify-simon` for Tickets 26 & 27 (Subagent ID: `c_228855657e91c4e1`): `PASS`**
  - Verified `<ClientOnly>` + `onMounted()` mounting in `DocsVisual.vue` & `PlaygroundApp.vue`, all 4 Learn visual embeds, all 13 built `.html` pages with zero dead links/SSR errors, `api.md` `pageClass: api-page` + 12 `<article class="api-entry">` + 12 Shiki `ts` blocks, and full build/test/pack pipeline (`18/18` test files, `316/316` tests, 30 tarball files). Zero blocking findings.

## Code improvement opportunities
- `docs/playground/docs-visuals.js` still keeps its `DOMContentLoaded` auto-mount block; safe today because `mountDocsVisuals` guards `dataset.visualMounted === 'true'`, can be pruned if standalone HTML mounting is never needed again.
- Notice `docs/playground/surveying-demos.js` (lines 674, 685) and `code-snippet.js` (line 6) have pre-existing comments mentioning the word `innerHTML`.
