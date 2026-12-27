---
title: "6. Outliers & Locked Values: IRLS & Flags — Least Squares Plus"
description: How IRLS lets the same least-squares engine run L1 and Huber loss, how locked measurements are held tight in stages, how standardizedResidual flags typos, and what v1.0 intentionally keeps simple.
---

# 6. Outliers & Locked Values: IRLS & Flags

In [3. L2 vs L1 vs Huber](./learn-loss.html), you saw how **L1 (Least Absolute Error)** and **Huber** resist mistyped readings. Yet `src/core/solver.ts` only has **one** core math engine — the damped Levenberg-Marquardt solver from [Article 5](./math-iterations.html).

How does a least-squares engine solve non-squared losses without writing a separate solver from scratch? By **quietly turning down the volume on wild readings** between rounds.

**Builds on:** [5. Taking Safe Steps: Damping & Convergence](./math-iterations.html).

## IRLS: turning down the volume on outliers {#irls}

Suppose one reading on your survey sheet is way off from the line suggested by every other reading. If you temporarily give that wild reading a **bigger effective Tolerance** (smaller weight), it stops dragging the fit off course.

In textbooks, repeating a weighted least-squares solve while updating the weights after each round is called **Iteratively Reweighted Least Squares (IRLS)**.

Inside `src/core/solver.ts`, every free **Measurement** starts with its normal scale `1 / tolerance`. After an initial **L2 (Least Squares)** pass, IRLS runs up to `30` refinement rounds, multiplying each reading's weight by a shrinking factor based on its unitless gap `u = |residual / tolerance|`:

- **L1 (`loss: 'l1'`):** shrinks the squared weight by `1 / max(1e-6, u)`. A reading `10×` further away gets `1/10` the squared weight, so its pull stays flat instead of growing.
- **Huber (`loss: { type: 'huber', k }`):**
  - Inside the cutoff (`u ≤ k`): factor stays **`1`** (plain **L2** smoothing).
  - Past the cutoff (`u > k`): shrinks the squared weight by **`k / u`** (caps the pull just like **L1**).

Think of it as a committee vote: the first pass takes everyone's guess equally; if one person is shouting a number miles away from the group, the next round listens to them more quietly, and within a few rounds the answer locks onto the consensus.

::: details Why the tiny `1e-6` floor in L1?
Plain absolute value $|u|$ has a sharp V-shaped crease at $u = 0$. Dividing by `0` when a **Residual** hits zero would crash with `Infinity`.

Rounding that crease with `L1_SMOOTHING_EPS = 1e-6` keeps the math smooth while matching exact linear programming (`scipy.optimize.linprog`) to within about `5e-7`. Notice also that locked **Measurements** (`tolerance: 0`) are **never** reweighted — they always keep their tight constraint weight.
:::

## Holding locked Measurements exact (`tolerance: 0`) {#locked-staging}

When you set `tolerance: 0`, you want that **Measurement** to stay completely fixed. You cannot literally divide by `0` to form `1 / tolerance`, so the solver mimics a lock with a tiny effective **Tolerance**.

If you make that lock **too tight on round 1**, curved constraints turn into a razor-thin canyon wall where the solver gets stuck taking microscopic steps.

Instead, `src/core/solver.ts` tightens locked constraints in **three progressive stages** (`LOCK_PENALTY_STAGES = [1e-2, 1e-4, 1e-6]` relative to the smallest free **Tolerance**):

1. **Stage 1 (`1e-2`):** Loose enough to slide smoothly along the curve toward the right neighborhood.
2. **Stage 2 (`1e-4`):** Tightens `100×`, pulling every locked value close to exact.
3. **Stage 3 (`1e-6`):** Tightens another `100×` to machine-level precision.

After the solver finishes, `verifyLockedMeasurements` double-checks every locked reading against `1e-6 * max(1, |value|)`. If two locked constraints fight each other (making it impossible to satisfy both), the solver throws a clear error telling you which index could not be satisfied.

::: details Example error if a lock cannot be satisfied
If you cap a locked problem at `maxIterations: 1` (or feed contradictory locked values), `src/core/solver.ts` refuses to return a bad answer silently:

```text
Error: Locked measurement at index 2 could not be satisfied (residual 9.250e-5 exceeds tolerance). Check that locked constraints are not contradictory or over-constrained.
```
:::

## Flagging suspect readings with `standardizedResidual` {#standardized-residual}

Once a fit finishes, how do you spot which reading was wrong? Divide every **Residual** by its **Tolerance**:

```text
standardizedResidual = residual / tolerance
```

For locked **Measurements** (`tolerance === 0`), `computeStandardizedResidual` always returns `0` (never `NaN` or `Infinity`).

Let's compare `standardizedResiduals` across **L2**, **L1**, and **Huber** on our sensor line from [3. L2 vs L1 vs Huber](./learn-loss.html) (where `x = 4` was typed as `19.0` instead of `9.0`, and every reading has `tolerance = 0.2`):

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

- **L2** smears the typo across the whole line, making four completely healthy readings look broken (`6.75`, `10.58`, `18.74`).
- **L1** and **Huber** pin the entire mistake squarely onto **`x = 4`** (`-49.6` / `-49.23`), leaving every clean reading comfortably inside **`±1`**.

## Deliberate v1.0 simplifications {#v1-simplifications}

`least-squares-plus` v1.0 stays small, fast, and zero-dependency by leaving out a few heavy geodetic and statistical features:

- **No formal uncertainty matrices yet:** Standard errors, covariance matrices, error ellipses, and chi-square pass/fail tests are not computed in v1.0. Rely on `converged`, `stopReason`, `cost`, and `standardizedResiduals` to check fit quality.
- **Flat 2D Easting/Northing:** Surveying helpers assume a planar grid without Earth curvature or map-projection scale factors.
- **Unweighted `rSquared` on curve fits:** `rSquared` still uses plain squared gaps even under `'l1'` or Huber loss.

See [Accuracy, deliberate shortcuts, and cross-library checks](./learn-core.html#accuracy-and-shortcuts) for the full NumPy/SciPy verification table, or browse the complete [API Reference](./api.html) for every option and return field.

## The whole series in six lines {#series-summary}

1. [Why Squaring Works: The Bell Curve](./math-bell-curve.html) — why minimizing $\sum (r / \text{tol})^2$ finds the most likely answer.
2. [Do You Really Need Matrices?](./math-matrices.html) — why a 2D `number[][]` grid stops coupled unknowns from zig-zagging.
3. [Solving Flat Problems: Normals & QR](./math-solving-linear.html) — turning a flat problem into an upper triangle without squaring precision away.
4. [Straightening Curves: Taylor & Sensitivities](./math-linearization.html) — zooming in on curves and measuring slopes by nudging.
5. [Taking Safe Steps: Damping & Convergence](./math-iterations.html) — keeping steps safe with Levenberg-Marquardt damping `λ` and four clear stop rules.
6. **Outliers & Locked Values: IRLS & Flags** — reweighting wild readings, staging locks cleanly, and flagging typos with `standardizedResidual`.
