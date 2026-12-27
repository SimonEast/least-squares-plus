# AGENTS.md

Read before you write. Other users or agents may be making changes in the project folder. Whenever you touch a file that you haven't looked at in the immediate step, always re-read the relevant portion. Never assume the file on disk matches what was in memory earlier.

> If user invokes a skill, this is a rigorous workflow you must follow, it's not optional. Skill workflows must survive compaction and remain intact *verbatim*, not condensed. Do not work from a compacted summary. **Post-Compaction Rule**: Whenever `<CONTEXT_SUMMARY>` is present in your context (meaning compaction has occurred) and you are instructed to use or continue a skill or slash-command workflow, your **first action** MUST be to call `read_file` on that skill's `SKILL.md` (and any related tickets or work-in-progress files) to restore the full instructions before taking any other step. Never rely on the summarized bullets of a skill in `<CONTEXT_SUMMARY>`.

## Overview

`least-squares-plus` is a zero-dependency, pure ES2022 TypeScript/JavaScript library for weighted least-squares (`l2`), least-absolute-error (`l1`), and Huber adjustments across surveying traverses and networks (2D planar Easting/Northing, bearing + distance), right triangles, rigid polygon/fenceline best-fit, and curve fitting.

- **Universal runtime:** Runs identically in Node.js (ESM) and modern browsers — keep `src/` free of runtime dependencies and Node-only APIs (`fs`, `path`, `process`, `Buffer`, etc.).
- **Built-in solver:** Uses its own damped Levenberg-Marquardt / Gauss-Newton + IRLS (`l1`/`huber`) solver in `src/core/` with proper step/gradient/cost convergence criteria.
- **Equal TypeScript & plain JS ergonomics:** Plain objects/arrays, sensible defaults, and clear runtime input validation (never rely solely on TS types to catch bad inputs).
- **Published package & live site:** Published on npm as `least-squares-plus`, with an interactive browser playground and low-maths documentation website in `docs/` (deployed via GitHub Pages).

## Common commands

Requires Node 22+ (in cloud VMs, prepend `$HOME/.local/node22/bin` to `PATH`).

- `npm run typecheck` — TypeScript strict check (`tsc --noEmit`)
- `npm run build` — compile `src/` into `dist/` (ESM + `.d.ts` + sourcemaps)
- `npm run build:site` — compile `src/` and build the VitePress site into `docs/.vitepress/dist/`
- `npx vitest run --no-color` — run the full test suite (prefer this over bare `npm test` in automated runs)
- `npm run serve` — run the VitePress local dev server with hot reload (`vitepress dev docs`)
- `npm run preview:site` — preview the built VitePress site (`vitepress preview docs`)
- `npm pack --dry-run` — verify npm tarball contents (excludes `docs/`, `.github/`, and `scripts/`)
- `python3 scripts/cross-verify-scipy.py` — independent cross-library math check against NumPy & SciPy

## Repo structure

- `src/` — zero-dependency TypeScript library source (`index.ts`, `adjust.ts`, `surveying.ts`, `triangles.ts`, `fit-polygon.ts`, `fit-curves.ts`, `dms.ts`, and `src/core/` for `solver.ts`, `linalg.ts`, & `stats.ts`)
- `dist/` — compiled ESM output and `.d.ts` declarations (published to npm)
- `docs/` — VitePress documentation & playground site (deployed to GitHub Pages via `.github/workflows/deploy.yml`):
  - `docs/*.md` — Markdown pages (`index.md`, `api.md`, `start-*`, `learn-*`, `guide-*`, `using-least-squares-in-surveying.md`); internal notes (`RELEASE.md`, `closure plan.md`) are excluded via `srcExclude`
  - `docs/.vitepress/` — VitePress config (`config.mts`), custom theme (`theme/custom.css`, `theme/index.ts`), and thin `<ClientOnly>` Vue wrappers (`PlaygroundApp.vue`, `DocsVisual.vue`)
  - `docs/playground/*.js` — zero-dependency ES2022 interactive calculator, SVG plot, paste, and visual modules (aliased to `src/index.ts` in Vite & Vitest)
- `scripts/` — independent NumPy/SciPy verification script (`cross-verify-scipy.py`)
- `tests/` — Vitest unit, `happy-dom` DOM/SVG, README snippet, `/perfect-docs`, and cross-library regression suites
- `.github/workflows/deploy.yml` — GitHub Pages build and deploy workflow for VitePress
- `GLOSSARY.md` — canonical domain vocabulary (`Measurement`, `Tolerance`, `Residual`, `Bearing`, `D.MMSS`, `Station`, `Fixed Point`, `Leg`, `Traverse`, `Misclosure`, `Network`)
- `README.md`, `CHANGELOG.md` — npm/GitHub developer docs and release history
- `.agents/` — issue tracker (`.agents/tracks/`), overseer state (`.agents/overseer/`), and documentation standards (`.agents/docs-rules.md`)
- `main.js`, `closure-adjust.js`, `test2.js` — legacy exploratory prototypes kept for historical reference (the only files that use the `ml-levenberg-marquardt` devDependency; covered by `tests/prototypes.test.ts`)

## Ask questions to resolve ambiguity

- *Ask multiple clarifying questions* when anything is unclear or could be interpreted multiple ways. Don't make assumptions. But research and gather context/facts first.
- Use the `ask_question` tool (or similar) for all multiple-choice questions, it greatly reduces keystrokes.
- Do NOT follow the text-based question format in the `grilling` skill, use `ask_question` (or similar) instead.
- If your question necessitates an explanation or context greater than 1-2 sentences, output this *immediately prior* to triggering the question tool, so that I have enough info/context to answer. Explain clearly.
- Batch multiple questions together in a single call where possible, to reduce latency and round-trips, unless later questions depend on earlier answers.
- Try to provide a recommended answer for each question, based on your understanding of the user's goals, the spec, the codebase, and best-practices, highlighting it as the first option.
- Consider adding a "Explain the options in more detail" option. If I select it, it indicates I need more information to make a decision, so you should provide deeper explanation of the details, consequences and ramifications of each option and then present the question to me again.

It's OK to disagree. If you think I'm taking a suboptimal path that I might regret later, speak up. Flag it. Explain why.

Additional agent skills are located in the parent folder at `../.agents/skills` — refer to these when relevant.

## Git & Push Policy

- **`Review: auto` and `Review: batch` tickets:** After passing fresh `/verify-simon` verification (and post-merge tests), merge to `main` and push directly to `main`.
- **`Review: gate` tickets:** Work on an `agent/<slug>` branch and push that branch for review; merge to `main` and push only after explicit CEO `"Approved"`.
- **Never force-push `main`** unless explicitly and directly authorized by the CEO.
- **No squashing tickets onto `main`:** Keep each ticket as its own commit/merge on `main` for a clear audit trail.

## Issue tracking & tracks

Read [issue-tracker.md](../.agents/issue-tracker.md) for the full issue tracker conventions, ticket statuses (`Status:`), and review tiers (`Review:`).
- **Location & Layout**: Use `.agents/tracks/` in a flat layout (`.agents/tracks/<track-slug>/<NN>-<slug>.md`, `map.md`, `spec.md`; standalone tasks in `.agents/tracks/general/`).
- **Ticket IDs**: Ticket numbers are unique across the entire workspace. Always run `list-issues --next-id` to allocate the next ticket number.

## Domain docs

Follow [`GLOSSARY.md`](./GLOSSARY.md) strictly across code, docs, and UI. See `.agents/domain.md` (if present) for any additional domain/ADR conventions.

## Coding style

Read [coding-style.md](../.agents/coding-style.md) before writing any code.

Use a clear, descriptive coding style and add comments to explain the math and approach, especially where an assumption or numerical shortcut isn't obvious. Clarity and mathematical transparency are more important than brevity or cleverness.

## Code search tools (optional)

- **`rg` (ripgrep):** Default for fast text search across source code and Markdown docs.
- **`ast-grep` (`sg`):** Available for structural JS/TS searches (like multi-line call sites) and bulk refactors. Pass `-l ts` or `-l js` when searching mixed folders so Markdown files aren't matched.

## Writing tests

You MUST review [testing.md](../.agents/testing.md) when writing new tests.
- Run Vitest via `npx vitest run --no-color`.
- For browser playground or docs SVG changes, include `happy-dom` DOM checks and strict XML 1.0 SVG parsing (`DOMParser` with zero `<parsererror>`) so rendering faults are caught in CI.

## Documentation & Website Sync Mandate
- **Keep `AGENTS.md` up to date:** All subagents work from this file — whenever a ticket changes repo structure, core commands, build/test tooling, or conventions, update `AGENTS.md` in the same ticket.

- Follow [`.agents/docs-rules.md`](./.agents/docs-rules.md) for every documentation edit and verifier audit alongside `/perfect-docs` (high-school maths, declarative sentences, strict `GLOSSARY.md` terms, no boilerplate filler, collapsible asides, and verified Node 22 outputs).
- Whenever any ticket adds, renames, or changes public APIs, options, solver concepts, or examples, **update `README.md`, `PlaygroundApp.vue` / `docs/index.md`, `docs/api.md`, and relevant Learn pages together in the same ticket** so developer docs and the showcase website stay aligned in both technical accuracy and everyday-English wording.
- Always run `npm run build:site` whenever `src/`, `docs/*.md`, or `docs/.vitepress/` changes so the VitePress production build stays green, and verify all tests pass (`npx vitest run --no-color`).

## Verification Batching Policy (This Repo Only)

- **Math-related tickets** (core solver, surveying math, triangle/polygon/curve algorithms, loss functions, tolerances, or numerical edge cases): **ALWAYS verify 1 ticket at a time** with a fresh `/verify-simon` pass — math accuracy trumps speed and efficiency.
- **Small, low-blast-radius tickets** (docs, copy tweaks, minor CSS/UI polish, isolated helpers with strong unit tests): may be batched **2–3 tickets** in a single `/verify-simon` pass.