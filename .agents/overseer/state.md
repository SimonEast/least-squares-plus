# Overseer State — least-squares-plus

- **Budget mode:** `plenty`
- **Budget telemetry command:** `none`
- **Last updated:** 2026-12-20
- **Pinned baseline:** Ticket `07` (two-page showcase website in `docs/` with `docs/lib/`, `docs/api.html`, `docs/favicon.svg`, `npm run serve`) approved by CEO, marked `Status: resolved`, merged to `main` (`137/137` tests passing); Ticket `08` (`Review: batch`) launching now, followed by Tickets `09` & `10` in parallel; Ticket `11` logged (`Status: open`) for shared header/footer partials.

## Current Strategic Focus & Active Tracks
- **2026-12-20:** CEO approved Ticket `07` and green-lit remaining tickets (`08`, `09`, `10`), adding `L2 / L1 / Huber` toggles across interactive calculators and logging Ticket `11` for lightweight shared header/footer partials across `docs/index.html` and `docs/api.html`.
- **Active track (`showcase-site`):**
  - Ticket `08` (`Review: batch`): Shared Excel Paste/Copy & SVG Plot Engine (`agent/08-paste-and-svg-engine`)
  - Queued right behind `08`: Tickets `09` (Traverse & Network) and `10` (Fenceline Fit, Curves, Right Triangle + Huber toggle, Formula Presets) in parallel.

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
- [/] `#12 [Task]` Ticket `08`: Shared Excel Paste/Copy & SVG Plot Engine (`Review: batch`, running on `agent/08-paste-and-svg-engine`)
- [ ] `#13 [Task]` Tickets `09` & `10` (parallel after `08` merges): Interactive Traverse, Network, Fenceline Fit, Curves, Right Triangle (`L2`/`L1`/`Huber`), and Formula Presets
- [ ] `#14 [Task]` Adaptive retro

## Pending CEO Decisions / `ready-for-review`
- **Tickets `03`, `04`, `05` (`Review: batch`, `Status: ready-for-review` on `main`):** Already merged and passing.
- **Ticket `11` (`Status: open`, `Type: chore`):** Lightweight shared header/footer partials for `docs/` HTML pages (queued after Ticket `10`).

## Deferred Cleanup Queue
- `git worktree remove /home/spark/work/least-squares-plus-t01-012648 && git branch -d agent/01-solver-api-discovery && git push origin --delete agent/01-solver-api-discovery` *(merged to `main` 2026-12-20)*
- `git worktree remove /home/spark/work/least-squares-plus-t02-012648 && git branch -d agent/02-ts-vitest-foundation` *(merged to `main` 2026-12-20)*
- `git worktree remove /home/spark/work/least-squares-plus-t03-023114 && git branch -d agent/03-core-solver` *(merged to `main` 2026-12-20)*
- `git worktree remove /home/spark/work/least-squares-plus-t04-023700 && git branch -d agent/04-surveying` *(merged to `main` 2026-12-20)*
- `git worktree remove /home/spark/work/least-squares-plus-t05-023700 && git branch -d agent/05-triangles-best-fit` *(merged to `main` 2026-12-20)*
- `git worktree remove /home/spark/work/least-squares-plus-t06-024438 && git branch -d agent/06-readme-npm-prep && git push origin --delete agent/06-readme-npm-prep` *(merged to `main` 2026-12-20)*
- `git worktree remove /home/spark/work/least-squares-plus-t07-032511 && git branch -d agent/07-one-pager-website && git push origin --delete agent/07-one-pager-website` *(merged to `main` 2026-12-20)*

## Rolling Handoff Note
- **2026-12-20:** Merged approved Ticket `07` (`137/137` tests passing) to `main`, logged Ticket `11` (shared site partials), updated Tickets `09`–`10` with `L2`/`L1`/`Huber` toggles + nav/footer sync guard, pushed `main`, and launched Ticket `08` (`agent/08-paste-and-svg-engine`).
