# 17 — Docs Content Part 2: Learn Chapters 4–6

- **Status:** resolved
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
- [x] Write pages + verify examples in Node 22
- [x] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [x] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [x] Set status per `Review:` tier (`auto` → `resolved`) & commit

## Changes made [2026-12-20]
- **Why:** Complete Learn Chapters 4–6 (`docs/learn-curves.html`, `docs/learn-surveying.html`, `docs/learn-shapes.html`) in progressive learning-graph order with Node 22-verified numeric examples and high-school-maths clarity.
- **Special things to note:**
  - Every worked numeric example was executed in Node 22 (`v22.14.0`) against `dist/index.js`, and exact outputs were copied verbatim into the HTML tables and code comments.
  - Zero `src/` files or public APIs were modified; `docs/urls.txt` was regenerated via `npm run build:site`.
  - Ticket 17 remains `Status: claimed` with no commit or push, ready for the parent's `/verify-simon` pass.
- **Change outline:**
  - Added `docs/learn-curves.html` (`data-page="learn-curves"`): `fitLinear`, `fitLinearL1`, `fitPolynomial` (`degree` 1–6, ascending `coefficients` vs highest-power-first display, overfitting/wiggle comparison), `fitNonlinear`, `adjust`, and `<details class="docs-aside">` on `predict(x)` and `residuals`.
  - Added `docs/learn-surveying.html` (`data-page="learn-surveying"`): clockwise Bearings (`0–360°`), `D.MMSS` (`dms`, `toDms`), Traverse closure & Misclosure (`adjustTraverse`), `lockBearings`, multi-loop Networks (`adjustNetwork`), `distanceScaling` (`'absolute'` vs `'proportional'` on a 20 m + 500 m open Traverse), and balancing Bearing vs distance Tolerances (`100 m × sin(0.01°) ≈ 0.0175 m` vs `1,000 m ≈ 0.1745 m`).
  - Added `docs/learn-shapes.html` (`data-page="learn-shapes"`): `adjustRightTriangle` (locked hypotenuse, L2 vs L1 vs Huber), rigid best-fit (`fitPolygon` — shift + clockwise rotation only), and spotting a 0.6 m bumped peg with L1/Huber vs L2.
  - Updated `tests/docs-perfect.test.ts` (`PENDING_PAGES`) and `tests/site-smoke.test.ts` (`pendingDocsPages`) to remove the three newly created Learn chapters.
  - Rebuilt `docs/urls.txt` and refreshed shared header/sidebar/footer/prev-next partials via `npm run build:site`.

## Steps to verify
1. Run `export PATH="/home/spark/.local/node22/bin:$PATH" && npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color` — confirm 17/17 test files and 278/278 tests pass.
2. Run `npm run serve` and open `learn-curves.html`, `learn-surveying.html`, and `learn-shapes.html` in a browser; verify sidebar active state, prev/next cards (`learn-loss` → `learn-curves` → `learn-surveying` → `learn-shapes` → `guide-excel`), collapsible `<details class="docs-aside">` blocks, and all `./api.html#<exportName>` links.
3. Spot-check the worked code snippets by pasting them into a Node 22 ESM script importing from `./dist/index.js` and confirming outputs match the displayed tables/comments.

## Code improvement opportunities
- `fitPolynomial` currently validates minimum total point count (`x.length >= degree + 1`), not distinct `x` count. Consider checking `new Set(x).size >= degree + 1` in a future `src/` ticket if duplicate `x` values are common in field imports.
- Consider adding a dedicated glossary/terminology lint check in `tests/docs-perfect.test.ts` to catch avoided terms (`observations`, `azimuth`, `heading`, `sigma`, `Plain English`) automatically across all `docs/*.html` pages.
- In `docs/learn-curves.html`, `fitPolynomial(..., { degree: 3 })` was tested in Node 22 during drafting; Ticket 18 could reference it in `guide-cases.html` for an S-curve case study.

## Verification brake
- **2026-12-20 — PASS (Batched Tickets 15–18)** (`Subagent ID: c_6bd8d6ec42ed064b`): Independent `/verify-simon` + `/perfect-docs` technical accuracy & low-jargon style audit against `2798302..HEAD` confirmed zero blocking issues, 9/9 worked JS examples matched Node 22 verbatim, 100% export coverage & Learn cross-links, `17/17` Vitest files / `279/279` tests passing, and `npm pack --dry-run` clean (30 files / `53.5 kB`). Low-jargon polish feedback applied before merge.
