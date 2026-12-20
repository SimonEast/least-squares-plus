# AGENTS.md

Read before you write. Other users or agents may be making changes in the project folder. Whenever you touch a file that you haven't looked at in the immediate step, always re-read the relevant portion. Never assume the file on disk matches what was in memory earlier.

> If user invokes a skill, this is a rigorous workflow you must follow, it's not optional. Skill workflows must survive compaction and remain intact *verbatim*, not condensed. Do not work from a compacted summary. **Post-Compaction Rule**: Whenever `<CONTEXT_SUMMARY>` is present in your context (meaning compaction has occurred) and you are instructed to use or continue a skill or slash-command workflow, your **first action** MUST be to call `read_file` on that skill's `SKILL.md` (and any related tickets or work-in-progress files) to restore the full instructions before taking any other step. Never rely on the summarized bullets of a skill in `<CONTEXT_SUMMARY>`.

## Overview

This repo contains experimental scripts for playing with least squares adjustments in surveying (or similar approaches) -- testing various algorithms, approaches, and parameters to determine what works well in different scenarios.

To execute JS scripts, run `node [path/to/script.js]`

Scripts currently use the ml-levenberg-marquardt npm package as that was recommended as perhaps the best one for least squares, but it does have the weakness that it was designed to converge towards a zero-residual scenario. Survey adjustments rarely converge to zero. Instead, the `maxIterations` option is the de-facto stopping criterion. This means that the final solution is the best found within the iteration limit, not necessarily the best overall. In practice, this seems to work well, but be aware.

For source code to the ml-levenberg-marquardt module, see:
- `./node_modules/ml-levenberg-marquardt/src/*.ts` for TypeScript source code
- `./node_modules/ml-levenberg-marquardt/lib/*.js` for compiled JavaScript

For the ml-levenberg-marquardt README, see `./node_modules/ml-levenberg-marquardt/README.md`

## Ask questions to resolve ambiguity
- *Ask multiple clarifying questions* when anything is unclear or could be interpreted multiple ways. Don't make assumptions. But research and gather context/facts first.
- Use the `ask_question` tool (or similar) for all multiple-choice questions, it greatly reduces keystrokes
- Do NOT follow the text-based question format in the `grilling` skill, use `ask_question` (or similar) instead
- If your question necessitates an explanation or context greater than 1-2 sentences, output this *immediately prior* to triggering the question tool, so that I have enough info/context to answer. Explain clearly.
- Batch multiple questions together in a single call where possible, to reduce latency and round-trips, unless later questions depend on earlier answers
- Try to provide a recommended answer for each question, based on your understanding of the user's goals, the spec, the codebase, and best-practices, highlighting it as the first option
- Consider adding a "Explain the options in more detail" option. If I select it, it indicates I need more information to make a decision, so you should provide deeper explanation of the details, consequences and ramifications of each option and then present the question to me again.

It's OK to disagree. If you think I'm taking a suboptimal path that I might regret later, speak up. Flag it. Explain why.

Additional agent skills are located in the parent folder at `../.agents/skills` - refer to these when relevant.

## Repo structure
- `main.js`, `closure-adjust.js`, `test2.js`: experimental least squares adjustment scripts
- `docs/`: human-readable design/planning notes (e.g. `closure plan.md`)
- `.agents/`: local agent workflow docs and issue tracker (`.agents/tracks/`)

## Git & Push Policy
- **`Review: auto` and `Review: batch` tickets:** After passing fresh `/verify-simon` verification (and post-merge tests), merge to `main` and push directly to `main`.
- **`Review: gate` tickets:** Work on an `agent/<slug>` branch and push that branch for review; merge to `main` and push only after explicit CEO `"Approved"`.
- **Never force-push `main`** unless explicitly and directly authorized by the CEO.
- **No squashing tickets onto `main`:** Keep each ticket as its own commit/merge on `main` for a clear audit trail.

## Issue tracking & tracks
Read [issue-tracker.md](../.agents/issue-tracker.md) for the full issue tracker conventions, ticket statuses (`Status:`), and review tiers (`Review:`).
- **Location & Layout**: Prefer `.agents/tracks/` in a flat layout (`.agents/tracks/<track-slug>/<NN>-<slug>.md`, `map.md`, `spec.md`; standalone tasks in `.agents/tracks/general/`). *However, check if this repo still uses a legacy folder structure (such as `.scratch/` or `.agents/issues/`) and respect that existing root until migrated.*
- **Ticket IDs**: Ticket numbers are unique across the entire workspace. Always run `list-issues --next-id` to allocate the next ticket number.

## Domain docs
See `.agents/domain.md` (if present) for how to consume `GLOSSARY.md` and `docs/adr/`.

## Coding style
Read [coding-style.md](../.agents/coding-style.md) before writing any code.

Please use a clear, descriptive coding style and add comments to explain your thinking and approach, especially if it's not obvious. This is an experimental repo for learning and exploration, so clarity and readability are more important than brevity, cleverness or performance.

## Code search tools (optional)
- **`rg` (ripgrep):** Default for fast text search across source code and Markdown docs.
- **`ast-grep` (`sg`):** Available for structural JS searches (like multi-line call sites) and bulk JS refactors. Pass `-l js` when searching mixed folders so Markdown files aren't matched. Not applicable to `.md` or other unsupported files.

## Writing tests
You MUST review [testing.md](../.agents/testing.md) when writing new tests.

## Documentation & Website Sync Mandate
- Follow [`.agents/docs-rules.md`](./.agents/docs-rules.md) for every documentation edit and verifier audit alongside `/perfect-docs` (high-school maths, declarative sentences, strict `GLOSSARY.md` terms, no boilerplate filler, collapsible asides, and verified Node 22 outputs).
- Whenever any ticket adds, renames, or changes public APIs, options, solver concepts, or examples, **update `README.md`, `docs/index.html`, and `docs/api.html` together in the same ticket** so developer docs and the showcase website stay aligned in both technical accuracy and everyday-English wording.
- Always run `npm run build:site` whenever `src/` changes so `docs/lib/` stays in sync with `dist/`, and verify all runnable `README.md` JS examples and `happy-dom` DOM integration tests pass (`npx vitest run --no-color`).

## Verification Batching Policy (This Repo Only)
- **Math-related tickets** (core solver, surveying math, triangle/polygon/curve algorithms, loss functions, tolerances, or numerical edge cases): **ALWAYS verify 1 ticket at a time** with a fresh `/verify-simon` pass — math accuracy trumps speed and efficiency.
- **Small, low-blast-radius tickets** (docs, copy tweaks, minor CSS/UI polish, isolated helpers with strong unit tests): may be batched **2–3 tickets** in a single `/verify-simon` pass.