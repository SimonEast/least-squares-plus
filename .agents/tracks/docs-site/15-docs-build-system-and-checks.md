# 15 — Multi-Page Docs Build System, Sidebar Partial & `/perfect-docs` Checks

- **Status:** ready
- **Type:** feature
- **Review:** auto
- **Track:** docs-site
- **Blocked by:** none
- **Created:** 2026-12-20

## Goal
Extend `scripts/build-site.mjs` and `site-partials/` to support a clean multi-page documentation layout (top nav with **Calculators**, **Learn**, and **API Reference**, left sidebar with Quick Starts / Learn / Guides / Reference links, mobile-friendly collapsible sidebar, and prev/next pagination), regenerate `docs/urls.txt`, and add automated `/perfect-docs` Vitest checks in `tests/docs-perfect.test.ts`.

## What to Build
1. **Partials & Layout (`site-partials/`, `docs/styles.css`):**
   - Update `site-partials/header.html` with a clean top nav: **Calculators** (`index.html`), **Learn** (`learn-why.html`), **API Reference** (`api.html`).
   - Add `site-partials/docs-sidebar.html` listing every page in order:
     - **Quick Starts:** Online Calculators (`start-web.html`), First Script (`start-code.html`)
     - **Learn:** 1. Why Measurements Disagree (`learn-why.html`), 2. Core Concepts (`learn-core.html`), 3. L2 vs L1 vs Huber (`learn-loss.html`), 4. Lines & Curves (`learn-curves.html`), 5. Surveying Adjustments (`learn-surveying.html`), 6. Triangles & Rigid Fit (`learn-shapes.html`)
     - **Guides:** Excel to Code (`guide-excel.html`), Real-World Case Studies (`guide-cases.html`)
     - **Reference:** API Reference (`api.html`)
   - Add clean, readable documentation CSS in `docs/styles.css` (2-column layout on desktop, collapsible `<details>` mobile nav drawer, comfortable `~68ch` reading width, callout/aside `<details>` styling, prev/next cards, code blocks, clean tables — zero JS required for navigation!).
2. **`scripts/build-site.mjs`:**
   - Support `SITE_PAGES` dynamically (scanning `docs/*.html` for `data-page="..."` or maintaining an explicit ordered manifest `DOCS_NAV` matching the learning order).
   - Inject `header`, `footer`, and (for docs pages) `docs-sidebar` + `prev/next` links via `<!-- partial:*:start/end -->`.
   - Generate `docs/urls.txt` listing every published page and every heading `id="..."` anchor (sorted deterministically) per `/perfect-docs` `links.md`.
   - Keep `docs/index.html` and `docs/api.html` passing all existing parity tests (`tests/site-partials.test.ts`).
3. **Automated `/perfect-docs` Checks (`tests/docs-perfect.test.ts`):**
   - **Links & anchors check:** verify every internal `<a href="...">` and `#anchor` across every `docs/*.html` resolves to a real file and `id="..."` (skipping external `https://` links).
   - **Export coverage check:** parse runtime exports from `src/index.ts` and verify every runtime export has a matching `id="<exportName>"` entry in `docs/api.html` (ready to enforce once Ticket `18` finishes, or pass immediately for existing entries + report any missing).
   - **URL list check:** verify `docs/urls.txt` matches the freshly generated URL/anchor list verbatim.
   - **No leaked placeholders:** verify zero `{{...}}` markers appear in any built `docs/*.html`.

## Global Constraints
- Zero new dependencies; zero `innerHTML`/`eval`/Node imports inside `docs/`.
- Keep `docs/`, `scripts/`, and `site-partials/` excluded from `npm pack --dry-run`.
- Keep all existing `docs/index.html` calculators and tests working cleanly.

## Acceptance Criteria
- [ ] `site-partials/header.html` includes **Calculators**, **Learn**, and **API Reference**.
- [ ] `site-partials/docs-sidebar.html` and docs CSS support responsive 2-column reading layout + collapsible mobile nav with zero JS.
- [ ] `scripts/build-site.mjs` injects partials, prev/next links, and generates `docs/urls.txt`.
- [ ] `tests/docs-perfect.test.ts` validates internal links/anchors, `docs/urls.txt` parity, and no leaked placeholders.
- [ ] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run` all pass 100%.

## Completion checklist (do not skip)
- [ ] TDD failing tests first at agreed seam (`testing.md`)
- [ ] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [ ] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [ ] Set status per `Review:` tier (`auto` → `resolved`) & commit
