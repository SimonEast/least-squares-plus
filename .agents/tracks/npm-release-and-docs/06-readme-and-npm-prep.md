# 06 — Friendly README, Zero-Dep Package Prep & Browser Verification

- **Status:** ready-for-review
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
- [x] `README.md` written in clear everyday English following `GLOSSARY.md`, with runnable JS & TS examples for all v0.1 functions.
- [x] Published package has zero runtime `dependencies` and clean `npm pack --dry-run`.
- [x] Zero Node-only imports in `dist/`.
- [x] `npm run typecheck`, `npm run build`, and `npx vitest run --no-color` all pass 100%.

## Changes made 2026-12-20

**Why:** Prepare `least-squares-plus` v0.1.0 for npm publication with zero runtime dependencies, an accessible glossary-aligned `README.md`, and automated checks proving Node + browser compatibility and runnable examples.

**Special things to note:**
- `LICENSE` (MIT, Copyright 2026 Simon East) already existed in the repo, so it was kept as-is and added to `package.json`'s `files` array.
- `ml-levenberg-marquardt` was moved from `dependencies` to `devDependencies` (only needed by legacy prototype tests in `tests/prototypes.test.ts`), and `package-lock.json` was synced offline so the published package has zero runtime dependencies.
- `VERSION` in `src/index.ts` and the hardcoded version check in `tests/adjust.test.ts` were updated from `'1.0.0'` to `'0.1.0'` to match `package.json`.

**Change outline:**
- `README.md` — New user guide following `GLOSSARY.md` and friendly, clear English, with JS and TS examples for every public API (`adjust`, `adjustRightTriangle`, `adjustTraverse`, `adjustNetwork`, `fitPolygon`, `fitLinear`, `fitLinearL1`, `fitPolynomial`, `fitNonlinear`, `dms`, `toDms`, `VERSION`), locking/tolerance notes (including `0.01°` over `100 m` ≈ `0.0175 m` sideways movement), `distanceScaling`, loss modes, and shared solver options/diagnostics.
- `package.json` & `package-lock.json` — Set `version: "0.1.0"`, added `keywords`, `homepage`, `bugs`, `repository`, `author`, `sideEffects: false`, `files: ["dist", "README.md", "LICENSE"]`, and moved `ml-levenberg-marquardt` to `devDependencies`.
- `src/index.ts` & `tests/adjust.test.ts` — Synced `VERSION` and its assertion to `'0.1.0'`.
- `tests/package-and-readme.test.ts` — Added automated checks for zero runtime `dependencies`, zero Node-only imports/globals in `dist/**/*.js`, no literal `"Plain English"` wording in `README.md`, clean execution of all runnable JS code blocks in `README.md` against `dist/index.js`, and an output sanity assertion on the `adjustNetwork()` example.

## Steps to verify

1. Run `npm run typecheck && npm run build && npx vitest run --no-color` — expect 9 test files / 119 tests passing.
2. Run `npm pack --dry-run` — expect 30 files containing only `LICENSE`, `README.md`, `package.json`, and `dist/` (`52.7 kB` packed).
3. Review `README.md` for clarity, glossary consistency, and accurate JS/TS examples (including the `0.01°` over `100 m` ≈ `0.0175 m` note under `adjustTraverse()`).
4. Edge case: verify `package.json` has no `dependencies` key (or empty object) and `ml-levenberg-marquardt` appears under `devDependencies`.

## Overseer note [2026-12-20]
- Strategic review (`Review: gate`): Directly advances `goals.md` (zero runtime dependencies, universal Node + browser `dist/`, friendly everyday-English `README.md` covering both plain JS and TS). No architectural lock-in or scope drift. Pass 1 verification caught a real `270°` → `90°` bearing typo in the `adjustNetwork()` README example and hardened `tests/package-and-readme.test.ts` with an output sanity check so geometry typos cannot silently return. Ready for CEO `"Approved"` before merging to `main` and unblocking Ticket `07` (one-pager website).

## Verification brake
- Pass 1 (`c_7bab3675168bf3d6`): FAIL
  - [x] `[spec]` Blocking: `README.md:224` `adjustNetwork()` example had leg `D -> C` `bearing: 270` (West) instead of `90` (East), causing ~35 m residuals (fixed to `90`; verified `converged: true`, `cost: 2.93`, max residual `< 0.01`).
  - [x] `[tests]` Added output sanity check in `tests/package-and-readme.test.ts` for `adjustNetwork()` README example (`converged: true`, `cost < 10`, residuals `< 0.1`).
  - [x] `[style]` Fixed rounded comments (`~2.95`, `~4.04`, `~-0.05`, `~-0.06`), `toDms` rounding demo, and brief glosses for math terms in `README.md`.
- [x] Pass 2 fresh `/verify-simon` subagent audit (`c_7eeb64983b681cab`) on `2ed83ca..a3d2f1d`: **PASS** (`npm run typecheck`, `npm run build`, `npx vitest run --no-color` — 9/9 test files, 119/119 tests, `npm pack --dry-run` 30 files / 52.7 kB, zero blocking findings).

## Code improvement opportunities
- **Type-check `README.md` TypeScript snippets:** Right now `tests/package-and-readme.test.ts` executes all ```` ```js ```` blocks against `dist/index.js`, but ```` ```ts ```` blocks are only reviewed manually. Extracting and running `tsc --noEmit` on ```` ```ts ```` blocks would catch future type drift automatically.
- **Avoid hardcoded version in `tests/adjust.test.ts`:** `tests/prototypes.test.ts` reads `package.json` dynamically, whereas `tests/adjust.test.ts` hardcodes `'0.1.0'`. Aligning it to read `package.json` removes a duplicate version literal.
- **(Nit, from `/verify-simon` Pass 2):** `README.md:130` comment shows `45.50416666666667`, while IEEE-754 output in Node 22 is `45.504166666666656`.

## Completion checklist (do not skip)
- [x] All acceptance criteria implemented and developer-verified
- [x] Ticket `## Changes made` and `## Steps to verify` populated
- [x] Fresh `/verify-simon` `PASS` recorded in `## Verification brake`
- [x] `Status:` updated to `ready-for-review` (since `Review: gate` — CEO approves README before Ticket 07 website starts)
