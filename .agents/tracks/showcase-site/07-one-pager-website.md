# 07 — One-Pager Showcase Website (GitHub Pages)

- **Status:** ready-for-review
- **Type:** feature
- **Review:** gate
- **Track:** showcase-site
- **Blocked by:** 6
- **Created:** 2026-12-20

## Goal
Build a clean, fast, friendly one-pager showcase website in `docs/` (ready for GitHub Pages at `https://simoneast.github.io/least-squares-plus/`) fed directly by the approved `README.md` from Ticket `06`. Lets surveyors and JS/TS developers grasp `least-squares-plus` in 30 seconds, copy npm or jsDelivr `<script type="module">` install snippets, try a quick live right-triangle sanity check powered by `./lib/index.js`, and provides the clean `#playground` host container for Tickets `08`–`10`.

## Global Constraints
- **100% Static & Zero Runtime Dependencies:** Pure HTML5, modern CSS, and ES2022 browser JavaScript under `docs/` — no framework build step, no external CDN fonts/scripts required to function, zero `eval()`.
- **Canonical Vocabulary:** Follow root `GLOSSARY.md` strictly (**Measurement**, **Tolerance**, **Residual**, **L2**, **L1**, **Bearing**, **D.MMSS**, **Station**, **Fixed Point**, **Leg**, **Traverse**, **Misclosure**, **Network**).
- **Powered by Local Browser Build (`docs/lib/`):** Add an `npm run build:site` script that builds `dist/` and copies compiled `dist/*.js` + `dist/core/*.js` into `docs/lib/` so standard GitHub Pages (`main` → `/docs`) serves the live library with zero bundler and works before npm publish.
- **README Link-Back:** Add a link to the live website (`https://simoneast.github.io/least-squares-plus/`) near the top of `README.md` as part of this ticket (and Ticket `10` will add the direct `#playground` interactive demos link once live).

## Interfaces
- **Consumes:**
  - Approved `README.md` narrative, examples, and jsDelivr snippet
  - Compiled browser ESM output in `dist/` (copied into `docs/lib/`)
- **Produces:**
  - `docs/index.html`, `docs/styles.css`, `docs/main.js`, `docs/lib/`
  - `npm run build:site` script in `package.json`
  - Stable mount container `<section id="playground">` + CSS custom properties (`--bg`, `--surface`, `--text`, `--muted`, `--accent`, `--border`, `--danger`) for Tickets `08`, `09`, and `10` to plug into cleanly
  - Updated `README.md` linking to the live GitHub Pages site

## What to Build
1. **Hero & Quick-Start Section (`docs/index.html`):**
   - Crisp headline & everyday-English pitch adapted directly from `README.md` (zero runtime dependencies, runs identically in Node.js and browsers, equal comfort in plain JS and TypeScript).
   - One-click copyable install tabs: **npm** (`npm install least-squares-plus`) and **Browser `<script type="module">` (jsDelivr)**.
   - Quick live "See it work" right-triangle mini-widget powered directly by `./lib/index.js` so visitors see real browser execution immediately on load.
2. **Core Concepts & API Tour:**
   - Visual 4-card breakdown of **Measurement & Tolerance**, **Residual (`adjusted - observed`)**, **L2 vs L1 vs Huber**, and **Convergence**.
   - Clean, tabbed **JavaScript / TypeScript** code cards covering every v0.1 domain (`adjust`, `adjustRightTriangle`, `adjustTraverse`, `adjustNetwork`, `fitPolygon`, curve fitting, `dms`/`toDms`) with one-click copy buttons.
3. **Playground Host Shell (`#playground`):**
   - Clean section stub with shared typography, responsive card grid, and CSS tokens ready for Tickets `08`–`10` to mount the Excel paste/copy tabs and SVG plots without re-styling the site.
4. **Build Script, Smoke Tests & README Link:**
   - Add `npm run build:site` in `package.json` (copies `dist/**/*.js` to `docs/lib/`).
   - Add `tests/site-smoke.test.ts` verifying `docs/index.html` exists, all local asset/module references resolve on disk, `docs/lib/index.js` imports cleanly and matches `VERSION`, zero Node-only imports exist in `docs/`, and `README.md` links to `https://simoneast.github.io/least-squares-plus/`.
   - Note: Keep `docs/` excluded from `package.json` `files` so the published npm tarball stays lean (`dist/`, `README.md`, `LICENSE`).

## In Scope / Out of Scope
- **In scope:** Static one-pager site in `docs/`, `npm run build:site` copying to `docs/lib/`, live mini right-triangle hero preview, JS/TS example tabs with copy buttons, `#playground` host shell, smoke tests, and `README.md` website link.
- **Out of scope:** Excel paste/copy parser, SVG plot engine, and full 6-tab interactive calculators (Tickets `08`, `09`, and `10`).

## Review Focus (#1 Failure Mode & Edge Cases)
- **#1 Failure Mode:** Relative ESM import paths breaking on GitHub Pages subpath (`/least-squares-plus/`) vs local preview (e.g., absolute `/lib/...` failing under `/least-squares-plus/`).
  - *Mitigated by:* Strictly using relative paths (`./styles.css`, `./main.js`, `./lib/index.js`) and asserting zero root-relative `/lib/` or `/dist/` paths in `tests/site-smoke.test.ts`.
- **Implied Failure Modes Pinned to Tests:**
  1. **Subpath-safe relative imports:** Verify `docs/index.html` and `docs/main.js` use `./` relative URLs (no leading `/` asset paths).
  2. **Stale `docs/lib/` bundle:** Verify `docs/lib/index.js` exports `VERSION` matching `package.json`.
  3. **npm tarball bloat:** Verify `npm pack --dry-run` still excludes `docs/` and stays under `60 kB` packed.
  4. **Mobile responsiveness & clean HTML:** Verify responsive viewport meta tag and valid semantic landmarks (`<header>`, `<main>`, `<footer>`).

## Implementation Plan
1. Write failing smoke tests in `tests/site-smoke.test.ts` covering the 4 failure modes above.
2. Add `npm run build:site` in `package.json` and run it to stage `docs/lib/`.
3. Build `docs/index.html`, `docs/styles.css`, and `docs/main.js` from the approved `README.md` content.
4. Add the live website link (`https://simoneast.github.io/least-squares-plus/`) to `README.md`.
5. Run `npm run typecheck`, `npm run build`, `npm run build:site`, `npx vitest run --no-color`, and `npm pack --dry-run`.

## Acceptance Criteria
- [x] `docs/index.html`, `docs/styles.css`, `docs/main.js`, and `docs/lib/` work cleanly under a subpath (`/least-squares-plus/`) with zero external build dependencies.
- [x] Hero right-triangle preview executes live in-browser via `./lib/index.js`.
- [x] `README.md` includes a link to `https://simoneast.github.io/least-squares-plus/` and `npm pack --dry-run` excludes `docs/`.
- [x] `npm run typecheck`, `npm run build`, `npm run build:site`, and `npx vitest run --no-color` all pass 100%.

## Changes made 2026-12-20
- **Why:** Ship a zero-dependency, subpath-safe one-pager showcase website in `docs/` powered directly by the compiled browser library (`docs/lib/index.js`) so visitors can understand `least-squares-plus`, copy npm/jsDelivr snippets, try a live right-triangle preview, and provide a clean `#playground` host shell for Tickets `08`–`10`.
- **Special things to note:**
  - `npm run build:site` stages compiled `dist/**/*.js` into `docs/lib/` (never `docs/vendor/`) and strips trailing `//# sourceMappingURL=` comments so browser DevTools and Vite do not hit missing `.js.map` 404s.
  - All HTML/JS references use `./` relative URLs (`./styles.css`, `./main.js`, `./lib/index.js`) so GitHub Pages subpath hosting (`/least-squares-plus/`) and local preview servers behave identically.
  - Existing `docs/closure plan.md` was left untouched; `docs/` remains excluded from `package.json` `files` (`npm pack --dry-run` is `53.2 kB`).
- **Change outline:**
  - `package.json`: added `build:site` script using cross-platform inline Node copy into `docs/lib/`.
  - `docs/index.html`, `docs/styles.css`, `docs/main.js`: static responsive one-pager with shared CSS custom properties (`--bg`, `--surface`, `--text`, `--muted`, `--accent`, `--border`, `--danger`), install tabs (npm + jsDelivr), live right-triangle preview via `./lib/index.js`, 4 concept cards, tabbed JS/TS API tour cards with copy buttons, solver reference tables, and `<section id="playground">` host shell (`#playground-root`).
  - `docs/lib/`: staged compiled ES2022 browser bundle (`VERSION === '0.1.0'`).
  - `README.md`: added live website link (`https://simoneast.github.io/least-squares-plus/`) near the top.
  - `tests/site-smoke.test.ts`: 18 smoke tests covering `docs/index.html`, `docs/api.html`, `docs/favicon.svg`, `scripts/serve-docs.mjs`, subpath safety, relative reference resolution, `docs/lib/index.js` import + `VERSION` match, zero Node-only imports/`eval()`, no internal implementation leaks or `"observations"` wording, 2×2 `.concepts-grid`, pre-JS triangle fallback digits, empty-input validation, README link, and `npm pack --dry-run` excluding both `docs/` and `scripts/`.
- **CEO review refinements (Pass 2):**
  1. Split into two pages: `docs/index.html` (homepage welcoming end-users & developers, full-width `#playground` tab bar right below the hero with live Right Triangle tab + upcoming disabled tabs, 2×2 Four Core Ideas grid, compact For Developers install panel) and `docs/api.html` (full tabbed JS/TS API tour + Shared Solver Options & Diagnostics tables).
  2. Added `docs/favicon.svg` (geometric right-triangle/axes motif) linked via `./favicon.svg` in both HTML pages.
  3. Used Title Case **Least Squares Plus** in `<title>`, navbar brand, and hero heading (keeping `least-squares-plus` in code/npm/jsDelivr snippets).
  4. Normalized body copy to lowercase (`traverse`, `network`, `bearing`, `measurement`, `tolerance`, `residual`) and replaced `"observations"` with `"measurements"`.
  5. Removed internal technical notes (`./lib/index.js`, CSS tokens, Ticket `08`–`10` notes) from visitor-facing HTML.
  6. Removed `max-width` restriction on `.section-heading` / section `h2` headings.
  7. Updated `.concepts-grid` to a 2×2 desktop grid (1 column on mobile).
  8. Added zero-dependency `scripts/serve-docs.mjs` + `"serve": "node scripts/serve-docs.mjs"` in `package.json` (serves `docs/` at `http://localhost:4173/` with path-traversal containment; excluded from `package.json` `files`).
  9. Synced pre-JS fallback triangle digits (`2.953`, `4.035`, `5.000`) and added `readRequiredNumber()` in `docs/main.js` so blank tolerance/value inputs show a validation message instead of silently coercing to `0`.

## Steps to verify
1. Run `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color` — expect 10/10 test files (137/137 tests) passing with zero warnings.
2. Run `npm pack --dry-run` — verify both `docs/` and `scripts/` are absent and packed size stays under `60 kB` (`53.2 kB`).
3. Run `npm run serve` and open `http://localhost:4173/`:
   - Confirm the favicon renders, **Least Squares Plus** appears in the tab/nav/hero, and the full-width **Right Triangle** calculator sits prominently below the hero with pre-JS digits `2.953`, `4.035`, `5.000`.
   - Clear a tolerance input box and verify a validation message appears instead of silently locking the side to `0`.
   - Verify the **Four ideas** cards sit in a balanced 2×2 grid on desktop and stack cleanly on mobile (`<= 600px`).
   - Click **JavaScript Library & API** (`./api.html`), switch JS/TS tabs (per-card and global), copy a snippet, and confirm zero console errors.

## Overseer note [2026-12-20]
- Strategic review (`Review: gate`): Clean, zero-dependency static site in `docs/` using `docs/lib/` as requested by the CEO, with subpath-safe `./` paths, zero `innerHTML`/`eval()`, and a stable `#playground` mount container + CSS tokens ready for Tickets `08`–`10`. Ready for CEO `"Approved"` to merge into `main` and proceed to Tickets `08`–`10`.

## Code improvement opportunities
- Consider adding a small Node script file (`scripts/build-site.mjs`) if `build:site` grows beyond copying `.js` files (e.g., asset hashing or playground checks).
- Consider checking in a tiny GitHub Pages workflow or `.nojekyll` file in a follow-up ticket if Pages ever tries to run Jekyll on `docs/`.
- Ticket `08`–`10`: dynamically scale the hero SVG triangle polygon vertices if desired when users enter extreme aspect ratios (currently static visual schematic with live numeric labels).
- (Low, from `/verify-simon`) `docs/index.html:550`: replace `"observations"` with `"measurements"` to align strictly with `GLOSSARY.md`.
- (Low, from `/verify-simon`) `docs/index.html:148,159`: sync pre-JS static SVG fallback text (`2.950` / `4.037` → `2.953` / `4.035`).
- (Low, from `/verify-simon`) `docs/main.js:140-145`: treat empty tolerance input string as a brief validation prompt instead of `Number('') === 0` (locking the side while the user is mid-edit).

## Verification brake
- [x] Fresh `/verify-simon` subagent audit (`c_533b9fc2faacf4d8`) on `5ffbe35..67f4596`: **PASS** (`npm run typecheck`, `npm run build`, `npm run build:site`, `npx vitest run --no-color` — 10/10 files, 131/131 tests; `npm pack --dry-run` 30 files / 53.2 kB excluding `docs/`; zero blocking findings; note: live headless Chrome loopback navigation blocked by sandbox network policy).

- [x] Pass 2 fresh `/verify-simon` subagent audit (`c_0864804b7b6785e7`) on `5ffbe35..cf20a4d` (after CEO 2-page split + 9 polish items): **PASS** (`npm run typecheck`, `npm run build`, `npm run build:site`, `npx vitest run --no-color` — 10/10 files, 137/137 tests; `npm pack --dry-run` 30 files / 53.2 kB excluding `docs/` and `scripts/`; live HTTP security probe on `scripts/serve-docs.mjs` verified 200/403/404 containment and MIME types; zero blocking findings).

## Completion checklist (do not skip)
- [x] TDD failing tests first at agreed seam (`testing.md`)
- [x] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [x] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [x] Set status per `Review:` tier (`gate` → `ready-for-review`) & commit
