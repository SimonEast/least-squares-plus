# 17 — Docs Content Part 2: Learn Chapters 4–6

- **Status:** ready
- **Type:** docs
- **Review:** auto
- **Track:** docs-site
- **Blocked by:** 16
- **Created:** 2026-12-20

## Goal
Write the remaining 3 progressive Learn chapters following `/perfect-docs`: **Lines, Curves & Custom Formulas** (`learn-curves.html`), **Surveying Adjustments** (`learn-surveying.html`), and **Triangles, Polygons & Rigid Best-Fit** (`learn-shapes.html`).

## Pages to Create
1. **`docs/learn-curves.html` (`data-page="learn-curves"`)** — *4. Fitting Lines, Curves & Custom Formulas*
   - Straight lines (`fitLinear`, `fitLinearL1`), **polynomial curves** (`fitPolynomial`), **degree** (`2` = U-shape, `3` = S-curve, up to `6`, `distinct x >= degree + 1`), **overfitting** (why higher degrees wiggle between points), **coefficients** (highest-power-first display vs ascending `[c0, c1, c2, ...]` in JS), custom curves (`fitNonlinear`), and arbitrary formulas (`adjust`). Includes verified worked JS examples and collapsible `<details>` Asides (e.g., interpreting residuals and `predict(x)`).
2. **`docs/learn-surveying.html` (`data-page="learn-surveying"`)** — *5. Surveying Adjustments: Bearings, Traverses & Networks*
   - **Bearings** clockwise from North (`0–360°`), **D.MMSS** packed format (`dms()`, `toDms()`), **fixed points**, **legs**, **misclosure** (Easting, Northing, straight-line distance), single-loop **traverses** (`adjustTraverse`), multi-loop **networks** (`adjustNetwork`), `lockBearings`, `distanceScaling` (`absolute` vs `proportional`), and the crucial practical insight of balancing bearing vs distance tolerances on short vs long legs (`100 m × sin(0.01°) ≈ 0.0175 m` vs `1,000 m ≈ 0.175 m`). Includes verified worked examples.
3. **`docs/learn-shapes.html` (`data-page="learn-shapes"`)** — *6. Triangles, Polygons & Rigid Best-Fit*
   - Cleaning up a measured right triangle (`adjustRightTriangle` — locking known edges/angles with `tolerance: 0`, comparing L2/L1/Huber) and **rigid fit** of a polygon or fenceline (`fitPolygon` — shifting and rotating as one solid piece without stretching edges or changing corner angles, spotting a bumped peg via per-vertex residuals and `l1`/`huber`). Includes verified worked examples.

## Global Constraints
- High-school-maths clarity; short declarative sentences; follow `GLOSSARY.md` strictly; never write `"Plain English"`.
- Every inline export mention links to `api.html#<exportName>`.
- Every numeric example executed and verified against `dist/index.js` in Node 22!

## Acceptance Criteria
- [ ] All 3 HTML pages built cleanly via `npm run build:site` with shared header, sidebar, footer, and prev/next navigation.
- [ ] Every worked numeric example verified in Node 22 against `dist/index.js`.
- [ ] Zero broken internal links/anchors; `tests/docs-perfect.test.ts` and full test suite pass 100%.

## Completion checklist (do not skip)
- [ ] Write pages + verify examples in Node 22
- [ ] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [ ] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [ ] Set status per `Review:` tier (`auto` → `resolved`) & commit
