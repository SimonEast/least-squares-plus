# 11 — Lightweight Shared Header/Footer Partials for `docs/` Pages

- **Status:** ready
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
- [ ] `site-partials/header.html` and `site-partials/footer.html` hold the canonical header and footer markup.
- [ ] `scripts/build-site.mjs` copies `dist/` → `docs/lib/` (stripping sourceMappingURL) and injects both partials into `docs/index.html` and `docs/api.html`.
- [ ] `package.json` `"build:site"` runs `npm run build && node scripts/build-site.mjs`.
- [ ] Vitest parity test asserts that committed `docs/index.html` and `docs/api.html` match the rendered partials verbatim.
- [ ] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run` all pass 100%.

## Completion checklist (do not skip)
- [ ] TDD failing tests first at agreed seam (`testing.md`)
- [ ] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [ ] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [ ] Set status per `Review:` tier (`auto` → `resolved`) & commit

## Notes
- Logged from CEO review of Ticket `07` on 2026-12-20 and approved for implementation using the marker-injection approach.
