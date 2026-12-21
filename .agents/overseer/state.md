# Overseer State — least-squares-plus

- **Budget mode:** `plenty`
- **Budget telemetry command:** `none`
- **Last updated:** 2026-12-22
- **Pinned baseline:** Tickets `01`–`28` are **all `Status: resolved`** and merged onto `main` (`18/18` test files, `317/317` tests passing; `npm run build:site` builds VitePress cleanly with zero dead links; `npm pack --dry-run` strictly 30 files / `54.9 kB`). VitePress site is LIVE via GitHub Actions at `https://simoneast.github.io/least-squares-plus/`. `least-squares-plus@0.1.0` is live on npm; `src/` includes additive `standardizedResidual` / `standardizedResiduals` ready whenever CEO wants to publish `v0.2.0`.

## Current Strategic Focus & Active Tracks
- **2026-12-22:** Completed Ticket `28` (full-width homepage without sidebar, fixed `api.html` `.vp-doc a.*` button/pill text color specificity, removed red warning highlight from informational `.api-meta-row.is-errors` rows) and created reusable global `vitepress-docs` skill in `SimonEast/.agents` (codifying VitePress setup, `--vp-c-*` theming / phased dark mode, and 8 real friction lessons). Next up: Ticket `29` (Phase 1 dark mode toggle using `--vp-c-*` tokens + light surface fallback cards for unadapted calculators & SVG figures).

## Active Queue
- [x] `#1`–`#45` Tickets `01`–`27`, `GLOSSARY.md`, `v0.1.0` npm launch, NumPy/SciPy verification, `standardizedResidual`, `AGENTS.md` refresh, `perfect-docs-simon` skill, VitePress migration live on GitHub Pages (2026-12-20 to 2026-12-22)
- [x] `#46 [Task]` Ticket `28`: Full-width homepage without sidebar, `api.html` button/pill text color fix & neutral informational Errors row (`Status: resolved`, verify-simon `PASS`, merged 2026-12-22)
- [x] `#47 [Task]` Created global `vitepress-docs` skill in `SimonEast/.agents` (`b10296b`, registered in `workflow-architecture.md`, 2026-12-22)
- [ ] `#48 [Task]` Ticket `29`: Phased dark mode support using `--vp-c-*` tokens + light-surface fallback for unadapted components (`Status: open`, awaiting CEO green-light)

## Pending CEO Decisions / `ready-for-review`
- **Ticket `29` (Phased Dark Mode):** Ready to start Phase 1 (`appearance: true`, `--vp-c-*` tokens, light-surface fallback cards for `.playground-card` & `.docs-figure`).
- **Optional npm `v0.2.0` release:** `src/` includes the additive `standardizedResidual` / `standardizedResiduals` API (still `0.1.0` in `package.json`).

## Deferred Cleanup Queue
- `git worktree remove /home/spark/work/least-squares-plus-t24 && git branch -d agent/24-site-polish-ux` *(merged 2026-12-22)*
- `git worktree remove /home/spark/work/least-squares-plus-t25 && git branch -d agent/25-vitepress-scaffold` *(merged 2026-12-22)*
- `git worktree remove /home/spark/work/least-squares-plus-t26-27 && git branch -d agent/26-27-vitepress-cutover` *(merged 2026-12-22)*
- `git worktree remove /home/spark/work/least-squares-plus-t28 && git branch -d agent/28-vitepress-visual-fixes` *(merged 2026-12-22)*

## Rolling Handoff Note
- **2026-12-22:** Ticket `28` verified (`PASS`), merged, and pushed; `vitepress-docs` skill created and pushed to `SimonEast/.agents`. Ready to kick off Ticket `29` (Phase 1 dark mode) whenever CEO gives the nod.
