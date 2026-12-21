# 25 — Scaffold VitePress, Theme CSS, Aliases & GitHub Pages Workflow

- **Status:** ready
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
- [ ] `vitepress` installed in `devDependencies` only; `npm pack --dry-run` unchanged.
- [ ] `docs/.vitepress/config.mts`, `docs/.vitepress/theme/index.ts`, and `docs/.vitepress/theme/custom.css` created with `base: '/least-squares-plus/'`, `cleanUrls: false`, `appearance: false`, local search, sidebar, `editLink`, footer feedback link, and `least-squares-plus` alias.
- [ ] `vitest.config.ts` mirrors the `least-squares-plus` alias and `.gitignore` ignores `docs/.vitepress/cache` & `docs/.vitepress/dist`.
- [ ] `.github/workflows/deploy.yml` created for GitHub Pages deployment.
- [ ] `npm run typecheck && npm run build && npx vitest run --no-color && npm pack --dry-run` all pass 100%.

## Completion checklist (do not skip)
- [ ] TDD / config verification tests at agreed seam (`testing.md`)
- [ ] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [ ] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [ ] Set status per `Review:` tier (`auto` → `resolved`) & commit
