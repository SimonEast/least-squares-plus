# 28 — VitePress Live Polish: Full-Width Homepage, API Button Text Color & Neutral Errors Row

- **Status:** ready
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
- [ ] Homepage (`docs/index.md`) renders full width with no sidebar (`sidebar: false`), while all subpages keep the sidebar.
- [ ] `.btn-primary` (and `.btn-secondary` / `.api-link-pill`) on `api.html` display crisp, high-contrast text colors with no `.vp-doc a` override.
- [ ] Errors rows in `api.html` use the same calm, neutral text color as other metadata rows (no red warning highlight).
- [ ] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color` all pass 100%.

## Completion checklist (do not skip)
- [ ] TDD failing tests first at agreed seam (`testing.md`)
- [ ] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [ ] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [ ] Set status per `Review:` tier (`auto` → `resolved`) & commit
