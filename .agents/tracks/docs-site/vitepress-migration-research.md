# VitePress Migration Feasibility & Architecture Research

**Date:** 2026-12-22  
**Repo:** `/home/spark/work/least-squares-plus`  
**Status:** Research complete — **Recommendation: GO (Option A: Full VitePress Migration)**  
**Estimated Effort:** **Medium** (3 focused tickets)

---

## Executive Summary & Action Steps

Migrating `least-squares-plus` from hand-authored HTML + `scripts/build-site.mjs` to **VitePress** is **feasible, low-risk to the npm package, and a major win for day-to-day doc authoring**. All 12 documentation pages (`start-*`, `learn-*`, `guide-*`, `using-least-squares-in-surveying`, and `api`) convert cleanly to Markdown with native VitePress navigation, search, Shiki syntax highlighting, dark mode, `::: details` callouts, dead-link checking, and GitHub "Edit this page" links.

Crucially, **none of the 4,787 lines of interactive playground/visual JS need to be rewritten in Vue**. The vanilla DOM-mutating modules in `docs/playground/*.js` can stay pure ES2022 modules mounted inside tiny `<ClientOnly>` + `onMounted()` Vue wrapper components (`PlaygroundApp.vue` for the homepage calculators and `DocsVisual.vue` for the 4 Learn-page diagrams).

### Key Decisions
1. **Architecture:** Choose **Option A (Full VitePress migration)** over Option B (hybrid). Option B avoids one 40-line Vue wrapper on the homepage, but permanently forces two headers, two footers, two CSS/dark-mode systems, and two build pipelines.
2. **URL Compatibility:** Keep VitePress default `cleanUrls: false` and set `base: '/least-squares-plus/'` so every existing `.html` URL (`/least-squares-plus/api.html`, `/least-squares-plus/using-least-squares-in-surveying.html`, etc.) resolves identically with zero broken external links or SEO loss.
3. **Zero npm Package Impact:** Install `vitepress` in `devDependencies` only. Because `package.json` already specifies `"files": ["dist", "README.md", "LICENSE"]`, the published npm package stays strictly zero-dependency and unchanged.
4. **Deployment:** Add `.github/workflows/deploy.yml` to build VitePress and deploy `.vitepress/dist` directly to GitHub Pages (removing the need to commit generated partial injections and `docs/lib/` copies).

### Recommended Action Steps
1. **Ticket 1 — Scaffold VitePress, CI deploy & theme/CSS baseline:** Add `vitepress` to `devDependencies`, create `site/` (or `docs/` restructured) with `.vitepress/config.mts`, `base: '/least-squares-plus/'`, `cleanUrls: false`, custom theme CSS ported from `docs/styles.css` (design tokens + `.api-*` rules + dark-mode overrides), and `.github/workflows/deploy.yml`.
2. **Ticket 2 — Wrap interactive modules & migrate content pages:** Build `<DocsVisual name="..." />` and `<PlaygroundApp />` (`<ClientOnly>` + `onMounted()`), wire Vite/Vitest alias for library imports (`src/index.ts` or `dist/index.js`), and convert the 13 HTML pages to Markdown (preserving all `#anchor` IDs and `api.html` card structure).
3. **Ticket 3 — Adapt tests, scripts & docs rules:** Retire obsolete partial/`urls.txt` checks, adapt `tests/docs-perfect.test.ts`, `tests/docs-visuals.test.ts`, `tests/site-smoke.test.ts`, and `tests/site-dom-integration.test.ts`, update `package.json` scripts (`dev`, `build:site`, `preview`), and update `AGENTS.md` + `.agents/docs-rules.md`.

---

## 1. Current Site Inventory (Grounded in Repo)

| Category | Files | Lines | Current Mechanism |
|---|---|---|---|
| HTML pages | `docs/*.html` (13 pages: `index`, `api`, `start-web`, `start-code`, `learn-why`, `learn-core`, `learn-loss`, `learn-curves`, `learn-surveying`, `learn-shapes`, `guide-excel`, `guide-cases`, `using-least-squares-in-surveying`) | 5,534 | Hand-authored HTML with `<!-- partial:<name>:start/end -->` markers |
| Shared templates | `site-partials/{header,footer,docs-sidebar}.html` | 89 | Injected by `scripts/build-site.mjs` |
| Build & serve scripts | `scripts/build-site.mjs` (338), `scripts/serve-docs.mjs` (71) | 409 | Copies `dist/*.js` → `docs/lib/`, injects partials, regenerates `docs/urls.txt` |
| Styles | `docs/styles.css` | 2,046 | Custom tokens, homepage/calculator UI, `.docs-*` (lines 1274–1702), `.api-*` (lines 1704–2046) |
| Entry JS | `docs/main.js` | 108 | Sets `#version-badge`/`#footer-version`, mounts playground tabs, tab switching, copy buttons, global JS/TS toggle |
| Playground & visuals | `docs/playground/{code-snippet,docs-visuals,shapes-curves-demos,surveying-demos,svg-plots,table-paste}.js` | 4,787 | Pure ES2022 DOM-mutating modules importing `../lib/index.js` |
| Site/docs tests | 9 files (`tests/site-*.test.ts`, `tests/docs-*.test.ts`) | 2,529 | Vitest + `happy-dom` + strict XML 1.0 SVG `DOMParser` checks |
| Deployment | None (`.github/` does not exist) | — | GitHub Pages serves `docs/` directly from `main` |

---

## 2. What Fits Cleanly into VitePress (Big Wins)

| Feature | Current Setup | VitePress Win |
|---|---|---|
| **Content authoring** | Verbose raw HTML (`<p>`, `<ul>`, `<code>`, escaped `&lt;`/`&gt;`) across 12 doc pages | Clean Markdown (`.md`), dramatically easier for Simon to read, review, and edit |
| **Collapsible asides** | Hand-written `<details class="docs-aside"><summary>...</summary><div class="docs-aside-body">...</div></details>` | Native `::: details Summary text` container |
| **Callout boxes** | Custom `<div class="docs-callout is-tip|is-warn">` | Native `::: tip`, `::: warning`, `::: info` containers |
| **Header, sidebar, mobile menu, prev/next** | 3 partial templates + `DOCS_NAV` manifest in `scripts/build-site.mjs` + marker-comment injection | Built-in `themeConfig.nav`, `themeConfig.sidebar`, responsive mobile drawer, and automatic prev/next pagination |
| **Search & outline** | None | Built-in local offline search (`search: { provider: 'local' }`) + automatic right-hand "On this page" TOC |
| **Dark mode** | Light-only | Built-in light/dark toggle (requires mapping custom CSS vars for `.api-*` and SVG plot colors if dark mode is enabled) |
| **Syntax highlighting & copy buttons** | Unhighlighted `<pre class="code-block">` + custom copy handler in `docs/main.js` | Built-in Shiki syntax highlighting + copy-code button on every fenced code block |
| **Dead-link checking** | Custom regex test in `tests/docs-perfect.test.ts` + generated `docs/urls.txt` | Built-in build-time broken link & anchor checker (fails CI on dead internal links) |
| **GitHub edit / feedback links** | Single footer link (`Suggest a doc improvement`) | Built-in per-page `editLink` pointing straight to the `.md` file on GitHub, plus custom footer link retained |

---

## 3. What Does NOT Fit Cleanly (Friction Points & Exact Solutions)

### 3.1 Homepage (`docs/index.html`) + 5 Interactive Calculators
**Files involved:** `docs/index.html` (481 lines), `docs/main.js` (108), `docs/playground/surveying-demos.js` (1,257), `docs/playground/shapes-curves-demos.js` (1,470), `docs/playground/table-paste.js` (460), `docs/playground/svg-plots.js` (703), `docs/playground/code-snippet.js` (364).

**Friction points:**
- **SSR / Hydration mismatch risk:** VitePress pre-renders every page in Node.js during `vitepress build`. Both `surveying-demos.js` and `shapes-curves-demos.js` call `document.getElementById`, `document.createElement`, and `window.setTimeout` at mount time. Running them during SSR will crash the build.
- **Pre-JS static HTML in Right Triangle tab:** Unlike the other 4 panels (which are empty `<div id="calc-panel-*"></div>` hosts populated by JS), `#calc-panel-triangle` (`docs/index.html` lines 153–285) contains pre-authored `<svg>`, `<table>`, and `<input id="tri-*">` markup that `shapes-curves-demos.js` queries directly by ID.
- **Tab switching & copy buttons:** `docs/main.js` wires `[data-tab-widget]` tab switching and `[data-copy-active]` copy buttons for both `#playground` and `#developers` (npm / Browser HTML install tabs). Inside VitePress, this wiring must run inside `onMounted()` scoped to the component root (not top-level module execution).
- **Library import path (`../lib/index.js`):** Currently `docs/main.js`, `surveying-demos.js`, `shapes-curves-demos.js`, `table-paste.js`, and `docs-visuals.js` all import from `../lib/index.js` (or `./lib/index.js`). VitePress bundles via Vite, so importing directly from `src/index.ts` via a Vite alias (e.g. `least-squares-plus` → `../../src/index.ts`) eliminates `copyDistToDocsLib()` completely. **Watch-out:** `vitest.config.ts` must configure the exact same alias so existing Node/`happy-dom` tests continue resolving the imports without `docs/lib/`.
- **Width / Layout:** VitePress doc pages are constrained to a reading column; the homepage calculators need full container width. Solution: set `layout: page` in `index.md` frontmatter.

**Clean solution:**
Create a single thin Vue component `.vitepress/theme/components/PlaygroundApp.vue`:
- Wrap the entire playground (including the `#calc-panel-triangle` static template markup) in `<ClientOnly>`.
- In `onMounted()`, call `mountSurveyingTabs(playgroundCardRef.value)` and `mountShapesCurvesTabs(playgroundRef.value)`, and wire the `[data-tab-widget]` click handlers.
- Zero rewrite of any calculator logic, SVG plotting, or Excel paste code.

### 3.2 Inline Interactive & Static SVG Visuals in Learn Pages
**File involved:** `docs/playground/docs-visuals.js` (533 lines).  
**Used on 4 pages:**
- `learn-loss.html` → `data-visual="loss-slider"`
- `learn-curves.html` → `data-visual="degree-slider"`
- `learn-surveying.html` → `data-visual="traverse-closure"`
- `learn-shapes.html` → `data-visual="rigid-fenceline"`

**Friction points:**
- `docs-visuals.js` currently self-initializes at module load when `typeof document !== 'undefined'` (lines 527–533) using `DOMContentLoaded`. In VitePress's SPA router, `DOMContentLoaded` only fires **once** on initial page load — navigating between Learn pages would not mount visuals on subsequent pages!
- Direct `DOMParser` + `document.createElement` mutations cannot run during VitePress SSR.

**Clean solution:**
- Create a tiny ~25-line Vue component `.vitepress/theme/components/DocsVisual.vue` registered globally in `.vitepress/theme/index.ts`:
  ```vue
  <script setup lang="ts">
  import { onMounted, ref } from 'vue';
  import { mountDocsVisuals } from '../../playground/docs-visuals.js';

  defineProps<{ name: 'loss-slider' | 'degree-slider' | 'traverse-closure' | 'rigid-fenceline' }>();
  const host = ref<HTMLElement | null>(null);
  onMounted(() => {
    if (host.value) mountDocsVisuals(host.value);
  });
  </script>
  <template>
    <ClientOnly>
      <div ref="host">
        <div class="docs-figure" :data-visual="name"></div>
      </div>
    </ClientOnly>
  </template>
  ```
- In Markdown pages, authors simply write `<DocsVisual name="loss-slider" />`.
- Guarding `docs-visuals.js`'s auto-mount (`if (!container.dataset.visualMounted)` is already present!) means it works cleanly on SPA navigation, back/forward navigation, and direct URL entry.

### 3.3 Custom API Reference Styling (`docs/api.html` + `.api-*` CSS)
**Files involved:** `docs/api.html` (868 lines), `docs/styles.css` lines 1704–2046 (~342 lines of `.api-*` CSS).

**Friction points:**
- VitePress default theme styles `h2`/`h3`, `table`, `pre`, and `code` inside `.vp-doc`. Those rules can clash with `.api-entry`, `.api-entry-head h3`, `.api-meta-row`, `.api-meta-row.is-errors` (danger-soft error boxes), `.api-quick-jump-grid` (2×2 grid), and `.api-entry:has(h3:target)` highlight.
- `api.html` uses `<article class="api-entry">` wrappers containing `<h3 id="<exportName>">`, which `tests/docs-perfect.test.ts` checks for 100% export coverage and backlinks to `./learn-*.html`.

**Clean solution:**
- Port the `.api-*` CSS block verbatim into `.vitepress/theme/custom.css`, scoped under `.vp-doc` (or a `pageClass: api-page` frontmatter class, replacing `html[data-page="api"]`).
- VitePress Markdown natively allows inline HTML blocks (`<article class="api-entry">`, `<nav class="api-quick-jump">`) — or even cleaner, a tiny reusable `<ApiEntry>` Vue component later. Keeping the existing HTML blocks inside `api.md` (with fenced ` ```ts ` blocks for Shiki highlighting!) is the lowest-effort first step.
- Verify `:has(h3:target)` scroll-margin-top (`92px`) clears the VitePress sticky navbar height (`64px`).

### 3.4 Dark Mode Caveat
VitePress enables dark mode by default. The existing CSS tokens (`--bg`, `--surface`, `--text`, `--muted`, `--border`, `--accent`, `--accent-soft`, `--danger-soft`) and SVG plot colors in `svg-plots.js` / `docs-visuals.js` (e.g., `#18201c`, `#e3f2ed`, `#b42318`, `#0f6b53`) are tuned for light mode.
- **Fast path:** Map `--*` custom variables to VitePress `--vp-c-*` tokens and add a `.dark` override block for `.api-*` and `.docs-figure`, OR explicitly set `appearance: false` in Ticket 1 and enable dark mode in a follow-up polish pass once SVG contrast is audited.

### 3.5 GitHub Pages Deployment & `package.json` Scripts
| Aspect | Current | After VitePress |
|---|---|---|
| **GitHub Pages** | Serves committed `docs/` directly (zero CI) | `.github/workflows/deploy.yml` runs `npm ci && npm run build:site` and deploys `.vitepress/dist` via `actions/upload-pages-artifact` + `actions/deploy-pages` |
| **Repo source folder** | `docs/` holds both source HTML and served assets (`docs/lib/`, `docs/urls.txt`) | Either keep `docs/` as VitePress root (moving old `.html` → `.md` and deleting `docs/lib/` + `docs/urls.txt`) so existing paths remain familiar |
| **`package.json` `devDependencies`** | `@types/node`, `happy-dom`, `ml-levenberg-marquardt`, `typescript`, `vitest` | Add `vitepress` only (`vue` is a transitive dependency; add explicitly only if TS requires it). **Zero impact on npm runtime deps or `npm pack`.** |
| **`npm run serve`** | `node scripts/serve-docs.mjs` | `vitepress dev docs` (hot reload) + `vitepress preview docs` (preview built output). `scripts/serve-docs.mjs` can be removed. |
| **`npm run build:site`** | `npm run build && node scripts/build-site.mjs` | `vitepress build docs` (or `npm run build && vitepress build docs` if importing `dist/` instead of `src/`). `scripts/build-site.mjs` can be removed. |
| **`npm run prepublishOnly`** | `npm run typecheck && npm run build && npm test` | Unchanged — still passes with zero VitePress build required to publish to npm |

### 3.6 URL Compatibility (`.html` Preservation)
- Current live URLs all end in `.html` (e.g., `/least-squares-plus/api.html`, `/least-squares-plus/using-least-squares-in-surveying.html`, `/least-squares-plus/learn-loss.html`).
- VitePress defaults to **`cleanUrls: false`**, which compiles `docs/api.md` → `.vitepress/dist/api.html` and `docs/using-least-squares-in-surveying.md` → `.vitepress/dist/using-least-squares-in-surveying.html`.
- Combined with `base: '/least-squares-plus/'`, **100% of existing external links, README links, and Google search results continue to work with zero redirects.**

### 3.7 Existing Test Suite Impact (All 9 Site/Docs Files)

| Test File | Lines | Impact | Required Action |
|---|---|---|---|
| `tests/site-partials.test.ts` | 121 | **Obsolete** | Delete (VitePress replaces `site-partials/` and `scripts/build-site.mjs`) |
| `tests/docs-perfect.test.ts` | 214 | **Partially obsolete / Adapt** | Drop `urls.txt` match test and `{{...}}` placeholder test (VitePress handles dead links at build time). **Keep & adapt** the 100% `src/index.ts` export coverage test, `learn-*` backlink test, boilerplate ban, and `using-least-squares-in-surveying` assertions to read `.md` (or `.vitepress/dist/*.html`). |
| `tests/site-smoke.test.ts` | 253 | **Adapt** | Drop `docs/lib/` bundle copy check (if aliased to `src/index.ts`). Keep zero-`eval`/`innerHTML` hygiene, README link check, and `package.json` `files` exclusion check. Update `docs/index.html` fallback digit check to check built `.vitepress/dist/index.html` or `PlaygroundApp.vue`. |
| `tests/docs-visuals.test.ts` | 168 | **Minimal adapt** | All 4 SVG mounting, strict XML 1.0, slider, and security tests stay **unchanged**. Only the 4 file-embed assertions (lines 150–159) switch from `docs/learn-*.html` (`data-visual="..."`) to `docs/learn-*.md` (`<DocsVisual name="..." />`). |
| `tests/site-dom-integration.test.ts` | 586 | **Adapt** | Stop parsing `docs/index.html` directly; instead extract/share the static `#calc-panel-triangle` fixture or read built `.vitepress/dist/index.html` (or mount `PlaygroundApp.vue`). Keep all solver/SVG/DOM assertions verbatim. |
| `tests/site-surveying-demos.test.ts` | 273 | **Keep** | Only update import path if `playground/*.js` moves or library alias changes. |
| `tests/site-shapes-curves-demos.test.ts` | 291 | **Keep** | Same — update import path only if needed; `[hidden]` CSS check points to custom theme CSS. |
| `tests/site-paste-and-plots.test.ts` | 389 | **Keep** | Pure unit tests — untouched (only check alias for `table-paste.js`'s `dms` import). |
| `tests/site-code-snippets.test.ts` | 237 | **Keep** | Pure unit tests — untouched. |

---

## 4. Architecture Comparison: Option A vs. Option B

| Criterion | Option A: Full VitePress Migration (`<ClientOnly>` wrappers) | Option B: Hybrid (VitePress for docs + standalone `docs/index.html`) |
|---|---|---|
| **Editing docs (Simon's day-to-day UX)** | Markdown everywhere | Markdown for docs, raw HTML for homepage |
| **Header / Footer / Nav sync** | Single source of truth (VitePress `config.mts`) | **Two separate systems** — must keep standalone `index.html` header/footer manually in sync with VitePress |
| **Local search across whole site** | Searches homepage + Learn + Guides + API | Misses homepage calculators/concepts |
| **Dark mode & CSS consistency** | Unified theme | Visual seam & duplicated CSS between homepage and docs |
| **CI / Build complexity** | Single `vitepress build` | Two build pipelines stitched together into one deploy artifact |
| **Extra code needed for calculators** | One ~50-line `PlaygroundApp.vue` wrapper + one ~25-line `DocsVisual.vue` | Avoids `PlaygroundApp.vue`, but pays ongoing dual-maintenance tax |
| **Test suite migration** | Clean — single source of truth | Split across two build outputs |

**Recommendation: Option A (Full VitePress Migration).** The entire cost difference between Option A and Option B is one tiny `<ClientOnly>` wrapper component for the homepage, and Option A eliminates dual headers, dual CSS, dual builds, and navigation seams permanently.

---

## 5. Phased Migration Plan & Difficulty Rating

**Overall Difficulty: Medium** (straightforward VitePress setup; main care points are preserving `#anchor` IDs, scoping `.api-*` CSS, configuring the Vitest/Vite alias for `src/index.ts`, and verifying GitHub Pages CI deployment).

### Ticket 1 — Scaffold VitePress, CI Deploy & Theme Baseline (`Review: auto`)
- Add `vitepress` to `package.json` `devDependencies` and verify `npm pack --dry-run` is unchanged.
- Configure `docs/.vitepress/config.mts` with `base: '/least-squares-plus/'`, `cleanUrls: false`, `title`, `description`, `themeConfig.nav`, `themeConfig.sidebar` (matching current `DOCS_NAV` order), local search, `editLink`, and footer.
- Add Vite alias (`least-squares-plus` → `../../src/index.ts`) and mirror it in `vitest.config.ts`.
- Create `docs/.vitepress/theme/index.ts` and `custom.css` porting design tokens, `.api-*` styles, `.docs-figure*` styles, and playground styles from `docs/styles.css` (plus `[hidden]` protection). Start with `appearance: false` or tuned `.dark` overrides.
- Add `.github/workflows/deploy.yml` for GitHub Pages deployment from `main`.

### Ticket 2 — Wrap Interactive Calculators & Migrate 13 Pages to Markdown (`Review: batch`)
- Create `DocsVisual.vue` (`<ClientOnly>` + `onMounted()`) and register globally; verify all 4 Learn visuals mount cleanly across SPA route transitions.
- Create `PlaygroundApp.vue` (`<ClientOnly>` + `onMounted()`) containing the static `#calc-panel-triangle` markup and mounting `surveying-demos.js` + `shapes-curves-demos.js`; render it in `docs/index.md` (`layout: page`).
- Convert the 12 doc pages (`start-*`, `learn-*`, `guide-*`, `using-least-squares-in-surveying`, `api`) to `.md`, converting `<details class="docs-aside">` → `::: details`, `<div class="docs-callout">` → `::: tip`/`::: warning`, and preserving every existing `#anchor` ID and `<article class="api-entry">` wrapper.
- Run `vitepress build` and verify zero dead links and identical `.html` filenames in `.vitepress/dist/`.

### Ticket 3 — Adapt Tests, Scripts & Repo Docs (`Review: auto`)
- Remove `scripts/build-site.mjs`, `scripts/serve-docs.mjs`, `site-partials/`, `docs/lib/`, `docs/urls.txt`, and `tests/site-partials.test.ts`.
- Update `tests/docs-perfect.test.ts`, `tests/docs-visuals.test.ts`, `tests/site-smoke.test.ts`, and `tests/site-dom-integration.test.ts` to validate Markdown sources / VitePress build output.
- Update `package.json` scripts (`dev`, `build:site`, `serve`) and update `AGENTS.md` + `.agents/docs-rules.md` to reflect Markdown + VitePress conventions.
- Run `npm run typecheck`, `npm run build`, `npm run build:site`, `npx vitest run --no-color`, and `npm pack --dry-run`.

---

## 6. Go / No-Go Verdict

**GO (Option A).** The codebase is unusually clean for a VitePress migration: the playground modules are pure ES2022 with zero framework coupling, strict DOM/SVG hygiene (no `eval` or `innerHTML`), and strong existing tests. VitePress removes ~400 lines of custom build/partial machinery, eliminates committed `docs/lib/` copies, keeps every `.html` URL intact, keeps `least-squares-plus` strictly zero-dependency on npm, and makes editing docs significantly faster and cleaner.
