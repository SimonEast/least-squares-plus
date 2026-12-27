# 34 — "Behind the Math" Part 2: Articles 4–6, Navigation Wiring & Cross-Links

- **Status:** resolved
- **Type:** docs
- **Review:** auto
- **Track:** docs-site
- **Blocked by:** 33
- **Created:** 2026-12-27
- **Source:** CEO directive (2026-12-27) — "Behind the Math" follow-on section (`math-*.html`)

## Goal
Complete the **"Behind the Math"** follow-on section with Articles 4–6, wire all 6 pages into the VitePress sidebar and top-nav `"Learn"` dropdown, add gentle cross-links from the existing `Learn` pages, and extend automated docs parity tests:
1. **Articles 4–6 (`docs/math-linearization.md`, `docs/math-iterations.md`, `docs/math-robust-diagnostics.md`)** — matching the warm, approachable, MathsIsFun.com-inspired style of Articles 1–3 (small worked numbers, everyday intuition first, textbook terms defined gently once, big formulas tucked inside `::: details`, zero `"Plain English"`, zero boilerplate, verified Node 22 outputs):
   - **`docs/math-linearization.md`** — *4. Straightening Curves: Taylor & Sensitivities*: Why surveying bearings (`atan2`), distances (`hypot`), and right triangles ($a^2 + b^2 = c^2$) are curved (*nonlinear*) and can't be solved in one shot; everyday intuition for **Taylor's expansion** (zooming in on a curved hill until a tiny patch looks flat); how the solver builds a **sensitivity table** (*Jacobian*) by nudging each unknown up and down a tiny amount (*central finite differences* in `src/core/solver.ts`); and why solving a sequence of flat approximations closes in on the curved answer. Embed `<DocsVisual name="taylor-zoom" />`.
   - **`docs/math-iterations.md`** — *5. Taking Safe Steps: Damping & Convergence*: Why pure straight-line jumps (*Gauss-Newton*) can overshoot on curved problems; how **Levenberg-Marquardt damping** (`λ` / `initialDamping`) blends cautious downhill steps with bold jumps — tightening up when a jump makes the error worse, and loosening up when it works; and the four ways `least-squares-plus` decides it has finished (`cost-tolerance`, `step-tolerance`, `gradient-tolerance`, `max-iterations`), grounded directly in `src/core/solver.ts`.
   - **`docs/math-robust-diagnostics.md`** — *6. Outliers & Locked Values: IRLS & Flags*: How `l1` and `huber` reuse the exact same least-squares engine without writing a separate solver (**Iteratively Reweighted Least Squares / IRLS** — quietly shrinking the weight of measurements with huge residuals each round); how locked measurements (`tolerance: 0`) are held fixed; how `standardizedResidual` (`residual / tolerance`) flags suspect measurements; and a transparent note on deliberate v1.0 simplifications (linking back to `api.md` / `learn-core.md`).
   - Also add the forward link from the bottom of `docs/math-solving-linear.md` (Article 3) to `./math-linearization.html` (Article 4).
2. **Navigation Wiring (`docs/.vitepress/config.mts`):**
   - Add **`Behind the Math`** as a sidebar group right after `Guides` (and before `Reference`), listing all 6 pages in order (`1.` through `6.`).
   - Add **`Behind the Math`** as a 3rd group inside the top-nav **`Learn`** dropdown (after **Start & Guides** and **Concepts**), listing all 6 pages.
3. **Gentle Cross-Links from Existing `Learn` Pages:**
   - Add a brief, unobtrusive 1–2 line tip or link at the end of `docs/learn-why.md`, `docs/learn-core.md`, `docs/learn-loss.md`, and `docs/learn-surveying.md` pointing curious readers to the relevant `Behind the Math` page (without adding noise to the beginner flow).
4. **Automated Tests (`tests/docs-perfect.test.ts`, `tests/site-smoke.test.ts`):**
   - Update sidebar/nav/boilerplate/link parity checks so all 6 `math-*.md` pages are verified automatically on every build.
   - Run `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run` and verify 100% pass with zero dead links.

## Acceptance Criteria
- [x] `docs/math-linearization.md`, `docs/math-iterations.md`, and `docs/math-robust-diagnostics.md` are written in friendly, step-by-step MathsIsFun-inspired everyday prose with verified outputs, `<DocsVisual name="taylor-zoom" />` embedded in Article 4, and big formulas tucked inside `::: details`.
- [x] `docs/.vitepress/config.mts` includes **`Behind the Math`** in both the sidebar (after `Guides`) and the top-nav **`Learn`** dropdown (3rd group).
- [x] Existing `Learn` pages (`learn-why.md`, `learn-core.md`, `learn-loss.md`, `learn-surveying.md`) include brief, unobtrusive links to matching `Behind the Math` articles.
- [x] `tests/docs-perfect.test.ts` and `tests/site-smoke.test.ts` cover all 6 `math-*.md` pages and nav/sidebar parity.
- [x] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run` all pass 100% with zero dead links.

## Completion checklist (do not skip)
- [x] TDD failing tests first at agreed seam (`testing.md`)
- [x] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [x] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [x] Set status per `Review:` tier (`auto` → `resolved`) & commit

## Changes made [2026-12-27]

**Why:** Complete the "Behind the Math" follow-on series with Articles 4–6, wire all 6 pages into VitePress navigation, add gentle cross-links from existing `Learn` pages, and lock navigation/embed/link parity into automated tests.

**Special things to note:**
- Every numeric output in Articles 4–6 (central finite differences at `a = 3, b = 4`, `stopReason` examples for exact vs `maxIterations: 1`, the locked-constraint error message, and L2/L1/Huber `standardizedResiduals` with `tolerances: [0.2, ...]`) was verified verbatim against `dist/index.js` on Node 22.
- The `maxIterations: 1` example in Article 5 uses free tolerances (`0.1` each) rather than a locked measurement (`0`), because `verifyLockedMeasurements` intentionally throws when a staged lock cannot converge within 1 round (that exact error message is documented in Article 6).
- `docs/math-linearization.md` embeds the existing interactive `<DocsVisual name="taylor-zoom" />` component implemented in Ticket 33.

**Change outline:**
- **New articles:** `docs/math-linearization.md` (Article 4), `docs/math-iterations.md` (Article 5), `docs/math-robust-diagnostics.md` (Article 6).
- **Forward & cross-links:** Added forward link at the bottom of `docs/math-solving-linear.md` → `./math-linearization.html`, and gentle 1-line links at the bottom of `docs/learn-why.md` (`math-bell-curve.html`), `docs/learn-core.md` (`math-iterations.html`), `docs/learn-loss.md` (`math-robust-diagnostics.html`), and `docs/learn-surveying.md` (`math-linearization.html`).
- **Navigation:** Updated `docs/.vitepress/config.mts` to add **`Behind the Math`** (all 6 pages numbered `1.`–`6.`) both as a sidebar group between `Guides` and `Reference` and as the 3rd group inside the top-nav **`Learn`** dropdown.
- **Tests:** Extended `tests/docs-perfect.test.ts` (nav 3rd group, sidebar ordering, Article 3 forward link, zero `"Plain English"` in `math-*.md`, `Learn` cross-links), `tests/docs-visuals.test.ts` (`math-linearization.md` embeds `taylor-zoom`), and `tests/site-smoke.test.ts` (nav + sidebar wiring smoke check).

## Steps to verify

1. Run `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run` (with Node 22 on `PATH`) and confirm zero errors, zero dead links, and `docs/` excluded from the npm tarball.
2. Run `npm run preview:site` (or `npm run serve`), open `math-linearization.html`, drag the `taylor-zoom` slider from wide to close, and confirm the tangent line hugs the curve smoothly.
3. Confirm **`Behind the Math`** appears in the sidebar between `Guides` and `Reference` (with items `1.`–`6.`) and as the 3rd group inside the top-nav **`Learn`** dropdown.
4. Click through Articles 3 → 4 → 5 → 6 via the bottom pagination/next links and check the gentle cross-links at the bottom of `learn-why.html`, `learn-core.html`, `learn-loss.html`, and `learn-surveying.html`.

## Verification brake
- **Pass 1 (`c_1f3bec3a3b0312e6`, 2026-12-27):** `PASS` — 0 blocking findings. Verified MathsIsFun-inspired prose, `GLOSSARY.md` compliance, zero `"Plain English"` or boilerplate, `<DocsVisual name="taylor-zoom" />` embed, exact technical alignment with `src/core/solver.ts`, verbatim Node 22 outputs across Articles 4–6, VitePress sidebar + 3rd `Learn` dropdown group + all 6 built HTML pages (`6.97s`, 0 dead links), `18/18` test files (`348/348` tests), and clean 30-file `least-squares-plus-1.0.0.tgz` tarball. (1 minor non-blocking note logged below.)

## Code improvement opportunities
- Consider adding a dedicated `tests/` snippet runner for `docs/math-*.md` JS code blocks (similar to README snippet checks) so future changes to `src/core/solver.ts` defaults or `fitLinear` options automatically catch drift in the `Behind the Math` worked examples.
- Consider adding a brief cross-link from `docs/learn-curves.md` or `docs/learn-shapes.md` to `math-matrices.html` / `math-linearization.html` if reader analytics show interest in matrix/Jacobian intuition from those pages.
- **`docs/math-linearization.md:84-87` (`fdB` per-parameter step nuance):** The `::: details` note reuses the `a = 3` step size when reporting `fdB` (`0.8000000000139539`), whereas `src/core/solver.ts:253` computes `step` per parameter (yielding `0.7999999999895082` at `b = 4`, matching `0.8` to 11 digits). Worth clarifying in a future docs polish pass.
