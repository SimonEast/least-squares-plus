# 30 — Homepage Bold Headings (`font-weight: 700`) & Hero "Learn the concepts" Button

- **Status:** ready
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
   - Verify `.lsp-home .hero h1`, `.lsp-home .section-head h2`, `.lsp-home .card h3`, and `.lsp-home .playground-card h3` all render bold (`700`) with no lower-weight override later in `custom.css`.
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
- [ ] Homepage headings (`.lsp-home h1`–`h4`) render with `font-weight: 700` (not `400`).
- [ ] Homepage hero `.hero-actions` has 3 buttons in order: calculators (`#playground`), Learn the concepts (`/learn-why.html`), and API Reference (`/api.html`).
- [ ] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color` pass 100%.

## Completion checklist (do not skip)
- [ ] TDD failing tests first at agreed seam (`testing.md`)
- [ ] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [ ] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [ ] Set status per `Review:` tier (`auto` → `resolved`) & commit
