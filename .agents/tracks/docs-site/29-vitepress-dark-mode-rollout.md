# 29 — Phased Dark Mode, Standard VitePress CSS Polish, Bold Headings & Favicon

- **Status:** resolved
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
- [x] `appearance: true` enabled in `docs/.vitepress/config.mts`.
- [x] Favicon restored at `docs/public/favicon.svg`, linked in `docs/.vitepress/config.mts` `head`, and present in `docs/.vitepress/dist/favicon.svg` + built HTML.
- [x] Bold heading weight (`font-weight: 700`) restored for `.vp-doc` headings (`h1`–`h4`).
- [x] Shared theme variables use `--vp-c-*` tokens wherever possible so prose pages, Learn pages, and `api.html` cards (including `.vp-doc a.btn-primary` and `.btn-secondary`) render cleanly in both light and dark modes.
- [x] Relevant non-clashing `simon-vitepress.scss` tweaks applied (active nav border, sidebar spacing, outline dropdown width fix, table `vertical-align: top`, `<kbd>` styling, print styles).
- [x] Calculators (`.playground-card`) and SVG figures (`.docs-figure`) keep crisp contrast on a clean light surface in `.dark` mode.
- [x] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color` pass 100%.

## Completion checklist (do not skip)
- [x] TDD failing tests first at agreed seam (`testing.md`)
- [x] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [x] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [x] Set status per `Review:` tier (`auto` → `resolved`) & commit

## Changes made 2026-12-22
- **Why:** Enable VitePress's built-in light/dark theme toggle (`appearance: true`), map shared CSS tokens to VitePress `--vp-c-*` variables, restore bold `700` heading weights and the SVG favicon, fold in Simon's non-clashing `simon-vitepress.scss` tweaks, and isolate unadapted interactive cards (`.playground-card`, `.docs-figure`) on a crisp light surface in `.dark` mode until Phase 2.
- **Special things to note:**
  - `.btn-primary` / `.vp-doc a.btn-primary` uses dedicated `--btn-primary-bg: #0f6b53` and `--btn-primary-hover: #0b5340` in both light and dark modes (WCAG AA `6.46:1` / `9.03:1` with `#ffffff` text), because the brightened dark-mode `--vp-c-brand-1` (`#34c08f`) would only achieve `2.31:1` contrast with white text (while achieving `7.43:1` against VitePress's `#1b1b1f` dark background).
  - `.dark .playground-card, .dark .docs-figure` explicitly resets all custom tokens (`--bg`, `--surface`, `--surface-soft`, `--surface-alt`, `--text`, `--muted`, `--border`, `--accent`, `--accent-soft`, `--accent-hover`, `--danger`, `--danger-soft`, and `--vp-c-*`) back to light-mode values so nested calculator inputs, tables, buttons, and hardcoded-hex SVG figures remain crisp on the white card.
  - `docs/playground/*.js` and `src/` were left untouched (Phase 2 native SVG dark mode is out of scope).
- **Change outline:**
  - `docs/favicon.svg` → `docs/public/favicon.svg` (moved with `git mv`; emitted to `docs/.vitepress/dist/favicon.svg`).
  - `docs/.vitepress/config.mts`: set `appearance: true` and added `head` `<link rel="icon" type="image/svg+xml" href="/least-squares-plus/favicon.svg">`.
  - `docs/.vitepress/theme/custom.css`: mapped `:root` tokens to `--vp-c-*`, added `.dark` brand/danger/shadow overrides, added `.vp-doc h1–h4 { font-weight: 700; }`, added non-clashing `simon-vitepress.scss` baseline rules (active nav border, sidebar spacing, outline dropdown width, line heights, table `vertical-align: top`, captions, `.VPLastUpdated`, `.VPDoc kbd`, `@media print`), updated `.btn-primary` contrast tokens, and added `.dark .playground-card, .dark .docs-figure` light-surface isolation.
  - `tests/site-smoke.test.ts`: updated favicon path assertion to `docs/public/favicon.svg` and added 5 TDD tests covering config, favicon emission/HTML link, `--vp-c-*` mapping & dark overrides, bold headings + baseline CSS tweaks, and `.dark` light-surface card isolation.

## Steps to verify
1. Run `export PATH="/home/spark/.local/node22/bin:$PATH" && npm run preview:site` (after `npm run build:site`).
2. **Happy path (light & dark toggle):** Verify the browser tab displays the SVG favicon, headings render bold (`700`), and the VitePress theme toggle switches between light and dark modes across `/`, `/learn-why.html`, and `/api.html`.
3. **Dark mode contrast & cards:** In dark mode, verify:
   - Hero and API page `.btn-primary` buttons keep crisp white text on dark green (`#0f6b53`), and `.btn-secondary` buttons match the dark surface/text tokens cleanly.
   - `.playground-card` calculators and `.docs-figure` SVG visuals sit on a crisp white card with legible dark text, borders, inputs, and buttons.
   - Links and active top nav border pop in the brighter green (`#34c08f`).
4. **Baseline tweaks & print:** Resize ≥960px to verify the "On This Page" outline dropdown is not cramped; check table cell top-alignment and `<kbd>` styling; trigger Print Preview to confirm nav/sidebar/local-nav are hidden.
5. **Automated checks:** Confirm `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color` passes (322/322 tests).

## Verification brake
- **2026-12-22:** Fresh `/verify-simon` audit (`Subagent ID: c_689583db2570b6ca`) returned **PASS** (`BASE_SHA: 7b9b245`). Verified `appearance: true`, `docs/public/favicon.svg` relocation & built HTML `<link rel="icon">`, `--vp-c-*` mapping & WCAG 2.1 contrast (`6.46:1`/`9.03:1` on `.btn-primary`, `7.43:1` dark brand links, `16.64:1` light-surface card isolation), bold `700` headings, non-clashing `simon-vitepress.scss` tweaks, zero `src/` or `docs/playground/` edits, and `18/18` test files (`322/322` tests) passing.

## Code improvement opportunities
- Migrate `.docs-figure` SVG plots (`docs/playground/svg-plots.js`, `docs/playground/docs-visuals.js`) and `.playground-card` inputs/tables to native dark-mode CSS variables in a future Phase 2 ticket.
- Migrate remaining translucent light-green RGBA borders (`.version-pill` and `.api-link-pill`) to token-derived `color-mix()` borders in Phase 2, and audit `.tab-btn:hover:not(:disabled)` / `.tab-soon` when calculators move to native dark mode.
