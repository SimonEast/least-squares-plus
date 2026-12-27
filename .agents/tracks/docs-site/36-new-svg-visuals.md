# 36 — Add 6 New Interactive & Static SVG Diagrams Across Learn & Behind the Math

- **Status:** ready
- **Type:** docs
- **Review:** auto
- **Track:** docs-site
- **Blocked by:** 35
- **Created:** 2026-12-28
- **Source:** CEO approval (2026-12-28) — 6 new interactive & static SVG diagrams

## Goal
Build and embed 6 high-impact new `<DocsVisual />` SVG diagrams (3 interactive, 3 static) in `docs/playground/docs-visuals.js`, ensuring unmistakable distinct colors, strict XML 1.0 SVGs, and clearly visible magnified movement indicators wherever adjustments are small:
1. **`triangle-tolerance` (Interactive)** → `docs/learn-core.md` (`## Tolerance {#tolerance}`):
   - Sliders for side `a` and side `b` tolerances plus a `Lock diagonal c (0)` toggle on the `3.0 / 4.1 / 5.0` right triangle, showing both the triangle plot AND a magnified side-by-side **Residual shift bar panel** (e.g., `−0.10 m` to `+0.10 m`) so dragging any slider produces an immediate, unmistakable visual movement!
2. **`traverse-vs-network` (Static)** → `docs/learn-surveying.md` (`## Multi-loop blocks with adjustNetwork {#networks}`):
   - Side-by-side plan comparison showing the 4-leg `A–B–C–D–A` single loop (`adjustTraverse`, max 2 legs per station) vs the same block with an `A–C` diagonal cross-tie (`adjustNetwork`, 3 legs meeting at `A` and `C`).
3. **`distance-scaling` (Interactive)** → `docs/learn-surveying.md` (`## Short legs vs long legs: distanceScaling {#distance-scaling}`):
   - Horizontal 2-leg line (`20 m` + `500 m` ending at a fixed `520.2 m` mark) with an `'absolute'` / `'proportional'` toggle showing **magnified correction bars** (clearly scaled in mm) alongside live exact Residuals from `adjustTraverse` so the dramatic shift onto the `500 m` leg is unmistakable.
4. **`qr-precision-digits` (Static)** → `docs/math-solving-linear.md` (`## Why least-squares-plus uses Householder QR instead of normals {#householder-qr}`):
   - Clean 16-slot computer-digit bar comparing **Householder QR** (6 digits used for a `10⁶` weight gap, ~10 spare digits safe) vs **Normal Equations** (12 digits used for `10¹²`, only ~4 spare digits left).
5. **`lm-damping-leash` (Interactive)** → `docs/math-iterations.md` (`## Levenberg-Marquardt: a built-in safety leash {#lm-damping}`):
   - Curved contour valley with a single `Damping λ` slider (`0.001` to `100`) moving a live candidate step vector and landing dot between an overshooting straight-tangent jump and a short, safe downhill step, with a live `Accepted ↓` vs `Overshoot ↑` status badge.
6. **`irls-weights` (Static)** → `docs/math-robust-diagnostics.md` (`## IRLS: turning down the volume on outliers {#irls}`):
   - Two-panel static SVG showing **Residual penalty** (left) and **IRLS weight `w(u)`** (right) across `u = 0..10` for `L2`, `Huber` (`k = 1.345`), and `L1` in distinct non-overlapping colors/dashes, with a callout at `u = 10` (`L2 = 1.0`, `Huber = 0.13`, `L1 = 0.10`) matching the prose example.

Also add concise, ESL-friendly `<figcaption>` / surrounding prose transitions following `.agents/docs-rules.md` (which the parent Overseer will personally post-review and polish).

## Acceptance Criteria
- [ ] All 6 new `<DocsVisual />` widgets are registered in `docs/playground/docs-visuals.js` using pure DOM/SVG creation (`zero innerHTML/eval`) with unmistakable distinct legend colors.
- [ ] All 6 diagrams are embedded in their target Markdown pages with clean `<figcaption>` / transitions matching `.agents/docs-rules.md`.
- [ ] `tests/docs-visuals.test.ts` verifies mounting, strict XML 1.0 SVG parsing (`zero <parsererror>`), zero `NaN`/`Infinity`, and interactive slider/toggle state updates for all 6 new visuals.
- [ ] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color` all pass 100% with zero dead links.

## Completion checklist (do not skip)
- [ ] TDD failing tests first at agreed seam (`testing.md`)
- [ ] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [ ] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [ ] Parent Overseer prose post-review completed
- [ ] Set status per `Review:` tier (`auto` → `resolved`) & commit
