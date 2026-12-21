# 25 — Scaffold VitePress, Theme CSS, Aliases & GitHub Pages Workflow

- **Status:** resolved
- **Type:** feature
- **Review:** auto
- **Track:** docs-site
- **Created:** 2026-12-22

## Goal
Add VitePress (`devDependency` only), configure `docs/.vitepress/config.mts`, port the site's design tokens and custom CSS (`.api-*`, `.docs-figure*`, playground styles) into `docs/.vitepress/theme/`, wire the shared `least-squares-plus` library alias in both VitePress and Vitest, and add `.github/workflows/deploy.yml` for GitHub Pages deployment — while keeping all existing `docs/*.html` pages and all 337 existing tests 100% green until Ticket 26/27 cut over.

## Reference
- Research report: `.agents/tracks/docs-site/vitepress-migration-research.md`

## What to Build
1. **Install `vitepress` in `devDependencies` only:**
   - Run `npm install -D vitepress` (using Node 22). Confirm `dependencies` remains absent and `npm pack --dry-run` tarball contents stay strictly unchanged (`dist/`, `README.md`, `LICENSE`).
   - Add `docs/.vitepress/cache` and `docs/.vitepress/dist` to `.gitignore`.
2. **VitePress Configuration (`docs/.vitepress/config.mts`):**
   - `base: '/least-squares-plus/'`
   - `cleanUrls: false` (preserves every existing `.html` live URL)
   - `appearance: false` (light-only initially so custom SVG and `.api-*` colours keep crisp contrast)
   - `title: 'Least Squares Plus'` and concise `description`
   - `themeConfig.nav`: Calculators (`/#playground`), Learn (`/learn-why.html`), API Reference (`/api.html`)
   - `themeConfig.sidebar`: matching current `DOCS_NAV` sections (`Quick Starts`, `Learn`, `Guides`, `Reference`)
   - `themeConfig.search: { provider: 'local' }`
   - `themeConfig.socialLinks`: GitHub (`https://github.com/SimonEast/least-squares-plus`)
   - `themeConfig.editLink`: pointing to `https://github.com/SimonEast/least-squares-plus/edit/main/docs/:path`
   - `themeConfig.footer`: MIT License, zero runtime dependencies, and `"Suggest a doc improvement"` link (`https://github.com/SimonEast/least-squares-plus/issues/new?title=Docs%3A%20`)
   - `vite.resolve.alias`: map `'least-squares-plus'` → `path.resolve(__dirname, '../../src/index.ts')`
3. **Mirror Alias in `vitest.config.ts`:**
   - Configure the exact same `'least-squares-plus'` → `path.resolve(__dirname, 'src/index.ts')` alias in `vitest.config.ts` so playground/visual modules can import `'least-squares-plus'` cleanly in both VitePress and Vitest.
4. **Custom Theme (`docs/.vitepress/theme/index.ts` & `custom.css`):**
   - Extend VitePress `DefaultTheme`.
   - Port design tokens, `[hidden] { display: none !important; }`, playground calculator styles, `.docs-figure*` styles, and `.api-*` styles from `docs/styles.css` into `docs/.vitepress/theme/custom.css` (scoping API styles under `.api-page` instead of `html[data-page="api"]`, ensuring `:has(h3:target)` `scroll-margin-top` clears the VitePress sticky navbar, and adding `align-items: center` on `.eyebrow` so `#version-badge` stays cleanly aligned).
5. **GitHub Pages Workflow (`.github/workflows/deploy.yml`):**
   - Trigger on push to `main` and `workflow_dispatch`.
   - Use Node 22, `npm ci`, `npm run build:site`, `actions/upload-pages-artifact` (`path: docs/.vitepress/dist`), and `actions/deploy-pages`.

## Global Constraints
- Zero runtime dependencies in `package.json`; `npm pack --dry-run` must exclude `docs/`, `.github/`, and `scripts/`.
- Do NOT delete existing `docs/*.html`, `site-partials/`, or `scripts/build-site.mjs` in this ticket — keep all 337 existing tests passing 100%.

## Acceptance Criteria
- [x] `vitepress` installed in `devDependencies` only; `npm pack --dry-run` unchanged.
- [x] `docs/.vitepress/config.mts`, `docs/.vitepress/theme/index.ts`, and `docs/.vitepress/theme/custom.css` created with `base: '/least-squares-plus/'`, `cleanUrls: false`, `appearance: false`, local search, sidebar, `editLink`, footer feedback link, and `least-squares-plus` alias.
- [x] `vitest.config.ts` mirrors the `least-squares-plus` alias and `.gitignore` ignores `docs/.vitepress/cache` & `docs/.vitepress/dist`.
- [x] `.github/workflows/deploy.yml` created for GitHub Pages deployment.
- [x] `npm run typecheck && npm run build && npx vitest run --no-color && npm pack --dry-run` all pass 100%.

## Completion checklist (do not skip)
- [x] TDD / config verification tests at agreed seam (`testing.md`)
- [x] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [x] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [x] Set status per `Review:` tier (`auto` → `resolved`) & commit

## Changes made [2026-12-22]
- **Why:** Scaffold VitePress, custom theme CSS, shared library aliases, and GitHub Pages deployment workflow as the zero-breaking-change foundation for migrating `docs/` to Markdown in Tickets 26–27.
- **Special things to note:**
  - `vitepress` (`^1.6.4`) was installed in `devDependencies` only; `dependencies` remains absent and `npm pack --dry-run` is unchanged (30 files: `LICENSE`, `README.md`, `package.json`, and `dist/**`).
  - All existing `docs/*.html`, `site-partials/`, and `scripts/build-site.mjs` remain intact so all 337 existing tests stay green until cutover.
  - `custom.css` scopes API page styles under `.api-page` (replacing `html[data-page="api"]`), sets `scroll-margin-top: 84px` on section/subheading targets and `92px` on `.api-entry-head h3` to clear the VitePress sticky navbar, and adds `align-items: center` on `.eyebrow`.
  - `.github/workflows/deploy.yml` runs `npm run build:site` and uploads `docs/.vitepress/dist` — this will deploy cleanly once Ticket 27 switches `build:site` to `vitepress build docs`.
- **Change outline:**
  - `package.json`, `package-lock.json` — added `"vitepress": "^1.6.4"` to `devDependencies`.
  - `.gitignore` — added `docs/.vitepress/cache` and `docs/.vitepress/dist`.
  - `docs/.vitepress/config.mts` — configured `base: '/least-squares-plus/'`, `cleanUrls: false`, `appearance: false`, `nav`, `DOCS_NAV`-ordered `sidebar`, local search, GitHub `socialLinks`, `editLink`, footer feedback link, and `'least-squares-plus'` Vite alias to `src/index.ts`.
  - `vitest.config.ts` — mirrored `'least-squares-plus'` alias to `src/index.ts`.
  - `docs/.vitepress/theme/index.ts` & `docs/.vitepress/theme/custom.css` — extended `DefaultTheme` and ported design tokens, `[hidden]` rule, playground styles, `.docs-figure*` styles, and `.api-*` styles.
  - `.github/workflows/deploy.yml` — added GitHub Pages workflow (Node 22, `npm ci`, `npm run build:site`, `upload-pages-artifact`, `deploy-pages`).

## Steps to verify
1. Inspect `package.json` to confirm `vitepress` is under `devDependencies` only and no `dependencies` field exists.
2. Run `export PATH="/home/spark/.local/node22/bin:$PATH" && npm run typecheck && npm run build && npx vitest run --no-color && npm pack --dry-run` and confirm exit code 0, 19/19 test files (337/337 tests) passing, and 30 tarball files excluding `docs/`, `.github/`, and `scripts/`.
3. Review `docs/.vitepress/config.mts` against `DOCS_NAV` in `scripts/build-site.mjs` and confirm identical section/page order, `base: '/least-squares-plus/'`, `cleanUrls: false`, `appearance: false`, local search, `editLink`, footer feedback link, and `least-squares-plus` alias.
4. Review `vitest.config.ts` to confirm the `'least-squares-plus'` alias resolves to `src/index.ts`, and `.gitignore` to confirm `docs/.vitepress/cache` and `docs/.vitepress/dist` are ignored.
5. Review `docs/.vitepress/theme/custom.css` to confirm `.api-page` scoping, `scroll-margin-top` (`84px` / `92px`), `[hidden] { display: none !important; }`, and `.eyebrow { align-items: center; }`.
6. Review `.github/workflows/deploy.yml` for valid GitHub Pages permissions, triggers (`push` to `main`, `workflow_dispatch`), Node 22, `npm ci`, `npm run build:site`, `path: docs/.vitepress/dist`, and `deploy-pages`.

## Verification brake
- **2026-12-22 — Fresh `/verify-simon` (Subagent ID: `c_5d803ca64ff985a1`): `PASS`**
  - Verified `vitepress@^1.6.4` in `devDependencies` only, zero runtime deps, `npm pack --dry-run` unchanged (30 files), `docs/.vitepress/config.mts` + `theme/index.ts` + `custom.css` + `vitest.config.ts` + `.gitignore` + `.github/workflows/deploy.yml`.
  - Full pipeline: `npm run typecheck`, `npm run build`, `npx vitest run --no-color` (`19/19` test files, `337/337` tests), `npm pack --dry-run`. Zero blocking findings.

## Code improvement opportunities
- Once Ticket 27 switches `npm run build:site` to `vitepress build docs`, add a CI check or test that asserts `docs/.vitepress/config.mts` stays in sync with Markdown files in `docs/` (including `api.md` frontmatter `pageClass: api-page`).
- Run `npm audit` after Ticket 27 cutover (npm reported 2 moderate, 1 critical transitive advisory from installing `vitepress@1.6.4`) to see whether updating VitePress or sub-dependencies resolves them cleanly.
- In a follow-up polish pass, audit SVG plot colors in `svg-plots.js` / `docs-visuals.js` so `appearance: false` can eventually be replaced with dark mode support.
