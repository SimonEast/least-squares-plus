# 15 — Multi-Page Docs Build System, Sidebar Partial & `/perfect-docs` Checks

- **Status:** resolved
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
- [x] `site-partials/header.html` includes **Calculators**, **Learn**, and **API Reference**.
- [x] `site-partials/docs-sidebar.html` and docs CSS support responsive 2-column reading layout + collapsible mobile nav with zero JS.
- [x] `scripts/build-site.mjs` injects partials, prev/next links, and generates `docs/urls.txt`.
- [x] `tests/docs-perfect.test.ts` validates internal links/anchors, `docs/urls.txt` parity, and no leaked placeholders.
- [x] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run` all pass 100%.

## Completion checklist (do not skip)
- [x] TDD failing tests first at agreed seam (`testing.md`)
- [x] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [x] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [x] Set status per `Review:` tier (`auto` → `resolved`) & commit

## Changes made [2026-12-20]
- **Why:** Establish the multi-page documentation layout, partial injection pipeline, URL manifest generator, and automated `/perfect-docs` checks so Tickets 16–18 can drop in the 10 new HTML pages with zero manual nav edits.
- **Special things to note:**
  - `PENDING_PAGES` in `tests/docs-perfect.test.ts` and `pendingDocsPages` in `tests/site-smoke.test.ts` temporarily allow the 10 uncreated Ticket 16–18 page filenames referenced in `site-partials/header.html` and `site-partials/docs-sidebar.html`. Ticket 18 will clear both allowlists to empty.
  - `PENDING_EXPORTS` in `tests/docs-perfect.test.ts` tracks runtime exports from `src/index.ts` that do not yet have `id="<name>"` headings in `docs/api.html`; Ticket 18 will add them and clear this set.
  - No `src/` math or public API files were touched.
- **Change outline:**
  - `site-partials/header.html`: Top nav updated to **Calculators**, **Learn** (`./learn-why.html`), **API Reference** (`./api.html`), and GitHub, using `{{INDEX_ACTIVE}}`, `{{LEARN_ACTIVE}}`, and `{{API_ACTIVE}}`.
  - `site-partials/docs-sidebar.html`: New zero-JS sidebar partial with grouped sections (**Quick Starts**, **Learn**, **Guides**, **Reference**), `{{ACTIVE_<page>}}` markers (`class="is-active" aria-current="page"`), and collapsible `<details class="docs-mobile-nav">` mobile drawer.
  - `scripts/build-site.mjs`: Exported `DOCS_NAV`, `renderPrevNext`, and `generateUrlsList`; kept `copyDistToDocsLib` intact; updated `renderPartial` to handle `start-*`, `learn-*`, `guide-*` highlighting `Learn` and `{{ACTIVE_<page>}}` markers; updated `buildSite` to scan all existing `docs/*.html` files, inject optional `docs-sidebar` and `prev-next` regions, and write deterministic `docs/urls.txt`.
  - `docs/styles.css`: Added responsive 2-column `.docs-layout`, sticky `.docs-sidebar`, mobile `<details class="docs-mobile-nav">`, `~68ch` `.docs-article`, `.docs-callout`, `.docs-aside`, and `.docs-prev-next` pagination styles.
  - `docs/api.html` & `docs/index.html`: Rebuilt via `npm run build:site`; `docs/api.html` wrapped in `.docs-layout` with `docs-sidebar` and `prev-next` markers.
  - `docs/urls.txt`: Newly generated list of all existing `docs/*.html` pages and `<h1..h6>`/`<section>` anchors.
  - `tests/docs-perfect.test.ts`: New suite checking `docs/urls.txt` parity, leaked `{{...}}` placeholders, internal link/`#anchor` resolution, and runtime export coverage tracking.
  - `tests/site-partials.test.ts`: Extended to assert `docs-sidebar.html` existence, `Learn` nav link highlighting for `start-*`/`learn-*`/`guide-*`, and no leaked `{{LEARN_ACTIVE}}`.
  - `tests/site-smoke.test.ts`: Added temporary `pendingDocsPages` allowlist for the 10 Ticket 16–18 pages referenced by the new header/sidebar.

## Steps to verify
1. Run `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run` (all pass; 17 test files / 278 tests; 30 tarball entries with no `docs/`, `scripts/`, or `site-partials/`).
2. Run `npm run serve` and open `docs/index.html` and `docs/api.html`:
   - Confirm top nav shows **Calculators**, **Learn**, **API Reference**, **GitHub**, with active highlight on the current section.
   - Confirm `docs/api.html` renders the sticky left sidebar on desktop (>900px) with **API Reference** highlighted (`aria-current="page"`) and the Previous pagination card pointing to **Real-World Case Studies** (`guide-cases.html`).
   - Resize below 900px and confirm the sidebar collapses into the **Documentation menu** `<details>` toggle with zero JavaScript.
3. Inspect `docs/urls.txt` and confirm it lists `api.html`, `api.html#examples`, `index.html`, `index.html#concepts`, `index.html#developers`, and `index.html#playground`.

## Code improvement opportunities
- Once Ticket 18 lands, remove the duplicated `pendingDocsPages` / `PENDING_PAGES` allowlists in `tests/site-smoke.test.ts` and `tests/docs-perfect.test.ts`, and remove `PENDING_EXPORTS` so export coverage is strictly 100%.
- Consider generating `site-partials/docs-sidebar.html` directly from `DOCS_NAV` (or asserting in a test that both stay in exact sync) so new pages never risk drift between the manifest and sidebar HTML.
- If `docs/` grows to many pages, `docs/styles.css` currently repeats desktop and mobile sidebar link lists inside `docs-sidebar.html`; a future CSS polish could evaluate a single DOM list if browser support for `details::details-content` is sufficient.

## Verification brake
- **2026-12-20 — PASS (Batched Tickets 15–18)** (`Subagent ID: c_6bd8d6ec42ed064b`): Independent `/verify-simon` + `/perfect-docs` technical accuracy & low-jargon style audit against `2798302..HEAD` confirmed zero blocking issues, 9/9 worked JS examples matched Node 22 verbatim, 100% export coverage & Learn cross-links, `17/17` Vitest files / `279/279` tests passing, and `npm pack --dry-run` clean (30 files / `53.5 kB`). Low-jargon polish feedback applied before merge.
