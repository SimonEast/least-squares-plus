# Overseer State — least-squares-plus

- **Budget mode:** `plenty`
- **Budget telemetry command:** `none`
- **Last updated:** 2026-12-20
- **Pinned baseline:** Ticket `08` (Shared Excel Paste/Copy & SVG Plot Engine in `docs/playground/`, `155/155` tests passing) verified `PASS`, merged to `main`, and pushed; Tickets `09` and `10` (`Review: gate`) running in parallel on `agent/09-surveying-demos` and `agent/10-shapes-curves-demos`; Ticket `11` (`Status: open`) queued after `10`.

## Current Strategic Focus & Active Tracks
- **2026-12-20:** Running Tickets `09` (Traverse & Network calculators + 6 Key Ideas cards) and `10` (Fenceline Fit, Curves, Right Triangle `L2`/`L1`/`Huber`, Safe Formula Presets + README `#playground` link) in parallel on top of Ticket `08`'s shared paste/copy + SVG engine.

## Active Queue
- [x] `#1 [Task]` Bootstrap `.agents/overseer/` and `AGENTS.md` Git push policy (2026-12-20)
- [x] `#2 [Task]` Apply approved updates to `user:github-repos` skill (2026-12-20)
- [x] `#3 [Task]` Ticket `01`: Solver & API discovery (`Status: resolved`, merged to `main` 2026-12-20)
- [x] `#4 [Task]` Ticket `02`: TS/Vitest foundation (`Status: resolved`, merged to `main`, renamed to `least-squares-plus` 2026-12-20)
- [x] `#5 [Task]` Create canonical root `GLOSSARY.md` via `/domain-modeling` (2026-12-20)
- [x] `#6 [Task]` Ticket `03`: Core math engine, `adjust()`, and `dms()`/`toDms()` (`PASS`, 45/45 tests, merged to `main`, `Status: ready-for-review` 2026-12-20)
- [x] `#7 [Task]` Ticket `04`: `adjustTraverse` & `adjustNetwork` (`PASS`, 64/64 tests, merged to `main`, `Status: ready-for-review` 2026-12-20)
- [x] `#8 [Task]` Ticket `05`: `adjustRightTriangle`, `fitPolygon`, and curve fitting (`PASS`, 83/83 tests, merged to `main`, `Status: ready-for-review` 2026-12-20; combined `102/102`)
- [x] `#9 [Task]` Ticket `06`: Friendly `README.md` (with jsDelivr CDN), zero-dep `v0.1.0` npm prep & browser verification (`Status: resolved`, merged to `main`, `119/119` tests 2026-12-20)
- [x] `#10 [Task]` `/plan-simon` Tickets `08`–`10` (CEO approved plan → `Status: ready`, 2026-12-20)
- [x] `#11 [Task]` Ticket `07`: Two-page showcase website in `docs/` (`Status: resolved`, merged to `main`, `137/137` tests 2026-12-20)
- [x] `#12 [Task]` Ticket `08`: Shared Excel Paste/Copy & SVG Plot Engine (`PASS`, `155/155` tests, merged to `main`, `Status: ready-for-review` 2026-12-20)
- [/] `#13 [Task]` Ticket `09`: Interactive Traverse & Multi-Loop Network calculators + 6 Key Ideas cards (`Review: gate`, running on `agent/09-surveying-demos`)
- [/] `#14 [Task]` Ticket `10`: Fenceline Fit, Curves, Right Triangle (`L2`/`L1`/`Huber`), Safe Formula Presets & README `#playground` link (`Review: gate`, running on `agent/10-shapes-curves-demos`)
- [ ] `#15 [Task]` Adaptive retro

## Pending CEO Decisions / `ready-for-review`
- **Tickets `03`, `04`, `05`, `08` (`Review: batch`, `Status: ready-for-review` on `main`):** Already merged and passing (`155/155` tests).
- **Ticket `11` (`Status: open`, `Type: chore`):** Lightweight shared header/footer partials for `docs/` HTML pages (queued after Ticket `10`).

## Deferred Cleanup Queue
- `git worktree remove /home/spark/work/least-squares-plus-t01-012648 && git branch -d agent/01-solver-api-discovery && git push origin --delete agent/01-solver-api-discovery` *(merged to `main` 2026-12-20)*
- `git worktree remove /home/spark/work/least-squares-plus-t02-012648 && git branch -d agent/02-ts-vitest-foundation` *(merged to `main` 2026-12-20)*
- `git worktree remove /home/spark/work/least-squares-plus-t03-023114 && git branch -d agent/03-core-solver` *(merged to `main` 2026-12-20)*
- `git worktree remove /home/spark/work/least-squares-plus-t04-023700 && git branch -d agent/04-surveying` *(merged to `main` 2026-12-20)*
- `git worktree remove /home/spark/work/least-squares-plus-t05-023700 && git branch -d agent/05-triangles-best-fit` *(merged to `main` 2026-12-20)*
- `git worktree remove /home/spark/work/least-squares-plus-t06-024438 && git branch -d agent/06-readme-npm-prep && git push origin --delete agent/06-readme-npm-prep` *(merged to `main` 2026-12-20)*
- `git worktree remove /home/spark/work/least-squares-plus-t07-032511 && git branch -d agent/07-one-pager-website && git push origin --delete agent/07-one-pager-website` *(merged to `main` 2026-12-20)*
- `git worktree remove /home/spark/work/least-squares-plus-t08-040816 && git branch -d agent/08-paste-and-svg-engine` *(merged to `main` 2026-12-20)*

## Rolling Handoff Note
- **2026-12-20:** Merged verified Ticket `08` (`155/155` tests passing) onto `main`, pushed `main`, and launched Tickets `09` and `10` in parallel worktrees.
