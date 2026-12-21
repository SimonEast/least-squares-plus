---
title: "Guide: Real-World Case Studies — Least Squares Plus"
description: "Four worked case studies verified in Node.js: boundary traverse with a shaky long leg, thermistor calibration overfitting, bumped fenceline peg, and fuel-economy data typo."
---

# Real-World Case Studies (Surveying & Beyond)

Four end-to-end worked examples covering surveying, sensor calibration, building set-out, and everyday data cleanup. Every code block below was executed directly against the library in Node.js, and every printed number is exact.

**What this assumes:** [2. Core Concepts](./learn-core.html), [3. L2 vs L1 vs Huber](./learn-loss.html), [4. Lines & Curves](./learn-curves.html), [5. Surveying Adjustments](./learn-surveying.html), and [6. Triangles & Rigid Fit](./learn-shapes.html).

- [Case 1: Closed boundary traverse with one shaky long leg](#case-traverse)
- [Case 2: Thermistor calibration curve (overfitting in action)](#case-calibration)
- [Case 3: Fenceline set-out with one bumped peg](#case-fenceline)
- [Case 4: Fuel-economy dataset with one data-entry typo](#case-pricing)

## Case 1: Closed boundary traverse with one shaky long leg {#case-traverse}

A rectangular block has two short `50 m` ends and two long `250 m` sides. After walking the loop, the raw Easting [**Misclosure**](./learn-surveying.html#traverse-misclosure) is `0.30 m`. You want the long sides to absorb more of the distance correction than the short ends, because longer legs accumulate more tape or electronic distance meter (EDM) stretch.

Use [`adjustTraverse`](./api.html#adjustTraverse) with [`distanceScaling: 'proportional'`](./learn-surveying.html#distance-scaling) and [`dms`](./api.html#dms) for **D.MMSS** inputs. Call [`toDms`](./api.html#toDms) to print adjusted **Bearings** back in **D.MMSS**.

```js
import { adjustTraverse, dms, toDms } from 'least-squares-plus';

const legs = [
  { bearing: dms(0.0000), distance: 50.00 },
  { bearing: dms(90.0000), distance: 250.30 },
  { bearing: dms(180.0000), distance: 50.00 },
  { bearing: dms(270.0000), distance: 250.00 },
];

const absResult = adjustTraverse(legs, {
  startPoint: { east: 1000, north: 2000 },
  distanceScaling: 'absolute',
});

const propResult = adjustTraverse(legs, {
  startPoint: { east: 1000, north: 2000 },
  distanceScaling: 'proportional',
});

console.log('misclosureBefore:', propResult.misclosureBefore.distance.toFixed(4));
console.log('misclosureAfter:', propResult.misclosureAfter.distance.toFixed(4));
console.log(
  'absolute distance residuals:',
  absResult.legs.map((l) => Number(l.distance.residual.toFixed(4))),
);
console.log(
  'proportional distance residuals:',
  propResult.legs.map((l) => Number(l.distance.residual.toFixed(4))),
);
console.log(
  'proportional adjusted bearings (D.MMSS):',
  propResult.legs.map((l) => toDms(l.bearing.adjusted, 1)),
);
```

| Leg | Observed distance | `'absolute'` residual | `'proportional'` residual | `'proportional'` adj. bearing (D.MMSS) |
| --- | --- | --- | --- | --- |
| 1 (North) | `50.00 m` | `0.0001 m` | `0 m` | `359.57469` |
| 2 (East) | `250.30 m` | `-0.0852 m` | `-0.1179 m` | `90` |
| 3 (South) | `50.00 m` | `0.0001 m` | `0 m` | `180.02131` |
| 4 (West) | `250.00 m` | `0.0852 m` | `0.1176 m` | `270` |

**Result:** `misclosureBefore.distance` is `0.3000 m`. `misclosureAfter.distance` is `0 m`. Proportional scaling solved in `4` iterations (`stopReason: 'step-tolerance'`, `cost: 127.123`) and put the distance correction on the two `250 m` legs while leaving the two `50 m` legs unchanged.

## Case 2: Thermistor calibration curve (overfitting in action) {#case-calibration}

A lab bench records thermistor voltage from `0°C` to `60°C` in `10°C` steps. You want a smooth curve to predict voltage at `25°C`, `55°C`, and slightly past the measured range at `75°C`.

Use [`fitPolynomial`](./api.html#fitPolynomial) to compare degrees `2`, `3`, and `5`. Watch for [overfitting](./learn-curves.html#overfitting): a higher degree always chases the noise inside your data and climbs `R²`, even when its edge prediction gets worse.

```js
import { fitPolynomial } from 'least-squares-plus';

const tempX = [0, 10, 20, 30, 40, 50, 60];
const voltY = [1.05, 1.38, 2.34, 3.05, 4.55, 5.82, 7.90];

for (const degree of [2, 3, 5]) {
  const fit = fitPolynomial({ x: tempX, y: voltY }, { degree });
  console.log({
    degree,
    rSquared: Number(fit.rSquared.toFixed(6)),
    maxAbsResidual: Number(Math.max(...fit.residuals.map(Math.abs)).toFixed(4)),
    predict25: Number(fit.predict(25).toFixed(4)),
    predict55: Number(fit.predict(55).toFixed(4)),
    predict75: Number(fit.predict(75).toFixed(4)),
  });
}
```

| Degree | `rSquared` | Max \|Residual\| | `predict(25)` | `predict(55)` | `predict(75)` |
| --- | --- | --- | --- | --- | --- |
| `2` (quadratic) | `0.997459` | `0.1671` | `2.6318 V` | `6.8704 V` | `11.1104 V` |
| `3` (cubic) | `0.997636` | `0.1505` | `2.6505 V` | `6.8599 V` | `11.4416 V` |
| `5` (overfit) | `0.998108` | `0.1753` | `2.6935 V` | `6.7819 V` | `13.3706 V` |

**Takeaway:** Degree `5` has the highest `rSquared` (`0.998108`), yet its `predict(75)` shoots up to `13.3706 V` — over `2.2 V` higher than the quadratic curve (`11.1104 V`). For degree `2`, the coefficients are `[1.044286, 0.028143, 0.001414]`. Pick the simplest degree that matches the physical shape of your sensor.

## Case 3: Fenceline set-out with one bumped peg {#case-fenceline}

You re-survey six fence pegs around a rectangular building envelope whose design plan sits at shift `(50, 100)` rotated `10°` clockwise. Five pegs sit within a couple of centimetres of the plan. Peg 5 was hit by a mower and sits roughly `1.04 m` out of place.

Use [`fitPolygon`](./api.html#fitPolygon) with `tolerance: 0.05` on every measured peg and compare [**L2**](./learn-loss.html#l2), [**Huber**](./learn-loss.html#huber), and [**L1**](./learn-loss.html#l1). Setting a realistic **Tolerance** matters: with default `tolerance: 1`, the `1.04 m` miss would stay inside Huber's `k = 1.345` cutoff and behave just like L2.

```js
import { fitPolygon } from 'least-squares-plus';

const measured = [
  { east: 0.00, north: 0.00, tolerance: 0.05 },
  { east: 10.00, north: 0.02, tolerance: 0.05 },
  { east: 20.01, north: -0.01, tolerance: 0.05 },
  { east: 20.00, north: 10.01, tolerance: 0.05 },
  { east: 10.85, north: 10.60, tolerance: 0.05 }, // bumped peg
  { east: 0.01, north: 10.00, tolerance: 0.05 },
];

const target = [
  { east: 50.00, north: 100.00 },
  { east: 59.85, north: 98.26 },
  { east: 69.70, north: 96.53 },
  { east: 71.43, north: 106.38 },
  { east: 61.58, north: 108.11 },
  { east: 51.74, north: 109.85 },
];

for (const [label, loss] of [
  ['l2', 'l2'],
  ['huber', { type: 'huber', k: 1.345 }],
  ['l1', 'l1'],
]) {
  const fit = fitPolygon({ measured, target }, { loss });
  console.log(label, {
    shiftEast: Number(fit.shiftEast.toFixed(4)),
    shiftNorth: Number(fit.shiftNorth.toFixed(4)),
    rotationDeg: Number(fit.rotationDeg.toFixed(4)),
    distances: fit.residuals.map((r) => Number(r.distance.toFixed(4))),
  });
}
```

| Loss | `shiftEast` | `shiftNorth` | `rotationDeg` | Good pegs distance | Peg 5 (bumped) distance |
| --- | --- | --- | --- | --- | --- |
| `'l2'` | `49.8657` | `99.8386` | `9.5487°` | `0.1053–0.2555 m` | `0.8360 m` |
| `{ type: 'huber', k: 1.345 }` | `49.9849` | `99.9766` | `9.9566°` | `0.0142–0.0304 m` | `1.0198 m` |
| `'l1'` | `49.9957` | `99.9948` | `9.9994°` | `0–0.0195 m` | `1.0391 m` |

**Takeaway:** L2 twists the whole rectangle by nearly half a degree and smears good pegs by up to `0.26 m`. Both Huber and L1 recover the true `10°` alignment and flag peg 5 cleanly at just over `1.0 m`.

## Case 4: Fuel-economy dataset with one data-entry typo {#case-pricing}

A highway trip logs fuel use (`L/100 km`) at speeds from `60 km/h` to `120 km/h`. At `110 km/h`, someone typed `14.2` instead of `7.4`. Compare [`fitLinear`](./api.html#fitLinear) with default L2, [`fitLinear`](./api.html#fitLinear) with Huber, and [`fitLinearL1`](./api.html#fitLinearL1).

```js
import { fitLinear, fitLinearL1 } from 'least-squares-plus';

const speedX = [60, 70, 80, 90, 100, 110, 120];
const fuelY = [5.1, 5.5, 6.0, 6.4, 6.9, 14.2, 7.8]; // 14.2 is a typo

const l2 = fitLinear({ x: speedX, y: fuelY });
const huber = fitLinear({ x: speedX, y: fuelY }, { loss: { type: 'huber', k: 1.345 } });
const l1 = fitLinearL1({ x: speedX, y: fuelY });

for (const [label, fit] of [['l2', l2], ['huber', huber], ['l1', l1]]) {
  console.log(label, {
    slope: Number(fit.slope.toFixed(5)),
    intercept: Number(fit.intercept.toFixed(4)),
    rSquared: Number(fit.rSquared.toFixed(4)),
    predict110: Number(fit.predict(110).toFixed(3)),
    residuals: fit.residuals.map((r) => Number(r.toFixed(3))),
  });
}
```

| Method | `slope` | `intercept` | `rSquared` | `predict(110)` | Typo residual (`110 km/h`) |
| --- | --- | --- | --- | --- | --- |
| [`fitLinear`](./api.html#fitLinear) (`'l2'`) | `0.09429` | `-1.0714` | `0.4254` | `9.300` | `-4.9` |
| [`fitLinear`](./api.html#fitLinear) (Huber) | `0.05874` | `1.4171` | `0.3045` | `7.878` | `-6.322` |
| [`fitLinearL1`](./api.html#fitLinearL1) (`'l1'`) | `0.045` | `2.4` | `0.1979` | `7.350` | `-6.85` |

**Takeaway:** L1 sits directly on the clean readings (**Residuals** of `0` to `0.05` on the six good speeds) and predicts `7.350 L/100 km` at `110 km/h`. Notice why `rSquared` drops under L1 (`0.1979` vs `0.4254`): `rSquared` is unweighted and measures squared distance to every point, including the bad `14.2` typo. Always read `rSquared` alongside the sorted **Residuals**.
