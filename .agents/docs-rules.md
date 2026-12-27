# Documentation Rules — least-squares-plus

> General, reusable standards for every documentation page (`docs/*.md` and `README.md`). Every docs edit and `/verify-simon` docs audit checks against these rules alongside `/perfect-docs`.

## 1. Audience & Tone
- **High-school maths only:** Assume the reader has never studied university statistics, calculus, or matrix algebra. Explain every concept intuitively with everyday examples before introducing notation or options.
- **MathsIsFun.com-inspired style:** Keep explanations friendly, approachable, and step-by-step using small worked numbers readers can check in their heads (like `2`, `3`, `5`). Keep big math formulas to a minimum in the main flow, tucking formal notation and derivations inside VitePress `::: details` collapsible blocks.
- **Simple, declarative English:** Short sentences, one clear idea per sentence, stated plainly. Never use the phrase `"Plain English"`.
- **Improve as you touch:** Whenever you edit a doc page, feel free to tighten awkward phrasing so the writing keeps getting clearer over time.

## 2. Vocabulary & Synonyms
- **Follow `GLOSSARY.md` strictly:** Use the canonical terms (**Measurement**, **Tolerance**, **Residual**, **Bearing**, **D.MMSS**, **Station**, **Fixed Point**, **Leg**, **Traverse**, **Misclosure**, **Network**) consistently in one sense everywhere.
- **Acknowledge common synonyms briefly:** When introducing a concept, you may mention common textbook terms once (for example, *"A **Measurement** is sometimes called an **observation** in surveying textbooks"*), then stick to our glossary term everywhere else.
- **Define every metric and score:** Never drop an undefined term like `cost`, `score`, `rSquared`, or `standardizedResidual` without a crisp one-line everyday gloss on first use.

## 3. Structure & Progressive Depth (VitePress & Markdown)
- **No boilerplate filler:** Skip redundant labels like `"What this assumes: nothing."` and game-like `"What this unlocks"` callout boxes. Let headings, natural transitions, and VitePress prev/next pagination carry the reader forward.
- **Use VitePress `::: details` collapsible blocks generously:** Tuck optional depth, edge cases, and "under the hood" notes inside `::: details Summary text` blocks so first-time readers stay in flow while curious readers can dig deeper. Use `::: tip`, `::: warning`, and `::: info` for callouts.
- **Visuals beat walls of numbers:** Where a diagram or interactive slider makes a concept click faster than a table (such as L2 vs L1 vs Huber pulling a line, polynomial overfitting, traverse misclosure, or rigid fenceline fit), embed `<DocsVisual name="..." />` backed by our zero-dependency SVG plot engine (`docs/playground/docs-visuals.js` and `svg-plots.js`).
- **One home per fact + rigorous cross-linking:** Explain each concept thoroughly in its Learn home and link to it from Guides, Case Studies, and Reference (`api.md`). Link every inline export mention to `./api.html#<exportName>` (VitePress builds `docs/*.md` with `cleanUrls: false` so `.html` URLs stay stable).
- **Keep internal repo notes excluded:** Files in `docs/` that are not public website pages (`RELEASE.md`, `closure plan.md`) must stay listed in `srcExclude` inside `docs/.vitepress/config.mts`.

## 4. Technical Accuracy & Sync
- **Verify every worked example:** Execute numeric JS examples against `dist/index.js` in Node 22 and copy exact outputs verbatim — never invent or round by guesswork.
- **Keep `README.md`, `PlaygroundApp.vue` / `docs/index.md`, `docs/api.md`, and Learn pages aligned:** Per `AGENTS.md`, any public API, option, or return-field change updates developer docs and website docs in the same ticket.
- **Local preview & CI deployment:** Run `npm run serve` (`vitepress dev docs`) for live preview and `npm run build:site` (`npm run build && vitepress build docs`) to verify production output; `.github/workflows/deploy.yml` builds and deploys `docs/.vitepress/dist/` to GitHub Pages.
- **Strict automated checks:** Every docs change must pass `npm run build:site`, `tests/docs-perfect.test.ts` (sidebar parity, `pageClass: api-page`, 100% export coverage, `learn-*` backlinks, zero boilerplate), `tests/docs-visuals.test.ts` (strict XML 1.0 SVG checks + `<DocsVisual />` embeds), and `tests/site-smoke.test.ts`.
