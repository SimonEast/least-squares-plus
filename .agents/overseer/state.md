# Overseer State — least-squares-plus

- **Budget mode:** `plenty`
- **Budget telemetry command:** `none`
- **Last updated:** 2026-12-20
- **Pinned baseline:** Ticket 02 merged to `main`; Ticket 01 (`Review: gate`) verified `PASS` on `agent/01-solver-api-discovery`

## Current Strategic Focus & Active Tracks
- **2026-12-20:** Track 2 (Ticket `02`, TS/Vitest foundation) verified `PASS` and merged to `main`. Track 1 (Ticket `01`, solver & API discovery) verified `PASS` on `agent/01-solver-api-discovery`.
- **Active focus:** Grilling & co-designing the public API with the CEO (incorporating Node + browser portability and `GeoscienceAustralia/DynAdjust` math/geometric conventions) before approving Ticket `01` and starting Ticket `03` (core solver).

## Active Queue
- [x] `#1 [Task]` Bootstrap `.agents/overseer/` (`goals.md`, `state.md`, `friction.md`) and record Git push policy in `AGENTS.md` (2026-12-20)
- [x] `#2 [Task]` Apply approved updates to `user:github-repos` skill (2026-12-20)
- [x] `#3 [Task]` Track 1 — Ticket `01`: Solver evaluation & public API discovery (fresh `/verify-simon` `PASS`, `Status: ready-for-review` on `agent/01-solver-api-discovery`)
- [x] `#4 [Task]` Track 2 — Ticket `02`: TypeScript, Vitest & package foundation (fresh `/verify-simon` `PASS`, merged to `main`, `Status: ready-for-review`)
- [x] `#5 [Task]` Push `main` + `agent/01-solver-api-discovery` to GitHub after PAT permissions granted (2026-12-20)
- [/] `#6 [Decision]` Grill & co-design public API with CEO (referencing `GeoscienceAustralia/DynAdjust` math/geometric rules + Node/browser portability)
- [ ] `#7 [Task]` Adaptive retro

## Pending CEO Decisions / `ready-for-review`
- **Ticket `01` (`Review: gate`):** `.agents/tracks/architecture-and-solvers/01-solver-and-api-discovery.md` + `spec.md` on branch `agent/01-solver-api-discovery` — grilling API design choices now before final `"Approved"` + merge.
- **Ticket `02` (`Review: batch`):** `.agents/tracks/ts-vitest-foundation/02-ts-vitest-package-setup.md` — merged to `main`, ready for review.

## Deferred Cleanup Queue
- `git worktree remove /home/spark/work/least-squares-plus-t02-012648 && git branch -d agent/02-ts-vitest-foundation` *(merged to `main` 2026-12-20)*

## Rolling Handoff Note
- **2026-12-20:** Merged Ticket `02` (`Review: batch`, 7/7 tests passing), updated `goals.md` with Node+browser & DynAdjust reference, pushed `main` and `agent/01-solver-api-discovery`, and kicked off API design grilling with CEO.
