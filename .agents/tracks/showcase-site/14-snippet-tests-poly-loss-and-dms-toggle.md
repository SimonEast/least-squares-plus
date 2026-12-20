# 14 — Code-Snippet Unit Tests, Polynomial Loss Selector & D.MMSS Hint Toggle

- **Status:** resolved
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
- [x] `tests/site-code-snippets.test.ts` tests every snippet builder directly (including quote/backslash escaping in `buildNetworkSnippet`).
- [x] **Line & Curve Fit** polynomial mode exposes a working `l2` / `l1` / `huber` selector wired to `fitPolynomial()` and the live **Show code** snippet.
- [x] **Traverse** and **Network** share one `D_MMSS_HINT_TEXT` constant and hide the hint when `Decimal degrees` is selected.
- [x] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run` all pass 100%.

## Completion checklist (do not skip)
- [x] TDD failing tests first at agreed seam (`testing.md`)
- [x] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [x] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [x] Set status per `Review:` tier (`auto` → `resolved`) & commit

## Changes made 2026-12-20
**Why:** Complete the three polish items logged during Tickets 12 and 13 — direct unit test coverage for `docs/playground/code-snippet.js`, a polynomial `loss` selector in **Line & Curve Fit**, and a shared, toggleable `D.MMSS` hint in **Traverse** and **Network**.

**Special things to note:**
- Zero `innerHTML`, `eval()`, `new Function()`, or Node imports added in `docs/` (`vm.Script` / `vm.runInNewContext` are used strictly inside `tests/site-code-snippets.test.ts`).
- `src/` math and public APIs were not modified.
- `buildCurveSnippet()` and `runCurveFitDemo()` already accepted `options.loss` for polynomial fits; `mountCurvesPanel()` now wires `#curve-loss-select` (`l2` / `l1` / `huber`) into both calls when `model === 'polynomial'` and hides it in linear modes.

**Change outline:**
- `tests/site-code-snippets.test.ts`: New direct unit test suite covering `formatLossJs`, `buildTriangleSnippet`, `buildPolygonSnippet`, `buildCurveSnippet` (linear + polynomial degrees 2–6 across loss modes), `buildFormulaSnippet` (all 3 presets), `buildTraverseSnippet` (DMS vs decimal degrees, loss modes), `buildNetworkSnippet` (quote/backslash escaping round-trip verified in `node:vm`, DMS vs decimal degrees, optional bearing), and ES module syntax validation.
- `docs/playground/shapes-curves-demos.js`: Added `#curve-loss-select` (`l2` default, `l1`, `huber`) alongside `#curve-degree-slider` in `mountCurvesPanel()`, toggled its wrapper's `hidden` state with polynomial mode, and passed `loss` to `runCurveFitDemo()` and `buildCurveSnippet()` when in polynomial mode.
- `docs/playground/surveying-demos.js`: Exported shared `D_MMSS_HINT_TEXT`, added `.demo-dms-hint` class on both Traverse and Network hint elements, and toggled `dmsHint.hidden = !dmsMode` inside each panel's `update()`.
- `tests/site-dom-integration.test.ts`: Added DOM tests for `#curve-loss-select` visibility/wiring/Show code updates and `D_MMSS_HINT_TEXT` toggling on Traverse and Network.
- `tests/site-shapes-curves-demos.test.ts`: Added `runCurveFitDemo()` polynomial `loss` test using a curved dataset with a gross outlier confirming `l1` and `huber` diverge from `l2`.

## Steps to verify
1. Run `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run` (all pass; 16 test files / 268 tests).
2. Open the **Line & Curve Fit** tab in `docs/index.html`:
   - Confirm the `Loss` dropdown is hidden in `Linear L1`, `Linear L2`, and `Linear Huber`.
   - Switch **Model** to `Polynomial curve` and confirm `Loss` appears next to **Degree**, defaulting to `L2`.
   - Expand **Show code**, switch `Loss` from `L2` → `L1` → `Huber`, and confirm the live snippet switches between `loss: 'l2'`, `loss: 'l1'`, and `loss: { type: 'huber', k: 1.345 }` and the fit output updates when data contains an outlier.
   - Switch **Model** back to `Linear L2` and confirm `Loss` hides again.
3. Open **Traverse** and **Network** tabs:
   - Confirm the `D.MMSS` hint is visible when **Bearings** is set to `D.MMSS (e.g. 45.3015)`.
   - Switch **Bearings** to `Decimal degrees` and confirm the `D.MMSS` hint hides.
   - Switch back to `D.MMSS` and confirm the hint reappears.

## Verification brake
- **2026-12-20 — PASS** (`Subagent ID: c_a15ee66619d5a64e`): Fresh `/verify-simon` read-only audit against `a07edd8..HEAD` verified direct unit tests for every snippet builder (including quote/backslash escaping round-trip), polynomial `loss` selector wiring, shared `D_MMSS_HINT_TEXT` toggle, zero `src/` edits, zero `innerHTML`/`eval`/Node imports in `docs/`, `16/16` Vitest files / `268/268` tests passing, and `npm pack --dry-run` clean (30 files / `53.3 kB`).

## Code improvement opportunities
- `CURVE_PRESETS` reset buttons (`Outlier line example` / `Curved calibration example`) leave `#curve-loss-select` at whatever the user last selected rather than resetting it to `'l2'`; consider whether presets should define a `defaultLoss` if users report surprise after switching from an `L1` experiment.
- `tests/site-code-snippets.test.ts` checks ES module syntax by stubbing the leading `import` line into `vm.Script`; a future test helper could run `node --input-type=module --check` if multi-line or dynamic imports are ever added to generated snippets.
- `runCurveFitDemo()`'s SVG plot title for polynomial fits currently displays `Polynomial (degree N) fit` without the active loss label (`L2`/`L1`/`Huber`), whereas linear fits include the loss label.
