---
title: "4. Straightening Curves: Taylor & Sensitivities — Least Squares Plus"
description: Why bearings, distances, and right triangles are curved problems, how zooming in makes a curve look flat (Taylor's expansion), and how central finite differences build the sensitivity table (Jacobian).
---

# 4. Straightening Curves: Taylor & Sensitivities

A straight line `y = m·x + b` bends nowhere, so [3. Solving Flat Problems](./math-solving-linear.html) solves it in one clean jump.

Real-world geometry is not flat. Surveying **Bearings** (`atan2`), horizontal distances (`hypot`), and right triangles (`a² + b² = c²`) all curve. To solve them, the solver uses a classic trick: **zoom in until a small patch of the curve looks flat, take one step, and repeat**.

**Builds on:** [3. Solving Flat Problems: Normals & QR](./math-solving-linear.html).

## Why curved problems cannot be solved in one shot {#why-curved}

Think of a right-angle triangle with sides `a = 3`, `b = 4`, and diagonal `c = √(a² + b²) = 5`.

- If you add `1` to side `a` (from `3` to `4`), the diagonal grows from `5.000` to `5.657` (a jump of **`+0.657`**).
- If you add `1` to side `a` again (from `4` to `5`), the diagonal grows from `5.657` to `6.403` (a jump of **`+0.746`**).

The effect of nudging `a` **depends on where you currently stand**. That is what makes a problem *nonlinear* (curved). Because the slopes shift as you move, no single flat triangle solve can jump straight to the exact bottom.

## Taylor's expansion: zooming in on a curved hill {#taylor-zoom}

Stand anywhere on a smooth curve — like a roller-coaster track — and zoom in closer and closer. The curve straightens out until, in a tiny window around your feet, a straight ruler matches it almost perfectly.

In textbooks, that straight-ruler approximation at your current position is called **Taylor's expansion** (first-order linear approximation). You do not need calculus to picture it:

> **New height ≈ current height + (local slope) × (small step)**

<figure class="docs-figure-wrap">
  <DocsVisual name="taylor-zoom" />
  <figcaption>

**Try it:** Drag the zoom slider from wide to close. As the window shrinks around the current guess, the dashed straight tangent line hugs the solid curve until the gap between them nearly vanishes.

  </figcaption>
</figure>

Once the solver replaces the curved formula with that tiny flat patch, it already knows how to step: use the Householder QR solver from [Article 3](./math-solving-linear.html) to slide to the bottom of the flat patch, then re-zoom at the new spot and repeat.

::: details The first-order Taylor formula
For a residual vector $r(p)$ around the current parameter guess $p$:

$$r(p + \Delta p) \approx r(p) + J(p)\,\Delta p$$

Here $J(p)$ is the **sensitivity table** (*Jacobian* matrix), where row $i$, column $j$ holds $\partial r_i / \partial p_j$: how fast **Residual** $i$ moves when unknown $j$ increases by a tiny nudge.
:::

## Building the sensitivity table by nudging {#central-differences}

Suppose you pass a custom formula to [`adjust`](./api.html#adjust) or [`fitNonlinear`](./api.html#fitNonlinear) without supplying derivative formulas. How does `src/core/solver.ts` build that sensitivity table (called the **Jacobian** in textbooks)?

It **nudges each unknown up and down by a tiny step `h`**, checks how far each **Residual** moves, and divides by the total nudge (`2h`):

```text
slope ≈ (f(p + h) - f(p - h)) / (2h)
```

In textbooks, nudging symmetrically both ways is called **central finite differences**. It is far more accurate than nudging in just one direction because the curve's bend cancels out on opposite sides.

Let's try it by hand on our 3–4–5 right triangle (`c = Math.hypot(a, b)` at `a = 3, b = 4`) using a tiny step `h = 0.001`:

- **Nudge `a` up and down:**
  - `Math.hypot(3.001, 4) = 5.00060006...`
  - `Math.hypot(2.999, 4) = 4.99940006...`
  - Difference ÷ `0.002` = **`0.6000`** (exact slope is `3 / 5 = 0.6`!)
- **Nudge `b` up and down:**
  - `Math.hypot(3, 4.001) = 5.00080004...`
  - `Math.hypot(3, 3.999) = 4.99920004...`
  - Difference ÷ `0.002` = **`0.8000`** (exact slope is `4 / 5 = 0.8`!)

So at `(a = 3, b = 4)`, our sensitivity row for the diagonal is simply `[ 0.6, 0.8 ]`. Every metre you add to `a` stretches the diagonal by `0.6 m`; every metre you add to `b` stretches it by `0.8 m`.

::: details What step size `h` does `src/core/solver.ts` choose?
If `h` is too big, the curve bends away from the straight line. If `h` is too tiny, 64-bit rounding noise overwhelms the subtraction `f(p + h) - f(p - h)`.

The sweet spot for central finite differences is the cube root of machine epsilon (`Math.cbrt(Number.EPSILON) ≈ 6.06e-6`), scaled by the size of each unknown:

```js
const step = Math.cbrt(Number.EPSILON) * Math.max(1, Math.abs(baseValue));
```

At `a = 3`, that gives `step = 0.00001816636335718002`, and `src/core/solver.ts` evaluates `residualFn(predict(p + h))` minus `residualFn(predict(p - h))` — so custom **Residual** rules like **Bearing** wrap-around across North (`359.9°` vs `0.1°`) stay completely accurate. Verified in Node 22:

- `fdA`: `0.600000000004354` (exact `3/5 = 0.6`)
- `fdB`: `0.8000000000139539` (exact `4/5 = 0.8`)
:::

## Putting it into a loop {#repeat-loop}

Now you have the full recipe for solving a curved problem:

1. Start from a reasonable guess `p`.
2. Measure how far off every **Measurement** is (`r(p)`).
3. Build the local sensitivity table `J(p)` using exact formulas (if provided) or central finite differences.
4. Pretend the problem is flat inside that tiny window and ask Householder QR for a step `Δp`.
5. Move to `p + Δp` and repeat until the corrections become tiny.

One question remains: **what if the flat-patch step jumps too far and lands higher up the curved hill?** That is where damping steps in — next up in [5. Taking Safe Steps: Damping & Convergence](./math-iterations.html).
