---
title: "3. Solving Flat Problems: Normals & QR — Least Squares Plus"
description: How flat (linear) least-squares problems form a smooth bowl, what the normal equations mean on a tiny 2-unknown example, and why least-squares-plus uses Householder QR.
---

# 3. Solving Flat Problems: Normals & QR

When a model is "flat" (changing an unknown pushes the prediction by a constant multiplier — like a straight line `y = m·x + b`), the sum of squared **Residuals** forms a smooth bowl.

That bowl has one great feature: **it has exactly one lowest point**, and at that lowest point, the slope in every direction is zero.

**Builds on:** [2. Do You Really Need Matrices?](./math-matrices.html).

## Turning a 3-row table into 2 equations {#normals}

Suppose you have three **Measurements** and only two unknowns (`m` and `b`):

| `x` | Measured `y` |
| --- | --- |
| `1` | `2` |
| `2` | `3` |
| `3` | `5` |

No straight line hits all three points perfectly (`1→2`, `2→3`, `3→5` bends slightly upward). Because we have more rows (3) than unknowns (2), we cannot just solve it like a high-school 2-equation puzzle.

The classic textbook shortcut is called the **normal equations** (often nicknamed *the normals*). It condenses any tall table down into one small square table — one equation per unknown — asking *"where does the slope of the bowl equal zero?"*

For our three points, the condensed 2×2 puzzle is:

- Equation 1: `14·m + 6·b = 23`
- Equation 2: `6·m + 3·b = 10`

Divide Equation 2 by 3 to get `2·m + b = 10/3`, so `b = 10/3 - 2·m`. Substitute into Equation 1:

- `14·m + 6·(10/3 - 2·m) = 23`
- `14·m + 20 - 12·m = 23`
- `2·m = 3` → **`m = 1.5`**
- `b = 10/3 - 3` → **`b = 0.3333...`** (exact fraction `1/3`)

Let's verify that against `least-squares-plus` in Node 22:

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

Exact match! The predicted line passes at `1.833, 3.333, 4.833`, leaving tiny balanced **Residuals** of `-0.167, +0.333, -0.167`.

::: details Where the numbers 14, 6, 3, 23, and 10 came from
In matrix shorthand, the normal equations are $J^T J \Delta p = -J^T r$ (or $J^T J p = J^T y$ when solving from zero). For our grid $J = \begin{bmatrix} 1 & 1 \\ 2 & 1 \\ 3 & 1 \end{bmatrix}$ and $y = \begin{bmatrix} 2 \\ 3 \\ 5 \end{bmatrix}$:

- $J^T J$: multiply columns together and add:
  - col 1 · col 1: $1^2 + 2^2 + 3^2 = 14$
  - col 1 · col 2: $1\cdot 1 + 2\cdot 1 + 3\cdot 1 = 6$
  - col 2 · col 2: $1^2 + 1^2 + 1^2 = 3$
- $J^T y$: multiply each column by $y$ and add:
  - col 1 · $y$: $1\cdot 2 + 2\cdot 3 + 3\cdot 5 = 23$
  - col 2 · $y$: $1\cdot 2 + 1\cdot 3 + 1\cdot 5 = 10$
:::

## Back-substitution: solving a triangle from the bottom up {#back-substitution}

Notice how easy a 2×2 puzzle becomes once one row only mentions *one* unknown. That shape is called an **upper triangle**:

```text
[ a   b ] [ x ] = [ c ]
[ 0   d ] [ y ] = [ e ]
```

You solve it from the bottom row upward (**back-substitution**):

1. Bottom row gives `y = e / d` immediately.
2. Plug `y` into the top row to get `x = (c - b · y) / a`.

Whether you have 2 unknowns or 200, once a grid is triangular, solving it takes one simple reverse loop.

## Why `least-squares-plus` uses Householder QR instead of normals {#householder-qr}

Forming the normal equations ($J^T J$) is fast and tidy, but it has one sneaky trap: **it squares the numbers in your grid**.

Suppose one **Measurement** is locked tight (`tolerance: 0`, modeled with a tiny effective tolerance like `1e-6` relative to the smallest free tolerance) while another has a loose tolerance of `1.0`. Their grid weights differ by a factor of `1,000,000` ($10^6$).

- If you square the grid to form $J^T J$, that ratio explodes to **`1,000,000,000,000` ($10^{12}$)**!
- Standard 64-bit JavaScript numbers only hold about 15–17 decimal digits of precision. Squaring wipes out almost all of your safety margin.

In textbooks, that sensitivity ratio is called the **condition number**. Squaring the matrix squares the condition number.

That is why `src/core/linalg.ts` in `least-squares-plus` uses **Householder QR decomposition** (`solveLeastSquaresQR`):

- Instead of multiplying $J$ by $J^T$, it applies a sequence of clean geometric reflections (think of holding up mirrors in space) to rotate the weighted grid straight into an upper triangle $R$.
- Reflections preserve lengths and angles, so they **never square the condition number**.
- Then `src/core/linalg.ts` solves the upper triangle with **back-substitution** — straight from the bottom row up.

In `src/core/solver.ts`, each solver step stacks the weighted Jacobian rows on top of a small damping diagonal (`[J_w; √λ D] Δp = [-r_w; 0]`) and hands that `number[][]` grid straight to `solveLeastSquaresQR`.

::: details What if someone still wants Cholesky?
`src/core/linalg.ts` also exports an internal `solveCholesky` helper for symmetric positive-definite systems ($A = L L^T$), and `multiplyTransposeByMatrix` / `multiplyTransposeByVector` for forming $A^T W A$ and $A^T W v$. The main solver defaults to **Householder QR** specifically so locked constraints (`tolerance: 0`) and mixed-scale surveying **Networks** stay rock-solid.
:::

## How this connects to the rest of the library {#summary}

- [1. Why Squaring Works: The Bell Curve](./math-bell-curve.html) showed *why* minimizing $\sum (r / \text{tol})^2$ finds the most likely answer.
- [2. Do You Really Need Matrices?](./math-matrices.html) showed why a 2D `number[][]` grid stops coupled unknowns from zig-zagging.
- This page showed how a flat problem turns into a clean upper triangle and gets solved from the bottom up with **Householder QR**.

Look back at [2. Core Concepts](./learn-core.html) or try the [Online Calculators](./start-web.html) to see how fast that triangle solves real surveying **Traverses** and curve fits.

Next up: [4. Straightening Curves: Taylor & Sensitivities](./math-linearization.html) shows how the solver handles curved problems like **Bearings**, distances, and right triangles.
