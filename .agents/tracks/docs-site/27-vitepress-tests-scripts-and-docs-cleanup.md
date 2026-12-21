# 27 — Adapt Tests, Scripts & Repo Docs for VitePress

- **Status:** resolved
- **Type:** chore
- **Review:** auto
- **Track:** docs-site
- **Blocked by:** 26
- **Created:** 2026-12-22

## Goal
Retire the obsolete hand-rolled static site builder (`scripts/build-site.mjs`, `scripts/serve-docs.mjs`, `site-partials/`, `docs/lib/`, `docs/urls.txt`, `tests/site-partials.test.ts`), update `package.json` scripts to VitePress, adapt the remaining site/docs tests to validate Markdown sources and VitePress build output, and update `AGENTS.md` + `.agents/docs-rules.md` so future subagents work seamlessly with VitePress.

## Reference
- Research report: `.agents/tracks/docs-site/vitepress-migration-research.md`

## What to Build
1. **Retire Obsolete Build & Partial Plumbing:**
   - Remove `scripts/build-site.mjs`, `scripts/serve-docs.mjs`, `site-partials/`, `docs/lib/`, `docs/urls.txt`, and `tests/site-partials.test.ts`.
2. **Update `package.json` Scripts:**
   - `"build:site": "npm run build && vitepress build docs"`
   - `"serve": "vitepress dev docs"`
   - `"preview:site": "vitepress preview docs"`
   - Keep `"prepublishOnly": "npm run typecheck && npm run build && npm test"` unchanged and verify `npm pack --dry-run` still excludes `docs/`, `.github/`, and `scripts/`.
3. **Adapt Site & Docs Tests (`tests/`):**
   - `tests/docs-perfect.test.ts`: remove obsolete `urls.txt` and `{{...}}` placeholder checks; keep & adapt 100% `src/index.ts` export coverage against `docs/api.md`, `learn-*` backlinks, zero boilerplate rules, and `using-least-squares-in-surveying.md` checks.
   - `tests/docs-visuals.test.ts`: update the 4 file-embed assertions to check `<DocsVisual name="..." />` in `docs/learn-*.md`; keep all SVG mounting, strict XML 1.0 `DOMParser`, and interactive slider tests intact.
   - `tests/site-smoke.test.ts`: drop `docs/lib/` bundle copy test; keep zero-`eval`/`innerHTML` hygiene, README link check, `npm pack` exclusion, and check `PlaygroundApp.vue` / built `docs/.vitepress/dist/index.html`.
   - `tests/site-dom-integration.test.ts`: mount calculator DOM tests against `PlaygroundApp.vue` markup (or a shared fixture extracted from it) and keep all solver, SVG, paste, and accessible `Tab`+`Esc` assertions passing 100%.
4. **Keep `AGENTS.md` & `.agents/docs-rules.md` Up to Date:**
   - Update `AGENTS.md` (`Common commands`, `Repo structure`, `Documentation & Website Sync Mandate`) and `.agents/docs-rules.md` to reflect VitePress Markdown authoring (`::: details`, `<DocsVisual />`, `npm run serve`, `npm run build:site`, `.github/workflows/deploy.yml`).

## Acceptance Criteria
- [x] Obsolete partial/build files removed cleanly; `package.json` scripts updated to VitePress.
- [x] All adapted site/docs tests + all solver/math tests pass 100% via `npx vitest run --no-color`.
- [x] `AGENTS.md` and `.agents/docs-rules.md` accurately reflect the VitePress workflow.
- [x] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run` all pass 100%.

## Completion checklist (do not skip)
- [x] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [x] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [x] Set status per `Review:` tier (`auto` → `resolved`) & commit

## Changes made [2026-12-22]
- **Why:** Finish cutting over the repo from the hand-rolled HTML partial builder to VitePress by removing retired build/partial files, excluding internal repo notes from publishing, adapting all site/docs tests, and updating repo documentation for future subagents.
- **Special things to note:**
  - Added `srcExclude: ['RELEASE.md', 'closure plan.md']` in `docs/.vitepress/config.mts` so internal notes inside `docs/` are never emitted into `docs/.vitepress/dist/`.
  - Scoped JS security-hygiene scans in `tests/site-smoke.test.ts` and `tests/site-shapes-curves-demos.test.ts` to `docs/playground/` so VitePress's compiled bundle (`VPLocalSearchBox` chunk inside `docs/.vitepress/dist/`) does not trigger false-positive `.outerHTML` failures.
  - Removed the obsolete `.header-inner` mobile media-query test from `tests/site-dom-integration.test.ts` (VitePress owns the responsive navbar now).
- **Change outline:**
  - Retired via `git rm -rf`: `scripts/build-site.mjs`, `scripts/serve-docs.mjs`, `site-partials/`, `docs/lib/`, `docs/urls.txt`, `tests/site-partials.test.ts`.
  - Updated config & scripts: `docs/.vitepress/config.mts` (`srcExclude`, sidebar comment), `package.json` (`build:site`, `serve`, `preview:site`; `prepublishOnly` unchanged).
  - Adapted tests: `tests/docs-perfect.test.ts` (sidebar parity, `srcExclude`, `pageClass: api-page`, 100% export coverage against `docs/api.md`, `learn-*` backlinks, boilerplate ban, `using-least-squares-in-surveying.md` checks), `tests/docs-visuals.test.ts` (`<DocsVisual name="..." />` checks in `docs/learn-*.md`), `tests/site-smoke.test.ts` (VitePress files, `PlaygroundApp.vue`, `custom.css`, `docs/playground/` hygiene, `npm pack` exclusions), `tests/site-dom-integration.test.ts` (mounts template extracted from `PlaygroundApp.vue`, checks `docs/api.md`), `tests/site-shapes-curves-demos.test.ts` (`custom.css` `[hidden]` check, `docs/playground/` hygiene scope).
  - Updated docs: `AGENTS.md` (`Common commands`, `Repo structure`, `Documentation & Website Sync Mandate`) and `.agents/docs-rules.md` (VitePress/Markdown authoring conventions).

## Steps to verify
1. Run `export PATH="/home/spark/.local/node22/bin:$PATH" && npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run` — confirm exit code 0, all 18 test files / 316 tests passing, and strictly 30 files in the npm tarball.
2. Check `ls -1 docs/.vitepress/dist/*.html` — confirm `404.html` plus the 13 public site pages exist and neither `RELEASE.md` nor `closure plan.md` is emitted as HTML.
3. Optional browser check: run `npm run preview:site`, open the local URL, verify homepage calculators load (`#playground`), Learn visuals mount across SPA page switches, and `api.html` renders with `api-page` styling.

## Verification brake
- **2026-12-22 — Batched fresh `/verify-simon` for Tickets 26 & 27 (Subagent ID: `c_228855657e91c4e1`): `PASS`**
  - Verified obsolete files removed, `srcExclude` excludes `RELEASE.md` and `closure plan.md`, `package.json` scripts updated, `AGENTS.md` and `.agents/docs-rules.md` refreshed, and full pipeline passed (`npm run typecheck`, `npm run build`, `npm run build:site` in `5.45s`, `npx vitest run --no-color` `18/18` test files / `316/316` tests, `npm pack --dry-run` 30 files). Zero blocking findings.

## Code improvement opportunities
- Consider adding a clean VitePress-level check (or Playwright smoke) to verify `PlaygroundApp.vue` and `<DocsVisual />` hydrate cleanly across SPA navigation in the built `docs/.vitepress/dist/` output.
- Consider moving `docs/RELEASE.md` and `docs/closure plan.md` out of `docs/` (or keeping them clearly documented under `srcExclude`) if internal notes accumulate in `docs/`.
- Note from Vitest output: enabling `isolate: false` in `vitest.config.ts` could save ~2.1s across the 18 test files (worth evaluating carefully to ensure `happy-dom` state isolation holds).
