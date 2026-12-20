# Overseer State — least-squares-plus

- **Budget mode:** `plenty`
- **Budget telemetry command:** `none`
- **Last updated:** 2026-12-20
- **Pinned baseline:** `least-squares-plus@0.1.0` **live on npm** (clean-install smoke check passed); Tickets `01`–`10` and `12` all `Status: resolved` and merged onto `main` (`14/14` test files, `221/221` tests passing); `README.md` aligned with website copy; `AGENTS.md` updated with README + HTML docs sync mandate and repo-scoped verification batching policy (1 ticket per `/verify-simon` for math; 2–3 max for low-blast-radius tickets); `npm-release` skill pushed to `SimonEast/.agents`; Ticket `11` (`Status: open`, shared header/footer partials) paused for later.

## Current Strategic Focus & Active Tracks
- **2026-12-20:** Ticket `12` (playground UX polish, tab reorder, polynomial degree `2–6`, highest-power-first equations, live **Show code** panels) merged to `main` after fresh `/verify-simon` `PASS`. Optional next step: cut a `v0.1.0` GitHub Release on GitHub, or tackle queued polish items (dedicated `code-snippet.js` unit tests, polynomial `loss` selector).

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
- [x] `#17 [Task]` Post-publish clean-install smoke check (`least-squares-plus@0.1.0` live on npm) — optional `v0.1.0` GitHub Release reminder noted
- [x] `#18 [Task]` Ticket `12`: Playground UX polish, tab reorder, degree `2–6`, highest-power-first polynomials & live **Show code** panels (`Status: resolved`, merged to `main` 2026-12-20)
- [x] `#19 [Task]` Record repo-scoped verification batching policy in `AGENTS.md` (2026-12-20)
- [x] `#20 [Task]` Coding-round retro & `.agents/overseer/friction.md` refresh (2026-12-20)

## Pending CEO Decisions / `ready-for-review`
- **Ticket `11` (`Status: open`, `Type: chore`):** Shared header/footer partials — paused for later per CEO direction (2026-12-20).
- **Optional:** Cut a `v0.1.0` GitHub Release pointing at tag `v0.1.0`.

## Deferred Cleanup Queue
- `git worktree remove /home/spark/work/least-squares-plus-t01-012648 && git branch -d agent/01-solver-api-discovery && git push origin --delete agent/01-solver-api-discovery` *(merged to `main` 2026-12-20)*
- `git worktree remove /home/spark/work/least-squares-plus-t02-012648 && git branch -d agent/02-ts-vitest-foundation` *(merged to `main` 2026-12-20)*
- `git worktree remove /home/spark/work/least-squares-plus-t03-023114 && git branch -d agent/03-core-solver` *(merged to `main` 2026-12-20)*
- `git worktree remove /home/spark/work/least-squares-plus-t04-023700 && git branch -d agent/04-surveying` *(merged to `main` 2026-12-20)*
- `git worktree remove /home/spark/work/least-squares-plus-t05-023700 && git branch -d agent/05-triangles-best-fit` *(merged to `main` 2026-12-20)*
- `git worktree remove /home/spark/work/least-squares-plus-t06-024438 && git branch -d agent/06-readme-npm-prep && git push origin --delete agent/06-readme-npm-prep` *(merged to `main` 2026-12-20)*
- `git worktree remove /home/spark/work/least-squares-plus-t07-032511 && git branch -d agent/07-one-pager-website && git push origin --delete agent/07-one-pager-website` *(merged to `main` 2026-12-20)*
- `git worktree remove /home/spark/work/least-squares-plus-t08-040816 && git branch -d agent/08-paste-and-svg-engine` *(merged to `main` 2026-12-20)*
- `git worktree remove /home/spark/work/least-squares-plus-t09-041249 && git branch -d agent/09-surveying-demos && git push origin --delete agent/09-surveying-demos` *(merged to `main` 2026-12-20)*
- `git worktree remove /home/spark/work/least-squares-plus-t10-041249 && git branch -d agent/10-shapes-curves-demos && git push origin --delete agent/10-shapes-curves-demos` *(merged to `main` 2026-12-20)*
- `git worktree remove /home/spark/work/least-squares-plus-t09-10 && git branch -d agent/09-10-interactive-demos && git push origin --delete agent/09-10-interactive-demos` *(merged to `main` 2026-12-20)*
- `git worktree remove /home/spark/work/least-squares-plus-t12 && git branch -d agent/12-playground-ux-polish` *(merged to `main` 2026-12-20)*

## Rolling Handoff Note
- **2026-12-20:** Ticket `12` verified `PASS` and merged to `main` (`14/14` test files, `221/221` tests). `AGENTS.md` verification batching policy committed and `friction.md` refreshed with the coding-round retro. `least-squares-plus@0.1.0` stays live on npm; GitHub Pages auto-updates from `main`.
