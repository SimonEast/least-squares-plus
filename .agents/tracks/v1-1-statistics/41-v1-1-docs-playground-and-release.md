# 41 — v1.1.0 Documentation, Playground Error Ellipses & Release Sync

- **Status:** resolved
- **Type:** docs
- **Review:** auto
- **Track:** v1-1-statistics
- **Blocked by:** 36, 39, 40
- **Created:** 2026-12-28
- **Source:** CEO approval (2026-12-28) — Dedicated docs & playground sync ticket for v1.1.0

## Goal
Update all documentation, playground visuals, and release metadata for `v1.1.0` in one focused, high-clarity pass:
1. **Documentation Sync (`README.md`, `docs/api.md`, `docs/learn-core.md`, `docs/learn-surveying.md`, `docs/math-robust-diagnostics.md`, `CHANGELOG.md`):**
   - Document `result.stats` (`degreesOfFreedom`, `varianceFactor`, `sigma0`, `chiSquare`, `standardErrors`, `covariance`, `covarianceScale`), `errorEllipses`, `redundancyNumber`/`wTest`, and the new options (`covarianceScale`, `confidence`) in clear, ESL-friendly, MathsIsFun-inspired everyday language following `.agents/docs-rules.md`.
   - Update `Accuracy & Known Limits` sections (removing the now-shipped "no covariance / error ellipses / chi-square yet" bullets!) and verify all worked JS/Node outputs verbatim against `dist/index.js` on Node 22.
2. **Playground UI (`docs/playground/svg-plots.js`, `docs/playground/surveying-demos.js`, `PlaygroundApp.vue`):**
   - Render optional magnified 95% error ellipses on the Traverse & Network SVG plots (with a clear magnification label so small mm ellipses are visibly readable on screen!) and show the new `sigma0` + `chiSquare` pass/fail badge in the calculator summary.
3. **Version Bump (`v1.1.0`):**
   - Bump `package.json`, `package-lock.json`, `src/index.ts` (`VERSION = '1.1.0'`), `docs/api.md`, and `CHANGELOG.md` (`## [1.1.0]`).
4. **Parent Overseer Personal Prose Post-Review:**
   - After `/verify-simon` passes, the parent Overseer personally reviews and polishes the new/updated prose across all touched Markdown files to guarantee top-tier clarity and accuracy before final merge.

## Acceptance Criteria
- [x] All `v1.1.0` API exports, options, and return fields are documented in `docs/api.md`, `README.md`, and relevant Learn/Math pages with verified Node 22 outputs.
- [x] Surveying playground displays magnified 95% error ellipses (strict XML 1.0 valid) and `sigma0`/`chiSquare` summary readout.
- [x] `package.json`, `package-lock.json`, `src/index.ts`, `docs/api.md`, and `CHANGELOG.md` are aligned at `1.1.0`.
- [x] Parent Overseer personal prose post-review completed; `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run` all pass 100%.

## Completion checklist (do not skip)
- [x] TDD failing tests first at agreed seam (`testing.md`)
- [x] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [x] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [x] Parent Overseer prose post-review completed
- [x] Set status per `Review:` tier (`auto` → `resolved`) & commit

## Changes made [2026-12-28]
**Why:** Ship `v1.1.0` with magnified 95% error ellipses and `sigma0`/`chiSquare` readouts in the surveying playground, complete docs synced to the verified Node 22 API, and aligned `1.1.0` release metadata.

**Special things to note:**
- Error ellipses in `renderPlanPlot` use purple `#7c3aed` (soft fill `#f5f3ff`, border `#ddd6fe`) so red remains reserved strictly for blunder/misclosure indicators.
- `README.md` and `docs/start-code.md` intentionally keep `@1/+esm` jsDelivr major-version CDN links rather than pinning `@1.1.0/+esm`.
- `statsSummary` and `errorEllipses` are only surfaced when the solver returns them (under `'l2'` with `df > 0`), and omitted cleanly under `'l1'`/`'huber'` or zero-redundancy cases.

**Change outline:**
- **Playground SVG & UI (`docs/playground/svg-plots.js`, `docs/playground/surveying-demos.js`):**
  - Added optional `errorEllipses` and `ellipseMagnify` support to `renderPlanPlot` with pure SVG `<ellipse>` elements (`ry = semiMajor`, `rx = semiMinor`, rotated `orientationDeg` clockwise from North), a `95% ellipses ×N` badge, and a purple legend swatch.
  - Added `computeEllipseMagnify` (1–2–5 × 10^k snapping to ~14% of plan span) and `buildStatsSummary` in `surveying-demos.js`.
  - Wired `"Show 95% error ellipses"` toggle (default on for `'l2'`, reset in Network reset handler) and `σ₀ (ref. std. err.)` + `χ² (df=..., p=...)` metric cards into both Traverse and Network demos.
- **Documentation & release metadata (`README.md`, `docs/api.md`, `docs/learn-core.md`, `docs/learn-surveying.md`, `docs/math-robust-diagnostics.md`, `CHANGELOG.md`, `AGENTS.md`):**
  - Documented `covarianceScale`, `confidence`, `result.stats`, `redundancyNumbers`/`wTests`, leg-level `bearingRedundancyNumber`/`bearingWTest`/`distanceRedundancyNumber`/`distanceWTest`, `errorEllipses`, and all new v1.1 TypeScript types with verified Node 22 outputs and formal math tucked inside `::: details` LaTeX blocks.
  - Removed outdated "no covariance / error ellipses / chi-square yet" notes and updated `AGENTS.md` (`src/core/stats.ts`).
  - Bumped version to `1.1.0` in `package.json`, `package-lock.json` (root and `packages[""]`), `src/index.ts`, `docs/api.md`, and `CHANGELOG.md` (`## [1.1.0] - 2026-12-28`).
  - Parent Overseer prose post-review replaced `"preset"` with `"example"` in `docs/learn-surveying.md`, replaced `"One-sigma uncertainty"` and `"normal-theory L2 variance formulas"` with clearer everyday wording, spelled out `degrees of freedom, df`, aligned `**Leg**` glossary capitalization, and labeled `src/core/stats.ts` as internal/non-public API.
- **Tests (`tests/site-paste-and-plots.test.ts`, `tests/site-surveying-demos.test.ts`, `tests/adjust.test.ts`, `tests/site-smoke.test.ts`, `tests/docs-perfect.test.ts`, `tests/site-dom-integration.test.ts`):**
  - Added TDD tests for error ellipse rotation, magnification badge, purple legend swatch, NaN/negative guards, toggle off behavior, and `statsSummary` presence under `'l2'` vs omission under `'l1'`/`'huber'`.
  - Updated version assertions from `1.0.0` to `1.1.0`.

## Verification brake
- **2026-12-28 — Fresh `/verify-simon` PASS** (`Subagent ID: c_567353d492fffd9c`):
  - `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run`: **19/19 test files, 495/495 tests PASS**, VitePress build clean (`7.36s`), `least-squares-plus@1.1.0` tarball 33 files (`76.0 kB` packed).
  - Verified all worked JS examples verbatim against live Node 22 `dist/index.js`, zero unsafe DOM sinks, strict XML 1.0 SVG validation, and `1.1.0` alignment.
- **2026-12-28 — Parent Overseer Prose Post-Review:** Audited and polished `README.md`, `docs/learn-core.md`, `docs/learn-surveying.md`, and `docs/math-robust-diagnostics.md` against `.agents/docs-rules.md` and `GLOSSARY.md` (removed `"preset"`, simplified statistical jargon, spelled out `df`, clarified internal module label) and re-verified build + full test suite.

## Steps to verify
1. **Full build, site, test, and pack check:**
   `export PATH="/home/spark/.local/node22/bin:$PATH" && npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run`
   → Verified exit 0: 19/19 test files, 495/495 tests passed, VitePress build clean, `least-squares-plus@1.1.0` tarball has 33 files (76.0 kB packed).
2. **Playground happy path (`'l2'`):** Open the Traverse and Network demos under L2 loss; confirm magnified purple 95% error ellipses appear on adjusted stations (none on fixed stations), the `95% ellipses ×N` badge and legend swatch are visible, and `σ₀` + `Passes 95% χ²` / `Outside 95% χ²` (`df`, `p`) metric cards render.
3. **Toggle & non-L2 / edge cases:** Uncheck `"Show 95% error ellipses"` and confirm ellipses disappear while the plan remains valid XML 1.0 SVG. Switch to `'l1'` or `'huber'` and confirm `statsSummary` and ellipses are omitted cleanly without `NaN`/`Infinity`. Verify degenerate/negative ellipse inputs are skipped safely.

## Code improvement opportunities
- Extract the shared `Show 95% error ellipses` checkbox markup builder between Traverse and Network panels in `docs/playground/surveying-demos.js` if additional surveying demos add ellipse toggles.
- In `docs/playground/svg-plots.js:553–574`, if a single plot ever combines `hasMisclosure` + `errorEllipses` + `shiftVectors` simultaneously, wrap the legend to a second row so it never approaches the right edge of the `640px` `viewBox`.
