# 32 — UX Research CEO Decisions: `v0.2.0` npm Release, Homepage Guide Links & Hero Framing

- **Status:** open
- **Type:** decision
- **Review:** gate
- **Track:** docs-site
- **Created:** 2026-12-22
- **Source:** [UX User Research Report (2026-12-22)](../../reviews/ux-research-2026-12-22.md)

## Goal
Resolve three product/release decisions surfaced by the clean-room `/ux-research` audit:

1. **P0-1 — Publish `v0.2.0` to npm (Highest Priority):**
   - `README.md`, `docs/api.md`, and `docs/learn-core.md` already document `standardizedResiduals` / `standardizedResidual` (implemented in `src/`), while live npm still serves `least-squares-plus@0.1.0` where those fields are `undefined`.
   - **Recommended:** Bump `package.json`, `src/index.ts` `VERSION`, `docs/api.md`, `CHANGELOG.md`, and `docs/start-code.md` Node 22 output to `0.2.0` and publish `least-squares-plus@0.2.0` to npm so docs and npm match 100%.
2. **P1-4 — Homepage Discoverability for `Excel to Code` & `Using Least Squares in Surveying`:**
   - Because `docs/index.md` sets `sidebar: false`, surveyors and developers landing on the homepage don't see `Excel to Code`, `Using Least Squares in Surveying`, or `First Script` until clicking `Learn` or `API Reference`.
   - **Recommended:** Add a `Guides` dropdown to the VitePress top nav bar (`First Script`, `Excel to Code`, `Using Least Squares in Surveying`, `Worked Case Studies`) — zero homepage clutter, 1-click access from everywhere.
3. **P2-4 — Homepage Hero Lead Framing:**
   - The second sentence currently opens with surveying terms (*"close a traverse, balance a network..."*) before curves/lines.
   - **Recommended:** Reorder slightly to lead with universal terms first (*"fit a line or curve, square up a right-angle triangle, align a fenceline, or close a surveying traverse and balance a network"*) so students and general developers immediately see it's for them too.

## Acceptance Criteria
- [ ] CEO decision recorded on each of the 3 items above.
- [ ] Approved changes implemented, verified via `/verify-simon`, and merged.
