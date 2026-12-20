# 23 — CSS Style Review & Visual Polish of `docs/api.html`

- **Status:** ready
- **Type:** chore
- **Review:** auto
- **Track:** docs-site
- **Blocked by:** 20
- **Created:** 2026-12-21

## Goal
Review and refine the CSS styling and visual hierarchy of `docs/api.html` so it feels crisp, clean, scannable, and visually appealing rather than clunky or awkward — across both desktop and mobile viewports.

## What to Build
1. **Audit `docs/api.html` + `docs/styles.css`:**
   - Inspect every visual element on `docs/api.html`: page header, quick-jump export index/cards, `<article class="api-entry">` spacing and borders, function signature code blocks, parameter/option tables (column widths, wrapping, `<code>` pill overflow, horizontal scrolling on mobile), return-value lists, thrown-error callouts, and Learn/Case Study cross-link pills.
   - Identify concrete clunky/awkward spots (e.g. cramped headings, awkward table cell wrapping, harsh or inconsistent borders, wide code blocks pushing layout, weak visual separation between export entries, awkward spacing between `<section>` and `<article>`).
2. **Refine CSS & Markup (`docs/styles.css`, `docs/api.html`):**
   - Give each export `<article>` clean breathing room, subtle visual separation, crisp typographic hierarchy (`h2` group headers vs `h3` export titles with anchor styling), refined signature code blocks, balanced parameter/option tables that wrap cleanly without awkward overflow, and subtle, scannable Learn/Case Study link chips.
   - Keep `docs/api.html` strictly static HTML + CSS (zero JS required), preserve every existing `id="<exportName>"` anchor and every automated `/perfect-docs` test (`tests/docs-perfect.test.ts`, `tests/site-partials.test.ts`, `tests/site-dom-integration.test.ts`).
3. **Verify:**
   - Run `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run`.

## Global Constraints
- Zero `innerHTML` / `eval` / `new Function` / Node imports in `docs/`.
- Do not break any existing calculator or Learn page styles in `docs/styles.css`.
- Keep all 12 runtime export anchors (`id="<exportName>"`) and Learn cross-links intact.

## Acceptance Criteria
- [ ] `docs/api.html` has clean visual separation between export groups and entries, balanced parameter/option tables, crisp signature blocks, and comfortable desktop + mobile spacing.
- [ ] Zero regressions on `docs/index.html` calculators or `docs/learn-*.html` pages.
- [ ] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run` all pass 100%.

## Completion checklist (do not skip)
- [ ] Audit `docs/api.html` + `docs/styles.css` and refine styling
- [ ] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [ ] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [ ] Set status per `Review:` tier (`auto` → `resolved`) & commit
