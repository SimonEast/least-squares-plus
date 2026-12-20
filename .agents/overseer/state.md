# Overseer State — least-squares-plus

- **Budget mode:** `plenty`
- **Budget telemetry command:** `none`
- **Last updated:** 2026-12-20
- **Pinned baseline:** `least-squares-plus@0.1.0` **live on npm**; Tickets `01`–`14` **all `Status: resolved`** and merged onto `main` (`16/16` test files, `268/268` tests passing); `.gitignore` trailing slashes fixed (`/node_modules`, `/dist`); `README.md`, `docs/index.html`, and `docs/api.html` aligned; zero-dependency header/footer partials active via `scripts/build-site.mjs`; `docs-site` track planned (`.agents/tracks/docs-site/spec.md` + Tickets `15`–`18` `Status: ready`).

## Current Strategic Focus & Active Tracks
- **2026-12-20:** Starting the **`docs-site`** track (10-page progressive `/perfect-docs` documentation website for readers with high-school maths). Ticket `14` is resolved and pushed. Ready to kick off **Ticket `15`** (multi-page build system, sidebar partial, CSS, `docs/urls.txt`, and automated `/perfect-docs` checks) once CEO confirms the outline.

## Active Queue
- [x] `#1`–`#24` Tickets `01`–`13`, `GLOSSARY.md`, `v0.1.0` npm launch, cleanup queue, `.gitignore` fix (2026-12-20)
- [x] `#25 [Task]` Ticket `14`: Code-snippet unit tests, polynomial `loss` selector & `D.MMSS` hint toggle (`Status: resolved`, verify-simon `PASS`, merged 2026-12-20)
- [x] `#26 [Task]` Draft `/perfect-docs` 10-page documentation architecture spec & Tickets `15`–`18` (`0647ff9`, 2026-12-20)
- [ ] `#27 [Task]` Ticket `15`: Multi-page docs build system, sidebar partial, `docs/urls.txt` & automated `/perfect-docs` checks
- [ ] `#28 [Task]` Ticket `16`: Quick Starts (`start-web`, `start-code`) + Learn 1–3
- [ ] `#29 [Task]` Ticket `17`: Learn 4–6
- [ ] `#30 [Task]` Ticket `18`: Guides (`guide-excel`, `guide-cases`), complete `api.html` Reference upgrade & coverage enforcement

## Pending CEO Decisions / `ready-for-review`
- **Docs-site outline (`spec.md`):** Confirm the 10-page progressive layout (or request edits) before kicking off Tickets `15`–`18`.

## Deferred Cleanup Queue
- `git worktree remove /home/spark/work/least-squares-plus-t11-13 && git branch -d agent/11-13-partials-and-docs-help` *(merged to `main` 2026-12-20)*
- `git worktree remove /home/spark/work/least-squares-plus-t14 && git branch -d agent/14-polish-batch` *(merged to `main` 2026-12-20)*

## Rolling Handoff Note
- **2026-12-20:** Ticket `14` verified `PASS` and merged to `main` (`16/16` test files, `268/268` tests). Waiting on CEO nod on the 10-page `/perfect-docs` plan (Tickets `15`–`18`) to start building!
