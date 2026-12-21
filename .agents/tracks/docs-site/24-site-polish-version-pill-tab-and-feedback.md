# 24 — Site Polish: Homepage Version Pill, Accessible Tab in Textareas, and Doc Feedback Link

- **Status:** resolved
- **Type:** feature
- **Review:** auto
- **Track:** docs-site
- **Created:** 2026-12-22

## Goal
Polish three everyday usability details on the `least-squares-plus` website:
1. Move the version pill out of the persistent top header bar and onto the homepage hero/intro area.
2. Make pressing `Tab` inside calculator `<textarea>` inputs insert a literal tab character (`\t`) while keeping full keyboard accessibility (WCAG 2.1.2 No Keyboard Trap via an `Escape` → `Tab` release hatch).
3. Add a small, unobtrusive link for readers to suggest documentation improvements via GitHub Issues.

## What to Build
1. **Homepage-only Version Pill:**
   - Remove `<span class="version-pill" id="version-badge">v0.1.0</span>` from `site-partials/header.html` so the sticky header stays clean across all pages.
   - Place `<span class="version-pill" id="version-badge">v0.1.0</span>` cleanly in the homepage (`docs/index.html`) hero/intro section (keep `#footer-version` in `site-partials/footer.html` unchanged, or confirm it stays tidy).
   - Check `docs/app.js`, `docs/playground/*.js`, and `tests/` for any assumptions that `#version-badge` exists on every page; ensure non-index pages work cleanly without it while `docs/index.html` still syncs `#version-badge` dynamically from `VERSION`.
2. **Accessible `Tab`-Inserts-Tab in Calculator Textareas:**
   - Add a clean, reusable helper (e.g., in `docs/playground/table-paste.js` or a small dedicated helper wired into `docs/index.html` calculator textareas) attached to all calculator `<textarea>` inputs:
     - When focused in normal typing mode, pressing `Tab` (without `Shift`, `Ctrl`, `Alt`, or `Meta`) calls `event.preventDefault()`, inserts `\t` at `selectionStart..selectionEnd`, moves the caret right after the inserted tab, and dispatches a bubbling `input` event so any listeners stay in sync.
     - **Keyboard accessibility escape hatch (WCAG 2.1.2):** Pressing `Escape` sets a temporary "escape Tab" state on that textarea so the very next `Tab` or `Shift+Tab` is **not** intercepted and moves focus normally out of the textarea. Any other non-modifier keydown or `blur` resets the escape state back to normal Tab-insertion mode.
     - Add a concise, subtle hint near calculator textareas (e.g., `Tab inserts a tab · press Esc then Tab to leave` — integrated cleanly with the existing paste tip without cluttering the UI) and link it via `aria-describedby` where appropriate.
   - Add `happy-dom` unit/DOM tests covering:
     - `Tab` inserts `\t` at caret and replaces selected text, preserving surrounding text and firing `input`.
     - `Shift+Tab` is not hijacked (moves focus backward normally).
     - `Escape` followed by `Tab` does **not** call `preventDefault()` and does **not** insert `\t`, allowing keyboard-only users to leave the field cleanly.
     - Typing another key (or blurring and refocusing) re-arms `Tab` insertion.
3. **Suggest a Documentation Improvement Link:**
   - Add a small, subtle `"Suggest a doc improvement"` link in `site-partials/footer.html` pointing to `https://github.com/SimonEast/least-squares-plus/issues/new?title=Docs%3A%20` (or `https://github.com/SimonEast/least-squares-plus/issues`) so every page in the site has an easy way to report unclear wording or suggest edits.
   - Rebuild the site (`npm run build:site`) so all `docs/*.html` pages pick up the updated header and footer partials cleanly and `docs/urls.txt` stays synced.

## Global Constraints
- Follow `.agents/docs-rules.md` and `AGENTS.md` (zero runtime dependencies, strict XML 1.0 SVG checks, `happy-dom` DOM tests, zero broken links/anchors).
- Small, low-blast-radius UI/docs ticket (`Review: auto`).

## Acceptance Criteria
- [x] Version pill (`#version-badge`) appears cleanly on `docs/index.html` and is removed from `site-partials/header.html` (and rebuilt across all `docs/*.html`).
- [x] In calculator textareas, `Tab` inserts `\t` at the cursor/selection, `Shift+Tab` moves backward normally, and `Escape` then `Tab` releases focus cleanly (WCAG 2.1.2 compliant), with a subtle user-facing hint.
- [x] A small `"Suggest a doc improvement"` link to GitHub Issues appears cleanly across the docs site via `site-partials/footer.html`.
- [x] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color` all pass 100%.

## Completion checklist (do not skip)
- [x] TDD failing tests first at agreed seam (`testing.md`)
- [x] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [x] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [x] Set status per `Review:` tier (`auto` → `resolved`) & commit

## Changes made 2026-12-22
- **Why:** Declutter the persistent sticky header by moving the version badge to the homepage hero, let users type tab-separated rows naturally with `Tab` inside calculator textareas without creating a WCAG 2.1.2 keyboard trap, and give readers an easy way to report doc improvements via GitHub Issues.
- **Special things to note:**
  - `docs/main.js` already guarded `if (versionBadge)` safely, so non-index pages required no JS changes.
  - Pure modifier keys (`Shift`, `Control`, `Alt`, `Meta`) do not cancel an armed `Escape` → `Tab` release hatch, so `Escape` followed by `Shift+Tab` also releases focus cleanly.
- **Change outline:**
  - `site-partials/header.html` — removed `<span class="version-pill" id="version-badge">v0.1.0</span>`.
  - `site-partials/footer.html` — added `Suggest a doc improvement` link pointing to `https://github.com/SimonEast/least-squares-plus/issues/new?title=Docs%3A%20`.
  - `docs/index.html` — placed `<span class="version-pill" id="version-badge">v0.1.0</span>` inside `.hero .eyebrow`.
  - `docs/playground/table-paste.js` — exported `TAB_KEY_HINT_TEXT` and `enableTabKeyInTextarea(textarea)` with `Tab` insertion, selection replacement, bubbling `input` event, modifier passthrough, and one-shot `Escape` → `Tab` escape hatch (re-armed on non-modifier keydown or `blur`).
  - `docs/playground/shapes-curves-demos.js` — wired `enableTabKeyInTextarea` + `.demo-hint.demo-tab-hint` (`aria-describedby`) on `poly-paste-input` and `curve-paste-input`.
  - `docs/playground/surveying-demos.js` — wired `enableTabKeyInTextarea` + `.demo-hint.demo-tab-hint` (`aria-describedby`) on `trav-legs-input`, `net-fixed-input`, and `net-legs-input` (shared `net-tab-hint`).
  - Rebuilt all `docs/*.html` pages via `npm run build:site`.
  - `tests/site-partials.test.ts` & `tests/site-dom-integration.test.ts` — added TDD coverage for all three items.

## Steps to verify
1. Run `npm run serve` and open the homepage (`index.html`).
2. Confirm the `v0.1.0` version pill appears in the hero eyebrow strip and is **not** in the sticky top header bar.
3. Click into **Learn** and **API Reference** and confirm the top header bar has no version pill, while the footer on every page shows **Suggest a doc improvement** linking to `https://github.com/SimonEast/least-squares-plus/issues/new?title=Docs%3A%20`.
4. On the homepage calculators, focus each textarea (`Line & Curve Fit`, `Traverse`, `Network` Fixed Points & Legs, `Fenceline Fit`):
   - Press `Tab` → inserts a literal tab character at the caret (or replaces selected text) and keeps the live calculation updated.
   - Press `Shift+Tab` → moves focus backward without inserting a tab.
   - Press `Escape`, then `Tab` → moves focus out of the textarea without inserting a tab.
   - Click back in, press `Escape`, type a character, then press `Tab` → inserts a tab again.
   - Verify the subtle hint `Tab inserts a tab · press Esc then Tab to leave` appears beneath each textarea (shared beneath both textareas on Network).

## Verification brake
- **2026-12-22 — Fresh `/verify-simon` (Subagent ID: `c_2f7670c553e4e168`): `PASS`**
  - Audited full `af71ebb..HEAD` working-tree diff (`21 files changed, 298 insertions(+), 22 deletions(-)`).
  - Verified `#version-badge` appears only in `docs/index.html` hero and `docs/main.js` safely null-checks it on other pages; verified `enableTabKeyInTextarea` and `aria-describedby` hints on all 5 calculator textareas; verified `"Suggest a doc improvement"` link in `site-partials/footer.html` and all 13 rebuilt `docs/*.html` pages.
  - Full pipeline: `npm run typecheck`, `npm run build`, `npm run build:site`, `npx vitest run --no-color` (`19/19` test files, `337/337` tests). Zero blocking findings.

## Code improvement opportunities
- In `docs/playground/table-paste.js`, consider adding an optional `data-tab-enabled` attribute guard or `AbortController` teardown if calculator panels are ever re-mounted dynamically on the same DOM node, plus a short JSDoc usage example.
- The `Suggest a doc improvement` link could optionally be enhanced with a small pre-filled page URL via JS or a GitHub issue template (`.github/ISSUE_TEMPLATE/docs.yml`) for structured doc feedback.
- Minor CSS polish from verifier: add `align-items: center` to `.eyebrow` in `docs/styles.css` so `.version-pill` doesn't vertically stretch to sibling `.badge` height, and check `.demo-tab-hint` top margin below `<textarea>`.
