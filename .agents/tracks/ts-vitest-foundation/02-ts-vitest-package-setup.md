# 02 — TypeScript, Vitest & Package Foundation

- **Status:** ready-for-review
- **Type:** task
- **Review:** batch
- **Track:** ts-vitest-foundation
- **Created:** 2026-12-20

## Goal
Establish a clean, modern TypeScript + Vitest + npm package foundation for `least-squares-plus` and capture the existing JavaScript prototype behaviors (`main.js`, `closure-adjust.js`, `test2.js`) in automated baseline tests so future solver and API work is regression-tested from day one.

## Scope & Requirements
1. **TypeScript & Build Setup:**
   - Add `typescript`, `vitest`, and `@types/node` (plus a clean lightweight bundler such as `tsup` or `tsc` emitting ESM + `.d.ts` — keep dependencies minimal and modern; check `package.json` `"type": "module"`).
   - Add `tsconfig.json` with strict mode enabled and clean `src/` -> `dist/` layout.
   - Add npm scripts in `package.json`: `build`, `typecheck`, `test` (`vitest run`), `test:watch` (`vitest`), and keep `"list-issues": "list-issues"`.
   - Ensure `dist/` and `node_modules/` are in `.gitignore`.
2. **Preserve Existing Prototypes Safely:**
   - Keep `main.js`, `closure-adjust.js`, and `test2.js` intact and runnable via `node <script>.js` (do not delete or break them yet; they serve as our reference prototypes until migrated into the library).
3. **Minimal `src/index.ts` Placeholder + Baseline Tests (`tests/`):**
   - Create a minimal `src/index.ts` placeholder (e.g., exporting package version or a tiny sanity helper) so `npm run build` and `npm run typecheck` succeed cleanly.
   - Add a Vitest baseline test suite in `tests/prototypes.test.ts` that runs/verifies the existing prototype scripts (`main.js`, `closure-adjust.js`, `test2.js`) or validates their outputs (e.g., closure error near zero, expected adjusted values/structure) so we have an automated regression baseline before replacing `ml-levenberg-marquardt`.
4. **Verification:**
   - Run `npm run typecheck`, `npm run build`, and `npx vitest run --no-color` using Node 22 (`$HOME/.local/node22/bin`) and confirm all pass with zero warnings/errors.

## Acceptance Criteria
- [x] `package.json` updated with TypeScript, Vitest, build/typecheck/test scripts, and clean `exports`/`types`/`files` fields ready for future npm publishing.
- [x] `tsconfig.json` configured with strict TypeScript settings and clean `dist/` output (`.js` + `.d.ts`).
- [x] `.gitignore` ignores `node_modules/` and `dist/`.
- [x] `src/index.ts` builds and typechecks cleanly.
- [x] `tests/prototypes.test.ts` passes under `npx vitest run --no-color` and verifies the existing prototype scripts (`main.js`, `closure-adjust.js`, `test2.js`) still run cleanly and produce valid closure/adjustment outputs.
- [x] Existing prototype scripts (`main.js`, `closure-adjust.js`, `test2.js`) remain intact and runnable.

## Changes made [2026-12-20]
- **Why:** Establish a strict, zero-bundler TypeScript + Vitest + ESM npm package foundation and lock in automated baseline regression tests for the existing prototype scripts before migrating solvers.
- **Special things to note:**
  - Used plain `tsc` (no bundler such as `tsup`) to keep dependencies minimal (`typescript`, `vitest`, `@types/node` only).
  - Kept `"name": "least-squares-adjust"` unchanged to avoid unrequested package-name churn, and kept `ml-levenberg-marquardt` in `dependencies` so the legacy prototype scripts remain runnable.
  - Configured `vitest.config.ts` to disable TTY ticker redraws when `CI` or `--no-color` is present, and set `package.json` `"test"` to `"vitest run --no-color"` per `testing.md`.
- **Change outline:**
  - `package.json` & `package-lock.json` — added devDependencies (`typescript ^7.1.2`, `vitest ^5.1.2`, `@types/node ^26.6.12`), ESM `main`/`types`/`exports`/`files`, and `build`/`typecheck`/`test`/`test:interactive`/`test:watch` scripts.
  - `tsconfig.json` — strict ESM config (`target: ES2022`, `module`/`moduleResolution: NodeNext`, `strict`, `noUncheckedIndexedAccess`, `noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax`, `isolatedModules`, `declaration`, `sourceMap`) compiling `src/` -> `dist/`.
  - `vitest.config.ts` — clean non-TTY reporter mode for CI/agent runs.
  - `.gitignore` — added `/dist/`.
  - `src/index.ts` — minimal placeholder exporting `VERSION = '1.0.0'`.
  - `tests/prototypes.test.ts` — 7 Vitest baseline tests covering `VERSION` consistency and `node` execution/output validation for `main.js`, `closure-adjust.js`, and `test2.js`.

## Steps to verify
1. Ensure Node 22 is active: `export PATH="/home/spark/.local/node22/bin:$PATH"`.
2. Run `npm run typecheck` — confirm exit code 0 with no errors.
3. Run `npm run build` — confirm exit code 0 and verify `dist/index.js`, `dist/index.d.ts`, and `dist/index.js.map` are emitted.
4. Run `npx vitest run --no-color` — confirm all 7 tests in `tests/prototypes.test.ts` pass cleanly without TTY redraw spam.
5. Run `node -e "import('./dist/index.js').then(console.log)"` — confirm `{ VERSION: '1.0.0' }`.
6. Run `node main.js`, `node closure-adjust.js`, and `node test2.js` — confirm all three legacy prototypes remain intact and runnable.
7. Run `git status` — confirm `node_modules/` and `dist/` are ignored and untracked.

## Verification brake
- [x] Fresh `/verify-simon` subagent audit on `BASE_SHA..HEAD` with full `npm run typecheck`, `npm run build`, and `npx vitest run --no-color` — **PASS** (`Subagent ID: c_28bc4273ce9ba812`, 2026-12-20; 7/7 tests passed, `npm pack --dry-run` verified 5 files / 1.5 kB packed, zero blocking findings).

## Code improvement opportunities
- Align `package.json` `"name"` (`least-squares-adjust` vs `least-squares-plus`) when preparing for npm publication.
- Add a separate `tsconfig.typecheck.json` (or include `tests` and `vitest.config.ts` in a dedicated check) so test files are typechecked alongside `src/` during `npm run typecheck`.
- Consider reading `VERSION` from `package.json` (or removing the placeholder constant) once the public library API lands in `src/index.ts`.
- Minor verifier notes: cache per-script execution in `tests/prototypes.test.ts` if more prototype assertions are added (currently each script runs twice, ~375ms total); add brief inline comment on the regex-escape helper.

## Completion checklist (do not skip)
- [x] All acceptance criteria verified individually
- [x] Ticket `## Changes made` and `## Steps to verify` populated
- [x] Fresh `/verify-simon` `PASS` recorded in `## Verification brake`
- [x] `Status:` updated to `ready-for-review` (since `Review: batch`)
