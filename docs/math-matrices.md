---
title: "2. Do You Really Need Matrices? — Least Squares Plus"
description: When four simple totals solve least squares without matrices, why stepping one unknown at a time zig-zags on linked unknowns, and why a matrix is just a 2D spreadsheet table.
---

# 2. Do You Really Need Matrices?

People often hear that least squares requires "matrix algebra" and wonder if you really need it.

The honest answer is: **sometimes no, usually yes — and a matrix is much simpler than it sounds.**

**Builds on:** [1. Why Squaring Works: The Bell Curve](./math-bell-curve.html).

## Case A: Four simple totals (no matrices at all) {#plain-loop}

If you only want to fit a straight line `y = slope × x + intercept`, you do **not** need matrices, repeating loops, or a solver library.

Take four tiny data points: `(1, 2)`, `(2, 3)`, `(3, 5)`, and `(4, 4)`. Build four running totals in a small table:

| `x` | `y` | `x × x` | `x × y` |
| --- | --- | --- | --- |
| `1` | `2` | `1` | `2` |
| `2` | `3` | `4` | `6` |
| `3` | `5` | `9` | `15` |
| `4` | `4` | `16` | `16` |
| **Sum = `10`** | **Sum = `14`** | **Sum = `30`** | **Sum = `39`** |

With `4` points (`count = 4`), two short formulas from high-school algebra give the exact best line on the first try (you will see where these two formulas come from in [Article 3](./math-solving-linear.html)):

- `slope = (4 × 39 − 10 × 14) / (4 × 30 − 10²) = (156 − 140) / (120 − 100) = 16 / 20 =` **`0.8`**
- `intercept = (14 − 0.8 × 10) / 4 = 6 / 4 =` **`1.5`**

Every step uses plain addition, subtraction, multiplication, and division.

::: details Run this in JavaScript and compare with `fitLinear`
Both the four-sum loop and [`fitLinear`](./api.html#fitlinear) return the exact same line (`slope: 0.8`, `intercept: 1.5`). Verified in Node 22:

```js
import { fitLinear } from 'least-squares-plus';

const xs = [1, 2, 3, 4];
const ys = [2, 3, 5, 4];

let sumX = 0;
let sumY = 0;
let sumXX = 0;
let sumXY = 0;

for (let i = 0; i < xs.length; i += 1) {
  sumX += xs[i];
  sumY += ys[i];
  sumXX += xs[i] * xs[i];
  sumXY += xs[i] * ys[i];
}

const count = xs.length;
const slope = (count * sumXY - sumX * sumY) / (count * sumXX - sumX * sumX);
const intercept = (sumY - slope * sumX) / count;

console.log({ count, sumX, sumY, sumXX, sumXY, slope, intercept });
// { count: 4, sumX: 10, sumY: 14, sumXX: 30, sumXY: 39, slope: 0.8, intercept: 1.5 }

const fit = fitLinear({ x: xs, y: ys });
console.log({ slope: fit.slope, intercept: fit.intercept, cost: fit.cost });
// { slope: 0.8, intercept: 1.5, cost: 1.7999999999999994 }
```

*(Note: `1.7999999999999994` is simply `1.8` with normal 64-bit computer rounding in the last decimal digit.)*
:::

## Case B: Nudging unknowns one step at a time (and why it zig-zags) {#one-d-nudging}

What if your problem has many unknowns — like a surveying **Traverse** (a chain of connected survey lines) with 20 **Stations** (corner points)? You can no longer solve everything with one short straight-line formula.

Picture the total squared error as a **landscape of hills and valleys**:

- Your sideways and forward positions on the map represent your current guesses for the unknowns (say, **Unknown A** and **Unknown B**).
- The **height of the ground** is the total squared error (`cost`).
- Finding the best answer means walking down to the lowest point on the valley floor.

You *can* still avoid matrices by nudging your unknowns slightly downhill one small step at a time. Textbooks call this **coordinate descent** (nudging one unknown at a time) or **gradient descent** (stepping straight down the steepest local slope).

That works fine when the unknowns do not affect each other. It struggles badly when unknowns are **coupled** (changing one forces you to change another to keep errors small).

Imagine walking down a long, steep, tilted canyon:

- If you nudge **Unknown A** alone — or even step straight down the steepest canyon wall — you slam straight into the opposite wall.
- The next step slams you back across toward the first wall.
- So simple downhill nudging bounces back and forth in tiny zig-zags, taking hundreds of steps just to crawl slowly down the valley floor.

In a surveying **Network** (connected survey lines forming loops or cross-ties), moving **Station** B changes both **Leg** A→B (the line from A to B) and **Leg** B→C at the same time. That coupling creates exactly that kind of narrow, tilted canyon.

<figure class="docs-figure-wrap">
  <DocsVisual name="zigzag-vs-matrix" />
  <figcaption>

**Try it:** Drag the **Step** slider in **1D nudging** mode to watch the red path bounce back and forth across the canyon walls. Then click **2D grid jump** to see a matrix-based step walk straight to the bottom in one coordinated move.

  </figcaption>
</figure>

## Case C: What a matrix actually is {#what-is-a-matrix}

In practice, a **matrix** is nothing mysterious. It is just a **2D spreadsheet table** of rows and columns:

- Each **row** belongs to one **Measurement**.
- Each **column** belongs to one **unknown** you want to solve for.
- Each **cell** records how much a `+1` increase in that unknown moves the **predicted value** for that **Measurement**.

Here is a real matrix for three points `(1, 2)`, `(2, 3)`, `(3, 5)` when fitting a straight line `y = slope × x + intercept`:

| Row (Measurement) | Formula at this `x` | Column 1 (`slope`) | Column 2 (`intercept`) |
| --- | --- | --- | --- |
| Point 1 at `x = 1` | `1 × slope + 1 × intercept` | **`1`** | **`1`** |
| Point 2 at `x = 2` | `2 × slope + 1 × intercept` | **`2`** | **`1`** |
| Point 3 at `x = 3` | `3 × slope + 1 × intercept` | **`3`** | **`1`** |

Check Row 2 (`x = 2`):

- Increasing `slope` by `+1` raises the predicted `y` by **`+2`**.
- Increasing `intercept` by `+1` raises the predicted `y` by **`+1`**.

So Row 2 of the matrix is simply `[ 2, 1 ]`.

Putting every row and column into one 2D table lets the solver see **every coupling at once**. Instead of guessing one knob at a time and zig-zagging across the canyon, it computes one coordinated move that updates every unknown together straight toward the valley floor.

::: details The formal matrix notation (design matrix and Jacobian)
For $m$ **Measurements** and $n$ unknowns gathered in a parameter vector $p \in \mathbb{R}^n$, a linear model predicts every reading as a matrix–vector product:

$$\hat{y}(p) = J p$$

Here $J \in \mathbb{R}^{m \times n}$ is called the **design matrix** (and for general models, the **Jacobian** — you will meet curved models in [Article 4](./math-linearization.html)). For our 3-point straight line with $p = \begin{bmatrix} s \\ b \end{bmatrix}$ (`slope` and `intercept`):

$$J = \begin{bmatrix} 1 & 1 \\ 2 & 1 \\ 3 & 1 \end{bmatrix}, \qquad y = \begin{bmatrix} 2 \\ 3 \\ 5 \end{bmatrix}, \qquad r(p) = \hat{y}(p) - y = Jp - y$$

Notice why Case A's four running totals worked: for $n = 2$ unknowns (`slope` and `intercept`), solving the 2×2 normal equations $J^T J p = J^T y$ algebraically simplifies directly to the closed-form formulas in Case A.

*Internal implementation note (`src/core/linalg.ts`, not part of the public API):* `least-squares-plus` stores every matrix as a plain JavaScript 2D array (`number[][]`, indexed as `matrix[row][col]`) with zero external dependencies, keeping the solver readable and identical across Node.js and browsers.
:::

::: tip Ready to see how the grid gets solved?
Next up: [3. Solving Flat Problems: Normals & QR](./math-solving-linear.html) — how we take this exact 3-row table, turn it into a neat triangle of equations, and solve it from the bottom up.
:::
