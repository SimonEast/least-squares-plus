# 23 — CSS Style Review & Visual Polish of `docs/api.html`

- **Status:** resolved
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
- [x] `docs/api.html` has clean visual separation between export groups and entries, balanced parameter/option tables, crisp signature blocks, and comfortable desktop + mobile spacing.
- [x] Zero regressions on `docs/index.html` calculators or `docs/learn-*.html` pages.
- [x] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run` all pass 100%.

## Completion checklist (do not skip)
- [x] Audit `docs/api.html` + `docs/styles.css` and refine styling
- [x] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [x] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [x] Set status per `Review:` tier (`auto` → `resolved`) & commit

## Changes made [2026-12-21]
**Why:** `docs/api.html` previously used unpadded `.example-card` wrappers inside a narrow `68ch` `.docs-article` measure and two cramped side-by-side 3-column tables, plus a wall-of-text inline quick-jump line.

**Special things to note:**
- All new CSS rules are strictly scoped to `html[data-page="api"]` or `.api-*` classes, leaving `docs/index.html`, `docs/learn-*.html`, `docs/guide-*.html`, and `docs/start-*.html` untouched.
- All 12 runtime export `id="<exportName>"` anchors, Learn/Guide cross-links, and the `loss` option Huber phrase checked by `tests/site-dom-integration.test.ts` are preserved verbatim.
- Fixed two minor copy typos encountered while updating `docs/api.html`: duplicate `"from your Fixed Points"` in `adjustNetwork` and `"locked sides disagree"` in `adjustRightTriangle`.

**Change outline:**
- `docs/styles.css`: Appended a scoped `API Reference Page (docs/api.html)` section covering full-column width for `html[data-page="api"] .docs-article`, `.api-quick-jump` 2×2 link-chip grid + shared-types row, `.api-group-heading`, `.api-entry` cards (padding, border, subtle `:target` highlight, `.api-entry-head` + `.api-kind-badge`), borderless padded signature `pre.code-block`, `.api-meta` / `.api-meta-row` 2-column grid with `.is-errors` danger-soft callout, `.api-links` / `.api-link-pill` footer pills, stacked full-width `.ref-grid` tables with `white-space: nowrap` on option/field/default/type columns, and `@media (max-width: 640px)` mobile rules.
- `docs/api.html`: Replaced the inline quick-jump paragraph with `<nav class="api-quick-jump">`, grouped the 12 exports under 4 `.api-group-heading` labels (`Core & Angle Helpers`, `Surveying`, `Shapes & Geometry`, `Curves & Models`), and converted each `<article class="example-card is-wide">` to `<article class="api-entry">` with structured header, signature, description, `.api-meta` rows, `.is-errors` callout, and `.api-links` pills.

## Steps to verify
1. Open `docs/api.html` in a desktop browser (`>= 1000px`) and confirm:
   - The Quick Jump card shows 4 clean groups of monospace link chips plus a Shared Types row (`SolverOptions`, `CoreDiagnostics`).
   - Clicking any export chip (e.g. `#adjustTraverse`) scrolls below the sticky header and highlights the target `.api-entry` card with an accent border/ring.
   - Each `.api-entry` card has comfortable padding around the header, badge, signature block, description, parameter/return rows, soft-red `Errors` callout, and Learn link pills.
   - `Shared SolverOptions` and `Shared CoreDiagnostics` render full-width with crisp, unwrapped `Option`/`Field`/`Default`/`Type` columns.
2. Resize to mobile (`<= 600px`) and confirm:
   - The Quick Jump grid stacks to 1 column.
   - `.api-meta-row` stacks label above description cleanly.
   - Wide signature `pre.code-block` and `.table-wrap` tables scroll horizontally without breaking page width.
3. Spot-check `docs/index.html` and a Learn page (e.g. `docs/learn-why.html`) to confirm zero style regressions.

## Code improvement opportunities
- Consider adding a lightweight `tests/site-dom-integration.test.ts` or `tests/docs-perfect.test.ts` assertion checking that `docs/api.html` uses `.api-entry` cards with `.api-entry-head` so future export additions don't regress back to unpadded `.example-card` markup.
- The legacy `.example-card` CSS block (lines 776–828 in `docs/styles.css`) can be audited in a future cleanup ticket to confirm whether any page still uses `.example-card` now that `docs/api.html` uses `.api-entry`.

## Verification brake
- **2026-12-21 — PASS (Batched Tickets 19, 20 & 23)** (`Subagent ID: c_92488c345b025ae9`): Independent `/verify-simon` audit against `c3b0c14..HEAD` confirmed all Acceptance Criteria across Tickets 19, 20, and 23, zero `src/` edits, zero `innerHTML`/`eval`/Node imports in `docs/`, zero boilerplate/leaked placeholders, strict XML 1.0 SVG parsing + live slider interactivity, cleanly scoped `docs/api.html` CSS, `18/18` Vitest files / `296/296` tests passing, and `npm pack --dry-run` clean (30 files / `53.5 kB`).
