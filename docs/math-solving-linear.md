---
title: "3. Solving Flat Problems: Normals & QR — Least Squares Plus"
description: How flat (linear) least-squares problems form a smooth bowl, how a 3-row table condenses into 2 equations, and why least-squares-plus uses Householder QR instead of squaring weights.
---

# 3. Solving Flat Problems: Normals & QR

In [Article 2](./math-matrices.html), we built a 3-row table for a straight line `y = s × x + b` (where `s` is the slope and `b` is the intercept).

A straight line is a **"flat" (linear)** model: adding `+1` to `s` always pushes the prediction by the exact same multiplier (`x`), no matter what `s` currently is. For any flat model, the total squared error forms one smooth, round bowl.

That bowl has one great property: **it has exactly one lowest point**, and at that lowest point, the slope in every direction is zero.

**Builds on:** [2. Do You Really Need Matrices?](./math-matrices.html).

## Turning a 3-row table into 2 equations {#normals}

Take the same three tiny points from the end of Article 2 so every sum is easy to check in your head:

| `x` | Measured `y` |
| --- | --- |
| `1` | `2` |
| `2` | `3` |
| `3` | `5` |

No straight line hits all three points cleanly (`1→2`, `2→3`, `3→5` bends slightly upward). Because we have **3** rows and only **2** unknowns (`s` and `b`), we cannot solve it like a standard 2-equation high-school puzzle.

The classic textbook shortcut is called the **normal equations** (often nicknamed *the normals*). It condenses any tall table down into one small square puzzle — one equation per unknown — asking *"where does the slope of the error bowl equal zero?"*

Just like the running totals in Article 2, multiply each column of our 3-row table (`[1, 2, 3]` and `[1, 1, 1]`) against itself, against the other column, and against `y = [2, 3, 5]`:

- `x` times `x`: `1² + 2² + 3² =` **`14`**
- `x` times `1`: `1 + 2 + 3 =` **`6`**
- `1` times `1`: `1 + 1 + 1 =` **`3`**
- `x` times `y`: `1×2 + 2×3 + 3×5 =` **`23`**
- `1` times `y`: `1×2 + 1×3 + 1×5 =` **`10`**

Those five tiny sums give our condensed 2-equation puzzle:

- **Equation 1:** `14·s + 6·b = 23`
- **Equation 2:** `6·s + 3·b = 10`

::: details Why those exact five sums find the bottom of the bowl (normal equations)
For a flat model $\hat{y}(p) = J p$ with $m$ **Measurements** and $n$ unknowns ($p \in \mathbb{R}^n$), the unweighted squared error is:

$$E(p) = \|J p - y\|_2^2 = (J p - y)^T (J p - y)$$

Here $J^T$ (*J-transpose*) flips the $m \times n$ table sideways into an $n \times m$ table so columns become rows. Setting the gradient with respect to $p$ to zero ($\nabla_p E(p) = 2 J^T (J p - y) = 0$) produces the **normal equations**:

$$J^T J\, p = J^T y$$

With $J = \begin{bmatrix} 1 & 1 \\ 2 & 1 \\ 3 & 1 \end{bmatrix}$ and $y = \begin{bmatrix} 2 \\ 3 \\ 5 \end{bmatrix}$:

$$J^T J = \begin{bmatrix} 1^2 + 2^2 + 3^2 & 1 + 2 + 3 \\ 1 + 2 + 3 & 1 + 1 + 1 \end{bmatrix} = \begin{bmatrix} 14 & 6 \\ 6 & 3 \end{bmatrix}, \qquad J^T y = \begin{bmatrix} 1\cdot 2 + 2\cdot 3 + 3\cdot 5 \\ 2 + 3 + 5 \end{bmatrix} = \begin{bmatrix} 23 \\ 10 \end{bmatrix}$$

When **Measurements** carry different **Tolerances** $t_i$, we divide each row $i$ by $t_i$ first ($J_w = T^{-1} J$, $y_w = T^{-1} y$ with $T = \operatorname{diag}(t_1, \dots, t_m)$ and weight matrix $W = T^{-2}$), giving the weighted normal equations:

$$J^T W J\, p = J^T W y \quad \Longleftrightarrow \quad J_w^T J_w\, p = J_w^T y_w$$
:::

## Back-substitution: solving a triangle from the bottom up {#back-substitution}

Notice how effortless a system of equations becomes when we clear the first unknown out of the bottom row so the coefficients form an **upper triangle**.

Watch our two equations turn into a triangle in one arithmetic step. Multiply Equation 1 by `3` (`42·s + 18·b = 69`) and Equation 2 by `7` (`42·s + 21·b = 70`), then subtract top from bottom to eliminate `s`:

```text
14·s + 6·b = 23
 0·s + 3·b =  1
```

Look at the zero in the bottom-left corner — the remaining numbers form a neat triangle pointing up and to the right. Now solve from the **bottom row upward** (called **back-substitution**):

1. Bottom row gives `3·b = 1` → **`b = 1/3`** (`0.3333...`) immediately.
2. Plug `b = 1/3` into the top row: `14·s + 6·(1/3) = 23` → `14·s + 2 = 23` → `14·s = 21` → **`s = 1.5`**.

Whether you have 2 unknowns or 200, once a table is triangular with zeros below the diagonal, solving it takes one fast reverse pass from the bottom row to the top.

Check that exact answer against [`fitLinear`](./api.html#fitlinear) in Node 22:

```js
import { fitLinear } from 'least-squares-plus';

const fit = fitLinear({ x: [1, 2, 3], y: [2, 3, 5] });
console.log({
  slope: fit.slope,
  intercept: fit.intercept,
  residuals: fit.residuals,
  cost: fit.cost,
});
// {
//   slope: 1.5,
//   intercept: 0.3333333333333335,
//   residuals: [ -0.16666666666666652, 0.3333333333333335, -0.16666666666666607 ],
//   cost: 0.16666666666666652
// }
```

Exact match! The fitted line predicts `1.833, 3.333, 4.833`, leaving tiny balanced **Residuals** of `-0.167, +0.333, -0.167`.

## Why `least-squares-plus` uses Householder QR instead of normals {#householder-qr}

Forming the normal equations is fast and tidy, yet it hides one nasty trap: **multiplying the table's numbers by themselves squares the gap between your biggest and smallest weights**.

Suppose one **Measurement** is locked tight (`tolerance: 0`, which the solver represents with a tiny effective tolerance like `0.000001` relative to the smallest free tolerance) while another has a loose tolerance of `1.0`. Their table weights differ by a factor of **`1,000,000`** (`10⁶`).

- If you form the normal equations (multiplying weighted rows by themselves), that ratio squares to **`1,000,000,000,000`** (`10¹²`).
- Standard 64-bit computer numbers only hold about **15–17 decimal digits** of precision. Squaring the ratio erases almost all of your spare decimal digits, leaving noisy or inaccurate answers.

In textbooks, that sensitivity ratio is called the **condition number**. Squaring the table squares the condition number.

That is why `least-squares-plus` uses a method called **Householder QR** (named after mathematician Alston Householder, who popularized it):

- Instead of multiplying weighted rows by themselves to form the normal equations, Householder QR folds the table step by step — clearing one column below the diagonal to zeros at a time — **directly** into an upper triangle.
- Each folding step preserves the true lengths of the error numbers, so big and small weights keep their original `1,000,000` ratio instead of squaring to `1,000,000,000,000`.
- Once the upper triangle is ready, the solver runs **back-substitution** straight from the bottom row up to read off every unknown.

<figure class="docs-figure-wrap">
  <DocsVisual name="qr-precision-digits" />
  <figcaption>

**Precision budget:** With a `10⁶` weight gap, **Householder QR** uses 6 of a standard computer's ~16 decimal digits and leaves 10 spare digits. Squaring the table in **Normal Equations** uses 12 digits and leaves only 4 spare digits.

  </figcaption>
</figure>

::: details The formal algebra (Householder QR decomposition and Cholesky)
Given a weighted matrix $J_w \in \mathbb{R}^{m \times n}$ ($m \ge n$) and weighted right-hand side $b_w \in \mathbb{R}^m$ (for example $b_w = y_w$ when solving directly, or $b_w = -r_w$ when solving for a step $\Delta p$), **Householder QR decomposition** factors $J_w$ as:

$$J_w = Q \begin{bmatrix} R \\ 0 \end{bmatrix}$$

- **$Q \in \mathbb{R}^{m \times m}$** is an **orthogonal** matrix ($Q^T Q = I$), built as a product of Householder reflections $H_k = I - 2 v_k v_k^T / \|v_k\|_2^2$ that zero out sub-diagonal entries one column at a time. (Note: each $H_k$ is a geometric *reflection*, not a rotation, with $\det(H_k) = -1$.)
- **$R \in \mathbb{R}^{n \times n}$** is an **upper-triangular** matrix (the letter *R* stands for *right-triangular*).

Because orthogonal transformations preserve Euclidean lengths ($\|Q^T v\|_2 = \|v\|_2$), minimizing $\|J_w p - b_w\|_2^2$ is identical to minimizing:

$$\left\|Q^T (J_w p - b_w)\right\|_2^2 = \left\|\begin{bmatrix} R \\ 0 \end{bmatrix} p - \begin{bmatrix} c_1 \\ c_2 \end{bmatrix}\right\|_2^2 = \|R p - c_1\|_2^2 + \|c_2\|_2^2$$

where $Q^T b_w = \begin{bmatrix} c_1 \\ c_2 \end{bmatrix}$ ($c_1 \in \mathbb{R}^n$, $c_2 \in \mathbb{R}^{m-n}$). Since $p$ cannot affect $c_2$, the exact least-squares minimum satisfies the triangular system:

$$R p = c_1$$

which solves in $O(n^2)$ operations by back-substitution, while the remaining norm $\|c_2\|_2^2$ equals the minimum sum of squared weighted residuals. Crucially, the condition number stays $\kappa(R) = \kappa(J_w)$ instead of $\kappa(J_w^T J_w) = \kappa(J_w)^2$.

*Internal implementation (`src/core/linalg.ts`, not part of the public API):* The main solver always calls `solveLeastSquaresQR` (Householder QR) so locked constraints (`tolerance: 0`) and mixed-scale surveying **Networks** stay numerically stable. The same internal module also contains a `solveCholesky` helper (solving symmetric positive-definite systems $M = L L^T$ for $M = J^T W J$) for tests and internal utilities.
:::

## How this connects to the rest of the library {#summary}

- [1. Why Squaring Works: The Bell Curve](./math-bell-curve.html) showed *why* minimizing the sum of `(Residual / Tolerance)²` finds the most likely answer.
- [2. Do You Really Need Matrices?](./math-matrices.html) showed why a 2D spreadsheet table stops coupled unknowns from zig-zagging.
- This page showed how a flat problem folds straight into an upper triangle and solves from the bottom up with **Householder QR** — without squaring away decimal precision.

Look back at [2. Core Concepts](./learn-core.html) or try the [Online Calculators](./start-web.html) to see how fast this triangle solver handles real surveying **Traverses** and curve fits.

Next up: [4. Straightening Curves: Taylor & Sensitivities](./math-linearization.html) shows how the solver handles curved problems like **Bearings**, distances, and right triangles.
