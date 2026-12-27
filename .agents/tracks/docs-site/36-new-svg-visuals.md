# 36 — Add 6 New Interactive & Static SVG Diagrams Across Learn & Behind the Math

- **Status:** resolved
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
- [x] All 6 new `<DocsVisual />` widgets are registered in `docs/playground/docs-visuals.js` using pure DOM/SVG creation (`zero innerHTML/eval`) with unmistakable distinct legend colors.
- [x] All 6 diagrams are embedded in their target Markdown pages with clean `<figcaption>` / transitions matching `.agents/docs-rules.md`.
- [x] `tests/docs-visuals.test.ts` verifies mounting, strict XML 1.0 SVG parsing (`zero <parsererror>`), zero `NaN`/`Infinity`, and interactive slider/toggle state updates for all 6 new visuals.
- [x] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color` all pass 100% with zero dead links.

## Completion checklist (do not skip)
- [x] TDD failing tests first at agreed seam (`testing.md`)
- [x] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [x] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [x] Parent Overseer prose post-review completed
- [x] Set status per `Review:` tier (`auto` → `resolved`) & commit

## Changes made (2026-12-28)
- `docs/playground/docs-visuals.js`: Imported `adjustRightTriangle`, added 6 new pure DOM/SVG mounters (`mountTriangleTolerance`, `mountTraverseVsNetwork`, `mountDistanceScaling`, `mountQrPrecisionDigits`, `mountLmDampingLeash`, `mountIrlsWeights`), and registered all 6 in `VISUAL_MOUNTERS`. Zero `innerHTML`/`outerHTML`/`eval`/`new Function`, zero `<defs><marker>`, unified card styling (`createSvgRoot()`), distinct non-duplicate legend colors.
  - Fixed `mountTriangleTolerance` to read `res.values.a/b/c` (the actual `adjustRightTriangle()` return shape) alongside `res.residuals.a/b/c`.
  - Note on `distance-scaling`: The live `adjustTraverse` output with `distanceScaling: 'proportional'` scales tolerance proportionally to leg length $L$ (variance $\propto L^2$), giving `+0.3 mm` (`20 m` leg) and `+199.7 mm` (`500 m` leg) — matching `docs/learn-surveying.md` (`+0.0003 m` / `+0.1997 m`).
- `docs/.vitepress/theme/components/DocsVisual.vue`: Expanded the `name` prop TypeScript union to include all 13 registered visual keys.
- Embedded `<DocsVisual name="..." />` with ESL-friendly `<figure>` + `<figcaption>` prose (personally post-reviewed and polished by the parent Overseer against `.agents/docs-rules.md` — linked `adjustTraverse`/`adjustNetwork` API anchors, tightened declarative wording, aligned glossary capitalization) in:
  - `docs/learn-core.md` (`triangle-tolerance` under `## Tolerance {#tolerance}`)
  - `docs/learn-surveying.md` (`traverse-vs-network` under `## Multi-loop blocks with adjustNetwork {#networks}`, and `distance-scaling` under `## Short legs vs long legs: distanceScaling {#distance-scaling}`)
  - `docs/math-solving-linear.md` (`qr-precision-digits` under `## Why least-squares-plus uses Householder QR instead of normals {#householder-qr}`)
  - `docs/math-iterations.md` (`lm-damping-leash` under `## Levenberg-Marquardt: a built-in safety leash {#lm-damping}`)
  - `docs/math-robust-diagnostics.md` (`irls-weights` under `## IRLS: turning down the volume on outliers {#irls}`)
- `tests/docs-visuals.test.ts`: Added 24 TDD tests covering mounting, strict XML 1.0 `DOMParser` validation (`zero <parsererror>`), `zero NaN/Infinity`, unified card styling, distinct legend colors, interactive slider/toggle updates, and Markdown `<DocsVisual />` embed checks for all 6 new visuals.

## Verification brake
- **2026-12-28 — Fresh `/verify-simon` PASS** (`Subagent ID: c_5059d538718c5c70`):
  - `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color`: **19/19 test files, 454/454 tests PASS** (`tests/docs-visuals.test.ts` 56/56, `tests/docs-perfect.test.ts` 15/15, `tests/site-smoke.test.ts` 28/28), strict XML 1.0 SVGs, zero `innerHTML`/`eval`, zero duplicate reds, live library outputs verified.
- **2026-12-28 — Parent Overseer Prose Post-Review:** Audited and tightened all 6 `<figcaption>` blocks against `.agents/docs-rules.md` (API links, glossary capitalization, ESL-friendly declarative wording) and re-verified build + tests.

## Steps to verify
1. Run: `export PATH="/home/spark/.local/node22/bin:$PATH" && npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color` — confirm all tests pass.
2. Visually inspect each new diagram on the built VitePress site:
   - `learn-core.html#tolerance` (`triangle-tolerance`): drag `Side a tolerance`, `Side b tolerance`, and toggle `Lock diagonal c (tol = 0)`; confirm triangle and `-0.10 m` to `+0.10 m` residual shift bars update immediately.
   - `learn-surveying.html#networks` (`traverse-vs-network`): confirm two-panel comparison (`A–B–C–D–A` single loop vs `A–C` diagonal cross-tie).
   - `learn-surveying.html#distance-scaling` (`distance-scaling`): toggle `'absolute'` (`+100.0 mm` / `+100.0 mm`) vs `'proportional'` (`+0.3 mm` / `+199.7 mm`) and confirm uniform `0–200 mm` correction bars jump cleanly.
   - `math-solving-linear.html#householder-qr` (`qr-precision-digits`): confirm 16-slot digit bars (`6 / 10` vs `12 / 4`).
   - `math-iterations.html#lm-damping` (`lm-damping-leash`): drag `Damping λ` slider from `0.001` to `100` and confirm `Overshoot ↑` switches to `Accepted ↓` with moving step vector.
   - `math-robust-diagnostics.html#irls` (`irls-weights`): confirm two-panel penalty & weight curves (`L2`, `Huber`, `L1`) and `u = 10` callout (`1.0` / `0.13` / `0.10`).

## Code improvement opportunities
- In `docs/playground/docs-visuals.js`, `mountTriangleTolerance` and `mountDistanceScaling` both build labeled metric readouts and horizontal bar panels; extracting a shared bar-panel helper could reduce boilerplate if more residual-shift diagrams are added.
- In `mountTriangleTolerance`, consider widening `maxShift` from `0.10` to `0.15` (or adding a subtle clamp indicator) for extreme slider combinations (`tolA = 0.20, tolB = 0.01, lockedC = true`) where the numeric label slightly exceeds `0.10 m`.
