# 14 — Code-Snippet Unit Tests, Polynomial Loss Selector & D.MMSS Hint Toggle

- **Status:** ready
- **Type:** feature
- **Review:** auto
- **Track:** showcase-site
- **Blocked by:** none
- **Created:** 2026-12-20

## Goal
Complete the three small polish items logged during Tickets `12` and `13`: add direct unit tests for `docs/playground/code-snippet.js`, expose a `loss` (`l2` / `l1` / `huber`) selector for **Line & Curve Fit** polynomial mode, and toggle the `D.MMSS` inline hint off when `Decimal degrees` is selected in **Traverse** and **Network** (sharing one `D_MMSS_HINT_TEXT` constant).

## What to Build
1. **Direct Unit Tests for `docs/playground/code-snippet.js` (`tests/site-code-snippets.test.ts`):**
   - Call each exported snippet builder directly with edge-case inputs:
     - Station names containing single quotes / backslashes in `buildNetworkSnippet` (confirm properly escaped in generated JS).
     - `loss` modes `'l2'`, `'l1'`, `{ type: 'huber', k: 1.345 }` across applicable builders.
     - Polynomial `degree` `2`–`6` and `dms()` vs decimal degrees in Traverse & Network.
   - Verify every generated snippet parses cleanly (syntax check via `node --check` or `vm.Script` / `new Function` in tests only — never in `docs/`).
2. **Polynomial `loss` Selector (`docs/playground/shapes-curves-demos.js`):**
   - When Model is **Polynomial curve**, show a compact `Loss` selector (`l2` default, `l1`, `huber`) alongside the Degree slider.
   - Pass `{ degree, loss, ... }` to `fitPolynomial()` and include the selected `loss` in the live **Show code** snippet.
   - Hide the polynomial `loss` selector when switching back to `Linear L2`, `Linear L1`, or `Linear Huber`.
3. **Shared `D_MMSS_HINT_TEXT` & Toggle (`docs/playground/surveying-demos.js`):**
   - Extract one `D_MMSS_HINT_TEXT` constant shared between **Traverse** and **Network**.
   - Show the `D.MMSS` hint when Bearings mode is `D.MMSS`, and hide it (`hint.hidden = !dmsMode`) when switched to `Decimal degrees`.
4. **Tests (`tests/`):**
   - Extend `tests/site-dom-integration.test.ts` and `tests/site-shapes-curves-demos.test.ts` to verify the polynomial `loss` selector (visible in polynomial mode, hidden in linear modes, changes `fitPolynomial` output + live **Show code** snippet) and the `D.MMSS` hint toggling on **Traverse** and **Network**.

## Global Constraints
- Zero `innerHTML` / `eval` / `new Function` / Node imports in `docs/`.
- Do not edit `src/` math or public APIs.

## Acceptance Criteria
- [ ] `tests/site-code-snippets.test.ts` tests every snippet builder directly (including quote/backslash escaping in `buildNetworkSnippet`).
- [ ] **Line & Curve Fit** polynomial mode exposes a working `l2` / `l1` / `huber` selector wired to `fitPolynomial()` and the live **Show code** snippet.
- [ ] **Traverse** and **Network** share one `D_MMSS_HINT_TEXT` constant and hide the hint when `Decimal degrees` is selected.
- [ ] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run` all pass 100%.

## Completion checklist (do not skip)
- [ ] TDD failing tests first at agreed seam (`testing.md`)
- [ ] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [ ] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [ ] Set status per `Review:` tier (`auto` → `resolved`) & commit
