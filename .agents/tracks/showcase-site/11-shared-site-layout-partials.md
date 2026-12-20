# 11 — Lightweight Shared Header/Footer Partials for `docs/` Pages

- **Status:** resolved
- **Type:** chore
- **Review:** auto
- **Track:** showcase-site
- **Blocked by:** none
- **Created:** 2026-12-20

## Goal
Keep the shared navigation bar and footer across `docs/index.html` and `docs/api.html` (and any future pages) from drifting out of sync by introducing a lightweight, zero-dependency build-time partial injection step inside `scripts/build-site.mjs` (plus a Vitest parity assertion).

## What to Build
1. Create `site-partials/header.html` and `site-partials/footer.html` holding the single canonical header navigation and footer markup.
   - Support minimal page-specific substitution (e.g. `{{INDEX_ACTIVE}}` / `{{API_ACTIVE}}` for the `is-active` nav class and `{{FOOTER_ALT_LINK}}` so each page links to the other page).
2. Add `scripts/build-site.mjs` (zero external dependencies, pure Node ESM):
   - Keep the existing `dist/` → `docs/lib/` JS copy step (stripping `//# sourceMappingURL=...`).
   - Inject `site-partials/header.html` and `site-partials/footer.html` in place between `<!-- partial:header:start --> ... <!-- partial:header:end -->` and `<!-- partial:footer:start --> ... <!-- partial:footer:end -->` markers inside `docs/index.html` and `docs/api.html`.
   - Use each file's `data-page="index"` or `data-page="api"` attribute on `<html>` (or `<body>`) to determine which nav link is active and which footer cross-link is rendered.
   - Point `"build:site"` in `package.json` at `npm run build && node scripts/build-site.mjs`.
3. Export a tiny helper (or keep logic reusable) so `tests/` can verify that `docs/index.html` and `docs/api.html` match the freshly rendered partials with zero drift.
4. Keep `docs/` committed as plain, static HTML ready for GitHub Pages with zero runtime JavaScript flicker.

## Global Constraints
- Zero runtime or build dependencies added.
- Verify `docs/` and `scripts/` remain excluded from `npm pack --dry-run`.
- Keep all existing `docs/index.html` and `docs/api.html` links, IDs, classes, and accessible labels unchanged.

## Acceptance Criteria
- [x] `site-partials/header.html` and `site-partials/footer.html` hold the canonical header and footer markup.
- [x] `scripts/build-site.mjs` copies `dist/` → `docs/lib/` (stripping sourceMappingURL) and injects both partials into `docs/index.html` and `docs/api.html`.
- [x] `package.json` `"build:site"` runs `npm run build && node scripts/build-site.mjs`.
- [x] Vitest parity test asserts that committed `docs/index.html` and `docs/api.html` match the rendered partials verbatim.
- [x] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run` all pass 100%.

## Completion checklist (do not skip)
- [x] TDD failing tests first at agreed seam (`testing.md`)
- [x] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [x] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [x] Set status per `Review:` tier (`auto` → `resolved`) & commit

## Changes made 2026-12-20
- **Why:** Keep the shared header navigation and footer across `docs/index.html` and `docs/api.html` in sync from a single source of truth without adding runtime or build dependencies.
- **Special things to note:**
  - `scripts/build-site.mjs` exports `loadSitePartials`, `renderPartial`, `injectPartialsIntoHtml`, `copyDistToDocsLib`, and `buildSite` so Vitest can assert verbatim parity directly; CLI execution is guarded so importing the module causes no side effects.
  - Indentation of the surrounding HTML markers is preserved verbatim when injecting rendered partials, so committed static HTML stays cleanly formatted with zero runtime flicker.
  - `site-partials/`, `scripts/`, and `docs/` are all excluded from `npm pack --dry-run`.
- **Change outline:**
  - `site-partials/header.html` & `site-partials/footer.html` — canonical header/footer templates with `{{INDEX_ACTIVE}}`, `{{API_ACTIVE}}`, and `{{FOOTER_ALT_LINK}}` placeholders.
  - `scripts/build-site.mjs` — zero-dependency ESM script copying `dist/` → `docs/lib/` (stripping `//# sourceMappingURL=...`) and injecting partials into `docs/index.html` and `docs/api.html` using `data-page`.
  - `package.json` — replaced inline `node -e` `"build:site"` script with `npm run build && node scripts/build-site.mjs`.
  - `docs/index.html` & `docs/api.html` — added `data-page="index"` / `data-page="api"` on `<html>` and wrapped `<header>`/`<footer>` in `<!-- partial:*:start -->` / `<!-- partial:*:end -->` markers.
  - `tests/site-partials.test.ts` — Vitest parity assertions for partial existence, `package.json` wiring, verbatim rendered parity, missing-marker/missing-`data-page` error handling, and no leaked placeholders.

## Steps to verify
1. Run `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run`.
2. Confirm `tests/site-partials.test.ts` (8/8 tests) passes and `npm pack --dry-run` omits `docs/`, `scripts/`, and `site-partials/`.
3. Open `docs/index.html` and `docs/api.html` locally (via `npm run serve`) and verify the header nav highlights the current page (`Calculators` on index, `JavaScript Library & API` on api) and each footer links to the other page.
4. Edge case: temporarily change text inside `<header>` in `docs/index.html` and confirm `npx vitest run --no-color tests/site-partials.test.ts` fails, then re-run `node scripts/build-site.mjs` to restore exact parity.

## Verification brake
- **2026-12-20 — PASS (Batched with Ticket 13)** (`Subagent ID: c_c843d15be7094260`): Fresh `/verify-simon` read-only audit against `a22bf52..HEAD` verified zero-dep partials, idempotent `build:site`, zero `src/` edits, zero `innerHTML`/`eval`/Node imports in `docs/`, `15/15` Vitest files / `231/231` tests passing, and `npm pack --dry-run` (30 files / `53.3 kB`, `docs/`, `scripts/`, and `site-partials/` excluded).

## Code improvement opportunities
- `scripts/build-site.mjs` uses a hardcoded `SITE_PAGES` array (`['docs/index.html', 'docs/api.html']`); if a third HTML page is added later, scanning `docs/*.html` for `data-page` attributes would pick it up automatically.
- `scripts/build-site.mjs` could also inject the package version from `package.json` into `#version-badge` and `#footer-version` so version bumps require zero manual HTML edits.

## Notes
- Logged from CEO review of Ticket `07` on 2026-12-20 and approved for implementation using the marker-injection approach.
