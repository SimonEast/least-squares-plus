# 26 — Wrap Interactive Calculators & Visuals and Migrate All 13 Pages to VitePress Markdown

- **Status:** ready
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
- [ ] `DocsVisual.vue` and `PlaygroundApp.vue` mount cleanly in `<ClientOnly>` + `onMounted()` with zero SSR crashes.
- [ ] All 13 pages converted to `docs/*.md` preserving every `#anchor` ID and `.html` output filename in `docs/.vitepress/dist/`.
- [ ] `npx vitepress build docs` passes with zero dead links and zero warnings/errors.

## Completion checklist (do not skip)
- [ ] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [ ] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [ ] Set status per `Review:` tier (`auto` → `resolved`) & commit
