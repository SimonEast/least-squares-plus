# UX User Research Report — least-squares-plus

- **Date:** `2026-12-22`
- **Entry Points Reviewed:** `README.md`, built VitePress site (`docs/.vitepress/dist/`), public docs Markdown (`docs/*.md`, excluding internal `RELEASE.md` and `closure plan.md`), public homepage & playground frontend (`docs/.vitepress/theme/components/PlaygroundApp.vue`, `docs/playground/*.js`), `docs/.vitepress/config.mts`, and live npm install `least-squares-plus@0.1.0` tested in an empty scratch folder (`Node v22.14.0`, `npm 10.9.2`).
- **Isolation Mode:** `True Clean-Room` (zero access to `AGENTS.md`, `.agents/`, `GLOSSARY.md`, specs, `tests/`, `src/`, or issue trackers).
- **Expected Baseline Floor:** Cross-domain / mixed-audience tool. Zero Node/npm/terminal fluency assumed for non-developer personas (land surveyor, 16-year-old ESL student); basic Node/npm familiarity assumed for JS/TS developer persona while flagging missing setup details.
- **Overall New-User Readiness:** `Usable with Friction` *(elevated to `High Drop-Off Risk` for JS/TS developers relying on documented `standardizedResiduals` / `standardizedResidual` with the published npm package)*

## Executive Summary & Action Steps
- **Summary:** `least-squares-plus` has warm, well-structured, low-math educational docs (`learn-why.md` → `learn-shapes.md`) and a strong zero-install playground with Excel paste and native `D.MMSS` support. However, a **P0 release-skew bug** breaks the flagship `README.md` quick-start snippet on published npm `0.1.0` (`standardizedResiduals` returns `undefined`), and `guide-excel.md` lists the **wrong column order** for `Polygon` (`Fenceline Fit`), omits that the browser Traverse/Network tabs support `D.MMSS` natively, and uses outdated calculator tab names.
- **Action Steps:**
  1. **Immediately actioned (`Ticket 31`, `Review: auto`):** Fix `guide-excel.md` Polygon/Fenceline Fit column order, document built-in `D.MMSS` toggle in browser calculators, align tab names across `start-web.md`/`guide-excel.md`/`PlaygroundApp.vue`, add `.mjs` / `"type": "module"` note to `README.md` and `code-snippet.js`, align CDN tags (`@0.1/+esm`) and `dms(45.3015)` comment precision, and pair colloquial idioms in `learn-*.md` with clear literal equivalents for ESL readers.
  2. **Queued for CEO decision (`Ticket 32`, `Review: gate`):** Publish `v0.2.0` to npm (resolving P0-1 `standardizedResiduals` skew and updating `docs/start-code.md`), decide on homepage guide discoverability (`Guides` top-nav dropdown vs. compact homepage strip), and decide whether to lead the homepage hero with universal curve/measurement framing before surveying terms.

## Personas Tested
1. **Pragmatic JS/TS Developer (Core Target User):** Needs to fit noisy 2D measurement data with outlier protection in Node.js or the browser; has 5 minutes to evaluate, install, and run a real example.
2. **16-Year-Old ESL Newcomer (Mandatory):** Curious high-school student with English as a second language; wants to understand what least squares does and try the free browser calculators with no prior stats, surveying, or coding background.
3. **Non-Developer Land Surveyor (Cross-Domain Practitioner):** Has a closed traverse in Excel (bearings in `D.MMSS` and distances) and wants to paste it into the browser calculator, read misclosure/residuals, and judge fit for daily work. Zero Node/npm/JS fluency.
4. **Agent Consumer (Secondary Lens):** Evaluates how accurately an AI coding assistant can extract API signatures, defaults, units, and edge-case rules from public docs alone.

## First-Impression & Task Walkthrough Scorecard

| Persona | 5-Sec Impression | Evaluate Fit | Get Started Hands-On | Go Deeper | Find Specific Answer | Overall |
| --- | --- | --- | --- | --- | --- | --- |
| **JS/TS Developer** | Pass (minor: no vs-alternatives note) | Pass (4/5) | Fail / Blocker (2/5): `standardizedResiduals` is `undefined` on npm `0.1.0` + Node 22 ESM warning | Pass (4/5) | Pass (4/5) | Usable with Friction (P0 blocker) |
| **16-Year-Old ESL Newcomer** | Mixed (3/5): hero leads with surveying terms | Pass (4/5) | Pass (4/5): sample data ready in browser | Usable (3/5): English idioms slow ESL reading | Mixed (3/5): tab name mismatch + hidden sidebar on home | Usable with Friction |
| **Non-Developer Land Surveyor** | Pass (4/5) | Pass (4/5) | Mixed (3/5): wrong Polygon Excel columns + omits native `D.MMSS` UI toggle | Pass (4/5) | Mixed (3/5): Excel/Surveying guides hidden behind 1 click | Usable with Friction |
| **Agent Consumer** | N/A | Pass (4/5) | Fail / Blocker (2/5): generated `standardizedResiduals` code hits `undefined` on npm `0.1.0` | Pass (4/5) | Pass (4/5) | High Drift Risk |

## Questions a New User Still Couldn't Answer
1. *"Why is `tri.standardizedResiduals` printing `undefined` when I just ran `npm install least-squares-plus` and copied the README snippet?"* (JS/TS Developer)
2. *"Is `least-squares-plus` safe to install in a CommonJS project, or do I need `"type": "module"` / `.mjs`?"* (JS/TS Developer)
3. *"Which CDN version tag should I pin — `@0.1/+esm` or `@0.1.0/+esm`?"* (JS/TS Developer)
4. *"Does `dms(45.3015)` return `45.50416666666667` or `45.504166666666656`?"* (JS/TS Developer)
5. *"What does the calculator tab `Fenceline Fit` mean? Is it the same as `Polygon` from the guide?"* (16yo ESL Newcomer)
6. *"What does 'wiggle room', 'shrugs off', 'bumped peg', or 'yank' mean?"* (16yo ESL Newcomer)
7. *"Can I paste `D.MMSS` bearings directly into the online Traverse calculator without writing code?"* (Land Surveyor)
8. *"When pasting into `Fenceline Fit` (`Polygon`) from Excel, do I paste 3 columns or 6 columns?"* (Land Surveyor)
9. *"Where are the surveying and Excel guides from the homepage?"* (Land Surveyor)

## Prioritised Findings & Recommendations

### P0 — Blockers
- **P0-1: Published `least-squares-plus@0.1.0` returns `undefined` for `standardizedResiduals` / `standardizedResidual`** (`README.md`, `docs/api.md`, `docs/learn-core.md`, `docs/start-code.md`) — Publish `v0.2.0` to npm (which already includes `standardizedResiduals` in `src/`) and update `docs/start-code.md` output. *Scope: Needs product/CEO decision (Ticket 32).*
- **P0-2: Wrong Excel paste column order for Polygon / Fenceline Fit** (`docs/guide-excel.md:21` vs `docs/playground/shapes-curves-demos.js:257`) — Update `docs/guide-excel.md` to match the real 6-column format (`Label, Measured East, Measured North, Target East, Target North, optional Tolerance`) with a tiny copy-pasteable row per tab. *Scope: Clear & self-contained (Ticket 31).*

### P1 — High-Impact Friction
- **P1-1: `README.md` omits `.mjs` / `"type": "module"` requirement** (`README.md:33-58`) — Add a crisp one-line note under Install & Import. *Scope: Clear & self-contained (Ticket 31).*
- **P1-2: `guide-excel.md` omits built-in `D.MMSS` toggle in browser Traverse & Network calculators** (`docs/guide-excel.md:36-42`) — Highlight that the browser calculators default to `D.MMSS` with zero code required. *Scope: Clear & self-contained (Ticket 31).*
- **P1-3: Calculator tab names in `start-web.md` and `guide-excel.md` don't match live homepage tabs** (`Line & Curve Fit`, `Fenceline Fit`, `Right Triangle`, `Formula Examples`) — Standardize tab labels across docs and UI. *Scope: Clear & self-contained (Ticket 31).*
- **P1-4: Key entry guides (`Excel to Code`, `Using Least Squares in Surveying`, `First Script`) are hidden from the homepage** (`docs/index.md`, `docs/.vitepress/config.mts`) — Add a `Guides` top-nav dropdown or compact homepage "Where to start" strip. *Scope: Needs product/CEO decision (Ticket 32).*

### P2 — Polish & Deeper Clarity
- **P2-1: ESL readability — English idioms in `learn-*.md`** (*"wiggle room"*, *"creep in"*, *"shrugs off"*, *"yank"*, *"veers off"*, *"bumped peg"*) — Pair idioms with clear literal equivalents on first mention. *Scope: Clear & self-contained (Ticket 31).*
- **P2-2: CDN tag inconsistency (`@0.1/+esm` vs `@0.1.0/+esm`)** — Standardize on `@0.1/+esm` across `README.md`, `PlaygroundApp.vue`, and `docs/start-code.md`. *Scope: Clear & self-contained (Ticket 31).*
- **P2-3: `README.md:163` `dms(45.3015)` comment precision (`45.50416666666667` → `45.504166666666656`)** — Align with actual Node 22 output. *Scope: Clear & self-contained (Ticket 31).*
- **P2-4: Homepage hero jumps straight to surveying terms before universal framing** — Consider leading with curve/line/measurement framing first. *Scope: Needs product/CEO decision (Ticket 32).*
- **P2-5: `code-snippet.js` Show-code output lacks a 1-line `.mjs` / `npm install` comment** — Prepend a single comment line to generated snippets. *Scope: Clear & self-contained (Ticket 31).*

### Agent-Consumer UX Findings (Secondary)
- `docs/api.md` is unusually strong (explicit TS signatures, defaults, sign conventions, thrown errors, limits), but suffers from P0-1 (`standardizedResiduals` absent in npm `0.1.0`) until `v0.2.0` is published. Keep `VERSION` in `docs/api.md:79` synced on release.
