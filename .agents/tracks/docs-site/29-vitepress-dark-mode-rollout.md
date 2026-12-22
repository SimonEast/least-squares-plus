# 29 — Phased Dark Mode, Standard VitePress CSS Polish, Bold Headings & Favicon

- **Status:** ready
- **Type:** feature
- **Review:** auto
- **Track:** docs-site
- **Created:** 2026-12-22

## Goal
Enable VitePress's built-in light/dark theme toggle (`appearance: true`) using VitePress `--vp-c-*` tokens wherever possible so light and dark modes update automatically, fold in Simon's non-clashing standard VitePress CSS tweaks (`simon-vitepress.scss`), restore bold heading weights (`700`) and the SVG favicon (`docs/public/favicon.svg`), and give not-yet-adapted interactive components (calculators and SVG diagrams) a clean light surface card in dark mode until they are gradually migrated to native dark-mode palettes.

## What to Build (Phase 1)
1. **Enable Dark Mode Toggle & Restore Favicon (`docs/.vitepress/config.mts` & `docs/public/favicon.svg`):**
   - Switch `appearance: false` → `appearance: true` in `docs/.vitepress/config.mts`.
   - Move `docs/favicon.svg` → `docs/public/favicon.svg` (`git mv`) so VitePress copies it cleanly into `docs/.vitepress/dist/favicon.svg`.
   - Add `head: [['link', { rel: 'icon', type: 'image/svg+xml', href: '/least-squares-plus/favicon.svg' }]]` in `docs/.vitepress/config.mts`.
2. **Map Theme Tokens to VitePress `--vp-c-*` (`docs/.vitepress/theme/custom.css`):**
   - Map shared custom variables (`--bg`, `--surface`, `--surface-soft`, `--text`, `--muted`, `--border`, `--accent`, etc.) to VitePress `--vp-c-*` tokens (`--vp-c-bg`, `--vp-c-bg-soft`, `--vp-c-text-1`, `--vp-c-text-2`, `--vp-c-divider`, `--vp-c-brand-1`) wherever possible so Markdown pages, hero sections, `.concepts-grid` cards, and `api.html` cards (`.api-entry`, `.api-quick-jump`, `.api-meta-row`, `.api-link-pill`, `.vp-doc a.btn-primary`, `.vp-doc a.btn-secondary`, `.api-jump-chip`) auto-update cleanly for dark mode with crisp contrast.
   - Keep brand accent (`--vp-c-brand-1` / `--vp-c-brand-2` / `--vp-c-brand-3`) legible in both light and dark modes (e.g., slightly brighter green in `.dark` so links/buttons pop against dark backgrounds).
3. **Restore Bold Heading Weights & Add Non-Clashing `simon-vitepress.scss` Baseline (`docs/.vitepress/theme/custom.css`):**
   - Restore bold heading weights: `.vp-doc h1, .vp-doc h2, .vp-doc h3, .vp-doc h4 { font-weight: 700; }` (VitePress defaults to `600`, which looked noticeably lighter than the prior docs).
   - Add Simon's non-clashing tweaks from `simon-vitepress.scss`:
     - `.VPNavBarMenuLink.active { border-bottom: 1px solid var(--vp-c-brand-1); }`
     - `.VPSidebar .group { padding-top: 12px !important; }` and `.VPSidebar .VPSidebarItem.level-0 { padding-bottom: 12px; }`
     - `@media (min-width: 960px) { .VPLocalNavOutlineDropdown > .items { width: auto; } }`
     - `.vp-doc h1 { line-height: 1.1; }`, `.vp-doc h2, .vp-doc h3, .vp-doc h4, .vp-doc h5, .vp-doc h6 { line-height: 1.25; }`, `.vp-doc p, .vp-doc li { line-height: 1.75; }`, `.vp-doc td { vertical-align: top; }`, muted `table > caption` / `.caption` (`font-size: 85%; color: var(--vp-c-text-3);`), compact `.VPLastUpdated.VPLastUpdated` (`font-size: 11px; font-weight: 400; color: var(--vp-c-text-3);`)
     - Styled `.VPDoc kbd` keycaps (for `Tab`/`Esc` hints) and `@media print` hiding `.VPNav .content-body`, `.VPLocalNav`, and `.VPSidebar`
     - *(Skip `html .vp-doc code { font-family: inherit }` so monospace code tokens stay intact, and skip `.VPHero` overrides since we use a custom homepage hero.)*
4. **Clean Light-Surface Fallback for Unadapted Components in `.dark` Mode (`docs/.vitepress/theme/custom.css`):**
   - For `.playground-card` and `.docs-figure` (whose internal hardcoded-hex SVG strokes/fills and calculator inputs are still light-mode tuned), scope an explicit clean light surface in `.dark` mode (`background: #ffffff; color: #18201c; border-color: var(--vp-c-divider);` plus explicit light-mode custom property overrides inside `.dark .playground-card` and `.dark .docs-figure` so all nested text, labels, borders, inputs, and buttons inside them remain 100% crisp on the white card).
5. **Tests & Build Verification:**
   - Update/add TDD assertions in `tests/site-smoke.test.ts`:
     - `appearance: true` and favicon `head` link in `docs/.vitepress/config.mts`, plus `docs/public/favicon.svg` exists (and `docs/.vitepress/dist/favicon.svg` + `<link rel="icon"` in built `index.html`).
     - `--vp-c-*` token mapping, `.vp-doc h1`..`h4` `font-weight: 700`, `.dark .playground-card` & `.dark .docs-figure` light-surface fallback rules, and key `simon-vitepress.scss` rules in `docs/.vitepress/theme/custom.css`.
   - Run `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color`.

### Phase 2 — Gradual Native Dark Mode (Future Follow-Up, Out of Scope Here)
- Migrate SVG plot colors in `docs/playground/svg-plots.js` and `docs/playground/docs-visuals.js` from hardcoded hex values to CSS custom properties (`var(--plot-bg)`, `var(--plot-axis)`, `var(--plot-grid)`, `var(--plot-text)`) and migrate `.playground-card` inputs/tables to native dark tokens.

## Acceptance Criteria (Phase 1)
- [ ] `appearance: true` enabled in `docs/.vitepress/config.mts`.
- [ ] Favicon restored at `docs/public/favicon.svg`, linked in `docs/.vitepress/config.mts` `head`, and present in `docs/.vitepress/dist/favicon.svg` + built HTML.
- [ ] Bold heading weight (`font-weight: 700`) restored for `.vp-doc` headings (`h1`–`h4`).
- [ ] Shared theme variables use `--vp-c-*` tokens wherever possible so prose pages, Learn pages, and `api.html` cards (including `.vp-doc a.btn-primary` and `.btn-secondary`) render cleanly in both light and dark modes.
- [ ] Relevant non-clashing `simon-vitepress.scss` tweaks applied (active nav border, sidebar spacing, outline dropdown width fix, table `vertical-align: top`, `<kbd>` styling, print styles).
- [ ] Calculators (`.playground-card`) and SVG figures (`.docs-figure`) keep crisp contrast on a clean light surface in `.dark` mode.
- [ ] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color` pass 100%.

## Completion checklist (do not skip)
- [ ] TDD failing tests first at agreed seam (`testing.md`)
- [ ] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [ ] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [ ] Set status per `Review:` tier (`auto` → `resolved`) & commit
