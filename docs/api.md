---
title: API Reference — Least Squares Plus
description: "Complete JavaScript and TypeScript API reference for all 12 runtime exports in least-squares-plus: signatures, examples, options, return fields, validation errors, and Learn links."
pageClass: api-page
outline: [2, 3]
---

# API Reference

[Reference]{.badge} [12 runtime exports]{.badge} [Node.js + Browser ESM]{.badge} {.eyebrow}

Every public runtime export in `least-squares-plus`, with TypeScript signatures, plain JavaScript examples, defaults, return fields, and thrown validation errors. For concepts and walkthroughs, follow the Learn and Guide links in each entry.

[← Back to the calculators](./index.html#playground){.btn-secondary} [Jump to entries](#core-angle-helpers){.btn-primary}
{.hero-actions}

<nav class="api-quick-jump" aria-label="Quick jump to runtime exports">
<div class="api-quick-jump-grid">

<div>

**Core & Angle Helpers**

[`VERSION`](#version) [`adjust`](#adjust) [`dms`](#dms) [`toDms`](#todms)

</div>

<div>

**Surveying**

[`adjustTraverse`](#adjusttraverse) [`adjustNetwork`](#adjustnetwork)

</div>

<div>

**Shapes & Geometry**

[`adjustRightTriangle`](#adjustrighttriangle) [`fitPolygon`](#fitpolygon)

</div>

<div>

**Curves & Models**

[`fitLinear`](#fitlinear) [`fitLinearL1`](#fitlinearl1) [`fitPolynomial`](#fitpolynomial) [`fitNonlinear`](#fitnonlinear)

</div>

</div>

**Shared types** [`SolverOptions`](#shared-solveroptions) [`CoreDiagnostics`](#shared-corediagnostics) {.api-quick-jump-footer}
</nav>

## Core & Angle Helpers

::: api-entry

### `VERSION` <Badge type="tip" text="Constant" />

String constant holding the current package version (`'1.1.0'`). Useful for logging which library version produced an adjustment report.

```ts
export const VERSION: '1.1.0';
```

Example: {.example}

```js
import { VERSION } from 'least-squares-plus';

console.log(VERSION); // '1.1.0'
```

- **Returns** — `string` matching `package.json`.
- **Errors** — None.

**Learn** [1. Why Measurements Disagree](./learn-why.html) [First Script](./start-code.html) {.api-links}

:::

::: api-entry

### `adjust()` <Badge type="tip" text="Core solver" />

Adjusts a list of **Measurements** so the leading free values satisfy `formula`. The number of derived outputs `k` returned by `formula` is detected automatically; the last `k` entries in `inputs` act as measured targets for those outputs.

```ts
export function adjust(
  inputs: Array<number | { value: number; tolerance?: number }>,
  formula: (freeValues: number[]) => number | number[],
  options?: SolverOptions,
): AdjustResult;
```

Examples: {.example}

```js
import { adjust } from 'least-squares-plus';

// Example 1: Plain numbers (each defaults to tolerance: 1)
const simple = adjust([3.0, 4.1, 5.0], ([a, b]) => Math.hypot(a, b));
/* simple:
{
  adjusted: [2.9763, 4.0676, 5.0402],
  residuals: [-0.0237, -0.0324, 0.0402],
  standardizedResiduals: [-0.0237, -0.0324, 0.0402],
  cost: 0.0032,
  converged: true,
  stopReason: 'cost-tolerance',
  iterations: 3
}
*/

// Example 2: Custom tolerances, locking the 3rd value (tolerance: 0), and solver options
const locked = adjust(
  [
    { value: 3.0, tolerance: 0.02 },
    { value: 4.1, tolerance: 0.2 },
    { value: 5.0, tolerance: 0 },
  ],
  ([a, b]) => Math.hypot(a, b),
  { loss: 'l2', maxIterations: 100 },
);
// locked.adjusted -> [2.9993, 4.0006, 5]
```

- **`inputs`** — At least 2 entries. Plain numbers default to `tolerance: 1`. Object form accepts `{ value, tolerance? }`; `tolerance: 0` locks that value exact.
- **`formula`** — Function receiving the leading `freeValues` and returning a finite number or non-empty finite number array of length `k < inputs.length`.
- **`options`** — Optional [`SolverOptions`](#shared-solveroptions) (`loss`, `maxIterations`, `costTolerance`, `stepTolerance`, `gradientTolerance`, `initialDamping`).
- **Returns** — `{ adjusted: number[], residuals: number[], standardizedResiduals: number[], ...diagnostics }` ([`CoreDiagnostics`](#shared-corediagnostics)). Each residual is `adjusted[i] - observed[i]`; each [standardized residual](./learn-core.html#standardized-residual) is `residuals[i] / tolerance[i]` (or `0` when locked).
- **Errors** — Throws if `inputs` has fewer than 2 items, contains non-finite values or negative **Tolerances**, if `formula` is not a function or returns non-finite/wrong-length output, if `k >= inputs.length`, or if all free inputs are locked and a locked derived target cannot be satisfied.

**Learn** [Any formula with adjust()](./learn-curves.html#any-formula) [Locking a Measurement](./learn-core.html#locking) {.api-links}

:::

::: api-entry

### `dms()` <Badge type="tip" text="Angle helper" />

Converts compact surveyor **D.MMSS** notation (for example, `45.3015` for 45° 30' 15", or negative angles) into decimal degrees.

```ts
export function dms(dmmss: number): number;
```

Example: {.example}

```js
import { dms } from 'least-squares-plus';

dms(45.3015); // 45.504166666666656 (45° 30' 15")
dms(-12.3);   // -12.5 (-12° 30' 00")
```

- **`dmmss`** — Finite number packed as `D.MMSS` (supports fractional seconds such as `45.30155`).
- **Returns** — Decimal degrees as a `number` (`0` without negative zero).
- **Errors** — Throws if `dmmss` is not a finite number, if minutes are `>= 60`, or if seconds are `>= 60`.

**Learn** [Bearings and D.MMSS](./learn-surveying.html#bearings-and-dms) [D.MMSS vs decimal in Excel](./guide-excel.html#dms-vs-decimal) {.api-links}

:::

::: api-entry

### `toDms()` <Badge type="tip" text="Angle helper" />

Converts decimal degrees back into compact surveyor **D.MMSS** notation. Rounds total seconds first so carry-over rolls cleanly (for example, `45° 59' 59.99999"` becomes `46` instead of `45.5960`).

```ts
export function toDms(decimalDegrees: number, secondDecimals?: number): number;
```

Example: {.example}

```js
import { toDms } from 'least-squares-plus';

toDms(45.50425);    // 45.30153 (45° 30' 15.3")
toDms(45.50425, 0); // 45.3015  (rounded to whole seconds)
```

- **`decimalDegrees`** — Finite angle in decimal degrees.
- **`secondDecimals`** — Optional integer from `0` to `10` (default: `4`).
- **Returns** — Packed `D.MMSS` number with trailing floating-point dust stripped.
- **Errors** — Throws if `decimalDegrees` is not a finite number, or if `secondDecimals` is not an integer between `0` and `10`.

**Learn** [Bearings and D.MMSS](./learn-surveying.html#bearings-and-dms) [Case 1: Boundary traverse](./guide-cases.html#case-traverse) {.api-links}

:::

## Surveying

::: api-entry

### `adjustTraverse()` <Badge type="tip" text="Surveying" />

Adjusts a single ordered closed or open **Traverse** starting from a **Fixed Point**. Delegates to [`adjustNetwork`](#adjustnetwork) internally with auto-named **Stations** `P1..Pn`.

```ts
export function adjustTraverse(
  legs: TraverseLegInput[],
  options?: TraverseOptions,
): TraverseResult;
```

Examples: {.example}

```js
import { adjustTraverse, dms } from 'least-squares-plus';

// Example 1: Closed 4-leg traverse with per-leg tolerances and proportional distance scaling
const closed = adjustTraverse(
  [
    { bearing: dms(0), distance: 100.02, bearingTolerance: 0.01, distanceTolerance: 0.02 },
    { bearing: dms(90.0015), distance: 50.0, bearingTolerance: 0.01, distanceTolerance: 0.02 },
    { bearing: dms(180), distance: 100.0, bearingTolerance: 0.01, distanceTolerance: 0.02 },
    { bearing: dms(270), distance: 50.03, bearingTolerance: 0.01, distanceTolerance: 0.02 },
  ],
  { startPoint: { east: 1000, north: 2000 }, distanceScaling: 'proportional' },
);
/* closed:
{
  legs: [
    {
      bearing:  { observed: 0, adjusted: 0.0054, residual: 0.0054, standardizedResidual: 0.5427 },
      distance: { observed: 100.02, adjusted: 100.0126, residual: -0.0074, standardizedResidual: -0.2771 }
    },
    // ...legs 2..4 in the same shape
  ],
  points: [
    { east: 1000, north: 2000 },
    { east: 1000.0095, north: 2100.0126 },
    { east: 1050.015, north: 2100.0082 },
    { east: 1050.0245, north: 2000.0008 }
  ],
  misclosureBefore: { east: -0.03, north: 0.0164, distance: 0.0342 },
  misclosureAfter:  { east: 0, north: 0, distance: 0 },
  cost: 1.1027,
  converged: true,
  stopReason: 'step-tolerance',
  iterations: 4
}
*/

// Example 2: Open traverse closing onto a known endPoint with locked bearings
const open = adjustTraverse(
  [
    { bearing: 90, distance: 50.02 },
    { bearing: 0, distance: 30.01 },
  ],
  {
    startPoint: { east: 0, north: 0 },
    endPoint: { east: 50, north: 30 },
    lockBearings: true,
  },
);
// open.points -> [{ east: 0, north: 0 }, { east: 50, north: 0 }, { east: 50, north: 30 }]
```

- **`legs`** — Non-empty array of `{ bearing, distance, bearingTolerance?, distanceTolerance? }`. Bearing defaults to `0.01°` tolerance; distance defaults to `0.01`. Closed **Traverses** require at least 2 **Legs**.
- **`options.startPoint`** — Starting **Fixed Point** `{ east, north }` (default: `{ east: 0, north: 0 }`).
- **`options.endPoint`** — Optional ending **Fixed Point** for an open **Traverse**. Omit to close back onto `startPoint`.
- **`options.lockBearings`** — Boolean shorthand to lock all **Bearings** so only distances move (default: `false`).
- **`options.distanceScaling`** — `'absolute'` (default) or `'proportional'` (scales distance **Tolerance** by leg length relative to mean leg length).
- **`options` (solver)** — All [`SolverOptions`](#shared-solveroptions) fields.
- **Returns** — `{ legs, points, misclosureBefore, misclosureAfter, ...diagnostics }`. Each leg has `{ bearing: { observed, adjusted, residual, standardizedResidual }, distance: { ... } }` using the effective **Tolerance** (including `distanceScaling: 'proportional'` and `lockBearings`; `0` when locked). Each **Misclosure** has `{ east, north, distance }`.
- **Errors** — Throws if `legs` is empty, if a closed **Traverse** has fewer than 2 legs, if any bearing is non-finite, if any distance is non-positive or non-finite, if any tolerance is negative, if `startPoint`/`endPoint` are invalid, or if solver options are invalid.

**Learn** [Traverse Misclosure](./learn-surveying.html#traverse-misclosure) [Distance scaling](./learn-surveying.html#distance-scaling) [Case 1: Boundary traverse](./guide-cases.html#case-traverse) {.api-links}

:::

::: api-entry

### `adjustNetwork()` <Badge type="tip" text="Surveying" />

Adjusts any flat 2D Easting/Northing surveying **Network**, including multi-loop blocks with cross-ties and bearing-only or distance-only **Legs**. Computes missing free **Station** starting coordinates automatically via step-by-step chaining from your **Fixed Points**.

```ts
export function adjustNetwork(
  input: NetworkInput,
  options?: NetworkOptions,
): NetworkResult;
```

Example: {.example}

```js
import { adjustNetwork } from 'least-squares-plus';

const res = adjustNetwork(
  {
    fixedPoints: {
      A: { east: 0, north: 0 },
      B: { east: 100, north: 0 },
    },
    legs: [
      { from: 'A', to: 'C', bearing: 45, distance: 70.75, bearingTolerance: 0.02, distanceTolerance: 0.05 },
      { from: 'B', to: 'C', bearing: 315, distance: 70.71, bearingTolerance: 0.02, distanceTolerance: 0.05 },
      { from: 'A', to: 'C', distance: 70.72, distanceTolerance: 0.03 }, // distance-only check leg
    ],
  },
  { loss: 'l2' },
);
/* res:
{
  points: {
    A: { east: 0, north: 0 },
    B: { east: 100, north: 0 },
    C: { east: 50.0059, north: 50.0058 }
  },
  legs: [
    {
      from: 'A', to: 'C',
      bearing:  { observed: 45, adjusted: 45.0001, residual: 0.0001, standardizedResidual: 0.0054 },
      distance: { observed: 70.75, adjusted: 70.719, residual: -0.031, standardizedResidual: -0.6209 }
    },
    // ...leg B -> C in the same shape
    {
      from: 'A', to: 'C',
      distance: { observed: 70.72, adjusted: 70.719, residual: -0.001, standardizedResidual: -0.0349 }
    }
  ],
  cost: 0.4993,
  converged: true,
  stopReason: 'step-tolerance',
  iterations: 4
}
*/
```

- **`input.fixedPoints`** — Non-empty map of **Station** names to exact `{ east, north }` coordinates.
- **`input.initialPoints`** — Optional starting `{ east, north }` guesses for free **Stations** (needed for distance-only stations).
- **`input.legs`** — Non-empty array of `{ from, to, bearing?, distance?, bearingTolerance?, distanceTolerance? }`. Each leg must include a bearing, a distance, or both. Defaults: `bearingTolerance: 0.01`, `distanceTolerance: 0.01`.
- **`options.lockBearings`** — Boolean (default: `false`).
- **`options.distanceScaling`** — `'absolute'` (default) or `'proportional'`.
- **`options` (solver)** — All [`SolverOptions`](#shared-solveroptions) fields.
- **Returns** — `{ points: Record<string, Point2D>, legs: NetworkLegResult[], ...diagnostics }`. Each leg's `bearing`/`distance` includes `{ observed, adjusted, residual, standardizedResidual }` using the effective **Tolerance**.
- **Errors** — Throws if `fixedPoints` is empty or has blank names, if `legs` is empty, if any leg has `from === to` or lacks both bearing and distance, if any distance is non-positive, if any **Station** is disconnected from all **Fixed Points**, if a distance-only network has only 1 **Fixed Point**, or if BFS cannot compute starting coordinates for a station without `initialPoints`. Also throws if two stations collapse to the same point during solving.

**Learn** [Multi-loop Networks](./learn-surveying.html#networks) [Locking all Bearings](./learn-surveying.html#lock-bearings) {.api-links}

:::

## Shapes & Geometry

::: api-entry

### `adjustRightTriangle()` <Badge type="tip" text="Geometry" />

Adjusts the three measured sides of a right-angle triangle so `a² + b² = c²` while respecting each side's **Tolerance** (`0` locks a side exact).

```ts
export function adjustRightTriangle(
  sides: { a: AdjustInputEntry; b: AdjustInputEntry; c: AdjustInputEntry },
  options?: SolverOptions,
): RightTriangleResult;
```

Examples: {.example}

```js
import { adjustRightTriangle } from 'least-squares-plus';

// Example 1: Plain numbers (equal default tolerance of 1 on each side)
const simple = adjustRightTriangle({ a: 3.0, b: 4.1, c: 5.0 });
// simple.values -> { a: 2.9763, b: 4.0676, c: 5.0402 }

// Example 2: Object form with custom tolerances and a locked hypotenuse (tolerance: 0)
const locked = adjustRightTriangle({
  a: { value: 3.0, tolerance: 0.1 },
  b: { value: 4.1, tolerance: 0.1 },
  c: { value: 5.0, tolerance: 0 },
});
/* locked:
{
  values:                { a: 2.9525, b: 4.0352, c: 5 },
  residuals:             { a: -0.0475, b: -0.0648, c: 0 },
  standardizedResiduals: { a: -0.4745, b: -0.6485, c: 0 },
  cost: 0.6457,
  converged: true,
  stopReason: 'step-tolerance',
  iterations: 12
}
*/
```

- **`sides`** — Object `{ a, b, c }` where each side is a positive finite number (default `tolerance: 1`) or `{ value, tolerance? }`.
- **`options`** — Optional [`SolverOptions`](#shared-solveroptions).
- **Returns** — `{ values: { a, b, c }, residuals: { a, b, c }, standardizedResiduals: { a, b, c }, ...diagnostics }`. Each residual is `adjusted - observed`; each [standardized residual](./learn-core.html#standardized-residual) is `residual / tolerance` (or `0` when locked).
- **Errors** — Throws if `sides` is not an object, if any side is missing, non-positive, or non-finite, if any tolerance is negative, or if all sides are locked and disagree with each other.

**Learn** [Right-angle triangles](./learn-shapes.html#right-triangles) [1. Why Measurements Disagree](./learn-why.html) {.api-links}

:::

::: api-entry

### `fitPolygon()` <Badge type="tip" text="Geometry" />

Finds the best rigid 2D shift and rotation aligning `measured` corners onto `target` corners without stretching or scaling. Rotation (`rotationDeg`) is clockwise from North in `(-180, 180]`.

```ts
export function fitPolygon(
  input: { measured: MeasuredPoint2D[]; target: Point2D[] },
  options?: SolverOptions,
): FitPolygonResult;
```

Example: {.example}

```js
import { fitPolygon } from 'least-squares-plus';

const res = fitPolygon(
  {
    measured: [
      { east: 10, north: 20, tolerance: 0.05 },
      { east: 20, north: 20, tolerance: 0.05 },
      { east: 20, north: 30, tolerance: 0.05 },
    ],
    target: [
      { east: 0, north: 0 },
      { east: 10, north: 0 },
      { east: 10, north: 10 },
    ],
  },
  { loss: { type: 'huber', k: 1.345 } },
);
/* res:
{
  shiftEast: -10,
  shiftNorth: -20,
  rotationDeg: 0,
  fittedPoints: [
    { east: 0, north: 0 },
    { east: 10, north: 0 },
    { east: 10, north: 10 }
  ],
  residuals: [
    { east: 0, north: 0, distance: 0, standardizedResidual: 0 },
    { east: 0, north: 0, distance: 0, standardizedResidual: 0 },
    { east: 0, north: 0, distance: 0, standardizedResidual: 0 }
  ],
  cost: 0,
  converged: true,
  stopReason: 'step-tolerance',
  iterations: 0
}
*/
```

- **`input.measured`** — Array of at least 2 points `{ east, north, tolerance? }`. Default `tolerance: 1`; `0` locks a corner.
- **`input.target`** — Array of `{ east, north }` target points matching `measured.length`.
- **`options`** — Optional [`SolverOptions`](#shared-solveroptions).
- **Returns** — `{ shiftEast, shiftNorth, rotationDeg, fittedPoints, residuals, ...diagnostics }`. Each residual is `{ east, north, distance, standardizedResidual }` using `fitted - target` and `distance / tolerance` (or `0` when locked).
- **Errors** — Throws if `measured` has fewer than 2 points, if `target.length !== measured.length`, if any coordinate is non-finite, or if any tolerance is negative.

**Learn** [Rigid polygon best-fit](./learn-shapes.html#rigid-fit) [Spotting a bumped peg](./learn-shapes.html#spotting-bumped-peg) [Case 3: Fenceline set-out](./guide-cases.html#case-fenceline) {.api-links}

:::

## Curves & Models

::: api-entry

### `fitLinear()` <Badge type="tip" text="Curve fit" />

Fits a straight line `y = slope * x + intercept` to `{ x, y }` data using weighted **L2** (default), **L1**, or Huber loss.

```ts
export function fitLinear(
  data: { x: number[]; y: number[] },
  options?: CurveFitOptions,
): LinearFitResult;
```

Examples: {.example}

```js
import { fitLinear } from 'least-squares-plus';

// Example 1: Basic unweighted L2 straight-line fit
const line = fitLinear({ x: [1, 2, 3, 4], y: [2.1, 3.9, 6.2, 7.9] });
line.predict(5); // 9.95
/* line:
{
  slope: 1.97,
  intercept: 0.1,
  predict: [Function: predict],
  fitted: [2.07, 4.04, 6.01, 7.98],
  residuals: [-0.03, 0.14, -0.19, 0.08],
  standardizedResiduals: [-0.03, 0.14, -0.19, 0.08],
  rSquared: 0.9968,
  cost: 0.063,
  converged: true,
  stopReason: 'gradient-tolerance',
  iterations: 0
}
*/

// Example 2: Per-point tolerances with Huber loss to resist an outlier (y = 15 at x = 4)
const robust = fitLinear(
  { x: [1, 2, 3, 4, 5], y: [2, 4, 6, 15, 10] },
  { tolerances: [0.5, 0.5, 0.5, 0.5, 0.5], loss: { type: 'huber', k: 1.345 } },
);
// robust.slope -> 2.096, robust.intercept -> -0.096
```

- **`data`** — Equal-length finite numeric arrays `x` and `y` with at least 2 points.
- **`options.tolerances`** — Optional per-point **Tolerance** array matching `y.length` (default: `1` each; `0` locks).
- **`options` (solver)** — All [`SolverOptions`](#shared-solveroptions) fields.
- **Returns** — `{ slope, intercept, predict(x), fitted, residuals, standardizedResiduals, rSquared, ...diagnostics }`. Residuals are `fitted - y`; each [standardized residual](./learn-core.html#standardized-residual) is `residual / tolerance` (or `0` when locked).
- **Errors** — Throws if `x`/`y` are missing, unequal length, contain non-finite numbers, or have fewer than 2 points, or if `tolerances` has wrong length or negative values.

**Learn** [Fitting straight lines](./learn-curves.html#straight-lines) [Case 4: Fuel-economy typo](./guide-cases.html#case-pricing) {.api-links}

:::

::: api-entry

### `fitLinearL1()` <Badge type="tip" text="Curve fit" />

Convenience shorthand for `fitLinear(data, { ...options, loss: 'l1' })`. Uses **L1 (Least Absolute Error)** so a single gross outlier does not pull the fitted line away from the rest of the points.

```ts
export function fitLinearL1(
  data: { x: number[]; y: number[] },
  options?: Omit<CurveFitOptions, 'loss'>,
): LinearFitResult;
```

Example: {.example}

```js
import { fitLinearL1 } from 'least-squares-plus';

// Ignores the single typo (y = 15 at x = 4)
const line = fitLinearL1({ x: [1, 2, 3, 4, 5], y: [2, 4, 6, 15, 10] });
line.predict(4); // 8
/* line:
{
  slope: 2,
  intercept: 0,
  predict: [Function: predict],
  fitted: [2, 4, 6, 8, 10],
  residuals: [0, 0, 0, -7, 0],
  standardizedResiduals: [0, 0, 0, -7, 0],
  rSquared: 0.5429,
  cost: 7,
  converged: true,
  stopReason: 'step-tolerance',
  iterations: 41
}
*/
```

- **`data`** — Same as [`fitLinear`](#fitlinear) (at least 2 points).
- **`options`** — Same as [`fitLinear`](#fitlinear) except `loss` is fixed to `'l1'`.
- **Returns** — Same `LinearFitResult` as [`fitLinear`](#fitlinear).
- **Errors** — Same validation errors as [`fitLinear`](#fitlinear).

**Learn** [L1 (Least Absolute Error)](./learn-loss.html#l1) [Case 4: Fuel-economy typo](./guide-cases.html#case-pricing) {.api-links}

:::

::: api-entry

### `fitPolynomial()` <Badge type="tip" text="Curve fit" />

Fits a polynomial `c0 + c1*x + c2*x² + ... + c_degree*x^degree` to `{ x, y }` data. Returns `coefficients` in ascending power order.

```ts
export function fitPolynomial(
  data: { x: number[]; y: number[] },
  options: CurveFitOptions & { degree: number },
): PolynomialFitResult;
```

Example: {.example}

```js
import { fitPolynomial } from 'least-squares-plus';

// Quadratic fit: y = c0 + c1*x + c2*x²
const quad = fitPolynomial(
  { x: [0, 1, 2, 3, 4], y: [1.0, 2.1, 4.9, 10.1, 16.9] },
  { degree: 2, loss: 'l2' },
);
quad.predict(5); // 25.84
/* quad:
{
  coefficients: [1.0114, 0.0371, 0.9857], // ascending powers: c0, c1, c2
  predict: [Function: predict],
  fitted: [1.0114, 2.0343, 5.0286, 9.9943, 16.9314],
  residuals: [0.0114, -0.0657, 0.1286, -0.1057, 0.0314],
  standardizedResiduals: [0.0114, -0.0657, 0.1286, -0.1057, 0.0314],
  rSquared: 0.9998,
  cost: 0.0331,
  converged: true,
  stopReason: 'cost-tolerance',
  iterations: 5
}
*/
```

- **`data`** — Equal-length finite numeric arrays with at least `degree + 1` points.
- **`options.degree`** — Required non-negative integer (`1` = line, `2` = quadratic, `3` = cubic).
- **`options.tolerances`** — Optional per-point **Tolerance** array (default: `1` each; `0` locks).
- **`options` (solver)** — All [`SolverOptions`](#shared-solveroptions) fields.
- **Returns** — `{ coefficients, predict(x), fitted, residuals, standardizedResiduals, rSquared, ...diagnostics }`.
- **Errors** — Throws if `options` is missing, if `degree` is not a non-negative integer, if fewer than `degree + 1` points are provided, or if `x`/`y`/`tolerances` are invalid.

**Learn** [Polynomial curves](./learn-curves.html#polynomial-curves) [Coefficient order](./learn-curves.html#coefficients-order) [Overfitting](./learn-curves.html#overfitting) [Case 2: Thermistor curve](./guide-cases.html#case-calibration) {.api-links}

:::

::: api-entry

### `fitNonlinear()` <Badge type="tip" text="Curve fit" />

Fits any custom nonlinear formula `y ≈ model(x, params)` to `{ x, y }` data. Uses small test nudges on each unknown automatically when no analytic `jacobian` is supplied.

```ts
export function fitNonlinear(input: {
  x: number[];
  y: number[];
  model: (x: number, params: number[]) => number;
  initialParams: number[];
  jacobian?: (params: number[]) => number[][];
  tolerances?: number[];
} & SolverOptions): NonlinearFitResult;
```

Example: {.example}

```js
import { fitNonlinear } from 'least-squares-plus';

// Exponential decay: y = a * exp(-b * x)
const fit = fitNonlinear({
  x: [0, 1, 2, 3, 4],
  y: [10.0, 6.1, 3.7, 2.2, 1.35],
  model: (x, [a, b]) => a * Math.exp(-b * x),
  initialParams: [10, 0.5],
  loss: 'l2',
});
fit.predict(5); // 0.823
/* fit:
{
  params: [10.0126, 0.4998],
  predict: [Function: predict],
  fitted: [10.0126, 6.0741, 3.6848, 2.2353, 1.356],
  residuals: [0.0126, -0.0259, -0.0152, 0.0353, 0.006],
  standardizedResiduals: [0.0126, -0.0259, -0.0152, 0.0353, 0.006],
  cost: 0.0023,
  converged: true,
  stopReason: 'cost-tolerance',
  iterations: 3
}
*/
```

- **`input.x` / `input.y`** — Equal-length finite numeric arrays with at least `initialParams.length` points.
- **`input.model`** — Function `(x, params) => number` predicting `y` at one `x` value.
- **`input.initialParams`** — Non-empty array of finite starting parameter guesses.
- **`input.jacobian`** — Optional shortcut giving how steeply `model` changes for each parameter; leave it out and the solver estimates this automatically.
- **`input.tolerances`** — Optional per-point **Tolerance** array (default: `1` each; `0` locks).
- **`input` (solver)** — All [`SolverOptions`](#shared-solveroptions) fields.
- **Returns** — `{ params, predict(x), fitted, residuals, standardizedResiduals, ...diagnostics }`.
- **Errors** — Throws if `model` is not a function, if `initialParams` is empty or contains non-finite values, if `jacobian` is supplied and not a function, or if `x`/`y`/`tolerances` are invalid.

**Learn** [Custom nonlinear curves](./learn-curves.html#custom-curves) [Convergence](./learn-core.html#convergence) {.api-links}

:::

## Shared `SolverOptions`

| Option | Default | What it does |
| --- | --- | --- |
| `loss` | `'l2'` | `'l2'`, `'l1'`, or `{ type: 'huber', k? }` (blends L2 for small errors with L1 past cutoff `k = 1.345`; `k` must be positive and finite). |
| `maxIterations` | `100` | Positive integer cap on solver steps before stopping. |
| `costTolerance` | `1e-12` | Stop when relative cost change is at or below this value (`>= 0`). |
| `stepTolerance` | `1e-10` | Stop when step size shrinks past `stepTolerance * (1 + current size of the unknowns)` (`>= 0`). |
| `gradientTolerance` | `1e-10` | Stop when the steepest slope of the score is at or below this value (`>= 0`). |
| `initialDamping` | `1e-3` | Starting Levenberg-Marquardt damping factor (must be positive and finite). |
| `covarianceScale` | `'a-priori'` | `'a-priori'` (uses stated **Tolerances**) or `'a-posteriori'` (scales covariance and standard errors by `sigma0`; omitted when `degreesOfFreedom <= 0`). |
| `confidence` | `0.95` | Confidence level strictly between `0` and `1` for the two-tailed chi-square test and 2D error ellipses. |

See [Stopping options](./learn-core.html#stopping-options) and [L2 vs L1 vs Huber](./learn-loss.html) for guidance on choosing values.

## Shared `CoreDiagnostics`

| Field | Type | Meaning |
| --- | --- | --- |
| `converged` | `boolean` | `true` if a stopping threshold was met before `maxIterations`. |
| `stopReason` | `StopReason` | `'cost-tolerance'`, `'step-tolerance'`, `'gradient-tolerance'`, or `'max-iterations'`. |
| `iterations` | `number` | How many steps the solver ran. |
| `cost` | `number` | Final weighted mismatch score over free **Measurements** (L2: `Σ (r/tol)²`; L1: `Σ |r/tol|`). |

See [Convergence in Learn 2](./learn-core.html#convergence) for how to read these four fields.

## Shared `AdjustmentStats` & v1.1 Types

Under `'l2'` loss, every adjustment and curve-fit result includes an additive `stats` object (`AdjustmentStats`), plus `redundancyNumbers` and `wTests`. Surveying results also add `errorEllipses` and per-leg redundancy/`wTest` fields (`bearingRedundancyNumber`, `bearingWTest`, `distanceRedundancyNumber`, `distanceWTest`). Under `'l1'` or Huber loss, `stats` keeps `degreesOfFreedom` while L2-only fields are omitted.

| Field / Type | Meaning |
| --- | --- |
| `stats.degreesOfFreedom` | Number of extra checks (`free measurements - free unknowns`). |
| `stats.varianceFactor` | A-posteriori variance factor `s₀² = cost / df` (present under `'l2'` when `df > 0`). |
| `stats.sigma0` | Reference standard error `s₀ = √varianceFactor`. Near `1.0` means residuals match your stated **Tolerances**. |
| `stats.chiSquare` | `ChiSquareTestResult`: `{ statistic, degreesOfFreedom, pValue, lowerBound, upperBound, passes, confidence }`. |
| `stats.covariance` | Parameter covariance matrix (`number[][]`) for adjustable free parameters (full-rank `'l2'`; omitted when `df <= 0` in `'a-posteriori'` mode). |
| `stats.covarianceScale` | `CovarianceScale`: `'a-priori'` or `'a-posteriori'`. |
| `stats.standardErrors` | Standard errors shaped to match each helper: `number[]` (`adjust`, `fitPolynomial`, `fitNonlinear`), `RightTriangleValues` (`adjustRightTriangle`), `LinearFitStandardErrors` (`{ slope, intercept }`), `FitPolygonStandardErrors` (`{ shiftEast, shiftNorth, rotationDeg }`), or `Record<string, { x, y }>` keyed by free **Station** (`adjustTraverse`, `adjustNetwork`). |
| `errorEllipses` | `ErrorEllipse2D`: `{ semiMajor, semiMinor, orientationDeg, confidence }`. `orientationDeg` is clockwise from North in `[0, 180)`. Keyed by free **Station** in `adjustNetwork()` (**Fixed Points** omitted); array aligned to `points` in `adjustTraverse()` (`null` at **Fixed Points**). |
| `redundancyNumbers` | Local redundancy number `r_i = clamp(1 - h_i, 0, 1)` per free **Measurement** (`0` = no check; `1` = fully checked). |
| `wTests` | Baarda data-snooping statistic `r_i / (tol_i * √redundancy_i)` (`null` for locked rows, zero redundancy, or non-`'l2'` loss). |

Additional exported TypeScript helper types: `RightTriangleNullableValues` (`{ a: number | null; b: number | null; c: number | null }`), `FitPolygonPointStat` (`{ east: number | null; north: number | null }`), `LinearFitStandardErrors`, and `FitPolygonStandardErrors`.

See [Reading uncertainty & fit checks](./learn-core.html#stats-and-checks), [2D error ellipses & blunder checks](./learn-surveying.html#error-ellipses), and [Behind the Math 6](./math-robust-diagnostics.html#statistical-checks).

## Accuracy & known limits

Verified across all 7 domains against **NumPy 2.1.3** and **SciPy 1.15.2** (`scripts/cross-verify-scipy.py`): exact match on Kabsch SVD rigid polygon fit (`0` delta), `1e-15`–`1e-9` on smooth L2/nonlinear problems, and `≤ 9.7e-6` on L1 and penalty-locked constraints.

- **2D flat grid** — Surveying helpers use flat Easting/Northing with no Earth curvature, ellipsoid, or map-projection scale factor.
- **L1 smoothing** — Uses a `1e-6` floor on standardized **Residuals** (`1e-12` squared) so downhill steps stay stable near zero.
- **Numeric slopes** — Without an analytic `jacobian`, uses central finite differences with step `cbrt(eps) × max(1, |p|)` (~`6.06e-6`).
- **`rSquared`** — Always computed from unweighted squared gaps, so it can dip under `'l1'` or Huber when ignoring an outlier.
- **L2-only covariance & tests** — `covariance`, `sigma0`, `chiSquare`, `errorEllipses`, and `wTest` are computed under `'l2'` loss only (omitted under `'l1'` and Huber).

Full table and everyday notes: [Accuracy, deliberate shortcuts, and cross-library checks](./learn-core.html#accuracy-and-shortcuts).
