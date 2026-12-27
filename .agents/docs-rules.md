# Documentation Rules — least-squares-plus

> General, reusable standards for every documentation page (`docs/*.md` and `README.md`). Every docs edit and `/verify-simon` docs audit checks against these rules alongside `/perfect-docs`.

## 1. Audience & Tone
- **High-school maths only in main prose:** Assume the reader has never studied university statistics, calculus, or matrix algebra. Explain every concept intuitively with everyday examples before introducing notation or options.
- **MathsIsFun.com-inspired style:** Keep explanations friendly, approachable, and step-by-step using small worked numbers readers can check in their heads (like `2`, `3`, `5`). Keep big math formulas to a minimum in the main flow, tucking formal notation and derivations inside VitePress `::: details` collapsible blocks.
- **Simple, declarative, ESL-friendly English:** Short sentences, one clear idea per sentence, stated plainly. Never use the phrase `"Plain English"`. Avoid idioms, phrasal verbs, and ambiguous colloquialisms (like *"bends over backwards"*, *"drops straight out of"*, *"stay put"*, *"smears"*, *"wipes out"*). If a vivid everyday phrase or domain word appears before its dedicated Learn page (such as *Bearing*, *Station*, *peg*, or *pace estimate*), pair it with a 2–4 word literal gloss on first use.
- **Arithmetic first, code second (in conceptual articles):** In Learn and Behind the Math pages, keep main prose language-agnostic — avoid leaking raw JS syntax (`===`, `NaN`, `atan2`, arrow functions), TypeScript types (`number[][]`), internal file paths (`src/core/solver.ts`), or unexported internal helper/constant names into conceptual prose. Show small worked numbers in plain arithmetic or a Markdown table before showing code.
- **Improve as you touch:** Whenever you edit a doc page, feel free to tighten awkward phrasing so the writing keeps getting clearer over time.

## 2. Vocabulary & Synonyms
- **Follow `GLOSSARY.md` strictly:** Use the canonical terms (**Measurement**, **Tolerance**, **Residual**, **Bearing**, **D.MMSS**, **Station**, **Fixed Point**, **Leg**, **Traverse**, **Misclosure**, **Network**) consistently in one sense everywhere.
- **Acknowledge common synonyms briefly:** When introducing a concept, you may mention common textbook terms once (for example, *"A **Measurement** is sometimes called an **observation** in surveying textbooks"*), then stick to our glossary term everywhere else.
- **Define every metric and score:** Never drop an undefined term like `cost`, `score`, `rSquared`, or `standardizedResidual` without a crisp one-line everyday gloss on first use.

## 3. Structure & Progressive Depth (VitePress & Markdown)
- **No boilerplate filler:** Skip redundant labels like `"What this assumes: nothing."` and game-like `"What this unlocks"` callout boxes. Let headings, natural transitions, and VitePress prev/next pagination carry the reader forward.
- **Closed-box self-sufficiency (strict boundary):** Main prose must read cleanly from start to finish with **every `::: details` block closed**. Never define a symbol, formula, or core example only inside a collapsed `::: details` box and then rely on it in main prose — and never forward-reference mechanics from a later article in main prose.
- **Complete formal bridges inside `::: details`:** Tuck formal algebra, derivations, algorithmic constants, and source-code notes inside VitePress `::: details Summary text` blocks so first-time readers stay in flow while technically curious readers get genuine rigor. Inside formal math `::: details` blocks:
  - Declare every symbol and matrix shape clearly, using one consistent notation across the "Behind the Math" series (`m` Measurements, `n` unknowns, `y_i` observed, `\hat{y}_i(p)` predicted, `r_i = \hat{y}_i - y_i` Residual, `t_i` Tolerance ↔ `\sigma_i`, `u_i = r_i / t_i` standardized residual, `J` Jacobian, `J_w` and `r_w` weighted Jacobian/residual, `\Delta p` step, `\lambda` damping, `D` scaling diagonal).
  - Render all formal equations in LaTeX (`$...$` / `$$...$$`), not Unicode-in-backticks.
  - Name the standard textbook concept (for example, *maximum likelihood*, *normal equations*, *Householder QR*, *Gauss-Newton*, *Levenberg-Marquardt*, *M-estimator / IRLS*) so advanced readers can map directly to the literature.
  - Clearly label any internal source references (for example, *"Internal implementation (`src/core/solver.ts`, not part of the public API)"*) so readers and AI agents never mistake internal helpers for public exports.
- **Callouts:** Use `::: tip`, `::: warning`, and `::: info` for brief highlights and next-step links.
- **Visuals beat walls of numbers:** Where a diagram or interactive slider makes a concept click faster than a table (such as L2 vs L1 vs Huber pulling a line, polynomial overfitting, traverse misclosure, or rigid fenceline fit), embed `<DocsVisual name="..." />` backed by our zero-dependency SVG plot engine (`docs/playground/docs-visuals.js` and `svg-plots.js`).
- **One home per fact + rigorous cross-linking:** Explain each concept thoroughly in its Learn home and link to it from Guides, Case Studies, and Reference (`api.md`). Link every inline export mention to `./api.html#<exportName>` (VitePress builds `docs/*.md` with `cleanUrls: false` so `.html` URLs stay stable).
- **Keep internal repo notes excluded:** Files in `docs/` that are not public website pages (`RELEASE.md`, `closure plan.md`) must stay listed in `srcExclude` inside `docs/.vitepress/config.mts`.

## 4. Technical Accuracy & Sync
- **Verify every worked example:** Execute numeric JS examples against `dist/index.js` in Node 22 and copy exact outputs verbatim — never invent or round by guesswork.
- **Keep `README.md`, `PlaygroundApp.vue` / `docs/index.md`, `docs/api.md`, and Learn pages aligned:** Per `AGENTS.md`, any public API, option, or return-field change updates developer docs and website docs in the same ticket.
- **Local preview & CI deployment:** Run `npm run serve` (`vitepress dev docs`) for live preview and `npm run build:site` (`npm run build && vitepress build docs`) to verify production output; `.github/workflows/deploy.yml` builds and deploys `docs/.vitepress/dist/` to GitHub Pages.
- **Strict automated checks:** Every docs change must pass `npm run build:site`, `tests/docs-perfect.test.ts` (sidebar parity, `pageClass: api-page`, 100% export coverage, `learn-*` backlinks, zero boilerplate), `tests/docs-visuals.test.ts` (strict XML 1.0 SVG checks + `<DocsVisual />` embeds), and `tests/site-smoke.test.ts`.
