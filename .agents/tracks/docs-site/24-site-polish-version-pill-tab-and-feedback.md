# 24 — Site Polish: Homepage Version Pill, Accessible Tab in Textareas, and Doc Feedback Link

- **Status:** ready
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
- [ ] Version pill (`#version-badge`) appears cleanly on `docs/index.html` and is removed from `site-partials/header.html` (and rebuilt across all `docs/*.html`).
- [ ] In calculator textareas, `Tab` inserts `\t` at the cursor/selection, `Shift+Tab` moves backward normally, and `Escape` then `Tab` releases focus cleanly (WCAG 2.1.2 compliant), with a subtle user-facing hint.
- [ ] A small `"Suggest a doc improvement"` link to GitHub Issues appears cleanly across the docs site via `site-partials/footer.html`.
- [ ] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color` all pass 100%.

## Completion checklist (do not skip)
- [ ] TDD failing tests first at agreed seam (`testing.md`)
- [ ] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [ ] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [ ] Set status per `Review:` tier (`auto` → `resolved`) & commit
