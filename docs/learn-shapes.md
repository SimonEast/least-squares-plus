---
title: "6. Triangles, Polygons & Rigid Best-Fit — Least Squares Plus"
description: Adjust right triangles and align measured polygons or fencelines with rigid best-fit without stretching edges.
---

# 6. Triangles, Polygons & Rigid Best-Fit

Tape a right-angle corner or compare a surveyed fenceline against a title plan. Keep the true shape solid while finding the best fit and spotting any bumped peg (survey stake knocked out of place).

**Builds on:** [Measurement](./learn-core.html#measurement), [Tolerance](./learn-core.html#tolerance), [Residual](./learn-core.html#residual), and [L2 vs L1 vs Huber](./learn-loss.html#l2).

## Cleaning up a right triangle {#right-triangles}

Builders and surveyors check square corners with a 3–4–5 triangle. When you measure all three sides, they almost never satisfy `a² + b² = c²` to the millimetre.

Use [`adjustRightTriangle`](./api.html#adjustRightTriangle) to make all three sides agree. Set `tolerance: 0` on any side you know is exact and want to lock:

```js
import { adjustRightTriangle } from 'least-squares-plus';

const tri = adjustRightTriangle({
  a: { value: 3.0, tolerance: 0.1 },
  b: { value: 4.1, tolerance: 0.1 },
  c: { value: 5.0, tolerance: 0 }, // locked hypotenuse
});

console.log({
  values: tri.values,       // { a: 2.9525, b: 4.0352, c: 5 }
  residuals: tri.residuals, // { a: -0.0475, b: -0.0648, c: 0 }
});
```

The hypotenuse stays locked at `5.000`, while legs `a` and `b` share the tiny shortfall cleanly. Compare the three loss modes on the same triangle:

| Loss mode | `a` | `b` | `c` (locked) |
| --- | --- | --- | --- |
| **L2** (`'l2'`, default) | 2.9525 | 4.0352 | 5.0000 |
| **L1** (`'l1'`) | 2.9579 | 4.0312 | 5.0000 |
| **Huber** (`k: 1.345`) | 2.9525 | 4.0352 | 5.0000 |

Because both side Residuals are smaller than the Huber cutoff (`1.345 × 0.1 = 0.1345`), Huber produces the exact same smooth answer as L2 here.

::: details Why is a straight-sided triangle called a “curved” problem?
Even though the sides of a triangle are straight lines, the rule that connects them squares each length: `a² + b² = c²`. Just like `y = x²` draws a curved parabola instead of a straight line, squaring curves the relationship between the sides. That is why the solver takes a few small steps instead of jumping to the answer in one formula (see [2. Core Concepts](./learn-core.html#non-linear)).
:::

## Rigid best-fit of a polygon or fenceline {#rigid-fit}

Imagine you measured four fence corners in the field and want to lay them on top of a title plan. You need a **rigid fit**: imagine tracing the fence onto a rigid piece of cardboard, then **sliding** and **rotating** it into place.

A rigid fit **never stretches a side** and **never warps a corner angle**. Use [`fitPolygon`](./api.html#fitPolygon) to solve for the best shift (`shiftEast`, `shiftNorth`) and clockwise rotation (`rotationDeg`):

```js
import { fitPolygon } from 'least-squares-plus';

// Title plan: a 20 m x 10 m rectangle
const target = [
  { east: 0,  north: 0 },
  { east: 20, north: 0 },
  { east: 20, north: 10 },
  { east: 0,  north: 10 },
];

// Field measurements rotated 15 deg clockwise, shifted (+100, +50),
// with corner #3 (index 2) bumped 0.6 m east!
const rad = (15 * Math.PI) / 180;
const c = Math.cos(rad);
const s = Math.sin(rad);
const measured = target.map((p, i) => {
  const dx = p.east - 100;
  const dy = p.north - 50;
  const east = dx * c - dy * s;
  const north = dx * s + dy * c;
  if (i === 2) {
    return { east: east + 0.6 * c, north: north + 0.6 * s, tolerance: 0.05 };
  }
  return { east, north, tolerance: 0.05 };
});

const l2 = fitPolygon({ measured, target }, { loss: 'l2' });
const l1 = fitPolygon({ measured, target }, { loss: 'l1' });
const huber = fitPolygon({ measured, target }, { loss: { type: 'huber', k: 1.345 } });
```

## Spotting a bumped peg with L1 and Huber {#spotting-bumped-peg}

Look at what happens in Node 22 when one fence peg is bumped `0.600 m` out of place:

| Loss mode | `shiftEast` | `shiftNorth` | `rotationDeg` | Corner Residuals (m) |
| --- | --- | --- | --- | --- |
| True placement | 100.000 | 50.000 | 15.000° | `0, 0, 0.600, 0` |
| **L2** (`'l2'`) | 99.582 | 50.532 | 14.660° | `0.134, 0.134, 0.425, 0.189` |
| **L1** (`'l1'`) | 100.000 | 50.000 | 15.000° | `0, 0, 0.600, 0` |
| **Huber** (`k: 1.345`) | 99.934 | 50.084 | 14.946° | `0.022, 0.021, 0.571, 0.030` |

L2 smears the bumped peg across all four corners, making the good pegs look 13–19 cm off. **L1** locks the three good pegs straight onto the title plan and hands you the full `0.600 m` Residual right on the bad peg. **Huber** lands nearly as close while still smoothing small noise on clean corners.

<figure class="docs-figure-wrap">
  <DocsVisual name="rigid-fenceline" />
  <figcaption>

**Try it:** Toggle between **L2** and **L1** on a `20 m × 10 m` fenceline where peg **P3** is bumped `2.0 m` East (exaggerated for visual clarity). Notice how L2 tilts the whole solid rectangle away from the dashed title plan, while L1 locks P1, P2, and P4 straight onto the plan.

  </figcaption>
</figure>

::: details How does `rotationDeg` match surveying Bearings?
[`fitPolygon`](./api.html#fitPolygon) measures `rotationDeg` **clockwise from North**, kept between 180° left and 180° right (`(-180, 180]`). That matches the surveying Bearing convention introduced in [5. Surveying Adjustments](./learn-surveying.html#bearings-and-dms).

If you pass a point with `tolerance: 0`, that corner is held fixed while the rest of the shape rotates around it to line up with the remaining targets.
:::

::: tip Put it all together
Explore [Real-World Case Studies](./guide-cases.html) to see complete end-to-end adjustments, or open [Excel to Code](./guide-excel.html) to move spreadsheet data straight into a script.
:::
