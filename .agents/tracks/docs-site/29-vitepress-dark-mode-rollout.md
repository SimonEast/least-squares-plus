# 29 — Phased Dark Mode Support & Standard VitePress CSS Polish

- **Status:** open
- **Type:** feature
- **Review:** auto
- **Track:** docs-site
- **Created:** 2026-12-22

## Goal
Enable VitePress's built-in light/dark theme toggle (`appearance: true`) so readers can browse the documentation comfortably in dark mode right away — preferring VitePress `--vp-c-*` CSS tokens wherever possible so light and dark modes update automatically — incorporate Simon's non-clashing standard VitePress CSS tweaks (`simon-vitepress.scss`), and give not-yet-adapted interactive components (calculators and SVG diagrams) a clean, high-contrast light surface card in dark mode until they are gradually migrated to native dark-mode palettes.

## Phased Plan
### Phase 1 — Immediate Safe Dark Mode Toggle (`--vp-c-*` First) + Standard VitePress Tweaks
1. Switch `appearance: false` → `appearance: true` in `docs/.vitepress/config.mts`.
2. Map shared custom variables in `docs/.vitepress/theme/custom.css` (`--bg`, `--surface`, `--text`, `--muted`, `--border`, `--accent`, etc.) to VitePress `--vp-c-*` tokens (`--vp-c-bg`, `--vp-c-bg-soft`, `--vp-c-text-1`, `--vp-c-text-2`, `--vp-c-divider`, `--vp-c-brand-1`) wherever possible so Markdown pages, hero sections, `.concepts-grid` cards, and `api.html` cards (`.api-entry`, `.api-quick-jump`, `.api-meta-row`, `.api-link-pill`, `.vp-doc a.btn-primary`, `.vp-doc a.btn-secondary`) update automatically for dark mode with minimal custom `.dark` overrides.
3. Add Simon's non-clashing baseline tweaks from `simon-vitepress.scss` to `docs/.vitepress/theme/custom.css`:
   - `.VPNavBarMenuLink.active` brand bottom border
   - Consistent `.VPSidebar .group` / `.VPSidebarItem.level-0` spacing
   - `@media (min-width: 960px) { .VPLocalNavOutlineDropdown > .items { width: auto; } }`
   - `.vp-doc` prose & table polish (`line-height: 1.75` on `p, li`, `td { vertical-align: top; }`, muted `table > caption`, compact `.VPLastUpdated`)
   - Styled `.VPDoc kbd` keycaps (for `Tab`/`Esc` hints) and `@media print` hiding nav/sidebar
   - *(Skip `html .vp-doc code { font-family: inherit }` to keep monospace code tokens intact, and skip `.VPHero` overrides since we use a custom hero.)*
4. For components whose internal SVG strokes/fills or table colors are still light-mode tuned (`.playground-card`, `.docs-figure`, and embedded `<svg>` plots), apply an explicit clean light surface in `.dark` mode (`background: #ffffff; color: #18201c; border-color: var(--vp-c-divider);`) so every chart, label, and input stays 100% legible without visual glitches.
5. Add CSS smoke tests verifying `--vp-c-*` token usage, `.dark` light-surface fallback rules, and button/pill contrast rules in `docs/.vitepress/theme/custom.css`.

### Phase 2 — Gradual Native Dark Mode (Follow-Up)
- Migrate SVG plot colors in `docs/playground/svg-plots.js` and `docs/playground/docs-visuals.js` from hardcoded hex values to CSS custom properties (`var(--plot-bg)`, `var(--plot-axis)`, `var(--plot-grid)`, `var(--plot-text)`) so charts adapt natively in dark mode.
- Migrate calculator inputs/tables in `.playground-card` to native `--vp-c-*` dark tokens and remove the Phase 1 light-surface fallback.

## Acceptance Criteria (Phase 1)
- [ ] `appearance: true` enabled in `docs/.vitepress/config.mts`.
- [ ] Shared theme variables use `--vp-c-*` tokens wherever possible so prose pages, Learn pages, and `api.html` cards (including `.vp-doc a.btn-primary` and `.btn-secondary`) render cleanly in both light and dark modes.
- [ ] Relevant non-clashing `simon-vitepress.scss` tweaks applied (active nav border, sidebar spacing, outline dropdown width fix, table `vertical-align: top`, `<kbd>` styling, print styles).
- [ ] Calculators (`.playground-card`) and SVG figures (`.docs-figure`) keep crisp contrast on a clean light surface in dark mode.
- [ ] `npm run build:site && npx vitest run --no-color` pass 100%.

## Completion checklist (do not skip)
- [ ] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [ ] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [ ] Set status per `Review:` tier (`auto` → `resolved`) & commit
