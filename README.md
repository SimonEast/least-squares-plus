# Least Squares Plus

A lightweight **JavaScript and TypeScript library** (paired with [free in-browser calculators](https://simoneast.github.io/least-squares-plus/#playground)) for adjusting noisy measurements so they fit a line, curve, surveying traverse, multi-loop network, rigid fenceline, right-angle triangle, or custom formula.

It ships as pure ES modules with **zero runtime dependencies**, runs identically in **Node.js and modern browsers**, and works just as comfortably in plain **JavaScript** as it does in **TypeScript**.

- **Try the live calculators:** [https://simoneast.github.io/least-squares-plus/#playground](https://simoneast.github.io/least-squares-plus/#playground)
- **Website & interactive API guide:** [https://simoneast.github.io/least-squares-plus/](https://simoneast.github.io/least-squares-plus/) · [JavaScript & TypeScript API](https://simoneast.github.io/least-squares-plus/api.html)

## Full Documentation

- **Quick Starts:** [Online Calculators](https://simoneast.github.io/least-squares-plus/start-web.html) · [Running Your First Script](https://simoneast.github.io/least-squares-plus/start-code.html)
- **Learn:** [Why Measurements Disagree](https://simoneast.github.io/least-squares-plus/learn-why.html)
- **Guides:** [Cleaning Up Excel Data](https://simoneast.github.io/least-squares-plus/guide-excel.html) · [Using Least Squares in Surveying](https://simoneast.github.io/least-squares-plus/using-least-squares-in-surveying.html) · [Real-World Case Studies](https://simoneast.github.io/least-squares-plus/guide-cases.html)
- **Reference:** [Complete API Reference](https://simoneast.github.io/least-squares-plus/api.html)

Fit a standard least-squares line (`fitLinear`) or an outlier-resistant line (`fitLinearL1`) in a few lines of JavaScript:

```js
import { fitLinear, fitLinearL1 } from 'least-squares-plus';

// Standard least-squares (L2) regression line on noisy readings:
const line = fitLinear({
  x: [1, 2, 3, 4, 5],
  y: [2.1, 4.0, 6.0, 8.1, 10.0],
});
console.log(line.slope, line.intercept, line.rSquared); // 1.99, 0.07, ~0.9997
console.log(line.predict(6));                           // 12.01
console.log(line.converged);                            // true

// Outlier-resistant least-absolute-error (L1) line ignores a single bad reading:
const robust = fitLinearL1({
  x: [1, 2, 3, 4, 5],
  y: [2.1, 4.0, 6.0, 8.1, 50.0],
});
console.log(robust.slope, robust.intercept);            // ~2.05, ~-0.10
```

## Install and import

Install the package with npm:

```bash
npm install least-squares-plus
```

Everything ships as a zero-dependency ES module with built-in TypeScript types. Import only what you need in Node.js or any modern browser bundler (Vite, esbuild, Rollup, webpack):

```js
import {
  fitLinear,
  fitLinearL1,
  fitPolynomial,
  fitNonlinear,
  adjustTraverse,
  adjustNetwork,
  dms,
  toDms,
  fitPolygon,
  adjustRightTriangle,
  adjust,
  VERSION,
} from 'least-squares-plus';
```

There are no Node-only imports (`fs`, `path`, `process`, or `Buffer`), so browser builds work out of the box. In Node.js, save your script with a `.mjs` extension (or add `"type": "module"` to your `package.json`) so `import` works cleanly.

### Drop into any HTML page (no build step)

You can also load the library straight from [jsDelivr](https://www.jsdelivr.com/) inside a `<script type="module">` tag:

```html
<script type="module">
  import { fitLinear } from 'https://cdn.jsdelivr.net/npm/least-squares-plus@1/+esm';

  const line = fitLinear({
    x: [1, 2, 3, 4, 5],
    y: [2.1, 4.0, 6.0, 8.1, 10.0],
  });
  console.log(line.slope, line.intercept, line.predict(6));
</script>
```

## Key ideas to know before you start

Every library function and browser calculator shares these same six concepts, so once you know them here you can read any result:

1. **Measurement & tolerance:** A **measurement** is a raw value you give the solver, such as a `y` reading, a distance, or a bearing. Its **tolerance** is how much wiggle room it has in those same units. Bigger means more stretch; `0` locks it in place.
2. **Residual (`adjusted − observed`) & standardized residual (`residual / tolerance`):** Every **residual** is the correction added to a measurement to reach its final value. Measure `10.0`, adjust to `9.95`, and the residual is `-0.05`. For shape and curve fits, it is `fitted − target` (or `fitted − observed`). Dividing by tolerance gives the **standardized residual** (`standardizedResidual` / `standardizedResiduals`), which tells you how many tolerances away a measurement moved — anything past `±2` or `±3` is worth checking for a blunder. Locked measurements (`tolerance: 0`) always report `0`.
3. **L2 vs L1 vs Huber:** **L2** (least squares, the default) spreads small random errors smoothly across all measurements. **L1** (least absolute error, `loss: 'l1'`) stops one bad blunder from pulling the answer off course. **Huber** (`loss: { type: 'huber', k: 1.345 }`) blends the two: it treats small normal errors like **L2** (smooth averaging) and caps the pull of big outliers like **L1** once they pass the cutoff `k` (default `1.345`).
4. **Convergence:** The solver stops as soon as further steps stop making a meaningful difference (`costTolerance`, `stepTolerance`, or `gradientTolerance`), instead of always running to `maxIterations`. Check `converged` and `stopReason` on every result.
5. **Locking measurements:** Set `tolerance: 0` on any single measurement to hold it completely fixed while the rest adjust around it. In traverses and networks, turn on `lockBearings: true` to keep every bearing fixed so only distances move.
6. **Distance scaling:** With `distanceScaling: 'absolute'` (the default), every leg shares the exact distance tolerance you typed. With `distanceScaling: 'proportional'`, longer legs automatically get a little more wiggle room than short ones (scaled relative to the mean leg length).

## Fit lines, polynomials, and custom curves

All four curve-fitting helpers take plain `{ x, y }` arrays, accept optional per-point `tolerances` (`0` locks a point), and support `'l2'`, `'l1'`, and `{ type: 'huber', k? }`. Each returns a `predict(x)` helper alongside `fitted`, `residuals` (`fitted − y`), and `standardizedResiduals` (`residual / tolerance`, `0` if locked).

### Straight lines with `fitLinear()` and `fitLinearL1()`

`fitLinearL1(data, options?)` is a shorthand for `fitLinear(data, { ...options, loss: 'l1' })`.

```js
import { fitLinear, fitLinearL1 } from 'least-squares-plus';

const clean = fitLinear({ x: [0, 1, 2, 3], y: [1, 3, 5, 7] });
console.log(clean.slope, clean.intercept, clean.rSquared); // 2, 1, 1
console.log(clean.predict(4));                             // 9

// One bad reading pulls L2 off course, while L1 stays right on y = 2x:
const withOutlier = fitLinearL1({ x: [1, 2, 3, 4, 5], y: [2, 4, 6, 8, 100] });
console.log(withOutlier.slope, withOutlier.intercept); // ~2, ~0
```

### Polynomials with `fitPolynomial()`

`fitPolynomial(data, { degree, ... })` returns `coefficients` in ascending power order `[c0, c1, c2, ...]` for `c0 + c1*x + c2*x² + ...`.

```js
import { fitPolynomial } from 'least-squares-plus';

const quad = fitPolynomial({ x: [0, 1, 2, 3], y: [1, 2, 5, 10] }, { degree: 2 });
console.log(quad.coefficients); // [1, 0, 1]  -> 1 + x²
console.log(quad.predict(4));   // 17
console.log(quad.rSquared);     // 1
```

### Custom curves with `fitNonlinear()`

Pass any `model(x, params)` and a starting guess `initialParams`. If you omit `jacobian` (your model's exact slopes), the solver estimates those slopes automatically using central finite differences (tiny `+/-` nudges).

```js
import { fitNonlinear } from 'least-squares-plus';

const expFit = fitNonlinear({
  x: [0, 1, 2, 3],
  y: [2, 2 * Math.exp(0.5), 2 * Math.exp(1), 2 * Math.exp(1.5)],
  model: (x, [a, b]) => a * Math.exp(b * x),
  initialParams: [1, 0.1],
});

console.log(expFit.params);     // [~2, ~0.5]
console.log(expFit.predict(4)); // ~14.78
```

## Close a surveying traverse with `adjustTraverse()`

A **traverse** is a single chain or closed loop of legs starting from a fixed point (a station whose `(east, north)` coordinates are held exact). `adjustTraverse(legs, options?)` calculates the misclosure (the gap between where the raw legs end and where they should land), adjusts the legs to close it, and returns the adjusted station coordinates and residuals.

By default, the traverse starts at `{ east: 0, north: 0 }` and closes back onto that same point. Pass `endPoint` in `options` to adjust an open traverse between two known fixed points. Bearings are decimal degrees clockwise from North (`0` to `360`); wrap surveyor `D.MMSS` angles with `dms()`.

- **Bearing tolerance default:** `0.01` degrees per leg (`0` locks that bearing).
- **Distance tolerance default:** `0.01` in your distance units per leg (`0` locks that distance).
- **Balancing bearing and distance tolerances on long legs:** A bearing tolerance of `0.01°` over a `100 m` leg allows `~0.0175 m` of sideways movement (`100 × sin(0.01°)`). Over a `1,000 m` leg, the same `0.01°` allows `~0.175 m` sideways. Keep that ratio in mind when setting `bearingTolerance` and `distanceTolerance` together.
- **Locking all bearings:** Pass `lockBearings: true` to hold every bearing exact and adjust only the distances.
- **Scaling distance tolerance by length:** Pass `distanceScaling: 'proportional'` so longer legs get proportionally more wiggle room than shorter ones.

### JavaScript example

```js
import { adjustTraverse, dms } from 'least-squares-plus';

const traverse = adjustTraverse(
  [
    { bearing: dms(0.0000), distance: 100.02 },
    { bearing: dms(90.0000), distance: 100.01 },
    { bearing: dms(180.0000), distance: 99.99 },
    { bearing: dms(270.0000), distance: 100.00 },
  ],
  {
    startPoint: { east: 1000, north: 2000 },
    lockBearings: false,
    distanceScaling: 'proportional',
  },
);

console.log(traverse.misclosureBefore); // { east: ~0.01, north: ~0.03, distance: ~0.0316 }
console.log(traverse.misclosureAfter);  // { east: ~0, north: ~0, distance: ~0 }
console.log(traverse.points);           // adjusted (east, north) points for P1..P4
console.log(traverse.legs);             // [{ bearing: { observed, adjusted, residual, standardizedResidual }, distance: { ... } }, ...]
```

### TypeScript example

```ts
import {
  adjustTraverse,
  dms,
  type TraverseLegInput,
  type TraverseOptions,
  type TraverseResult,
} from 'least-squares-plus';

const legs: TraverseLegInput[] = [
  { bearing: dms(0), distance: 100.02, bearingTolerance: 0.005, distanceTolerance: 0.02 },
  { bearing: dms(90), distance: 100.01 },
  { bearing: dms(180), distance: 99.99 },
];

const options: TraverseOptions = {
  startPoint: { east: 0, north: 0 },
  endPoint: { east: 0, north: 0 }, // omit to close back onto startPoint automatically
  lockBearings: true,
};

const result: TraverseResult = adjustTraverse(legs, options);
console.log(result.misclosureAfter.distance);
```

## Balance a multi-loop network with `adjustNetwork()`

A **network** is any set of stations linked by legs — including multi-loop blocks with cross-ties across the middle, or legs that carry only a bearing or only a distance.

You only need to supply `fixedPoints` and `legs`. If you omit `initialPoints`, `adjustNetwork()` works out starting coordinates for free stations automatically by walking outward from your fixed points along legs that have both a bearing and a distance.

### JavaScript example

```js
import { adjustNetwork } from 'least-squares-plus';

const net = adjustNetwork(
  {
    fixedPoints: {
      A: { east: 0, north: 0 },
    },
    legs: [
      { from: 'A', to: 'B', bearing: 0, distance: 100 },
      { from: 'B', to: 'C', bearing: 90, distance: 100 },
      { from: 'C', to: 'A', bearing: 225, distance: 141.45 },
      { from: 'B', to: 'D', bearing: 90, distance: 50 },
      { from: 'D', to: 'C', bearing: 90, distance: 50.02 },
    ],
  },
  { loss: 'l2', distanceScaling: 'absolute' },
);

console.log(net.points); // { A: { east: 0, north: 0 }, B: ..., C: ..., D: ... }
console.log(net.legs);   // each entry has { from, to, bearing?, distance? }
```

### TypeScript example

```ts
import { adjustNetwork, type NetworkInput, type NetworkResult } from 'least-squares-plus';

const input: NetworkInput = {
  fixedPoints: { A: { east: 0, north: 0 }, D: { east: 100, north: 0 } },
  legs: [
    { from: 'A', to: 'B', distance: 60, distanceTolerance: 0.02 },
    { from: 'B', to: 'D', distance: 80, distanceTolerance: 0.02 },
  ],
  // Distance-only stations need starting guesses so the solver knows which side of the line B sits on:
  initialPoints: { B: { east: 36, north: 48 } },
};

const result: NetworkResult = adjustNetwork(input, { loss: { type: 'huber', k: 1.345 } });
console.log(result.points.B);
```

## Convert surveyor bearings with `dms()` and `toDms()`

Surveying plans often write angles in **D.MMSS** format, where degrees, minutes, and seconds are packed into one decimal number (`45.3015` means `45° 30’ 15”`). All surveying functions in this library expect decimal bearings measured clockwise from North (`0` to `360`), so convert D.MMSS values with `dms()` on the way in and `toDms()` on the way out.

```js
import { dms, toDms } from 'least-squares-plus';

const decimal = dms(45.3015);                // 45.504166666666656
const back = toDms(decimal);                 // 45.3015
const rounded = toDms(dms(45.3015467), 2);   // 45.301547 (secondDecimals defaults to 4; allowed: 0 to 10)

console.log(decimal, back, rounded);
```

`toDms()` rounds total seconds first so values like `45° 59’ 59.99999”` carry cleanly up to `46` instead of `45.5960`.

## Fit a rigid polygon or fenceline with `fitPolygon()`

`fitPolygon({ measured, target }, options?)` finds the best 2D shift `(shiftEast, shiftNorth)` and rotation (`rotationDeg`) to line up a set of measured corners onto target (title/reference) corners — without stretching or scaling the shape.

- `rotationDeg` is measured **clockwise from North** (matching surveying bearing convention) and kept inside `(-180, 180]`.
- Each measured point accepts an optional `tolerance` (default `1`; use `0` to lock a corner).
- Residuals use `fitted − target`, and each entry also gives the straight-line `distance` and `standardizedResidual` (`distance / tolerance`, `0` if locked).

```js
import { fitPolygon } from 'least-squares-plus';

const fit = fitPolygon({
  measured: [
    { east: 0, north: 0 },
    { east: 10, north: 0 },
    { east: 10, north: 5 },
  ],
  target: [
    { east: 5, north: 2 },
    { east: 5, north: -8 },
    { east: 10, north: -8 },
  ],
});

console.log(fit.rotationDeg);  // 90
console.log(fit.shiftEast);    // 5
console.log(fit.shiftNorth);   // 2
console.log(fit.fittedPoints); // transformed measured points
console.log(fit.residuals);    // [{ east, north, distance, standardizedResidual }, ...]
```

## Adjust a right-angle triangle with `adjustRightTriangle()`

`adjustRightTriangle({ a, b, c }, options?)` adjusts the three measured sides of a right-angle triangle so that `a² + b² = c²`. Each side can be a plain positive number (default `tolerance: 1`) or `{ value, tolerance }`.

```js
import { adjustRightTriangle } from 'least-squares-plus';

const tri = adjustRightTriangle(
  {
    a: { value: 3.0, tolerance: 0.05 },
    b: { value: 4.0, tolerance: 0.05 },
    c: { value: 5.2, tolerance: 0.05 },
  },
  { loss: 'l2' },
);

console.log(tri.values);                // { a, b, c } where a² + b² === c²
console.log(tri.residuals);             // { a: adjustedA - 3.0, b: adjustedB - 4.0, c: adjustedC - 5.2 }
console.log(tri.standardizedResiduals); // { a, b, c } where each is residual / tolerance (0 if locked)
```

## Adjust any formula with `adjust()`

Use `adjust(inputs, formula, options?)` when you have a list of measurements and a formula that connects the leading values to the trailing ones.

If `formula` returns `k` numbers, the last `k` entries in `inputs` are treated as the measured targets for those outputs. Plain numbers default to `tolerance: 1`. Pass `{ value, tolerance }` whenever you want custom wiggle room or `tolerance: 0` to lock an input.

### JavaScript example

```js
import { adjust } from 'least-squares-plus';

// Two measured sides and a measured (locked) hypotenuse:
const result = adjust(
  [
    { value: 3.0, tolerance: 0.1 },
    { value: 4.1, tolerance: 0.1 },
    { value: 5.0, tolerance: 0 },
  ],
  ([a, b]) => Math.sqrt(a * a + b * b),
);

console.log(result.adjusted);              // [~2.953, ~4.035, 5]
console.log(result.residuals);             // [~-0.047, ~-0.065, 0]
console.log(result.standardizedResiduals); // [~-0.475, ~-0.648, 0]
console.log(result.stopReason);            // 'step-tolerance' | 'cost-tolerance' | 'gradient-tolerance' | 'max-iterations'
```

### TypeScript example

```ts
import { adjust, type AdjustInputEntry, type AdjustResult } from 'least-squares-plus';

const inputs: AdjustInputEntry[] = [
  { value: 3.0, tolerance: 0.1 },
  { value: 4.1, tolerance: 0.1 },
  { value: 5.0, tolerance: 0 },
];

const result: AdjustResult = adjust(
  inputs,
  ([a, b]: number[]): number => Math.sqrt(a * a + b * b),
  { loss: 'l2' },
);

console.log(result.adjusted, result.residuals, result.converged);
```

Your `formula` can also return an array of numbers if you have more than one derived measurement:

```js
import { adjust } from 'least-squares-plus';

// Free inputs: width and height. Derived outputs: perimeter and area.
const rect = adjust(
  [
    { value: 4.0, tolerance: 0.1 },
    { value: 6.1, tolerance: 0.1 },
    { value: 20.0, tolerance: 0.05 }, // perimeter
    { value: 24.0, tolerance: 0.2 },  // area
  ],
  ([w, h]) => [2 * (w + h), w * h],
);

console.log(rect.adjusted); // [width, height, perimeter, area]
```

## Shared solver options and return fields

Every adjustment and curve-fit function accepts these optional settings:

| Option | Default | What it does |
|---|---|---|
| `loss` | `'l2'` | `'l2'` (least squares), `'l1'` (least absolute error), or `{ type: 'huber', k? }` (`k` defaults to `1.345`). |
| `maxIterations` | `100` | Maximum optimization steps before stopping. |
| `costTolerance` | `1e-12` | Stop when the relative cost change is at or below this value. |
| `stepTolerance` | `1e-10` | Stop when the step size is at or below `stepTolerance * (1 + ‖params‖)`. |
| `gradientTolerance` | `1e-10` | Stop when the largest gradient entry (remaining slope toward better answers) is at or below this value. |
| `initialDamping` | `1e-3` | Starting Levenberg-Marquardt damping factor (controls how cautiously steps are taken). |

Every function also returns these four diagnostic fields:

| Field | Type | Meaning |
|---|---|---|
| `converged` | `boolean` | `true` if the solver met a stopping threshold before `maxIterations`. |
| `stopReason` | `StopReason` | `'cost-tolerance'`, `'step-tolerance'`, `'gradient-tolerance'`, or `'max-iterations'`. |
| `iterations` | `number` | Number of iterations the solver ran. |
| `cost` | `number` | Final weighted objective (total scaled mismatch score) over free measurements (for L2, `Σ (residual / tolerance)²`; for L1, `Σ |residual / tolerance|`). |

## Statistics & error ellipses

Under `'l2'` loss, every solver and helper also returns `result.stats`, `redundancyNumbers`, and `wTests`. Surveying helpers (`adjustTraverse()` and `adjustNetwork()`) add 2D `errorEllipses` and per-leg `bearingRedundancyNumber` / `bearingWTest` / `distanceRedundancyNumber` / `distanceWTest`.

- **`stats.sigma0`:** Reference standard error (`√(cost / df)` when `df > 0`). Near `1.0` means your residuals match your tolerances well.
- **`stats.chiSquare`:** Two-tailed variance-factor test (`passes`, `pValue`, `lowerBound`, `upperBound`, `degreesOfFreedom`, `confidence`).
- **`stats.covarianceScale`:** `'a-priori'` (default, uses your stated tolerances) or `'a-posteriori'` (scales uncertainties by `sigma0`; omitted when `df <= 0`).
- **`errorEllipses`:** 95% confidence ellipse for each free station (`semiMajor`, `semiMinor`, `orientationDeg` clockwise from North, `confidence`). Fixed points are omitted in `adjustNetwork()` and `null` in `adjustTraverse()`.

```js
import { adjustNetwork } from 'least-squares-plus';

const net = adjustNetwork(
  {
    fixedPoints: {
      A: { east: 0, north: 0 },
      B: { east: 100, north: 0 },
    },
    legs: [
      { from: 'A', to: 'C', bearing: 45, distance: 70.75, bearingTolerance: 0.02, distanceTolerance: 0.05 },
      { from: 'B', to: 'C', bearing: 315, distance: 70.71, bearingTolerance: 0.02, distanceTolerance: 0.05 },
      { from: 'A', to: 'C', distance: 70.72, distanceTolerance: 0.03 },
    ],
  },
  { loss: 'l2', covarianceScale: 'a-priori', confidence: 0.95 },
);

console.log(net.stats.degreesOfFreedom); // 3
console.log(net.stats.sigma0);           // ~0.408
console.log(net.stats.chiSquare.passes); // true (pValue ~0.919)
console.log(net.errorEllipses.C);        // { semiMajor: ~0.0542, semiMinor: ~0.0436, orientationDeg: ~135.01, confidence: 0.95 }
console.log(net.legs[0].distanceWTest);  // ~-0.6645
```

Under `'l1'` or Huber loss, `stats` still reports `degreesOfFreedom`, while covariance, chi-square, error ellipses, and `wTest` values are omitted because squared-error uncertainty formulas assume standard L2 weighting, not outlier-resistant reweighting.

## Accuracy, shortcuts, and independent checks

`least-squares-plus` is cross-checked across all 7 domains against **NumPy 2.1.3** and **SciPy 1.15.2** (see `scripts/cross-verify-scipy.py` and `tests/cross-library-verification.test.ts`):

- **L2 linear, polynomial (deg 2/3/5), nonlinear, and free triangle:** match within `1.2e-15` to `1.4e-9`.
- **Rigid polygon L2 fit:** matches exact Kabsch / Procrustes SVD with `0` difference.
- **L1, Huber (`k = 1.345`), locked triangle, traverse, and multi-loop network:** match within `1.1e-8` to `9.7e-6` (the largest gap comes from penalty-locked bearings).

Deliberate v1.1 shortcuts:

- **2D flat Easting/Northing** (no Earth curvature, ellipsoid, or map-projection scale factor).
- **L1 IRLS smoothing floor (`1e-6` on `|residual / tolerance|`, `1e-12` squared)** to keep downhill steps stable near zero.
- **Central finite-difference slopes** (`cbrt(Number.EPSILON) * max(1, |p|)`, about `6.06e-6`) when no analytic `jacobian` is supplied.
- **Unweighted `rSquared`** on curve fits, even under `'l1'` or Huber loss.
- **L2-only covariance and hypothesis tests:** `covariance`, `sigma0`, `chiSquare`, `errorEllipses`, and `wTest` are reported under `'l2'` loss only (omitted under `'l1'` and Huber).

See [Accuracy, deliberate shortcuts, and cross-library checks](https://simoneast.github.io/least-squares-plus/learn-core.html#accuracy-and-shortcuts) and the [API Reference](https://simoneast.github.io/least-squares-plus/api.html#accuracy-known-limits) for details.

## License

MIT — see [LICENSE](./LICENSE).
