# 09 — Interactive Surveying Calculators (Traverse & Multi-Loop Network)

- **Status:** ready
- **Type:** feature
- **Review:** gate
- **Track:** showcase-site
- **Blocked by:** 8
- **Created:** 2026-12-20

## Goal
Add live, paste-from-Excel **Traverse** (`adjustTraverse`) and **Multi-Loop Network** (`adjustNetwork`) calculators to the showcase website, computing adjustments, **Misclosure**, **Residuals**, and live 2D SVG plans instantly in the browser with one-click copy back to Excel.

## Global Constraints
- **100% Client-Side & Zero External Dependencies:** Powered directly by the browser ESM build of `least-squares-plus` and Ticket `08`'s shared paste/plot helpers.
- **Canonical Vocabulary:** Follow root `GLOSSARY.md` strictly (**Measurement**, **Tolerance**, **Residual**, **L2**, **L1**, **Bearing**, **D.MMSS**, **Station**, **Fixed Point**, **Leg**, **Traverse**, **Misclosure**, **Network**).
- **Everyday-English UI:** Clear labels, helpful inline tooltips (e.g., `tolerance: 0` locks a value; `0.01°` over `100 m` ≈ `0.0175 m` sideways movement), and friendly error callouts — never raw stack traces.
- **TDD First:** Test the calculator state/controller logic (preset loading, option toggles, TSV export formatting, error handling) in Vitest before wiring DOM events.

- **Shared Layout Sync:** Keep `docs/index.html` and `docs/api.html` header navigation and footer identical (until Ticket `11` extracts shared partials).

## Interfaces
- **Consumes:**
  - `adjustTraverse`, `adjustNetwork`, `dms`, `toDms` from `least-squares-plus`
  - `parseTablePaste`, `formatTsv`, `renderPlanPlot` from Ticket `08`
- **Produces:**
  - `runTraverseDemo(rawLegsText, options)` -> `{ ok, result?, svg?, tsv?, errors? }`
  - `runNetworkDemo(rawFixedText, rawLegsText, options)` -> `{ ok, result?, svg?, tsv?, errors? }`
  - Interactive **Traverse** and **Network** tabs mounted into the showcase site's playground section.

## What to Build
1. **Tab 1 — Traverse Calculator (`adjustTraverse`):**
   - Paste box for **Legs** (`Bearing`, `Distance`, optional `Bearing Tolerance`, `Distance Tolerance`) with 2 one-click sample presets:
     - *Closed 4-leg square traverse* (shows symmetric closure across all 4 legs)
     - *Open traverse between two Fixed Points* (shows `startPoint` / `endPoint` closure)
   - Controls:
     - Bearing input format toggle: `D.MMSS` (default for surveyors, e.g., `45.3015`) vs `Decimal degrees`
     - Method toggle: **L2 (Least Squares)** / **L1 (Least Absolute Error)** / **Huber**
     - `lockBearings` checkbox
     - `distanceScaling` toggle: `absolute` vs `proportional`
     - Default `bearingTolerance` & `distanceTolerance` inputs (with note that `0` in a row locks that measurement)
   - Instant outputs:
     - Before/After **Misclosure** summary cards (`East`, `North`, `Distance`, `Converged`, `Iterations`)
     - Live 2D SVG plan (`renderPlanPlot`) comparing unadjusted dead-reckoning path (dashed) vs adjusted closed traverse (solid)
     - Adjusted legs & **Residuals** table (`Observed`, `Adjusted`, `Residual`, in `D.MMSS` or decimal matching input toggle)
     - **Copy Results for Excel (TSV)** button
2. **Tab 2 — Multi-Loop Network Calculator (`adjustNetwork`):**
   - Two paste boxes: **Fixed Points** (`Station`, `East`, `North`) and **Legs** (`From`, `To`, `Bearing`, `Distance`, optional tolerances)
   - Pre-loaded flagship preset: **4-sided block with 2 cross-ties and a `0.50 m` blunder on one diagonal** — with a one-line callout inviting the user to flip **L2 → L1** and watch L1 isolate the blunder instead of smearing it across good legs!
   - Controls: `D.MMSS` vs `Decimal`, **L2** / **L1** / **Huber** / **Huber**, `lockBearings`, `distanceScaling` (`absolute` vs `proportional`), with sensible `maxIterations: 250` for L1 multi-loop convergence.
   - Instant outputs: Live 2D SVG network diagram (highlighting Fixed Points, cross-ties, and largest residual leg), adjusted Station coordinates table, adjusted Legs + Residuals table, and **Copy Results for Excel (TSV)** button.

3. **Expand Homepage Concept Cards (`docs/index.html`):** Rename "Four ideas to know before you start" to "Key ideas to know before you start" and add 2 concise cards (keeping an even 2×3 grid) explaining **Locking measurements (`tolerance: 0` & `lockBearings`)** and **Distance scaling (`absolute` vs `proportional`)** alongside the existing 4 cards (which already cover `L2`, `L1`, and `Huber`).

## In Scope / Out of Scope
- **In scope:** Traverse & Network interactive calculators, presets, instant re-computation on edit/paste, live SVG plots, TSV copy-back, and unit tests for the controller layer.
- **Out of scope:** Fenceline/Polygon, Curve Fitting, Right Triangle, and `adjust()` presets (Ticket `10`); saving/sharing links or file uploads (future v0.2).

## Review Focus (#1 Failure Mode & Edge Cases)
- **#1 Failure Mode:** Disconnected network pastes, typos in a **Fixed Point** name, or accidental `0` tolerance on conflicting legs causing unhandled exceptions that blank out the UI.
  - *Mitigated by:* Catching validation/solver errors in `runTraverseDemo` / `runNetworkDemo`, preserving the user's pasted text, and showing a clear inline banner with the exact row or station issue.
- **Implied Failure Modes Pinned to Tests:**
  1. **Flagship L1 vs L2 blunder preset:** Verify `runNetworkDemo` on the built-in 2-cross-tie blunder preset converges under both `'l2'` and `'l1'`, and produces a smaller residual on clean perimeter legs under `'l1'`.
  2. **Bearing `0° / 360°` boundary in `D.MMSS` mode:** Pasting `359.5400` and `0.0600` converts cleanly and outputs wrapped residuals (never `±360°`).
  3. **Bad paste / disconnected station:** Returns `{ ok: false, errors: [...] }` cleanly without throwing.
  4. **Copy-back TSV round-trip:** `formatTsv` output contains clean header + numeric columns matching the rendered table rows.

## Implementation Plan
1. Write failing Vitest tests in `tests/site-surveying-demos.test.ts` covering `runTraverseDemo` and `runNetworkDemo` (presets, `D.MMSS` toggle, `L2` vs `L1`, `lockBearings`, `distanceScaling`, error handling, TSV export).
2. Implement the pure controller module (`runTraverseDemo`, `runNetworkDemo`, and presets).
3. Mount the Traverse & Network tabs into the showcase site UI with responsive layout, paste boxes, toggles, SVG preview, residuals table, and copy-to-clipboard feedback.
4. Run `npm run typecheck`, `npm run build`, and `npx vitest run --no-color`, plus smoke-test the built HTML/JS bundle.

## Acceptance Criteria
- [ ] Both **Traverse** and **Multi-Loop Network** tabs run 100% client-side in the browser with instant recalculation on paste or toggle change.
- [ ] Built-in presets load cleanly and visually demonstrate symmetric traverse closure and `L1` vs `L2` blunder isolation.
- [ ] Copy-back-to-Excel (TSV) works cleanly for both tabs.
- [ ] `npm run typecheck`, `npm run build`, and `npx vitest run --no-color` all pass 100%.

## Verification brake
- [ ] Fresh `/verify-simon` subagent audit on `BASE_SHA..HEAD`.

## Completion checklist (do not skip)
- [ ] TDD failing tests first at agreed seam (`testing.md`)
- [ ] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [ ] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [ ] Set status per `Review:` tier (`gate` → `ready-for-review`) & commit
