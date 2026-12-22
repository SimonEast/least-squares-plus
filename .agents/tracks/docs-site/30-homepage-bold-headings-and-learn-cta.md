# 30 — Homepage Bold Headings (`font-weight: 700`) & Hero "Learn the concepts" Button

- **Status:** resolved
- **Type:** fix
- **Review:** auto
- **Track:** docs-site
- **Created:** 2026-12-22

## Goal
Fix two homepage polish issues spotted after the VitePress dark mode rollout:
1. Restore bold (`font-weight: 700`) heading weights on the homepage (`docs/index.md` / `.lsp-home`), where VitePress `layout: page` does not wrap content in `.vp-doc` and VitePress's base stylesheet resets `h1`–`h6` to `font-weight: inherit` (`400`).
2. Add a third button in the middle of the homepage hero `.hero-actions` row (**"Learn the concepts"** linking to `/learn-why.html`) between **"Try the calculators"** and **"Explore the JavaScript & TypeScript API →"**.

## What to Build
1. **Bold Homepage Headings (`docs/.vitepress/theme/custom.css`):**
   - Extend the bold heading rule to include `.lsp-home`:
     `.vp-doc h1, .vp-doc h2, .vp-doc h3, .vp-doc h4, .lsp-home h1, .lsp-home h2, .lsp-home h3, .lsp-home h4 { font-weight: 700; }`
   - Verify `.lsp-home .hero h1`, `.lsp-home .section-heading h2`, `.lsp-home .concept-card h3`, and `.lsp-home .playground-panel-header h3` all render bold (`700`) with no lower-weight override later in `custom.css`.
2. **Third Hero CTA Button (`docs/.vitepress/theme/components/PlaygroundApp.vue`):**
   - In `.hero-actions`, add a middle `.btn-secondary` link pointing to `:href="withBase('/learn-why.html')"` with text `Learn the concepts`:
     1. `Try the calculators` (`#playground`, `.btn-primary`)
     2. `Learn the concepts` (`withBase('/learn-why.html')`, `.btn-secondary`)
     3. `Explore the JavaScript & TypeScript API →` (`withBase('/api.html')`, `.btn-secondary`)
3. **TDD Tests (`tests/site-smoke.test.ts`):**
   - Add failing tests first verifying:
     - `docs/.vitepress/theme/custom.css` sets `font-weight: 700` for `.lsp-home h1`–`h4` (not just `.vp-doc`).
     - `docs/.vitepress/theme/components/PlaygroundApp.vue` renders all three hero CTA links in order inside `.hero-actions`, with the middle link targeting `/learn-why.html`.
   - Run `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color`.

## Acceptance Criteria
- [x] Homepage headings (`.lsp-home h1`–`h4`) render with `font-weight: 700` (not `400`).
- [x] Homepage hero `.hero-actions` has 3 buttons in order: calculators (`#playground`), Learn the concepts (`/learn-why.html`), and API Reference (`/api.html`).
- [x] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color` pass 100%.

## Completion checklist (do not skip)
- [x] TDD failing tests first at agreed seam (`testing.md`)
- [x] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [x] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [x] Set status per `Review:` tier (`auto` → `resolved`) & commit

## Changes made 2026-12-22
- **Why:** Homepage `layout: page` sits outside `.vp-doc`, so VitePress's base reset left homepage headings at `font-weight: 400`, and visitors lacked a direct hero link into the conceptual Learn pages.
- **Special things to note:**
  - Verified via `grep` across `docs/.vitepress/theme/custom.css` that no later homepage heading selector (`.hero h1`, `.section-heading h2`, `.playground-panel-header h3`, `.concept-card h3`) overrides `font-weight` below `700`.
  - Updated Ticket 29's bold-heading regex in `tests/site-smoke.test.ts` so it continues to pass with `.lsp-home h1..h4` appended to the same selector list.
- **Change outline:**
  - `docs/.vitepress/theme/custom.css`: Extended the `.vp-doc h1..h4` `font-weight: 700` rule to include `.lsp-home h1, .lsp-home h2, .lsp-home h3, .lsp-home h4`.
  - `docs/.vitepress/theme/components/PlaygroundApp.vue`: Added middle `<a class="btn-secondary" :href="withBase('/learn-why.html')">Learn the concepts</a>` inside `.hero-actions` between `Try the calculators` and `Explore the JavaScript & TypeScript API →`.
  - `tests/site-smoke.test.ts`: Added `Ticket 30` suite covering bold `.lsp-home h1..h4` (plus no lower-weight override on actual homepage heading selectors) and exact order/targets of all 3 `.hero-actions` CTAs; adjusted closing anchor regex `</a\s*>` for Prettier line wrapping.

## Steps to verify
1. Run `npm run preview:site` (or `npm run serve`) and open the homepage (`/`).
2. Inspect the computed `font-weight` in DevTools on:
   - Hero heading (`h1` "Least Squares Plus")
   - Section headings (`.section-heading h2`)
   - Calculator panel headings (`.playground-panel-header h3`)
   - Concept card headings (`.concept-card h3`)
   Confirm all render at `font-weight: 700` in both light mode and dark mode.
3. Check the `.hero-actions` row shows 3 buttons in order:
   - `Try the calculators` (primary green, jumps to `#playground`)
   - `Learn the concepts` (secondary, navigates to `/least-squares-plus/learn-why.html`)
   - `Explore the JavaScript & TypeScript API →` (secondary, navigates to `/least-squares-plus/api.html`)
4. Resize to a narrow mobile viewport (~375px) and confirm `.hero-actions` wraps cleanly with consistent `12px` gaps (`flex-wrap: wrap`).
5. Click **Learn the concepts** and confirm it lands on the `learn-why` page without a 404.

## Verification brake
- **2026-12-22:** Fresh `/verify-simon` audit (`Subagent ID: c_6f8a3d16dfbd22c0`) returned **PASS** (`BASE_SHA: a443bc7`). Verified `.lsp-home h1`–`h4` `font-weight: 700` with zero lower-weight overrides, exact 3-button `.hero-actions` order and targets in `PlaygroundApp.vue`, built `learn-why.html` / `api.html` / `index.html`, and `18/18` test files (`324/324` tests) passing.

## Code improvement opportunities
- Consider adding a lightweight `computedStyle` or Playwright visual/CSS check for `.lsp-home` headings and `.hero-actions` wrapping if browser E2E checks are introduced later, since static regex checks on `custom.css` cannot catch future VitePress base-stylesheet specificity changes.
