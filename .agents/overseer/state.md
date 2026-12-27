# Overseer State — least-squares-plus

- **Budget mode:** `plenty`
- **Budget telemetry command:** `none`
- **Last updated:** 2026-12-28
- **Pinned baseline:** As of `least-squares-plus@72fc6f4`, Tickets `01`–`41` are **all `Status: resolved`** and merged onto `main` (`19/19` test files, `495/495` tests passing; `35/35` NumPy/SciPy cross-checks passing; `npm run build:site` clean; `npm pack --dry-run` `33 files` / `76.0 kB` packed / `356.5 kB` unpacked). **`least-squares-plus@1.0.0` is live on npm (2026-12-22); `v1.1.0` is merged and ready to publish on npm.** Live VitePress site at `https://simoneast.github.io/least-squares-plus/`.

## Current Strategic Focus & Active Tracks
- **2026-12-28:** Completed both CEO-approved tracks in full:
  1. **SVG Diagrams (`docs-site`):** Tickets `35` (polished all 7 existing `<DocsVisual />` diagrams: fixed duplicate red legend colors on `loss-slider` and `rigid-fenceline`, added truthful magnified shift badges `Shifts ×180` / `Peg shifts ×4` and uniform `0 – 2.00 m` bar strip) & `36` (built and embedded 6 new interactive/static diagrams: `triangle-tolerance`, `traverse-vs-network`, `distance-scaling`, `qr-precision-digits`, `lm-damping-leash`, `irls-weights`, plus parent Overseer prose post-review). Total: 13 `<DocsVisual />` diagrams.
  2. **`v1.1.0` Statistics Output (`v1-1-statistics`):** Tickets `37`–`41` (core stats primitives, wired `result.stats`, `redundancyNumbers`, `wTests`, `covarianceScale` defaulting `'a-priori'` with `'a-posteriori'` option, configurable `confidence` defaulting `0.95`, exact QR null-space projection for `tolerance: 0`, surveying 2D `errorEllipses` omitting Fixed Points, dedicated `v1.1.0` docs, magnified purple `#7c3aed` 95% error ellipses + `σ₀`/`χ²` cards in Traverse & Network playground, version bump to `1.1.0`, and parent Overseer prose post-review).

## Active Queue
- [x] `#1`–`#61` Tickets `01`–`34`, `v1.0.0` npm publish, CSS/API cleanup, worktree cleanup, SVG audit & `v1.1` stats plan (2026-12-20 to 2026-12-28)
- [x] `#62 [Task]` Ticket `35`: Polish 7 existing `<DocsVisual />` diagrams (distinct colors, magnified tiny movements, legends/labels) — merged `1387a0b`
- [x] `#63 [Task]` Ticket `36`: Add 6 new interactive & static SVG diagrams + Overseer prose post-review — merged `2e8050b`
- [x] `#64 [Task]` Ticket `37`: `v1.1` Core Stats Math Primitives (`src/core/stats.ts` & `src/core/linalg.ts` + SciPy cross-check) — merged `7dc0171`
- [x] `#65 [Task]` Ticket `38`: Wire `stats` & Baarda `wTest` into `solveLeastSquares`, `adjust()`, `adjustRightTriangle()` — merged `c7a78f5`
- [x] `#66 [Task]` Ticket `39`: Wire `stats` & Baarda `wTest` into `fitLinear`, `fitPolynomial`, `fitNonlinear`, `fitPolygon` — merged `44ba3d5`
- [x] `#67 [Task]` Ticket `40`: Surveying 2D `errorEllipses`, `stats` & Baarda `wTest` (`adjustNetwork`, `adjustTraverse`) — merged `9938d13`
- [x] `#68 [Task]` Ticket `41`: `v1.1.0` Docs, Playground Error Ellipses & Release Sync + Overseer prose post-review — merged `72fc6f4`

## Pending CEO Actions
- Publish `least-squares-plus@1.1.0` to npm from Mac (`git pull && npm publish --access public`, plus optional `git tag v1.1.0 && git push --tags`).
- Approve clearing the 7 merged worktrees & local `agent/*` branches in `Deferred Cleanup Queue`.

## Deferred Cleanup Queue
- Remove 7 clean merged worktrees (`least-squares-plus-t35` through `least-squares-plus-t41`):
  - `git worktree remove /home/spark/work/least-squares-plus-t35`
  - `git worktree remove /home/spark/work/least-squares-plus-t36`
  - `git worktree remove /home/spark/work/least-squares-plus-t37`
  - `git worktree remove /home/spark/work/least-squares-plus-t38`
  - `git worktree remove /home/spark/work/least-squares-plus-t39`
  - `git worktree remove /home/spark/work/least-squares-plus-t40`
  - `git worktree remove /home/spark/work/least-squares-plus-t41`
- Delete 7 merged local branches:
  - `git branch -d agent/35-polish-svg-visuals agent/36-new-svg-visuals agent/37-core-stats-primitives agent/38-wire-stats-core-and-triangles agent/39-wire-stats-curves-and-polygon agent/40-surveying-error-ellipses-and-stats agent/41-v1-1-docs-playground-and-release`

## Rolling Handoff Note
- **2026-12-28:** All 7 tickets (`35`–`41`) verified (`495/495` tests, `35/35` NumPy/SciPy checks, `least-squares-plus@1.1.0` tarball clean), merged onto `main`, and ready for batched push to GitHub and npm `1.1.0` release.
