# Documentation Rules — least-squares-plus

> General, reusable standards for every documentation page (`docs/*.html` and `README.md`). Every docs edit and `/verify-simon` docs audit checks against these rules alongside `/perfect-docs`.

## 1. Audience & Tone
- **High-school maths only:** Assume the reader has never studied university statistics, calculus, or matrix algebra. Explain every concept intuitively with everyday examples before introducing notation or options.
- **Simple, declarative English:** Short sentences, one clear idea per sentence, stated plainly. Never use the phrase `"Plain English"`.
- **Improve as you touch:** Whenever you edit a doc page, feel free to tighten awkward phrasing so the writing keeps getting clearer over time.

## 2. Vocabulary & Synonyms
- **Follow `GLOSSARY.md` strictly:** Use the canonical terms (**Measurement**, **Tolerance**, **Residual**, **Bearing**, **D.MMSS**, **Station**, **Fixed Point**, **Leg**, **Traverse**, **Misclosure**, **Network**) consistently in one sense everywhere.
- **Acknowledge common synonyms briefly:** When introducing a concept, you may mention common textbook terms once (for example, *"A **Measurement** is sometimes called an **observation** in surveying textbooks"*), then stick to our glossary term everywhere else.
- **Define every metric and score:** Never drop an undefined term like `cost`, `score`, `rSquared`, or `standardizedResidual` without a crisp one-line everyday gloss on first use.

## 3. Structure & Progressive Depth
- **No boilerplate filler:** Skip redundant labels like `"What this assumes: nothing."` and game-like `"What this unlocks"` callout boxes. Let headings, natural transitions, and prev/next pagination carry the reader forward.
- **Use collapsible `<details class="docs-aside">` blocks generously:** Tuck optional depth, edge cases, and "under the hood" notes inside collapsible Asides so first-time readers stay in flow while curious readers can dig deeper.
- **Visuals beat walls of numbers:** Where a diagram or interactive slider makes a concept click faster than a table (such as L2 vs L1 vs Huber pulling a line, polynomial overfitting, traverse misclosure, or rigid fenceline fit), reuse our zero-dependency SVG plot engine (`docs/playground/svg-plots.js`).
- **One home per fact + rigorous cross-linking:** Explain each concept thoroughly in its Learn home and link to it from Guides, Case Studies, and Reference (`api.html`). Link every inline export mention to `api.html#<exportName>`.

## 4. Technical Accuracy & Sync
- **Verify every worked example:** Execute numeric JS examples against `dist/index.js` in Node 22 and copy exact outputs verbatim — never invent or round by guesswork.
- **Keep `README.md`, `docs/index.html`, `docs/api.html`, and Learn pages aligned:** Per `AGENTS.md`, any public API, option, or return-field change updates developer docs and website docs in the same ticket.
- **Strict automated checks:** Every docs change must pass `npm run build:site`, `tests/site-partials.test.ts`, `tests/docs-perfect.test.ts` (zero broken links/anchors, zero leaked placeholders, 100% export coverage, `docs/urls.txt` parity), and strict XML 1.0 SVG checks.
