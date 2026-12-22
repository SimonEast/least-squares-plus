# Overseer State — least-squares-plus

- **Budget mode:** `plenty`
- **Budget telemetry command:** `none`
- **Last updated:** 2026-12-22
- **Pinned baseline:** Tickets `01`–`29` are **all `Status: resolved`** and merged onto `main` (`18/18` test files, `322/322` tests passing; `npm run build:site` builds VitePress cleanly with zero dead links; `npm pack --dry-run` strictly 30 files / `54.9 kB`). VitePress site is LIVE via GitHub Actions at `https://simoneast.github.io/least-squares-plus/` with `paths:`-filtered deploys. `least-squares-plus@0.1.0` is live on npm; `src/` includes additive `standardizedResidual` / `standardizedResiduals` ready whenever CEO wants to publish `v0.2.0`.

## Current Strategic Focus & Active Tracks
- **2026-12-22:** Completed Ticket `29` (Phase 1 dark mode using `--vp-c-*` tokens + crisp light-surface isolation for `.playground-card` & `.docs-figure`, restored bold `700` headings, relocated SVG favicon to `docs/public/favicon.svg`, added non-clashing `simon-vitepress.scss` baseline), added `paths:` filter to `.github/workflows/deploy.yml`, wired `/adaptive-skill` + `paths:`/favicon defaults into `SimonEast/.agents/skills/vitepress-docs/SKILL.md`, and updated `github-repos` with PAT `Workflows: Read and write` scope note.

## Active Queue
- [x] `#1`–`#47` Tickets `01`–`28`, `GLOSSARY.md`, `v0.1.0` npm launch, NumPy/SciPy verification, `standardizedResidual`, `AGENTS.md` refresh, `perfect-docs-simon` & `vitepress-docs` skills, VitePress migration + live polish (2026-12-20 to 2026-12-22)
- [x] `#48 [Task]` Ticket `29`: Phased dark mode (`--vp-c-*` tokens + light-surface fallback cards), bold `700` headings, `docs/public/favicon.svg` & `simon-vitepress.scss` baseline (`Status: resolved`, verify-simon `PASS`, merged 2026-12-22)
- [x] `#49 [Task]` Added `paths:` filter to `.github/workflows/deploy.yml` + wired `/adaptive-skill`, `paths:` filter & favicon defaults into `vitepress-docs` skill + updated `github-repos` PAT workflow scope note (2026-12-22)

## Pending CEO Decisions / `ready-for-review`
- **Optional Phase 2 Dark Mode:** Migrate hardcoded-hex SVG plots (`docs/playground/svg-plots.js`, `docs/playground/docs-visuals.js`) and calculator inputs to native dark-mode CSS variables when ready.
- **Optional npm `v0.2.0` release:** `src/` includes the additive `standardizedResidual` / `standardizedResiduals` API (still `0.1.0` in `package.json`).

## Deferred Cleanup Queue
- `git worktree remove /home/spark/work/least-squares-plus-t24 && git branch -d agent/24-site-polish-ux` *(merged 2026-12-22)*
- `git worktree remove /home/spark/work/least-squares-plus-t25 && git branch -d agent/25-vitepress-scaffold` *(merged 2026-12-22)*
- `git worktree remove /home/spark/work/least-squares-plus-t26-27 && git branch -d agent/26-27-vitepress-cutover` *(merged 2026-12-22)*
- `git worktree remove /home/spark/work/least-squares-plus-t28 && git branch -d agent/28-vitepress-visual-fixes` *(merged 2026-12-22)*
- `git worktree remove /home/spark/work/least-squares-plus-t29 && git branch -d agent/29-vitepress-dark-mode` *(merged 2026-12-22)*

## Rolling Handoff Note
- **2026-12-22:** All 29 tickets resolved, verified, merged, and pushed (`18/18` test files, `322/322` tests). Next optional steps: Phase 2 native SVG/calculator dark mode, `v0.2.0` npm publish, or batch cleanup of the 5 merged worktrees above.
