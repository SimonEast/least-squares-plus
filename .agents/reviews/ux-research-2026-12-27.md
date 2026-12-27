# UX User Research Report — `least-squares-plus` ("Behind the Math" Narrow Audit)

**Date:** 2026-12-27  
**Scope:** Narrow clean-room audit of the six "Behind the Math" articles (`docs/math-bell-curve.md` through `docs/math-robust-diagnostics.md`), evaluated in linear reading order 1 → 6 (with `docs/learn-why.md`, `docs/learn-core.md`, `docs/learn-loss.md`, and `docs/learn-surveying.md` checked strictly for prior-knowledge baseline).  
**Isolation Mode:** `Soft Blindfold (AGENTS.md auto-loaded by harness)` — both independent research subagents strictly ignored auto-loaded repo instructions and read only public docs pages.  
**Expected Baseline Floor:** Cross-domain audience (land surveyors, students, non-mathematicians, curious engineers). Main prose must assume high-school algebra only (`y = mx + b`, squaring, averages, Pythagoras) and zero university calculus, linear algebra/matrices, statistics, or JavaScript/Node fluency. Collapsed `::: details` blocks serve the technically curious slice who want formal algebra and textbook bridges.  
**Overall New-User Readiness:** `Usable with Friction` (Practical Land Surveyor & Curious Engineer) / `High Drop-Off Risk` (16-Year-Old ESL Newcomer, specifically at Article 3)

---

## Executive Summary

The six-part "Behind the Math" series has a genuinely strong conceptual spine and memorable physical analogies (hallway tape nudges, tilted canyon zig-zagging, roller-coaster zoom, foggy-canyon safety leash, committee vote). However, both independent clean-room audits converged on a clear structural break starting in Article 3:

1. **Main prose leaks advanced notation, forward references, and internal source code.** Article 3 drops unexplained `$J^T J$`, `$R$`, and a MATLAB-style damped block equation (`[J_w; √λ D] Δp = [-r_w; 0]`, referencing concepts not taught until Articles 4 and 5) straight into layman prose, alongside a matrix-order typo (`multiplying J by J^T`). Articles 2–6 also leak internal filenames (`src/core/solver.ts`), TypeScript types (`number[][]`), unexported internal helper names (`verifyLockedMeasurements`, `LOCK_PENALTY_STAGES`), and raw JS syntax (`===`, `NaN`, `atan2`).
2. **Closed-box self-sufficiency breaks.** Article 2 hides its *only* matrix example inside a collapsed `::: details` box; Article 4 uses `p`, `r(p)`, `J(p)`, and `Δp` in its main-prose closing recipe even though they were only defined inside a collapsed `::: details` box.
3. **Formal `::: details` blocks under-deliver for the curious engineer.** Key derivations (QR norm invariance & triangular solve, Gauss-Newton subproblem from Taylor, LM stacked-system equivalence to $(J_w^T J_w + \lambda D^2)\Delta p = -J_w^T r_w$, Huber $\rho_k(u)$/$\psi(u)$/IRLS weights) are missing or incomplete, symbols drift across articles (`J` vs `A`, `n` overloaded, `x`/`y` reused), and several factual slips appear ("three of these triggers" with only two shown; calling `‖J_wᵀ r_w‖∞ <= gradientTolerance` a "relative" check; calling `1e-6` "machine-level precision"; saying `+1 m` stretches the diagonal by `0.6 m` right after proving it stretches by `0.657 m`).

---

## Personas Tested

- **16-Year-Old ESL Newcomer (Mandatory):** High-school algebra only; English as a second language (not fluent with idioms or dense academic prose); zero university calculus/matrices/statistics or JS/Node fluency. Reads Articles 1 → 6 linearly without routinely opening `::: details`.
- **Practical Land Surveyor (Layman Practitioner):** Experienced with total stations, traverses, and spreadsheets; finished `learn-why` / `learn-core` / `learn-loss` / `learn-surveying` and wants clear mental models for how the solver works under the hood.
- **Curious Engineer / Numerics Reader (Advanced-Slice Balance Check + Agent Consumer):** Has undergrad linear algebra/calculus background and opens every `::: details` block to inspect formal equations, symbol consistency, textbook bridges, and unambiguous library behavior.

---

## Per-Article Scorecard

| # | Article | 16yo ESL (1–5) | Surveyor (Main Prose) | Engineer (`::: details` & Balance) | Biggest Stumble |
| --- | --- | --- | --- | --- | --- |
| 1 | `math-bell-curve.md` | 3.0 / 5 | Mostly Clear | Mostly Clear | Uses `/ Tolerance` before defining Tolerance as curve width; skips why independent chances multiply; `$e^{-\text{something}^2}$` in main prose; missing `t_i = σ_i` and `cost` vs `½` bridge. |
| 2 | `math-matrices.md` | 2.8 / 5 | Mostly Clear | Friction | Opens with 28-line JS loop before arithmetic; hides the *only* matrix example in `::: details`; leaks `src/core/linalg.ts` & `number[][]`; East/North canyon axes collide with surveying; conflates coordinate vs gradient descent. |
| 3 | `math-solving-linear.md` | 1.7 / 5 | **Drop-Off Risk** | Friction | **Biggest cliff:** unexplained `14m + 6b = 23`, unexplained `[a b][x]=[c]` with colliding `x, y`, `$J^T J$` and `[J_w; √λ D] Δp = [-r_w; 0]` in main prose, factual slip `multiplying J by J^T`, zero QR algebra in `::: details`. |
| 4 | `math-linearization.md` | 3.5 / 5 | Mostly Clear | Mostly Clear | Contradicts `+0.657` with "Every metre you add... stretches by `0.6 m`"; closing recipe leaks `p, r(p), J(p), Δp` from collapsed `::: details`; "flat triangle solve" / "bottom of the flat patch" collisions; stops before Gauss-Newton step in `::: details`. |
| 5 | `math-iterations.md` | 3.3 / 5 | Friction | Friction | Says "three of these triggers" then shows only two; wrongly calls gradient check "relative"; raw trust-region constants (`1e16`, `24`, `0.75/0.25`) in main prose; missing intuitive "how `λ` works" and missing `(J_wᵀ J_w + λ D²)Δp = -J_wᵀ r_w` bridge. |
| 6 | `math-robust-diagnostics.md` | 3.2 / 5 | Friction | Friction | Heavy internal-symbol leak (`LOCK_PENALTY_STAGES`, `verifyLockedMeasurements`, `computeStandardizedResidual`); ambiguous "scale" vs "squared weight" without `(1/10)×10² = 10`; calls `1e-6` "machine-level precision"; unexplained geodesy/stats wall at end; missing Huber/IRLS equations and leverage caveat. |

---

## Prioritised Findings (Validated Against `src/core/solver.ts` & `docs/playground/docs-visuals.js`)

### P0 — Blockers (Drop-Off Cliffs, Linear-Order Violations, or Math/Factual Errors)

1. **Article 3 leaks undefined matrix notation, forward-references Articles 4–5, and reverses matrix order (`J by J^T`)** (`docs/math-solving-linear.md` → `## Why least-squares-plus uses Householder QR instead of normals`)
   - *Evidence:* Main prose uses `$J^T J$`, `"multiplying J by J^T"`, `"reflections ... to rotate ... into an upper triangle R"`, and `` `[J_w; √λ D] Δp = [-r_w; 0]` `` before *Jacobian* (Art. 4) or *damping / λ* (Art. 5) have been introduced.
   - *Fix:* Rewrite main prose in plain everyday English (clear explanation of squaring the weight ratio vs folding directly into a triangle without squaring); move `$J^T J$` and full Householder QR equations ($J_w = Q [R; 0]$, norm invariance, $R \Delta p = -(Q^T r_w)_{1:n}$) into `::: details`; remove the forward reference to damping from Article 3 entirely.
2. **Article 3 drops `14·m + 6·b = 23` by magic and shows unexplained `[a b][x] = [c]` matrix brackets** (`docs/math-solving-linear.md` → `## Turning a 3-row table into 2 equations`, `## Back-substitution`)
   - *Fix:* Show in 3 tiny arithmetic lines in main prose how `[1, 2, 3]` and `[2, 3, 5]` produce `14, 6, 3, 23, 10` (connecting directly back to Article 2's four running sums!). Show back-substitution in plain high-school algebra first using the same `m` and `b` unknowns (no `x`/`y` collision), and connect the `14m + 6b = 23` / `6m + 3b = 10` pair directly to its triangular form.
3. **Article 4's main prose leaks symbols defined only inside a collapsed `::: details` box and contradicts its own `+0.657` calculation** (`docs/math-linearization.md` → `## Building the sensitivity table`, `## Putting it into a loop`)
   - *Evidence:* Line 18 shows `+1` to `a` grows `c` by `+0.657`, while line 73 claims *"Every metre you add to `a` stretches the diagonal by `0.6 m`"*. Lines 94–98 use `p`, `r(p)`, `J(p)`, `Δp` without defining them outside `::: details`.
   - *Fix:* Emphasize tiny local nudges (`+0.001 m` → `+0.0006 m`, matching exact calculus slope `3/5 = 0.6`); rewrite the 5-step recipe in clean self-contained English; fix `"flat triangle solve"` / `"bottom of the flat patch"` collisions; add the Gauss-Newton subproblem $\min_{\Delta p} \|J_w \Delta p + r_w\|_2^2$ inside `::: details`.
4. **Article 1's core explanation skips probability multiplication, uses `/ Tolerance` before defining it, and drops `$e^{-\text{something}^2}$` in main prose** (`docs/math-bell-curve.md` → `## From "most likely answer" to "smallest sum of squares"`)
   - *Fix:* Add a 1-sentence coin-flip analogy (`½ × ½`) for multiplying independent chances, explain briefly why bell-curve drop-off depends on distance squared, use a high-school power-rule bridge (`10² × 10³ = 10⁵`) before introducing `e`, explain Tolerance = bell-curve width before dividing by Tolerance, and add `t_i = σ_i` + `cost` (no `½`) notes inside `::: details`.

### P1 — High-Impact Friction & Balance Fixes

5. **Article 2 hides its only matrix example in `::: details`, opens with a 28-line JS loop, and leaks developer jargon** (`docs/math-matrices.md`)
   - *Fix:* Show the 4 sums and plugged-in arithmetic first (putting the runnable JS in a tidy collapsible or clearly framed code block); introduce the "height = total squared error" landscape explicitly and label canyon axes "Unknown A" / "Unknown B" (matching `docs-visuals.js`!) instead of East/North; distinguish coordinate descent vs gradient descent; move the 3×2 table into main prose as a Markdown table; move `src/core/linalg.ts` / `number[][]` into a `::: details` developer note; change "nudges that Measurement" to "nudges the predicted value".
6. **Article 5 factual copy slips ("three triggers" → 2 shown, "relative gradient") + raw constants in main prose** (`docs/math-iterations.md`)
   - *Fix:* Add a verified 3rd example triggering `'step-tolerance'` (so all 3 listed triggers actually appear, verified in Node 22); pronounce `λ` ("lambda") and explain damping intuitively ("like a bungee cord attached to your current spot"); move raw constants (`×10`, `/3`, `0.75/0.25`, `1e16`, `1e-12`, `24` retries, `predictedReduction`, and what happens between 25%–75%) + the algebraic equivalence to $(J_w^T J_w + \lambda D^2)\Delta p = -J_w^T r_w$ into `::: details`; fix line 103 to accurately distinguish relative `cost`/`step` checks from the absolute infinity-norm `gradient` check, and clarify that exhausting 24 damping retries returns `converged: true` with `'step-tolerance'` (verified in `src/core/solver.ts:525–534`).
7. **Article 6 internal-symbol leak, ambiguous "squared weight", "machine-level precision" overstatement, and jargon-heavy ending** (`docs/math-robust-diagnostics.md`)
   - *Fix:* Remove `src/core/solver.ts`, `LOCK_PENALTY_STAGES`, `verifyLockedMeasurements`, `computeStandardizedResidual` from main prose (place in clearly tagged `::: details` implementation notes); show the 1-line check `(1/10) × 10² = 10` in main prose; change "machine-level precision" to "accurate to about six significant digits"; note what happens if all measurements are locked (`minFreeTolerance` fallback in `src/core/solver.ts:304–306`) and why `max(1, |value|)` is used; add a sentence explaining why Huber got closer to `2.0` here than in `learn-loss.md` (`tolerance: 0.2` lowered Huber's cutoff); rewrite `## Deliberate v1.0 simplifications` in everyday English first; add complete `::: details` formal blocks for M-estimator / Huber $\rho_k(u)$, $\psi(u)$, IRLS weight $w_i$, penalty-vs-Lagrange trade-off, exact `cost` formulas for L2/L1/Huber, and the leverage ($\sqrt{1 - h_{ii}}$) caveat on `standardizedResidual`.
8. **Cross-series symbol consistency** (All 6 `docs/math-*.md` files)
   - *Fix:* Standardize notation inside all `::: details` boxes (`m` Measurements, `n` unknowns, `y_i`, `\hat{y}_i(p)`, `r_i = \hat{y}_i - y_i`, `t_i` ↔ `\sigma_i`, `u_i = r_i / t_i`, `J`, `J_w`, `r_w`, `\Delta p`, `\lambda`, `D`) and use LaTeX consistently inside formal blocks.

### P2 — ESL Idioms, Surveying Glosses & Polish

9. **Replace ESL-unfriendly idioms across Articles 1–6:** `"drops straight out of"` → `"comes directly from"`, `"gross blunder"` → `"big mistake (like a typo)"`, `"thin tails"` → `"very low far edges"`, `"bends over backwards"` → `"tries desperately"`, `"inch down"` → `"crawl slowly down"`, `"wipes out safety margin"` → `"erases spare decimal digits"`, `"in one shot"` → `"in a single step"`, `"lip of a canyon"` → `"edge of a canyon"`, `"stay put"` → `"stay where you are"`, `"smears"` → `"spreads"`, `"pin ... squarely onto"` → `"points directly at"`.
10. **Add brief glosses for surveying/math words on first use:** `Bearing` (compass angle), `pace estimate` (counting footsteps), `peg` (survey stake), `Traverse` (chain of connected survey lines), `Station` (survey corner point), `Leg` (line between two points), `tangent line` (straight line touching the curve), `derivative formulas` → `exact slope formulas`, and replace bare `$\sum$` in plain summaries with `"the sum of (Residual / Tolerance)²"`.

---

## Resolution Plan (Actioned Immediately in This Round)

Because the user explicitly requested refining `.agents/docs-rules.md` and rewriting `docs/math-*.md` directly in this round, all P0, P1, and P2 findings above will be fixed right away and verified via Node 22 output checks, `npm run build:site`, and the full Vitest suite (`npx vitest run --no-color`).
