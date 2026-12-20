# Overseer State — least-squares-plus

- **Budget mode:** `plenty`
- **Budget telemetry command:** `none`
- **Last updated:** 2026-12-21
- **Pinned baseline:** As of `least-squares-plus@21d552f`, Tickets `01`–`23` are **all `Status: resolved`** and merged onto `main` (`19/19` test files, `318/318` tests passing; `npm pack --dry-run` 30 files / `54.9 kB`). `least-squares-plus@0.1.0` is live on npm; `src/` now includes additive `standardizedResidual` / `standardizedResiduals` ready whenever CEO wants to publish `v0.2.0`.

## Current Strategic Focus & Active Tracks
- **2026-12-21:** Completed the full 5-ticket polish, visuals, CSS, cross-library math verification, and `standardizedResidual` batch (Tickets `19`, `20`, `23`, `21`, `22`). All tickets verified (`19`+`20`+`23` batched `PASS`; `21` dedicated math `PASS`; `22` dedicated math/API `PASS`), merged locally without squashing, and pushed to GitHub.

## Active Queue
- [x] `#1`–`#31` Tickets `01`–`18`, `GLOSSARY.md`, `v0.1.0` npm launch, 10-page `/perfect-docs` site (2026-12-20)
- [x] `#32 [Task]` `.agents/docs-rules.md` general reusable docs rules linked from `AGENTS.md` (`b141ed2`, 2026-12-21)
- [x] `#33 [Task]` Ticket `19`: Surveying intro page, boilerplate cleanup, L2≈mean/L1≈median, why L2 beats L1, cost/score, non-linear triangle note, duplicate measurements, mixed-delimiter paste (`Status: resolved`, verify-simon `PASS`, merged `8840049`, 2026-12-21)
- [x] `#34 [Task]` Ticket `20`: Reusable static & interactive SVG visuals in 4 Learn pages (`docs/playground/docs-visuals.js`, `Status: resolved`, verify-simon `PASS`, merged `8840049`, 2026-12-21)
- [x] `#35 [Task]` Ticket `23`: CSS style review & visual polish of `docs/api.html` (`Status: resolved`, verify-simon `PASS`, merged `8840049`, 2026-12-21)
- [x] `#36 [Task]` Ticket `21`: Independent NumPy 2.1.3 / SciPy 1.15.2 cross-library math verification (17 cases, 0 math bugs) + shortcuts docs (`Status: resolved`, dedicated verify-simon `PASS`, merged `49f8971`, 2026-12-21)
- [x] `#37 [Task]` Ticket `22`: Expose `standardizedResidual` / `standardizedResiduals` across all public solver functions + README/docs alignment (`Status: resolved`, dedicated verify-simon `PASS`, merged `21d552f`, 2026-12-21)

## Pending CEO Decisions / `ready-for-review`
- **Optional npm `v0.2.0` release:** `src/` now includes the additive `standardizedResidual` / `standardizedResiduals` API (still tagged `0.1.0` in `package.json`). Awaiting CEO call on whether to cut `v0.2.0` now or bundle with any next feature (such as playground `standardizedResidual` badges).

## Deferred Cleanup Queue
- `git worktree remove /home/spark/work/least-squares-plus-t11-13 && git branch -d agent/11-13-partials-and-docs-help` *(merged 2026-12-20)*
- `git worktree remove /home/spark/work/least-squares-plus-t14 && git branch -d agent/14-polish-batch` *(merged 2026-12-20)*
- `git worktree remove /home/spark/work/least-squares-plus-docs-site && git branch -d agent/docs-site-perfect-docs` *(merged 2026-12-20)*
- `git worktree remove /home/spark/work/least-squares-plus-t19-20 && git branch -d agent/19-20-docs-polish-and-visuals` *(merged 2026-12-21)*
- `git worktree remove /home/spark/work/least-squares-plus-t21 && git branch -d agent/21-cross-library-verification` *(merged 2026-12-21)*
- `git worktree remove /home/spark/work/least-squares-plus-t22 && git branch -d agent/22-standardized-residual` *(merged 2026-12-21)*

## Rolling Handoff Note
- **2026-12-21:** Tickets `19`–`23` all resolved and pushed (`19/19` test files, `318/318` tests). Live docs site auto-deploys via GitHub Pages. Ready for CEO direction on `v0.2.0` npm release or next feature/polish items.
