# Overseer State — least-squares-plus

- **Budget mode:** `plenty`
- **Budget telemetry command:** `none`
- **Last updated:** 2026-12-28
- **Pinned baseline:** Tickets `01`–`34` are **all `Status: resolved`** and merged onto `main` (`18/18` test files, `350/350` tests passing; `npm run build:site` builds VitePress cleanly with zero dead links; `npm pack --dry-run` produces `least-squares-plus-1.0.0.tgz`, 30 files / `55.0 kB`, excluding `docs/`, `.github/`, `scripts/`). **`least-squares-plus@1.0.0` is published on npm (2026-12-22)**, and the VitePress site is LIVE via GitHub Actions at `https://simoneast.github.io/least-squares-plus/` with `paths:`-filtered deploys, `appearance: true` (OS dark/light default), build-time MathJax LaTeX rendering, single-source `learnNavGroups` nav/sidebar, and the 6-article **"Behind the Math"** section (`math-*.html`).

## Current Strategic Focus & Active Tracks
- **2026-12-28:** Cleaned up unused API CSS selectors + inline `VERSION` comment, removed all 10 merged VM worktrees (`t24`–`t34`) + local `agent/*` branches + `ux-try-lsp`, audited existing `<DocsVisual />` SVGs + proposed 6 new interactive/static diagrams, and drafted the **`v1.1` Statistics Output Plan** for CEO review.

## Active Queue
- [x] `#1`–`#57` Tickets `01`–`34`, `least-squares-plus@1.0.0` published on npm, VitePress LaTeX math, Simon's 4 doc polish commits (`ef42e69`–`952a0e6`) reviewed (2026-12-20 to 2026-12-28)
- [x] `#58 [Task]` CSS cleanup (`.eyebrow .VPBadge`, `.api-jump-chip`, `.api-link-pill`) & `docs/api.md` inline `VERSION` comment (`18/18` test files, `350/350` tests, pushed 2026-12-28)
- [x] `#59 [Task]` Worktree, merged branch, and `ux-try-lsp` cleanup (`10` worktrees + `10` local branches cleared 2026-12-28)
- [x] `#60 [Research]` Existing SVG audit + 6 new interactive/static SVG diagram proposals presented to CEO (2026-12-28)
- [x] `#61 [Plan]` `v1.1` Statistics Output Plan (`degreesOfFreedom`, `varianceFactor`, `sigma0`, `chiSquare`, `standardErrors`, `covariance`, `errorEllipses`, optional `redundancyNumber`/`wTest`) presented to CEO for review (2026-12-28)

## Pending CEO Decisions
- **SVG Visuals:** Approve polishing the 7 existing `<DocsVisual />` diagrams and/or building the 6 proposed new interactive/static SVGs (or pick a subset).
- **`v1.1` Statistics Output Plan:** Confirm (1) `a-priori` vs `a-posteriori` default covariance scaling, (2) include Baarda `wTest`/`redundancyNumber` in `v1.1` or defer to `v1.2`, and (3) `result.stats` nesting + omitting Fixed Points from `errorEllipses`.

## Deferred Cleanup Queue
- *(Empty — all merged worktrees `t24`–`t34`, local `agent/*` branches, and `ux-try-lsp` cleared 2026-12-28.)*

## Rolling Handoff Note
- **2026-12-28:** Repo is spotless (zero open tickets, zero stale worktrees/branches, `350/350` tests passing). Awaiting CEO green-light on the SVG visuals batch and the `v1.1` Statistics Output Plan.
