# Overseer State — least-squares-plus

- **Budget mode:** `plenty`
- **Budget telemetry command:** `none`
- **Last updated:** 2026-12-22
- **Pinned baseline:** Tickets `01`–`24` are **all `Status: resolved`** and merged onto `main` (`19/19` test files, `337/337` tests passing). `least-squares-plus@0.1.0` is live on npm; `src/` includes additive `standardizedResidual` / `standardizedResiduals` ready whenever CEO wants to publish `v0.2.0`.

## Current Strategic Focus & Active Tracks
- **2026-12-22:** Refreshed `AGENTS.md` (including explicit rule to keep it current), ran cleanup pass clearing all 6 merged worktrees (`t11-13`, `t14`, `docs-site`, `t19-20`, `t21`, `t22`), and completed + verified + merged Ticket `24` (homepage-only version pill, accessible `Tab` + `Esc` release hatch in all 5 calculator textareas, and `"Suggest a doc improvement"` GitHub Issues link in shared footer).

## Active Queue
- [x] `#1`–`#37` Tickets `01`–`23`, `GLOSSARY.md`, `v0.1.0` npm launch, 10-page `/perfect-docs` site, NumPy/SciPy verification, `standardizedResidual` (2026-12-20 to 2026-12-21)
- [x] `#38 [Task]` Refresh `AGENTS.md` for current library + add keep-current rule (`617e1f8`, `af71ebb`, 2026-12-22)
- [x] `#39 [Task]` Cleanup pass: removed 6 merged worktrees and local branches (`t11-13`, `t14`, `docs-site`, `t19-20`, `t21`, `t22`) (2026-12-22)
- [x] `#40 [Task]` Ticket `24`: Homepage version pill, accessible `Tab` + `Esc` in calculator textareas, and `"Suggest a doc improvement"` footer link (`Status: resolved`, verify-simon `PASS`, merged 2026-12-22)

## Pending CEO Decisions / `ready-for-review`
- **Optional npm `v0.2.0` release:** `src/` includes the additive `standardizedResidual` / `standardizedResiduals` API (still `0.1.0` in `package.json`). Awaiting CEO call on whether to publish `v0.2.0` now or bundle with playground `standardizedResidual` badges.

## Deferred Cleanup Queue
- `git worktree remove /home/spark/work/least-squares-plus-t24 && git branch -d agent/24-site-polish-ux` *(merged 2026-12-22)*

## Rolling Handoff Note
- **2026-12-22:** All 24 tickets resolved and pushed (`19/19` test files, `337/337` tests). Live docs site auto-deploys via GitHub Pages.
