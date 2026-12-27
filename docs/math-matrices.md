---
title: "2. Do You Really Need Matrices? — Least Squares Plus"
description: When a plain loop solves least squares without matrices, why 1D array nudging zig-zags on coupled unknowns, and why a matrix is just a 2D spreadsheet grid.
---

# 2. Do You Really Need Matrices?

People often hear that least squares requires "matrix algebra" and wonder if you really need it.

The honest answer is: **sometimes no, usually yes — and a matrix is much simpler than it sounds.**

**Builds on:** [1. Why Squaring Works: The Bell Curve](./math-bell-curve.html).

## Case A: A plain `for` loop (no matrices at all) {#plain-loop}

If you only want to fit a straight line `y = slope * x + intercept`, you do **not** need matrices, loops that repeat until settling, or a solver library.

Four running totals in one simple `for` loop give you the exact best line on the first try:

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

const n = xs.length;
const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
const intercept = (sumY - slope * sumX) / n;

console.log({ n, sumX, sumY, sumXX, sumXY, slope, intercept });
// { n: 4, sumX: 10, sumY: 14, sumXX: 30, sumXY: 39, slope: 0.8, intercept: 1.5 }

const fit = fitLinear({ x: xs, y: ys });
console.log({ slope: fit.slope, intercept: fit.intercept, cost: fit.cost });
// { slope: 0.8, intercept: 1.5, cost: 1.7999999999999994 }
```

You can check those totals in your head:

- `sumX = 1 + 2 + 3 + 4 = 10`
- `sumY = 2 + 3 + 5 + 4 = 14`
- `sumXX = 1 + 4 + 9 + 16 = 30`
- `sumXY = 2 + 6 + 15 + 16 = 39`

Both the 10-line loop and [`fitLinear`](./api.html#fitLinear) return the exact same answer: `slope = 0.8` and `intercept = 1.5`.

## Case B: 1D array nudging (and why it zig-zags) {#one-d-nudging}

What if your problem is bigger than a straight line — like a surveying **Traverse** with 20 **Stations**?

You *can* still avoid matrices by keeping one flat 1D array of unknowns and nudging them slightly downhill one step at a time. Textbooks call this **gradient descent** (nudging in the steepest downhill direction) or **coordinate descent** (nudging one number at a time).

It works great when the unknowns are independent. It struggles badly when unknowns are **coupled** (changing one forces you to change another).

Imagine walking down a long, steep, narrow canyon:

- Moving **purely East** slams you into the opposite canyon wall.
- Moving **purely North** slams you back into the first wall.
- So a 1D nudging loop bounces back and forth in tiny zig-zags, taking hundreds or thousands of steps just to inch down the floor.

In a surveying **Network**, moving **Station** B affects both **Leg** A→B and **Leg** B→C at the same time. That coupling creates exactly that kind of tilted valley.

<figure class="docs-figure-wrap">
  <DocsVisual name="zigzag-vs-matrix" />
  <figcaption>

**Try it:** Drag the **Step** slider in **1D nudging** mode to watch the red path bounce back and forth across the canyon walls. Then click **2D grid jump** to see a matrix-based step walk straight to the bottom in one coordinated move.

  </figcaption>
</figure>

## Case C: What a matrix actually is {#what-is-a-matrix}

In code, a matrix is nothing magical. It is just a **2D array** — a spreadsheet grid of rows and columns:

- Each **row** is one **Measurement**.
- Each **column** is one **unknown** you want to solve for.
- Each **cell** stores how strongly changing that unknown nudges that **Measurement**.

In `least-squares-plus`, `src/core/linalg.ts` literally represents every matrix as a plain JavaScript `number[][]` array (`matrix[row][col]`) — no typed-array gymnastics, no hidden binary blobs, and zero external dependencies.

Using that 2D grid lets the solver look at **every coupling at once**. Instead of guessing one knob at a time and zig-zagging, it solves for a coordinated nudge that moves every unknown together straight down the center of the valley.

::: details Quick sanity check: reading a 3×2 grid
For the three points `(1, 2)`, `(2, 3)`, `(3, 5)` fitting a line `y = m·x + b`, the 2D grid has 3 rows (one per point) and 2 columns (one for `m`, one for `b`):

```js
const grid = [
  [1, 1], // at x = 1, changing m moves y by 1, changing b moves y by 1
  [2, 1], // at x = 2, changing m moves y by 2, changing b moves y by 1
  [3, 1], // at x = 3, changing m moves y by 3, changing b moves y by 1
];
```

Even with plain JavaScript arrays, that simple table captures every relationship in the problem.
:::

::: tip Ready to see how the grid gets solved?
Next up: [3. Solving Flat Problems: Normals & QR](./math-solving-linear.html) — how we turn that 2D grid into a neat triangle and solve it from the bottom up.
:::
