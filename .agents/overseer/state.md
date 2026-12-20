# Overseer State — least-squares-plus

- **Budget mode:** `plenty`
- **Budget telemetry command:** `none`
- **Last updated:** 2026-12-20
- **Pinned baseline:** `least-squares-plus@0.1.0` **live on npm** (clean-install smoke check passed); Tickets `01`–`10` and `12` all `Status: resolved` and merged onto `main` (`14/14` test files, `221/221` tests passing); `README.md` aligned with website copy; `AGENTS.md` updated with README + HTML docs sync mandate and repo-scoped verification batching policy (1 ticket per `/verify-simon` for math; 2–3 max for low-blast-radius tickets); `npm-release` skill pushed to `SimonEast/.agents`; Ticket `11` (`Status: open`, shared header/footer partials) paused for later.

## Current Strategic Focus & Active Tracks
- **2026-12-20:** Ticket `12` (playground UX polish, tab reorder, polynomial degree `2–6`, highest-power-first equations, live **Show code** panels) merged to `main` and approved by CEO. Skipping GitHub Release for `v0.1.0` (not needed for a pure JS lib; npm + git tag + `CHANGELOG.md` + jsDelivr cover it).

## Active Queue
- [x] `#1 [Task]` Bootstrap `.agents/overseer/` and `AGENTS.md` Git push policy (2026-12-20)
- [x] `#2 [Task]` Apply approved updates to `user:github-repos` skill (2026-12-20)
- [x] `#3 [Task]` Ticket `01`: Solver & API discovery (`Status: resolved`, merged to `main` 2026-12-20)
- [x] `#4 [Task]` Ticket `02`: TS/Vitest foundation (`Status: resolved`, merged to `main`, renamed to `least-squares-plus` 2026-12-20)
- [x] `#5 [Task]` Create canonical root `GLOSSARY.md` via `/domain-modeling` (2026-12-20)
- [x] `#6 [Task]` Ticket `03`: Core math engine, `adjust()`, and `dms()`/`toDms()` (`Status: resolved`, merged to `main` 2026-12-20)
- [x] `#7 [Task]` Ticket `04`: `adjustTraverse` & `adjustNetwork` (`Status: resolved`, merged to `main` 2026-12-20)
- [x] `#8 [Task]` Ticket `05`: `adjustRightTriangle`, `fitPolygon`, and curve fitting (`Status: resolved`, merged to `main` 2026-12-20)
- [x] `#9 [Task]` Ticket `06`: Friendly `README.md` (with jsDelivr CDN), zero-dep `v0.1.0` npm prep & browser verification (`Status: resolved`, merged to `main` 2026-12-20)
- [x] `#10 [Task]` `/plan-simon` Tickets `08`–`10` (CEO approved plan → `Status: ready`, 2026-12-20)
- [x] `#11 [Task]` Ticket `07`: Two-page showcase website in `docs/` (`Status: resolved`, merged to `main` 2026-12-20)
- [x] `#12 [Task]` Ticket `08`: Shared Excel Paste/Copy & SVG Plot Engine (`Status: resolved`, merged to `main`, SVG XML fix verified 2026-12-20)
- [x] `#13 [Task]` Ticket `09`: Interactive Traverse & Multi-Loop Network calculators + 6 Key Ideas cards (`Status: resolved`, merged to `main` 2026-12-20)
- [x] `#14 [Task]` Ticket `10`: Fenceline Fit, Curves, Right Triangle (`L2`/`L1`/`Huber`), Formula Examples, `happy-dom` tests & README `#playground` link (`Status: resolved`, merged to `main` 2026-12-20)
- [x] `#15 [Task]` `v0.1.0` npm release prep (`prepublishOnly`, `homepage`, `docs/RELEASE.md`, `CHANGELOG.md`, `v0.1.0` tag) + shared `npm-release` skill in `SimonEast/.agents` (2026-12-20)
- [x] `#16 [Task]` Align `README.md` with website copy & mandate README + HTML docs sync in `AGENTS.md` (2026-12-20)
- [x] `#17 [Task]` Post-publish clean-install smoke check (`least-squares-plus@0.1.0` live on npm; GitHub Release skipped per CEO)
- [x] `#18 [Task]` Ticket `12`: Playground UX polish, tab reorder, degree `2–6`, highest-power-first polynomials & live **Show code** panels (`Status: resolved`, merged to `main` & CEO approved 2026-12-20)
- [x] `#19 [Task]` Record repo-scoped verification batching policy in `AGENTS.md` (2026-12-20)
- [x] `#20 [Task]` Coding-round retro & `.agents/overseer/friction.md` refresh (2026-12-20)
- [x] `#21 [Task]` Partial run of Deferred Cleanup Queue: removed 9 clean worktrees + 6 local branches (2026-12-20); remaining items listed below

## Pending CEO Decisions / `ready-for-review`
- **Ticket `11` (`Status: open`, `Type: chore`):** Shared header/footer partials — proposed zero-dep marker-injection approach in `scripts/build-site.mjs`, awaiting go-ahead.
- **Cleanup leftovers:** Confirm removing the 3 `node_modules` symlinks inside `t03`/`t04`/`t05` and deleting the 6 merged remote `agent/*` branches on GitHub (+ local `t01`/`t06`/`t07`).

## Deferred Cleanup Queue
- `rm /home/spark/work/least-squares-plus-t03-023114/node_modules && git worktree remove /home/spark/work/least-squares-plus-t03-023114 && git branch -d agent/03-core-solver` *(only an untracked `node_modules` symlink)*
- `rm /home/spark/work/least-squares-plus-t04-023700/node_modules && git worktree remove /home/spark/work/least-squares-plus-t04-023700 && git branch -d agent/04-surveying` *(only an untracked `node_modules` symlink)*
- `rm /home/spark/work/least-squares-plus-t05-023700/node_modules && git worktree remove /home/spark/work/least-squares-plus-t05-023700 && git branch -d agent/05-triangles-best-fit` *(only an untracked `node_modules` symlink)*
- `git push origin --delete agent/01-solver-api-discovery agent/06-readme-npm-prep agent/07-one-pager-website agent/09-10-interactive-demos agent/09-surveying-demos agent/10-shapes-curves-demos` *(all merged into `main`)*
- `git branch -D agent/01-solver-api-discovery agent/06-readme-npm-prep agent/07-one-pager-website` *(merged into `main`; blocked `-d` only because remote branches still existed)*

## Rolling Handoff Note
- **2026-12-20:** Ticket `12` approved; 9 clean worktrees + 6 local branches removed. Waiting on CEO decision for (a) remaining 3 symlinked worktrees + 6 merged remote branches, (b) Ticket `11` zero-dep partial injection proposal, and (c) optional Huber/demo inline-help docs ticket.
