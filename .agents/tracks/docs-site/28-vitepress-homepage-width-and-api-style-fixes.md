# 28 — VitePress Live Polish: Full-Width Homepage, API Button Text Color & Neutral Errors Row

- **Status:** resolved
- **Type:** fix
- **Review:** auto
- **Track:** docs-site
- **Created:** 2026-12-22

## Goal
Fix three visual polish issues spotted on the newly live VitePress site:
1. Make the homepage (`docs/index.md`) full width with **no sidebar** (only subpages should show the sidebar).
2. Fix button/pill link text color on `api.html` (where VitePress's `.vp-doc a` specificity overrides `.btn-primary`, making text green-on-green or miscolored).
3. Remove the red warning highlight on `.api-meta-row.is-errors` in `api.html` so Errors documentation uses the same calm, neutral informational text color and styling as the other metadata rows.

## What to Build
1. **Full-Width Homepage Without Sidebar (`docs/index.md` & `docs/.vitepress/theme/custom.css`):**
   - Add `sidebar: false` (and `aside: false`) to `docs/index.md` frontmatter so the homepage has no left sidebar while all subpages (`start-*`, `learn-*`, `guide-*`, `using-least-squares-in-surveying`, `api`) keep the sidebar.
   - Verify `.lsp-home` / `.lsp-home .container` uses clean full-width centering (e.g. `max-width: 1200px` or `1280px` with responsive padding) and does not get squeezed by VitePress sidebar padding.
2. **Fix API & `.vp-doc` Button / Pill Text Colors (`docs/.vitepress/theme/custom.css`):**
   - Ensure `.vp-doc a.btn-primary` (and hover state) keeps crisp `#ffffff` text and `text-decoration: none` (beating VitePress's `.vp-doc a` rule).
   - Check `.vp-doc a.btn-secondary`, `.vp-doc a.api-link-pill`, and `.vp-doc .api-quick-jump-grid a` so every button and pill link on `api.html` (and any other Markdown page) has intentional, high-contrast text color and no unwanted underline.
3. **Neutral Informational Errors Row (`docs/.vitepress/theme/custom.css`):**
   - Remove the red background/border/text highlight from `.api-meta-row.is-errors`, `.api-meta-row.is-errors .api-meta-term`, and `.api-meta-row.is-errors .api-meta-detail` so the Errors row matches the calm, neutral styling of the other `.api-meta-row` items.
4. **Tests & Build Verification:**
   - Add/update Vitest assertions in `tests/site-smoke.test.ts` (or `tests/docs-perfect.test.ts`) verifying:
     - `docs/index.md` frontmatter sets `sidebar: false`.
     - `docs/.vitepress/theme/custom.css` scopes `.vp-doc a.btn-primary` with white text and does not style `.api-meta-row.is-errors` with danger/red color tokens.
   - Run `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color`.

## Acceptance Criteria
- [x] Homepage (`docs/index.md`) renders full width with no sidebar (`sidebar: false`), while all subpages keep the sidebar.
- [x] `.btn-primary` (and `.btn-secondary` / `.api-link-pill`) on `api.html` display crisp, high-contrast text colors with no `.vp-doc a` override.
- [x] Errors rows in `api.html` use the same calm, neutral text color as other metadata rows (no red warning highlight).
- [x] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color` all pass 100%.

## Completion checklist (do not skip)
- [x] TDD failing tests first at agreed seam (`testing.md`)
- [x] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [x] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [x] Set status per `Review:` tier (`auto` → `resolved`) & commit

## Changes made 2026-12-22
- **Why:** Fix three visual polish issues on the live VitePress site: homepage sidebar squeezing the playground, VitePress `.vp-doc a` overriding button/pill text colors on `api.html`, and overly alarming red/danger styling on informational Errors metadata rows.
- **Special things to note:**
  - `docs/index.md` sets both `sidebar: false` and `aside: false`; all subpages (`api.html`, `learn-*.html`, `start-*.html`, `guide-*.html`, `using-least-squares-in-surveying.html`) retain the sidebar (`VPSidebar=True`, `has-sidebar=True` verified in `docs/.vitepress/dist/`).
  - `.lsp-home .container` is scoped to `max-width: 1240px` so the homepage widens cleanly without changing `--container-max` globally for other components.
  - `.api-meta-row.is-errors` CSS rules were removed entirely so Errors rows inherit the neutral `.api-meta-row` / `.api-meta-term` / `.api-meta-detail` styles (the HTML class remains in `docs/api.md` as a harmless semantic hook).
- **Change outline:**
  - `docs/index.md` — added `sidebar: false` and `aside: false` to frontmatter.
  - `docs/.vitepress/theme/custom.css` — added `.lsp-home .container { max-width: 1240px; }`; added `.vp-doc a.*` specificity overrides for `.btn-primary`, `.btn-secondary`, `.api-link-pill`, `.api-jump-chip`, and `.api-quick-jump-grid a` (including `:hover` states with `color` and `text-decoration: none`); removed `.api-meta-row.is-errors` danger background/border/text overrides.
  - `tests/site-smoke.test.ts` — added TDD assertions for `sidebar: false` / `aside: false` on `docs/index.md`, `.lsp-home .container` width (`1200px`–`1280px`), `.vp-doc` button/pill link specificity, and absence of danger/red color tokens on `.api-meta-row.is-errors`.

## Steps to verify
1. Run `export PATH="/home/spark/.local/node22/bin:$PATH" && npm run build:site && npm run preview:site`.
2. Open the homepage (`index.html`): verify there is no left sidebar or right aside, and the hero and calculator card render centered at full width (~1240px max container).
3. Open a few subpages (`api.html`, `learn-why.html`, `start-web.html`, `guide-excel.html`, `using-least-squares-in-surveying.html`): verify all still display the left sidebar normally.
4. On `api.html`:
   - Check the hero buttons: **Jump to entries** (`.btn-primary`) shows crisp `#ffffff` text on the green accent background with no underline on default or hover; **← Back to the calculators** (`.btn-secondary`) shows dark text on white, turning accent green on hover with no underline.
   - Check the quick-jump chips (`.api-jump-chip`) and Learn/Case Study pills (`.api-link-pill`): verify intentional colors and no unwanted underline.
   - Scroll to any export card's **Errors** row (`.api-meta-row.is-errors`): verify it renders calmly with the same neutral background, border, and text color as the surrounding metadata rows (no red box/text).
5. Resize to mobile width (`< 640px`): verify homepage padding and API card layouts remain clean with no horizontal clipping.

## Verification brake
- **2026-12-22:** Fresh `/verify-simon` audit (`Subagent ID: c_a7a10c8a2d1c3aeb`) returned **PASS** (`BASE_SHA: a90f6fc`). Verified `docs/.vitepress/dist/index.html` has `VPSidebar=False has-sidebar=False has-aside=False` while all 12 subpages retain `VPSidebar=True has-sidebar=True has-aside=True`; verified `.vp-doc a.*` specificity rules and zero `.is-errors` danger styling; verified `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color` (`18/18` test files, `317/317` tests passing, 0 skipped).

## Code improvement opportunities
- Consider adding a lightweight Playwright/Puppeteer visual or computed-style check for `docs/.vitepress/dist/` in a future ticket to assert actual computed `color`, `text-decoration`, and absence of horizontal overflow on rendered VitePress pages (beyond static CSS regex checks in `tests/site-smoke.test.ts`).
- When Ticket 29 (dark mode) is implemented, verify `.vp-doc a.btn-primary` and `.vp-doc a.btn-secondary` contrast under dark tokens as well.
