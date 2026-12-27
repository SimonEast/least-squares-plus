---
title: "5. Surveying Adjustments: Bearings, Traverses & Networks — Least Squares Plus"
description: Adjust surveying bearings, D.MMSS angles, closed traverses, and multi-loop networks with balanced tolerances.
---

# 5. Surveying Adjustments: Bearings, Traverses & Networks

Walk around a block measuring every angle and distance, and you rarely land back on the exact peg where you started. Here is how to close the gap cleanly.

**Builds on:** [Measurement](./learn-core.html#measurement), [Tolerance](./learn-core.html#tolerance), [Residual](./learn-core.html#residual), and [L2 vs L1 vs Huber](./learn-loss.html#l2).

## Bearings and `D.MMSS` notation {#bearings-and-dms}

A **Bearing** is a horizontal direction measured clockwise from North, from `0°` to `360°`. North is `0°`, East is `90°`, South is `180°`, and West is `270°`.

Field books often pack degrees, minutes, and seconds into one number called **D.MMSS**. For example, `45.3015` means 45° 30′ 15″. Convert it to decimal degrees with [`dms`](./api.html#dms), and convert back with [`toDms`](./api.html#todms):

```js
import { dms, toDms } from 'least-squares-plus';

console.log(dms(45.3015));        // 45.504166666666656
console.log(toDms(dms(45.3015))); // 45.3015
console.log(dms(359.45));         // 359.75
```

The solver handles wrap-around across North automatically, so a Bearing of `359.9°` and `0.1°` are treated as only `0.2°` apart.

## Closing a Traverse and measuring Misclosure {#traverse-misclosure}

A **Traverse** is a single chain or closed loop of measured **Legs** starting from a **Fixed Point**. Each Leg holds a Bearing, a horizontal distance, and optional Tolerances.

When you plot the raw Legs end-to-end, the gap between where you land and where you are supposed to close is the **Misclosure**. Pass the Legs to [`adjustTraverse`](./api.html#adjusttraverse) to measure the Misclosure and close the loop:

```js
import { adjustTraverse, dms } from 'least-squares-plus';

const legs = [
  { bearing: dms(90.0),   distance: 100.0,  bearingTolerance: 0.01, distanceTolerance: 0.02 },
  { bearing: dms(180.0),  distance: 80.05,  bearingTolerance: 0.01, distanceTolerance: 0.02 },
  { bearing: dms(270.0),  distance: 99.96,  bearingTolerance: 0.01, distanceTolerance: 0.02 },
  { bearing: dms(0.0130), distance: 80.0,   bearingTolerance: 0.01, distanceTolerance: 0.02 },
];

const trav = adjustTraverse(legs, { startPoint: { east: 0, north: 0 } });

console.log({
  before: trav.misclosureBefore,
  // { east: 0.0749, north: -0.05, distance: 0.0901 }
  afterDist: trav.misclosureAfter.distance, // 5.89e-14 (closed!)
  converged: trav.converged,                // true
});
```

Before adjustment, the loop misses the start peg by `0.0749 m` East and `-0.0500 m` North (a straight-line Misclosure of `0.0901 m`). After adjustment, the loop closes completely:

| Leg | Bearing Residual (°) | Adjusted distance (m) | Distance Residual (m) |
| --- | --- | --- | --- |
| Leg 1 (East) | -0.0062 | 99.9748 | -0.0252 |
| Leg 2 (South) | +0.0088 | 80.0358 | -0.0142 |
| Leg 3 (West) | +0.0062 | 99.9852 | +0.0252 |
| Leg 4 (North) | -0.0088 | 80.0142 | +0.0142 |

<figure class="docs-figure-wrap">
  <DocsVisual name="traverse-closure" />
  <figcaption>

**Before vs after:** The dashed loop shows where the raw Legs land if plotted end-to-end; the solid loop shows the adjusted closed Traverse from [`adjustTraverse`](./api.html#adjusttraverse). The tiny `0.0901 m` Misclosure gap is magnified `180×` on the drawing so you can see the direction of the adjustment clearly.

  </figcaption>
</figure>

## Holding Bearings fixed with `lockBearings` {#lock-bearings}

If your Bearings come from a trusted control sheet and only your taped distances should move, set `lockBearings: true`. Every Bearing stays frozen and the distances absorb the entire Misclosure:

```js
const locked = adjustTraverse(legs, {
  startPoint: { east: 0, north: 0 },
  lockBearings: true,
});

// Adjusted distances shift slightly further to close the loop:
// [99.9625, 80.025, 99.9975, 80.025]
// Distance residuals:
// [-0.0375, -0.025, +0.0375, +0.025]
```

## Multi-loop blocks with `adjustNetwork` {#networks}

A single loop is a Traverse. As soon as you add a cross-tie across the middle or join two loops together, you have a **Network** of **Stations** linked by Legs.

Use [`adjustNetwork`](./api.html#adjustnetwork) whenever a Station has more than two Legs meeting at it. You only need to list your `fixedPoints`; the solver works out starting coordinates for every other Station automatically:

```js
import { adjustNetwork } from 'least-squares-plus';

const net = adjustNetwork({
  fixedPoints: { A: { east: 0, north: 0 } },
  legs: [
    { from: 'A', to: 'B', bearing: 90,  distance: 100.0,  bearingTolerance: 0.01, distanceTolerance: 0.02 },
    { from: 'B', to: 'C', bearing: 0,   distance: 100.0,  bearingTolerance: 0.01, distanceTolerance: 0.02 },
    { from: 'C', to: 'D', bearing: 270, distance: 100.04, bearingTolerance: 0.01, distanceTolerance: 0.02 },
    { from: 'D', to: 'A', bearing: 180, distance: 99.98,  bearingTolerance: 0.01, distanceTolerance: 0.02 },
    { from: 'A', to: 'C', bearing: 45,  distance: 141.45, bearingTolerance: 0.01, distanceTolerance: 0.02 },
  ],
});

console.log(net.points);
// A: { east: 0,       north: 0 }
// B: { east: 100.012, north: 0.001 }
// C: { east: 100.022, north: 100.003 }
// D: { east: -0.008,  north: 99.993 }
```

<figure class="docs-figure-wrap">
  <DocsVisual name="traverse-vs-network" />
  <figcaption>

**Traverse vs Network:** A single `A–B–C–D–A` loop has at most two **Legs** per **Station** ([`adjustTraverse`](./api.html#adjusttraverse)). Adding the diagonal cross-tie `A–C` creates three-leg junctions at `A` and `C`, forming a cross-checked **Network** ([`adjustNetwork`](./api.html#adjustnetwork)).

  </figcaption>
</figure>

## Short legs vs long legs: `distanceScaling` {#distance-scaling}

Suppose an open line runs East along two Legs: a short `20 m` Leg and a long `500 m` Leg. Together they fall `0.20 m` short of the known end Fixed Point at `east: 520.2`.

The `distanceScaling` option controls how the solver shares that gap:

```js
const openLegs = [
  { bearing: 90, distance: 20,  bearingTolerance: 0.01, distanceTolerance: 0.02 },
  { bearing: 90, distance: 500, bearingTolerance: 0.01, distanceTolerance: 0.02 },
];

// Default: 'absolute' gives both legs the exact same wiggle room
const abs = adjustTraverse(openLegs, {
  startPoint: { east: 0, north: 0 },
  endPoint: { east: 520.2, north: 0 },
  distanceScaling: 'absolute',
});

// 'proportional' scales wiggle room with leg length
const prop = adjustTraverse(openLegs, {
  startPoint: { east: 0, north: 0 },
  endPoint: { east: 520.2, north: 0 },
  distanceScaling: 'proportional',
});
```

| `distanceScaling` | 20 m Leg Residual | 500 m Leg Residual |
| --- | --- | --- |
| `'absolute'` (default) | +0.1000 m | +0.1000 m |
| `'proportional'` | +0.0003 m | +0.1997 m |

With `'absolute'`, the short `20 m` tape gets stretched by half a percent. With `'proportional'`, the long `500 m` Leg carries nearly all of the correction.

<figure class="docs-figure-wrap">
  <DocsVisual name="distance-scaling" />
  <figcaption>

**Try it:** Switch between `'absolute'` and `'proportional'` on the `20 m` + `500 m` open line. The bottom bars share one `0 – 200 mm` scale so you can see the **Residual** move from an even split onto the `500 m` **Leg**.

  </figcaption>
</figure>

## Balancing Bearing vs distance Tolerances {#balancing-tolerances}

A tiny angle error moves the far end of a long Leg much further than it moves the end of a short Leg. Use the quick sine rule to see the sideways shift:

| Leg length | Bearing Tolerance | Sideways shift at the far end |
| --- | --- | --- |
| 100 m | 0.01° | `100 × sin(0.01°) ≈ 0.0175 m` |
| 1,000 m | 0.01° | `1,000 × sin(0.01°) ≈ 0.1745 m` |

If your long Legs swing too freely compared to your distances, tighten `bearingTolerance` or switch to `distanceScaling: 'proportional'`.

## 2D error ellipses & blunder checks {#error-ellipses}

Under `'l2'` loss, [`adjustTraverse`](./api.html#adjusttraverse) and [`adjustNetwork`](./api.html#adjustnetwork) also estimate how tightly each free **Station** is located:

- **`errorEllipses`:** Each free **Station** gets a 2D confidence ellipse (`semiMajor`, `semiMinor`, `orientationDeg`, and `confidence`, default `0.95`). Think of it as an oval showing the likely zone for that peg's true position.
- **`orientationDeg`:** Measured clockwise from North in `[0, 180)`, matching the same **Bearing** convention used for **Legs**.
- **Fixed Points are omitted:** In `adjustNetwork()`, `errorEllipses` only includes free **Stations** (keyed by name). In `adjustTraverse()`, `errorEllipses` is an array aligned with `points`, with `null` at every **Fixed Point**.
- **Per-Leg blunder checks:** Every **Leg** reports `bearingRedundancyNumber`, `bearingWTest`, `distanceRedundancyNumber`, and `distanceWTest`. A redundancy number near `1` means the **Leg** is strongly cross-checked; near `0` means a mistake on that **Leg** would hide easily. Any `wTest` past `±3` flags a likely blunder.
- **`'a-priori'` vs `'a-posteriori'`:** By default (`covarianceScale: 'a-priori'`), ellipses use your stated **Tolerances** directly. Set `covarianceScale: 'a-posteriori'` to scale ellipse sizes by `sigma0` (reflecting the actual spread of your **Residuals**; omitted when `degreesOfFreedom <= 0`).

On the closed 100 m square example (`startPoint` locked at `P1`), `P2` has a 95% error ellipse of `semiMajor: 0.0337 m`, `semiMinor: 0.0229 m`, oriented `90°` (East–West), while `P1` is `null`.

::: details Can I adjust a Network with only distances or only Bearings?
Yes. In [`adjustNetwork`](./api.html#adjustnetwork), both `bearing` and `distance` are optional on each Leg. Just make sure every free Station has enough Measurements connecting it to at least one Fixed Point so its location is tied to a Fixed Point.
:::

::: tip See it on real problems
Check [Real-World Case Studies](./guide-cases.html) for property loop closures and blunder hunting — or continue to [6. Triangles & Rigid Fit](./learn-shapes.html).
:::

*Curious how curved **Bearings** and distances get straightened each round?* Read [Behind the Math 4: Straightening Curves](./math-linearization.html).
