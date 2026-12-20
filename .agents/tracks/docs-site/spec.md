# Documentation Site Architecture (`docs-site` track — `/perfect-docs`)

- **Created:** 2026-12-20
- **Standard:** `SimonEast/.agents/skills/perfect-docs/SKILL.md`
- **Target audience:** Surveyors, field engineers, researchers, students, and everyday spreadsheet users with **high-school maths** (no university stats or linear algebra required). Clear, declarative everyday English; minimal jargon; progressive depth with collapsible `<details>` Asides for extra detail.

## Information Architecture (10 New Pages + Existing Landing & Reference)

| # | File | Section | Title / Purpose |
| --- | --- | --- | --- |
| 0 | `docs/index.html` | Home | Interactive Calculators Playground (existing) |
| 1 | `docs/start-web.html` | Quick Start | Online Calculators (zero install, Excel paste, Show code) |
| 2 | `docs/start-code.html` | Quick Start | Running Your First Script (no prior Node/npm experience + CDN option) |
| 3 | `docs/learn-why.html` | Learn | 1. Why Measurements Disagree (and How We Clean Them Up) |
| 4 | `docs/learn-core.html` | Learn | 2. Measurements, Tolerances, Residuals & Convergence |
| 5 | `docs/learn-loss.html` | Learn | 3. L2 vs L1 vs Huber: Handling Noise and Blunders |
| 6 | `docs/learn-curves.html` | Learn | 4. Fitting Lines, Curves & Custom Formulas |
| 7 | `docs/learn-surveying.html` | Learn | 5. Surveying Adjustments: Bearings, Traverses & Networks |
| 8 | `docs/learn-shapes.html` | Learn | 6. Triangles, Polygons & Rigid Best-Fit |
| 9 | `docs/guide-excel.html` | Guides | Cleaning Up Excel Data (and Moving to Code) |
| 10 | `docs/guide-cases.html` | Guides | Real-World Case Studies (Surveying & Beyond) |
| 11 | `docs/api.html` | Reference | Complete API Reference (every export, option, parameter & return field) |

## Learning Graph (Zero Cycles / Zero Forward Mentions)
1. `learn-why` (no prerequisites) → unlocks `learn-core`
2. `learn-core` (`measurement`, `tolerance`, `residual`, redundancy/degrees of freedom, `convergence`) → unlocks `learn-loss`, `learn-curves`, `learn-surveying`, `learn-shapes`
3. `learn-loss` (`l2`, `l1`, `huber`, `k = 1.345`) → unlocks `learn-curves`, `learn-surveying`, `learn-shapes`, `guide-cases`
4. `learn-curves` (`fitLinear`, `fitLinearL1`, `fitPolynomial`, `degree`, `coefficients`, `fitNonlinear`, `adjust`) → unlocks `guide-excel`, `guide-cases`
5. `learn-surveying` (`D.MMSS`, `dms`, `toDms`, `fixed point`, `leg`, `misclosure`, `adjustTraverse`, `adjustNetwork`, `lockBearings`, `distanceScaling`) → unlocks `guide-excel`, `guide-cases`
6. `learn-shapes` (`adjustRightTriangle`, `fitPolygon`, rigid fit) → unlocks `guide-cases`

## Ticket Breakdown
- **Ticket `15`:** Build-system upgrade (`scripts/build-site.mjs` multi-page docs sidebar + prev/next partials + URL list generator `docs/urls.txt`) + automated `/perfect-docs` Vitest checks (`tests/docs-perfect.test.ts`).
- **Ticket `16`:** Quick Starts (`docs/start-web.html`, `docs/start-code.html`) + Learn Part 1 (`docs/learn-why.html`, `docs/learn-core.html`, `docs/learn-loss.html`).
- **Ticket `17`:** Learn Part 2 (`docs/learn-curves.html`, `docs/learn-surveying.html`, `docs/learn-shapes.html`).
- **Ticket `18`:** Guides (`docs/guide-excel.html`, `docs/guide-cases.html`) + Reference upgrade (`docs/api.html` covering every export, parameter, option, error, and Learn cross-link) + `README.md` link alignment.
- **Verification rule:** Per `AGENTS.md`, `docs-site` content tickets contain zero `src/` solver edits, **however** we will still verify technical/math accuracy carefully on every worked example (running checked examples in Node 22 where practical) and run fresh `/verify-simon` passes.
