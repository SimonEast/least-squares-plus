# Overseer State — least-squares-plus

- **Budget mode:** `plenty`
- **Budget telemetry command:** `none`
- **Last updated:** 2026-12-28
- **Pinned baseline:** Tickets `01`–`34` are **all `Status: resolved`** and merged onto `main` (`18/18` test files, `350/350` tests passing; `npm run build:site` clean; `npm pack --dry-run` 30 files / `55.0 kB`). **`least-squares-plus@1.0.0` is live on npm (2026-12-22)**; live VitePress site at `https://simoneast.github.io/least-squares-plus/`.

## Current Strategic Focus & Active Tracks
- **2026-12-28:** Executing two CEO-approved tracks in parallel where file-disjoint:
  1. **SVG Diagrams (`docs-site`):** Tickets `35` (polish 7 existing visuals, fix duplicate red legend colors, magnify tiny movements) & `36` (add 6 new interactive/static visuals).
  2. **`v1.1` Statistics Output (`v1-1-statistics`):** Tickets `37`–`41` (`a-priori` default with optional `covarianceScale`/`confidence`, Baarda `wTest`/`redundancyNumber`, grouped under `result.stats`, omitting Fixed Points from `errorEllipses`, 1 math ticket per `/verify-simon` pass + SciPy cross-check, dedicated docs/playground Ticket `41` with personal Overseer prose post-review).

## Active Queue
- [x] `#1`–`#61` Tickets `01`–`34`, `v1.0.0` npm publish, CSS/API cleanup, worktree cleanup, SVG audit & `v1.1` stats plan (2026-12-20 to 2026-12-28)
- [/] `#62 [Task]` Ticket `35`: Polish 7 existing `<DocsVisual />` diagrams (distinct colors, magnified tiny movements, legends/labels)
- [ ] `#63 [Task]` Ticket `36`: Add 6 new interactive & static SVG diagrams + Overseer prose post-review
- [/] `#64 [Task]` Ticket `37`: `v1.1` Core Stats Math Primitives (`src/core/stats.ts` & `src/core/linalg.ts` + SciPy cross-check)
- [ ] `#65 [Task]` Ticket `38`: Wire `stats` & Baarda `wTest` into `solveLeastSquares`, `adjust()`, `adjustRightTriangle()`
- [ ] `#66 [Task]` Ticket `39`: Wire `stats` & Baarda `wTest` into `fitLinear`, `fitPolynomial`, `fitNonlinear`, `fitPolygon`
- [ ] `#67 [Task]` Ticket `40`: Surveying 2D `errorEllipses`, `stats` & Baarda `wTest` (`adjustNetwork`, `adjustTraverse`)
- [ ] `#68 [Task]` Ticket `41`: `v1.1.0` Docs, Playground Error Ellipses & Release Sync + Overseer prose post-review

## Pending CEO Actions
- None — Tickets `35`–`41` are CEO-approved (`Review: auto`) and executing autonomously.

## Deferred Cleanup Queue
- *(Empty)*

## Rolling Handoff Note
- **2026-12-28:** Queued Tickets `35`–`41`. Dispatching Ticket `35` (SVG polish) and Ticket `37` (`v1.1` core stats math primitives) in parallel in isolated worktrees (`t35` and `t37`).
