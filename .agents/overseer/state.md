# Overseer State — least-squares-plus

- **Budget mode:** `plenty`
- **Budget telemetry command:** `none`
- **Last updated:** 2026-12-22
- **Pinned baseline:** Tickets `01`–`27` are **all `Status: resolved`** and merged onto `main` (`18/18` test files, `316/316` tests passing; `npm run build:site` builds VitePress cleanly in ~5.5s with zero dead links; `npm pack --dry-run` strictly 30 files / `54.9 kB`). `least-squares-plus@0.1.0` is live on npm; `src/` includes additive `standardizedResidual` / `standardizedResiduals` ready whenever CEO wants to publish `v0.2.0`.

## Current Strategic Focus & Active Tracks
- **2026-12-22:** Completed the full **VitePress migration** (Tickets `25`, `26`, `27`): scaffolded VitePress (`appearance: false`, `cleanUrls: false`, local search, GitHub `editLink`, footer feedback link, `.github/workflows/deploy.yml`), wrapped the interactive calculators (`PlaygroundApp.vue`) and Learn SVG visuals (`DocsVisual.vue`) in `<ClientOnly>` + `onMounted()`, converted all 13 HTML pages to clean Markdown (deleting ~8,100 net lines of raw HTML/partials/generated `docs/lib/`), adapted tests, and updated `AGENTS.md` + `.agents/docs-rules.md`.

## Active Queue
- [x] `#1`–`#40` Tickets `01`–`24`, `GLOSSARY.md`, `v0.1.0` npm launch, NumPy/SciPy verification, `standardizedResidual`, `AGENTS.md` refresh, cleanup pass (2026-12-20 to 2026-12-22)
- [x] `#41 [Task]` Created global `perfect-docs-simon` skill in `SimonEast/.agents` (`505998f`, 2026-12-22)
- [x] `#42 [Research]` VitePress migration feasibility report (`.agents/tracks/docs-site/vitepress-migration-research.md`, `41f9459`, 2026-12-22)
- [x] `#43 [Task]` Ticket `25`: Scaffold VitePress, theme CSS, Vite/Vitest library alias & `.github/workflows/deploy.yml` (`Status: resolved`, verify-simon `PASS`, merged `9632de6`, 2026-12-22)
- [x] `#44 [Task]` Ticket `26`: Wrap interactive calculators (`PlaygroundApp.vue`) & Learn visuals (`DocsVisual.vue`), convert all 13 pages to Markdown (`Status: resolved`, verify-simon `PASS`, merged 2026-12-22)
- [x] `#45 [Task]` Ticket `27`: Retire old build/partial plumbing, add `srcExclude`, adapt site/docs tests & refresh `AGENTS.md` + `.agents/docs-rules.md` (`Status: resolved`, verify-simon `PASS`, merged 2026-12-22)

## Pending CEO Decisions / `ready-for-review`
- **One-time GitHub Pages setting:** Switch `SimonEast/least-squares-plus` → **Settings → Pages → Build and deployment → Source** to **GitHub Actions** so `.github/workflows/deploy.yml` publishes `docs/.vitepress/dist` automatically on every push to `main`.
- **Optional npm `v0.2.0` release:** `src/` includes the additive `standardizedResidual` / `standardizedResiduals` API (still `0.1.0` in `package.json`).

## Deferred Cleanup Queue
- `git worktree remove /home/spark/work/least-squares-plus-t24 && git branch -d agent/24-site-polish-ux` *(merged 2026-12-22)*
- `git worktree remove /home/spark/work/least-squares-plus-t25 && git branch -d agent/25-vitepress-scaffold` *(merged 2026-12-22)*
- `git worktree remove /home/spark/work/least-squares-plus-t26-27 && git branch -d agent/26-27-vitepress-cutover` *(merged 2026-12-22)*

## Rolling Handoff Note
- **2026-12-22:** All 27 tickets resolved and pushed (`18/18` test files, `316/316` tests, VitePress build clean). Ready for CEO to flip GitHub Pages source to **GitHub Actions** and inspect the live VitePress site!
