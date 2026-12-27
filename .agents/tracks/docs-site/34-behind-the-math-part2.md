# 34 — "Behind the Math" Part 2: Articles 4–6, Navigation Wiring & Cross-Links

- **Status:** ready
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
- [ ] `docs/math-linearization.md`, `docs/math-iterations.md`, and `docs/math-robust-diagnostics.md` are written in friendly, step-by-step MathsIsFun-inspired everyday prose with verified outputs, `<DocsVisual name="taylor-zoom" />` embedded in Article 4, and big formulas tucked inside `::: details`.
- [ ] `docs/.vitepress/config.mts` includes **`Behind the Math`** in both the sidebar (after `Guides`) and the top-nav **`Learn`** dropdown (3rd group).
- [ ] Existing `Learn` pages (`learn-why.md`, `learn-core.md`, `learn-loss.md`, `learn-surveying.md`) include brief, unobtrusive links to matching `Behind the Math` articles.
- [ ] `tests/docs-perfect.test.ts` and `tests/site-smoke.test.ts` cover all 6 `math-*.md` pages and nav/sidebar parity.
- [ ] `npm run typecheck && npm run build && npm run build:site && npx vitest run --no-color && npm pack --dry-run` all pass 100% with zero dead links.

## Completion checklist (do not skip)
- [ ] TDD failing tests first at agreed seam (`testing.md`)
- [ ] Update `## Changes made`, `## Steps to verify`, `## Code improvement opportunities`
- [ ] Run `/verify-simon` via `invoke_subagent` and record `Subagent ID` + `PASS`
- [ ] Set status per `Review:` tier (`auto` → `resolved`) & commit
