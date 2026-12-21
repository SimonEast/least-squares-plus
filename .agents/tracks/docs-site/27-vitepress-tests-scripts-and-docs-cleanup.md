# 27 — Adapt Tests, Scripts & Repo Docs for VitePress

- **Status:** ready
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
- [ ] Obsolete partial/build files removed cleanly; `package.json` scripts updated to VitePress.
- [ ] All adapted site/docs tests + all solver/math tests pass 100% via `npx vitest run --no-color`.
- [ ] `AGENTS.md` and `.agents/docs-rules.md` accurately reflect the VitePress workflow.
- [ ] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run` all pass 100%.

## Completion checklist (do not skip)
- [ ] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [ ] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [ ] Set status per `Review:` tier (`auto` → `resolved`) & commit
