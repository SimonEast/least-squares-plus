---
title: "4. Straightening Curves: Taylor & Sensitivities — Least Squares Plus"
description: Why bearings, distances, and right triangles are curved problems, how zooming in makes a curve look straight (Taylor's expansion), and how central finite differences build the sensitivity table (Jacobian).
---

# 4. Straightening Curves: Taylor & Sensitivities

A straight line `y = s × x + b` bends nowhere, so [3. Solving Flat Problems](./math-solving-linear.html) solves it in one clean jump.

Real-world geometry is not flat. Surveying **Bearings** (compass angles), horizontal distances, and right triangles (`a² + b² = c²`) all curve. To solve them, the solver uses a simple trick: **zoom in until a tiny piece of the curve looks straight, take one flat-problem step, and repeat**.

**Builds on:** [3. Solving Flat Problems: Normals & QR](./math-solving-linear.html).

## Why curved problems cannot be solved in a single step {#why-curved}

Think of a right-angle triangle with sides `a = 3`, `b = 4`, and diagonal `c = √(a² + b²) = 5`.

- If you add `1` to side `a` (from `3` to `4`), the diagonal grows from `5.000` to `5.657` (a jump of **`+0.657`**).
- If you add `1` to side `a` again (from `4` to `5`), the diagonal grows from `5.657` to `6.403` (a jump of **`+0.746`**).

The effect of nudging `a` **depends on where you currently stand**. That is what makes a problem *nonlinear* (curved). Because the slopes change as you move, no single one-shot solve from Article 3 can jump straight to the exact bottom.

## Taylor's expansion: zooming in on a curve {#taylor-zoom}

Stand anywhere on a smooth curve — like a roller-coaster track — and zoom in closer and closer. The curve straightens out until, inside a tiny window around your feet, a straight ruler matches it almost perfectly.

In textbooks, that straight-ruler approximation at your current guess is called **Taylor's expansion** (first-order linear approximation). You do not need calculus to picture it:

> **New value ≈ current value + (local slope) × (small nudge)**

<figure class="docs-figure-wrap">
  <DocsVisual name="taylor-zoom" />
  <figcaption>

**Try it:** Drag the zoom slider from wide to close. As the window shrinks around `(1, 1)`, the dashed **tangent line** (the straight line touching the curve at that point) hugs the solid curve until the gap between them nearly vanishes.

  </figcaption>
</figure>

Once the solver replaces the curved formula with that straight-ruler approximation around your current guess, the total squared error forms a smooth bowl just like in [Article 3](./math-solving-linear.html). Householder QR can then jump straight to the bottom of that local bowl, re-zoom at the new spot, and repeat.

::: details The formal algebra (first-order Taylor expansion and the Gauss-Newton step)
Let $p \in \mathbb{R}^n$ be the current guess for the unknowns and $r(p) = \hat{y}(p) - y \in \mathbb{R}^m$ be the current **Residual** vector. Expanding $r(p + \Delta p)$ to first order around $p$ gives:

$$r(p + \Delta p) \approx r(p) + J(p)\,\Delta p$$

Here $J(p) \in \mathbb{R}^{m \times n}$ is the **Jacobian** (sensitivity matrix), whose entry in row $i$, column $j$ is the partial derivative:

$$J_{ij}(p) = \frac{\partial r_i}{\partial p_j}(p)$$

How fast **Residual** $i$ changes when unknown $j$ increases by a tiny nudge.

Dividing every row by its **Tolerance** $t_i$ ($J_w = T^{-1} J$, $r_w = T^{-1} r$) turns minimizing the linearized weighted squared error into a standard flat least-squares subproblem for the step $\Delta p$:

$$\min_{\Delta p} \left\| r_w + J_w\,\Delta p \right\|_2^2 \quad \Longleftrightarrow \quad J_w\,\Delta p \approx -r_w$$

Solving that linear subproblem via Householder QR (from [Article 3](./math-solving-linear.html)) and updating $p \leftarrow p + \Delta p$ is the classic **Gauss-Newton** method.
:::

## Building the sensitivity table by nudging {#central-differences}

When you pass a custom formula to [`adjust`](./api.html#adjust) or [`fitNonlinear`](./api.html#fitNonlinear) without supplying exact slope formulas (such as the optional `jacobian` callback in [`fitNonlinear`](./api.html#fitNonlinear)), how does the solver build that sensitivity table (called the **Jacobian** in textbooks)?

It **nudges each unknown slightly up and slightly down** by a tiny step `h`, checks how far the formula's output `f(guess)` moves, and divides by the total nudge (`2h`):

```text
local slope ≈ ( f(guess + h) − f(guess − h) ) / (2 × h)
```

In textbooks, nudging equally in both directions is called **central finite differences**. It is much more accurate than nudging in only one direction because the curve's bend cancels out on opposite sides.

Try it by hand on our 3–4–5 right triangle (`c = √(a² + b²)` at `a = 3, b = 4`) using a tiny step `h = 0.001`:

- **Nudge `a` up and down:**
  - `√(3.001² + 4²) = 5.00060006...`
  - `√(2.999² + 4²) = 4.99940006...`
  - Difference ÷ `0.002` = **`0.6000`** (matching the exact calculus slope `a / c = 3 / 5 = 0.6`)
- **Nudge `b` up and down:**
  - `√(3² + 4.001²) = 5.00080004...`
  - `√(3² + 3.999²) = 4.99920004...`
  - Difference ÷ `0.002` = **`0.8000`** (matching the exact calculus slope `b / c = 4 / 5 = 0.8`)

So right around `(a = 3, b = 4)`, our sensitivity row for the diagonal is `[ 0.6, 0.8 ]`. For a **tiny** nudge near `(3, 4)`, each extra millimetre on `a` stretches the diagonal by about `0.6 mm`, and each extra millimetre on `b` stretches it by about `0.8 mm`. (A huge `+1 m` jump earlier grew the diagonal by `+0.657 m` because the curve bent upward over that full metre — which is why we only trust the straight ruler over small steps!)

::: details Exact calculus slopes and how the solver picks step size `h`
For the diagonal $c = \sqrt{a^2 + b^2}$, calculus gives exact partial derivatives $\frac{\partial c}{\partial a} = \frac{a}{\sqrt{a^2 + b^2}} = \frac{a}{c}$ and $\frac{\partial c}{\partial b} = \frac{b}{c}$. At $(3, 4, 5)$, those evaluate to $3/5 = 0.6$ and $4/5 = 0.8$.

When no analytic `jacobian` function is provided, central finite differences face a trade-off:
- If $h$ is too large, truncation error $O(h^2)$ from the curve's bend grows.
- If $h$ is too tiny, 64-bit floating-point cancellation noise in $f(p + h) - f(p - h)$ dominates.

The optimal balance is the cube root of machine epsilon ($\varepsilon_{\text{mach}}^{1/3} \approx 6.06 \times 10^{-6}$), scaled to the magnitude of each parameter $p_j$:

$$h_j = \varepsilon_{\text{mach}}^{1/3} \cdot \max(1, |p_j|)$$

*Internal implementation (`src/core/solver.ts`, not part of the public API):* `finiteDifferenceJacobian` perturbs `residualFn(predict(p ± h))` rather than raw predictions, so custom residual rules like **Bearing** wrap-around across North (`359.9°` vs `0.1°`) stay exact. At `a = 3`, `h ≈ 1.817e-5`, giving verified Node 22 slopes `0.600000000004354` (exact `0.6`) and `0.8000000000139539` (exact `0.8`).
:::

## Putting it into a loop {#repeat-loop}

Now you have the full recipe for solving any curved problem:

1. Start from a reasonable initial guess for the unknowns.
2. Calculate the current **Residuals** (how far off every **Measurement** sits right now).
3. Build the local sensitivity table — either from exact slope formulas (when supplied via `jacobian` in [`fitNonlinear`](./api.html#fitNonlinear)) or by nudging each unknown up and down.
4. Pretend the model is flat inside that tiny window and ask Householder QR for a coordinated nudge toward the bottom of the local bowl.
5. Apply the nudge and repeat until the corrections become tiny.

One question remains: **what if the flat-patch step jumps too far and lands higher up the curved hill?** That is where damping steps in — next up in [5. Taking Safe Steps: Damping & Convergence](./math-iterations.html).
