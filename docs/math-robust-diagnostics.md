---
title: "6. Outliers & Locked Values: IRLS & Flags — Least Squares Plus"
description: How IRLS lets the same least-squares engine run L1 and Huber loss, how locked measurements are tightened in stages, how standardizedResidual flags typos, and what v1.0 keeps simple.
---

# 6. Outliers & Locked Values: IRLS & Flags

In [3. L2 vs L1 vs Huber](./learn-loss.html), you saw how **L1 (Least Absolute Error)** and **Huber** resist mistyped readings. Yet `least-squares-plus` only uses **one** core math engine — the damped Levenberg-Marquardt solver from [Article 5](./math-iterations.html).

How can a least-squares engine solve non-squared losses without writing a separate solver from scratch? By **quietly turning down the volume on wild readings** between rounds.

**Builds on:** [5. Taking Safe Steps: Damping & Convergence](./math-iterations.html).

## IRLS: turning down the volume on outliers {#irls}

Suppose one reading on your sheet sits far away from the line suggested by every other reading. If you temporarily give that wild reading a **looser effective Tolerance** (a smaller weight), it stops dragging the fit off course.

In textbooks, running weighted least squares repeatedly while updating each reading's weight after every round is called **Iteratively Reweighted Least Squares (IRLS)**.

Here is why a simple weight adjustment turns L2's squared penalty into L1's flat pull. Let `u` be how many Tolerances away a reading currently sits (`u = |Residual / Tolerance|`):

- **Under L2**, a reading `10` Tolerances away pays a giant squared penalty of `10² = 100`.
- **Under L1 (`loss: 'l1'`)**, IRLS multiplies that reading's squared penalty by **`1 / u`** (`1 / 10`), using a tiny floor of `0.000001` so it never divides by zero when `u = 0`. Check the arithmetic: `(1 / 10) × 10² = 10` — literally L1's plain distance (`10`)! Its pull stays steady instead of exploding.
- **Under Huber (`loss: { type: 'huber', k }`)**:
  - **Inside the cutoff (`u ≤ k`):** weight stays at **`1`** (plain **L2** smoothing).
  - **Past the cutoff (`u > k`):** multiplies the squared penalty by **`k / u`** (caps the pull just like **L1**).

Think of it as a committee vote: the first pass gives everyone a normal vote; if one person shouts a number miles away from the group, the next round turns their microphone down, and within a few rounds the answer locks onto the consensus.

<figure class="docs-figure-wrap">
  <DocsVisual name="irls-weights" />
  <figcaption>

**Penalty and weight side by side:** As the standardized residual `u` grows from `0` to `10`, **L2** keeps weight `1.0` and squares the penalty. **Huber** (`k = 1.345`) and **L1** lower the weight for large errors (`0.13` and `0.10` at `u = 10`) so outliers do not dominate the fit.

  </figcaption>
</figure>

::: details The formal algebra (M-estimators, Huber $\rho_k(u)$, and IRLS weights)
Let $u_i = r_i / t_i$ be the standardized residual for free **Measurement** $i$. In robust statistics, L2, L1, and Huber are all **M-estimators** that minimize $\sum_i \rho(u_i)$:

- **L2:** $\rho_{\text{L2}}(u) = u^2$
- **L1 (smoothed near zero with $\epsilon = 10^{-6}$):** $\rho_{\text{L1}}(u) = |u|$
- **Huber (cutoff $k > 0$, default $k = 1.345$):**
  $$\rho_k(u) = \begin{cases} u^2 & \text{if } |u| \le k \\ 2k|u| - k^2 & \text{if } |u| > k \end{cases}$$

*(These exact sums are also what `least-squares-plus` reports in `result.cost` over free **Measurements**.)*

At the minimum, the gradient with respect to $p$ sets $\sum_i \psi(u_i) \frac{\partial u_i}{\partial p} = 0$, where $\psi(u) = \frac{1}{2}\rho'(u)$ is the **influence function** (bounded for L1 and Huber). Defining the IRLS squared-penalty weight $w_i = \psi(u_i) / u_i$ turns that condition into an ordinary weighted least-squares equation $\sum_i w_i u_i \frac{\partial u_i}{\partial p} = 0$:

- **L1:** $w_i = \dfrac{1}{\max(\epsilon,\, |u_i|)}$ (with $\epsilon = 10^{-6}$)
- **Huber:** $w_i = \begin{cases} 1 & \text{if } |u_i| \le k \\ k / |u_i| & \text{if } |u_i| > k \end{cases}$

Inside each damped Levenberg-Marquardt pass, row $i$ of the weighted Jacobian $J_w$ and residual vector $r_w$ is scaled by the **square-root weight** $\sqrt{w_i} / t_i$, so squaring that row produces $w_i (r_i / t_i)^2$.

*Why the $\epsilon = 10^{-6}$ floor in L1?* Plain $|u|$ has a sharp V-shaped corner at $u = 0$, where $1 / |u|$ would divide by zero. Rounding that tiny corner keeps every step smooth while matching exact linear programming (`scipy.optimize.linprog`) to within about `5e-7`.

*Internal implementation (`src/core/solver.ts`, not part of the public API):* After an initial L2 pass, IRLS runs up to `30` outer reweighting rounds (`MAX_IRLS_ITERATIONS`), stopping early once `stepTolerance` or `costTolerance` is met. Locked **Measurements** (`tolerance: 0`) are **never** reweighted.
:::

## Holding locked Measurements exact (`tolerance: 0`) {#locked-staging}

When you set `tolerance: 0`, you want that **Measurement** to stay completely fixed. You cannot divide by `0` to compute `1 / tolerance`, so the solver mimics a lock with a tiny effective **Tolerance**.

If you make that lock **too tight on round 1**, curved formulas turn into a razor-thin canyon wall where the solver gets stuck taking microscopic steps.

Instead, the solver tightens locked **Measurements** in **three progressive stages** (each relative to your smallest free **Tolerance**):

1. **Stage 1 (`1/100` of your tightest free Tolerance):** Loose enough to slide smoothly along the curve into the right neighborhood.
2. **Stage 2 (`1/10,000`):** Tightens `100×`, pulling every locked value close to exact.
3. **Stage 3 (`1/1,000,000`):** Tightens another `100×`, holding locked values accurate to about six significant digits.

After the solver finishes, it double-checks every locked reading to verify that it actually stayed fixed. If two locked constraints fight each other (making it impossible to satisfy both at once), the solver throws a clear error telling you which reading could not be satisfied instead of returning a broken answer silently.

::: details Why staged penalties instead of Lagrange multipliers (and edge cases)
In constrained optimization textbooks, exact equality constraints are often solved with **Lagrange multipliers** (forming an indefinite KKT saddle-point matrix). `least-squares-plus` uses **quadratic penalty continuation** (`LOCK_PENALTY_STAGES = [1e-2, 1e-4, 1e-6]` in `src/core/solver.ts`, internal implementation) because it keeps the entire library on a single positive-definite Householder-QR Levenberg-Marquardt engine — tiny code, zero special KKT pivot logic, and locked values accurate to `~1e-6`.

- **What if *every* Measurement is locked (`tolerance: 0`)?** With no free Tolerance to scale against, the stages fall back directly to `1e-2`, `1e-4`, and `1e-6`.
- **Verification threshold:** After solving, the internal `verifyLockedMeasurements` check requires $|r_i| \le 10^{-6} \cdot \max(1, |y_i|)$ — testing absolute error for small numbers near `0` and relative error for large coordinates (such as `1000 m`). If a lock fails (for example, from contradictory locks or `maxIterations: 1`), it throws:

```text
Error: Locked measurement at index 2 could not be satisfied (residual 9.250e-5 exceeds tolerance). Check that locked constraints are not contradictory or over-constrained.
```
:::

## Flagging suspect readings with `standardizedResidual` {#standardized-residual}

Once a fit finishes, how do you spot which reading was wrong? Divide every **Residual** by its **Tolerance**:

```text
standardizedResidual = residual / tolerance
```

For locked **Measurements** (`tolerance: 0`), the solver always reports `0` (never an invalid division-by-zero error).

Compare `standardizedResiduals` across **L2**, **L1**, and **Huber** on our sensor line from [3. L2 vs L1 vs Huber](./learn-loss.html) (where `x = 4` was typed as `19.0` instead of `9.0`, and every reading has `tolerance: 0.2`):

```js
import { fitLinear } from 'least-squares-plus';

const data = { x: [0, 1, 2, 3, 4, 5], y: [1.0, 3.1, 4.9, 7.0, 19.0, 11.1] };
const tolerances = [0.2, 0.2, 0.2, 0.2, 0.2, 0.2];

const l2 = fitLinear(data, { loss: 'l2', tolerances });
const l1 = fitLinear(data, { loss: 'l1', tolerances });
const huber = fitLinear(data, { loss: { type: 'huber', k: 1.345 }, tolerances });
```

Verified outputs from Node 22 (rounded to 2 decimal places for readability):

| Method | Slope | Intercept | `standardizedResiduals` (`x = 0 … 5`) |
| --- | --- | --- | --- |
| **L2** (`'l2'`) | `2.8657` | `0.519` | `[ -2.4, 1.42, 6.75, 10.58, -35.09, 18.74 ]` |
| **L1** (`'l1'`) | `2.02` | `1` | `[ 0, -0.4, 0.7, 0.3, -49.6, 0 ]` |
| **Huber** (`k: 1.345`) | `2.0449` | `0.9751` | `[ -0.12, -0.4, 0.82, 0.55, -49.23, 0.5 ]` |

Look at the difference:

- **L2** spreads the mistake across every point, making four completely healthy readings look broken (`6.75`, `10.58`, `18.74`).
- **L1** and **Huber** point directly at **`x = 4`** (`-49.6` and `-49.23`), leaving every clean reading comfortably inside **`±1`**.

Notice also that Huber got even closer to the true slope (`2.0`) here than in [3. L2 vs L1 vs Huber](./learn-loss.html) (`2.0449` vs `2.176`): supplying realistic `0.2` **Tolerances** lowered Huber's cutoff from `1.345` down to `1.345 × 0.2 = 0.269`, catching the typo much earlier.

::: details Textbook caveat: leverage and local redundancy (`√(1 − hᵢᵢ)`)
In regression statistics and geodetic blunder detection (Baarda's data-snooping $w$-test), a fully **Studentized residual** divides by each residual's own standard deviation:

$$w_i = \frac{r_i}{t_i \sqrt{1 - h_{ii}}}$$

where $h_{ii}$ is the diagonal leverage entry of the hat matrix $H = J_w (J_w^T J_w)^{-1} J_w^T$ (equivalently, $1 - h_{ii}$ is the **local redundancy number** of reading $i$).

Starting in v1.1, `least-squares-plus` computes both `standardizedResidual` ($r_i / t_i$) and, under `'l2'` loss, the exact `redundancyNumbers` and Baarda `wTests` for every free **Measurement**. On a low-redundancy point where $h_{ii}$ is close to $1$, a large mistake can absorb into the fitted answer and show a smaller `r_i / t_i` than its true size — so checking `wTest` (or running `'l1'` first) helps uncover blunders even on weakly checked readings.
:::

## Statistical checks: `sigma0`, chi-square, redundancy, and error ellipses {#statistical-checks}

Once an `'l2'` adjustment finishes with extra checks (`degreesOfFreedom > 0`), four numbers work together to judge your fit:

1. **Reference standard error (`sigma0`):** Compare your total mismatch score (`cost`) against your extra checks (degrees of freedom, `df`). If `cost` is about equal to `df`, then `sigma0` sits near **`1.0`** — your **Tolerances** match the real noise in the data. Much larger than `1.0` means either a blunder or optimistic **Tolerances**; much smaller means your **Tolerances** were generous.
2. **Global chi-square test (`chiSquare`):** Checks whether `cost` falls inside the expected 95% band for `df` extra checks. Outside the upper bound suggests a blunder or tight **Tolerances**; below the lower bound suggests loose **Tolerances**.
3. **Local redundancy (`redundancyNumbers`) & Baarda `wTest`:** Local redundancy runs from `0` (no extra check on that reading) to `1` (fully cross-checked). Dividing the standardized residual by `√redundancy` gives `wTest` — a fairer blunder score that spots mistakes even on weakly checked readings.
4. **2D error ellipses (`errorEllipses`):** On surveying **Traverses** and **Networks**, each free **Station** gets an ellipse showing its likely position zone at 95% confidence (`semiMajor`, `semiMinor`, and `orientationDeg` clockwise from North).

::: details The formal algebra (`s₀²`, χ² bounds, `Q_x`, and 2D ellipse eigendecomposition)
Under `'l2'` loss with $m$ free **Measurements**, $n$ free unknowns, and $d = m - n > 0$ degrees of freedom:

- **A-posteriori variance factor & reference standard error:**
  $$s_0^2 = \frac{r_w^T r_w}{d} = \frac{\text{cost}}{d}, \qquad s_0 = \sqrt{s_0^2}$$
- **Two-tailed chi-square test** at confidence level $1 - \alpha$ (default $0.95$, so $\alpha = 0.05$):
  $$\chi^2_{d,\,\alpha/2} \le r_w^T r_w \le \chi^2_{d,\,1-\alpha/2}, \qquad p = Q\!\left(\frac{d}{2},\, \frac{r_w^T r_w}{2}\right)$$
  where $Q$ is the upper regularized incomplete gamma function (computed via Lanczos $\ln\Gamma(z)$ and series / modified Lentz continued fraction in `src/core/stats.ts`, internal implementation, not part of the public API).
- **Parameter covariance:**
  $$Q_x^{\text{a-priori}} = (J_w^T J_w)^{-1}, \qquad Q_x^{\text{a-posteriori}} = s_0^2 (J_w^T J_w)^{-1}$$
- **2D error ellipse** from the $2 \times 2$ Easting/Northing covariance block $\begin{bmatrix} \sigma_E^2 & \sigma_{EN} \\ \sigma_{EN} & \sigma_N^2 \end{bmatrix}$:
  $$\lambda_{1,2} = \frac{\sigma_E^2 + \sigma_N^2}{2} \pm \sqrt{\left(\frac{\sigma_E^2 - \sigma_N^2}{2}\right)^2 + \sigma_{EN}^2}, \qquad k = \sqrt{-2 \ln(1 - \text{confidence})}$$
  with semi-axes $a = k\sqrt{\lambda_1}$, $b = k\sqrt{\lambda_2}$ ($k \approx 2.4477$ at 95% confidence), and major-axis azimuth $\theta = \frac{1}{2}\operatorname{atan2}(2\sigma_{EN},\, \sigma_N^2 - \sigma_E^2)$ wrapped to $[0^\circ, 180^\circ)$ clockwise from North.
:::

## What v1.1 deliberately keeps simple {#v1-simplifications}

`least-squares-plus` v1.1 stays small, fast, and zero-dependency by leaving out a few heavy statistical and map-projection features:

- **L2-only covariance and hypothesis tests:** Standard errors, covariance matrices, chi-square tests, error ellipses, and Baarda `wTest` scores are computed under `'l2'` loss only (omitted under `'l1'` and Huber).
- **Flat-ground 2D coordinates:** Surveying helpers assume flat ground (like a property lot, fenceline, or building site) without curving for the round Earth or map-projection scale factors.
- **Standard `rSquared` on curve fits:** On lines and curves, `rSquared` (a 0-to-1 score showing how much of the vertical spread the curve explains) always uses plain squared gaps — even when you pick `'l1'` or Huber loss.

See [Accuracy, deliberate shortcuts, and cross-library checks](./learn-core.html#accuracy-and-shortcuts) for the full NumPy/SciPy verification table, or browse the complete [API Reference](./api.html) for every option and return field.

## The whole series in six lines {#series-summary}

1. [Why Squaring Works: The Bell Curve](./math-bell-curve.html) — why minimizing the sum of `(Residual / Tolerance)²` finds the most likely answer.
2. [Do You Really Need Matrices?](./math-matrices.html) — why a 2D spreadsheet table stops coupled unknowns from zig-zagging.
3. [Solving Flat Problems: Normals & QR](./math-solving-linear.html) — folding a flat problem into an upper triangle without squaring away decimal precision.
4. [Straightening Curves: Taylor & Sensitivities](./math-linearization.html) — zooming in on curves and measuring local slopes by nudging.
5. [Taking Safe Steps: Damping & Convergence](./math-iterations.html) — keeping steps safe with Levenberg-Marquardt damping `λ` and four clear stop rules.
6. **Outliers & Locked Values: IRLS & Flags** — turning down wild readings with IRLS, staging locks cleanly, flagging typos with `standardizedResidual` / `wTest`, and checking uncertainty with `sigma0`, chi-square, and error ellipses.
