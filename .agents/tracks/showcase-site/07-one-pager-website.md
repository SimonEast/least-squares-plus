# 07 — One-Pager Showcase Website (GitHub Pages)

- **Status:** open
- **Type:** feature
- **Review:** gate
- **Track:** showcase-site
- **Blocked by:** 6
- **Created:** 2026-12-20

## Goal
Build a clean, fast, friendly one-pager showcase website in `docs/` (ready for GitHub Pages at `https://simoneast.github.io/least-squares-plus/`) fed directly by the approved `README.md` from Ticket `06`. Lets surveyors and JS/TS developers grasp `least-squares-plus` in 30 seconds, copy npm or jsDelivr `<script type="module">` install snippets, try a quick live right-triangle sanity check powered by the browser ESM build, and provides the clean `#playground` host container for Tickets `08`–`10`.

## Global Constraints
- **100% Static & Zero Runtime Dependencies:** Pure HTML5, modern CSS, and ES2022 browser JavaScript under `docs/` — no framework build step, no external CDN fonts/scripts required to function, zero `eval()`.
- **Canonical Vocabulary:** Follow root `GLOSSARY.md` strictly (**Measurement**, **Tolerance**, **Residual**, **L2**, **L1**, **Bearing**, **D.MMSS**, **Station**, **Fixed Point**, **Leg**, **Traverse**, **Misclosure**, **Network**).
- **Powered by Local Browser Build:** Add an `npm run build:site` script that builds `dist/` and copies compiled `dist/*.js` + `dist/core/*.js` into `docs/vendor/least-squares-plus/` so GitHub Pages serves the exact library code offline/locally with zero bundler.
- **README Link-Back:** Add a link to the live website (`https://simoneast.github.io/least-squares-plus/`) near the top of `README.md` as part of this ticket (and Tickets `09`/`10` will add the direct `#playground` interactive demos link once live).

## Interfaces
- **Consumes:**
  - Approved `README.md` narrative, examples, and jsDelivr snippet
  - Compiled browser ESM output in `dist/` (copied into `docs/vendor/least-squares-plus/`)
- **Produces:**
  - `docs/index.html`, `docs/styles.css`, `docs/main.js`, `docs/vendor/least-squares-plus/`
  - `npm run build:site` script in `package.json`
  - Stable mount container `<section id="playground">` + CSS custom properties (`--bg`, `--surface`, `--text`, `--muted`, `--accent`, `--border`, `--danger`) for Tickets `08`, `09`, and `10` to plug into cleanly
  - Updated `README.md` linking to the live GitHub Pages site

## What to Build
1. **Hero & Quick-Start Section (`docs/index.html`):**
   - Crisp headline & everyday-English pitch adapted directly from `README.md` (zero runtime dependencies, runs identically in Node.js and browsers, equal comfort in plain JS and TypeScript).
   - One-click copyable install tabs: **npm** (`npm install least-squares-plus`) and **Browser `<script type="module">` (jsDelivr)**.
   - Quick live "See it work" right-triangle mini-widget powered directly by `./vendor/least-squares-plus/index.js` so visitors see real browser execution immediately on load.
2. **Core Concepts & API Tour:**
   - Visual 4-card breakdown of **Measurement & Tolerance**, **Residual (`adjusted - observed`)**, **L2 vs L1 vs Huber**, and **Convergence**.
   - Clean, tabbed **JavaScript / TypeScript** code cards covering every v0.1 domain (`adjust`, `adjustRightTriangle`, `adjustTraverse`, `adjustNetwork`, `fitPolygon`, curve fitting, `dms`/`toDms`) with one-click copy buttons.
3. **Playground Host Shell (`#playground`):**
   - Clean section stub with shared typography, responsive card grid, and CSS tokens ready for Tickets `08`–`10` to mount the Excel paste/copy tabs and SVG plots without re-styling the site.
4. **Build Script, Smoke Tests & README Link:**
   - Add `npm run build:site` in `package.json` (copies `dist/**/*.js` to `docs/vendor/least-squares-plus/`).
   - Add `tests/site-smoke.test.ts` verifying `docs/index.html` exists, all local asset/module references resolve on disk, `docs/vendor/least-squares-plus/index.js` imports cleanly and matches `VERSION`, zero Node-only imports exist in `docs/`, and `README.md` links to `https://simoneast.github.io/least-squares-plus/`.
   - Note: Keep `docs/` excluded from `package.json` `files` so the published npm tarball stays lean (`dist/`, `README.md`, `LICENSE`).

## In Scope / Out of Scope
- **In scope:** Static one-pager site in `docs/`, `npm run build:site`, live mini right-triangle hero preview, JS/TS example tabs with copy buttons, `#playground` host shell, smoke tests, and `README.md` website link.
- **Out of scope:** Excel paste/copy parser, SVG plot engine, and full 6-tab interactive calculators (Tickets `08`, `09`, and `10`).

## Review Focus (#1 Failure Mode & Edge Cases)
- **#1 Failure Mode:** Relative ESM import paths breaking on GitHub Pages subpath (`/least-squares-plus/`) vs local file preview (e.g., absolute `/vendor/...` failing under `/least-squares-plus/`).
  - *Mitigated by:* Strictly using relative paths (`./styles.css`, `./main.js`, `./vendor/least-squares-plus/index.js`) and asserting zero root-relative `/vendor/` or `/dist/` paths in `tests/site-smoke.test.ts`.
- **Implied Failure Modes Pinned to Tests:**
  1. **Subpath-safe relative imports:** Verify `docs/index.html` and `docs/main.js` use `./` relative URLs (no leading `/` asset paths).
  2. **Stale vendor bundle:** Verify `docs/vendor/least-squares-plus/index.js` exports `VERSION` matching `package.json`.
  3. **npm tarball bloat:** Verify `npm pack --dry-run` still excludes `docs/` and stays under `60 kB` packed.
  4. **Mobile responsiveness & clean HTML:** Verify responsive viewport meta tag and valid semantic landmarks (`<header>`, `<main>`, `<footer>`).

## Implementation Plan
1. Write failing smoke tests in `tests/site-smoke.test.ts` covering the 4 failure modes above.
2. Add `npm run build:site` in `package.json` and run it to stage `docs/vendor/least-squares-plus/`.
3. Build `docs/index.html`, `docs/styles.css`, and `docs/main.js` from the approved `README.md` content.
4. Add the live website link (`https://simoneast.github.io/least-squares-plus/`) to `README.md`.
5. Run `npm run typecheck`, `npm run build`, `npm run build:site`, `npx vitest run --no-color`, and `npm pack --dry-run`.

## Acceptance Criteria
- [ ] `docs/index.html`, `docs/styles.css`, `docs/main.js`, and `docs/vendor/least-squares-plus/` work cleanly under a subpath (`/least-squares-plus/`) with zero external build dependencies.
- [ ] Hero right-triangle preview executes live in-browser via `./vendor/least-squares-plus/index.js`.
- [ ] `README.md` includes a link to `https://simoneast.github.io/least-squares-plus/` and `npm pack --dry-run` excludes `docs/`.
- [ ] `npm run typecheck`, `npm run build`, `npm run build:site`, and `npx vitest run --no-color` all pass 100%.

## Verification brake
- [ ] Fresh `/verify-simon` subagent audit on `BASE_SHA..HEAD`.

## Completion checklist (do not skip)
- [ ] TDD failing tests first at agreed seam (`testing.md`)
- [ ] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [ ] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [ ] Set status per `Review:` tier (`gate` → `ready-for-review`) & commit
