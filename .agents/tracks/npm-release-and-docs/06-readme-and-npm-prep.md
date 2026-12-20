# 06 — Friendly README, Zero-Dep Package Prep & Browser Verification

- **Status:** ready
- **Type:** task
- **Review:** gate
- **Track:** npm-release-and-docs
- **Blocked by:** 4, 5
- **Created:** 2026-12-20

## Goal
Prepare `least-squares-plus` for v0.1 npm publication with a clear, friendly, everyday-English `README.md` (that will also feed into Ticket 07's one-pager website), zero runtime dependencies in the published package, and automated Node + browser compatibility checks.

## Scope & Requirements
1. **Friendly, Accessible `README.md`:**
   - Follow `../.agents/skills/write-plain-english/SKILL.md` and `GLOSSARY.md` strictly (explain concepts like `tolerance`, `l2` vs `l1`, and `dms()` clearly with immediate examples).
   - Cover quick install, plain JavaScript AND TypeScript usage examples for every public function (`adjust`, `adjustRightTriangle`, `adjustTraverse`, `adjustNetwork`, `fitPolygon`, `fitLinear`/`fitPolynomial`/`fitNonlinear`, `dms`/`toDms`), locking measurements (`tolerance: 0`, `lockBearings: true`), `distanceScaling`, and browser/Node usage.
2. **Zero Runtime Dependencies for Published Package:**
   - Move `ml-levenberg-marquardt` from `dependencies` to `devDependencies` (only needed to keep the legacy prototype regression tests runnable) so published `least-squares-plus` has **zero runtime dependencies**.
   - Polish `package.json` npm fields (`version: "0.1.0"` or confirm with CEO, `description`, `keywords`, `repository`, `homepage`, `bugs`, `sideEffects: false`, `files: ["dist", "README.md", "LICENSE"]`).
3. **Node + Browser Verification:**
   - Verify `npm pack --dry-run` contains only clean `dist/`, `README.md`, `LICENSE`, `package.json`.
   - Verify zero Node builtins in `dist/*.js`.
   - Verify all README code examples actually run cleanly against compiled `dist/index.js`.

## Acceptance Criteria
- [ ] `README.md` written in clear everyday English following `GLOSSARY.md`, with runnable JS & TS examples for all v0.1 functions.
- [ ] Published package has zero runtime `dependencies` and clean `npm pack --dry-run`.
- [ ] Zero Node-only imports in `dist/`.
- [ ] `npm run typecheck`, `npm run build`, and `npx vitest run --no-color` all pass 100%.

## Verification brake
- [ ] Fresh `/verify-simon` subagent audit on `BASE_SHA..HEAD`.

## Completion checklist (do not skip)
- [ ] All acceptance criteria verified individually
- [ ] Ticket `## Changes made` and `## Steps to verify` populated
- [ ] Fresh `/verify-simon` `PASS` recorded in `## Verification brake`
- [ ] `Status:` updated to `ready-for-review` (since `Review: gate` — CEO approves README before Ticket 07 website starts)
