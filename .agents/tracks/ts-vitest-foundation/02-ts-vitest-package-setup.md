# 02 — TypeScript, Vitest & Package Foundation

- **Status:** ready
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
- [ ] `package.json` updated with TypeScript, Vitest, build/typecheck/test scripts, and clean `exports`/`types`/`files` fields ready for future npm publishing.
- [ ] `tsconfig.json` configured with strict TypeScript settings and clean `dist/` output (`.js` + `.d.ts`).
- [ ] `.gitignore` ignores `node_modules/` and `dist/`.
- [ ] `src/index.ts` builds and typechecks cleanly.
- [ ] `tests/prototypes.test.ts` passes under `npx vitest run --no-color` and verifies the existing prototype scripts (`main.js`, `closure-adjust.js`, `test2.js`) still run cleanly and produce valid closure/adjustment outputs.
- [ ] Existing prototype scripts (`main.js`, `closure-adjust.js`, `test2.js`) remain intact and runnable.

## Verification brake
- [ ] Fresh `/verify-simon` subagent audit on `BASE_SHA..HEAD` with full `npm run typecheck`, `npm run build`, and `npx vitest run --no-color`.

## Completion checklist (do not skip)
- [ ] All acceptance criteria verified individually
- [ ] Ticket `## Changes made` and `## Steps to verify` populated
- [ ] Fresh `/verify-simon` `PASS` recorded in `## Verification brake`
- [ ] `Status:` updated to `ready-for-review` (since `Review: batch`)
