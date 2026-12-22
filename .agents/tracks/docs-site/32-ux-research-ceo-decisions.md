# 32 — `v1.0.0` Release Prep, Top-Nav "Learn" Dropdown & Homepage Hero Lead Order

- **Status:** ready
- **Type:** release
- **Review:** auto
- **Track:** docs-site
- **Created:** 2026-12-22
- **Source:** [UX User Research Report (2026-12-22)](../../reviews/ux-research-2026-12-22.md) + CEO Approval (2026-12-22)

## Goal
Prepare the `least-squares-plus` `v1.0.0` release (resolving P0-1 docs-vs-npm `standardizedResiduals` skew by jumping straight to `1.0.0`) and ship the two approved UX improvements from Ticket 32:
1. **Top-Nav `"Learn"` Dropdown (`docs/.vitepress/config.mts`):** Convert the `"Learn"` top-nav link into a VitePress dropdown menu with two clean groups (**Start & Guides**: `Online Calculators`, `First Script`, `Excel to Code`, `Using Least Squares in Surveying`, `Worked Case Studies`; **Concepts**: `Why Least Squares?`, `Measurements, Tolerances & Residuals`, `L2, L1 & Huber Loss`, `Curves & Overfitting`, `Surveying Traverses & Networks`, `Triangles & Fencelines`) so every guide and concept is 1 click/hover away from the full-width homepage (`sidebar: false`).
2. **Homepage Hero Lead Order (`docs/.vitepress/theme/components/PlaygroundApp.vue`):** Reorder sentence 2 so universal tasks lead before surveying terms:
   *"Use the calculators right here to fit a line or curve, square up a right-angle triangle, align a fenceline, or close a surveying traverse and balance a network — or drop the library into Node.js or any web app for custom formulas, batch scripts, and custom tolerances."*
3. **Prepare `v1.0.0` Release Across Package, Source, Docs & Changelog:**
   - Bump `package.json` `"version"` to `"1.0.0"` (and sync `package-lock.json` root version fields without touching unrelated lockfile entries).
   - Bump `src/index.ts` `export const VERSION = '1.0.0';`.
   - Update `docs/api.md` (`export const VERSION: '1.0.0';` and any `0.1.0` version references).
   - Update CDN links across `README.md`, `docs/start-code.md`, and `docs/.vitepress/theme/components/PlaygroundApp.vue` from `@0.1/+esm` → `@1/+esm`.
   - Re-verify and update `docs/start-code.md` exact Node 22 output against the built `dist/index.js` so `standardizedResiduals` appears verbatim in the printed output block.
   - Add `## [1.0.0] - 2026-12-22` to `CHANGELOG.md` summarizing everything shipped since `0.1.0` (`standardizedResidual` / `standardizedResiduals` across all solvers, 17-case NumPy/SciPy cross-verification, VitePress documentation & interactive calculator site with dark mode, accessible Tab/Esc paste, live Show-code snippets, and clean-room UX improvements).
   - Keep `appearance: true` in `docs/.vitepress/config.mts` (confirmed by CEO).
4. **Tests & Full Release Gate:**
   - Update/add TDD assertions in `tests/` (`tests/package-and-readme.test.ts`, `tests/docs-perfect.test.ts`, `tests/site-smoke.test.ts`) verifying `VERSION === '1.0.0'`, `@1/+esm` CDN consistency, `"Learn"` dropdown nav items, and updated hero lead text.
   - Run `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run` and verify 100% pass.

## Acceptance Criteria
- [ ] `package.json`, `package-lock.json`, `src/index.ts`, `docs/api.md`, and `CHANGELOG.md` are cleanly bumped and aligned to `1.0.0`.
- [ ] CDN links across `README.md`, `docs/start-code.md`, and `PlaygroundApp.vue` consistently use `@1/+esm`.
- [ ] `docs/start-code.md` exact Node 22 output matches `dist/index.js` verbatim (including `standardizedResiduals`).
- [ ] `docs/.vitepress/config.mts` has a top-level `"Learn"` dropdown listing Start & Guides and Concepts pages.
- [ ] `PlaygroundApp.vue` hero sentence 2 leads with curve/triangle/fenceline before traverse/network.
- [ ] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run` all pass 100%.

## Completion checklist (do not skip)
- [ ] TDD failing tests first at agreed seam (`testing.md`)
- [ ] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [ ] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [ ] Set status per `Review:` tier (`auto` → `resolved`) & commit
