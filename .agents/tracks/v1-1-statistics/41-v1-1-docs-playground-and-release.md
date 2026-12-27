# 41 — v1.1.0 Documentation, Playground Error Ellipses & Release Sync

- **Status:** ready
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
- [ ] All `v1.1.0` API exports, options, and return fields are documented in `docs/api.md`, `README.md`, and relevant Learn/Math pages with verified Node 22 outputs.
- [ ] Surveying playground displays magnified 95% error ellipses (strict XML 1.0 valid) and `sigma0`/`chiSquare` summary readout.
- [ ] `package.json`, `package-lock.json`, `src/index.ts`, `docs/api.md`, and `CHANGELOG.md` are aligned at `1.1.0`.
- [ ] Parent Overseer personal prose post-review completed; `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run` all pass 100%.

## Completion checklist (do not skip)
- [ ] TDD failing tests first at agreed seam (`testing.md`)
- [ ] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [ ] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [ ] Parent Overseer prose post-review completed
- [ ] Set status per `Review:` tier (`auto` → `resolved`) & commit
