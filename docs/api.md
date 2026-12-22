---
title: API Reference — Least Squares Plus
description: "Complete JavaScript and TypeScript API reference for all 12 runtime exports in least-squares-plus: signatures, options, return fields, validation errors, and Learn links."
pageClass: api-page
---

<header class="docs-article-header">
<div class="eyebrow">
<span class="badge">Reference</span>
<span class="badge">12 runtime exports</span>
<span class="badge">Node.js + Browser ESM</span>
</div>
<h1>API Reference</h1>
<p class="docs-article-lead">
Every public runtime export in <code>least-squares-plus</code>, with exact
TypeScript signatures, parameters, defaults, return fields, and thrown validation
errors. For concepts and examples, follow the Learn and Guide links in each entry.
</p>
<div class="hero-actions">
<a class="btn-secondary" href="./index.html#playground">← Back to the calculators</a>
<a class="btn-primary" href="#examples">Jump to entries</a>
</div>
</header>

<nav class="api-quick-jump" aria-label="Quick jump to runtime exports">
<div class="api-quick-jump-grid">
<div>
<div class="api-jump-group-title">Core &amp; Angle Helpers</div>
<div class="api-jump-chips">
<a class="api-jump-chip" href="#VERSION">VERSION</a>
<a class="api-jump-chip" href="#adjust">adjust</a>
<a class="api-jump-chip" href="#dms">dms</a>
<a class="api-jump-chip" href="#toDms">toDms</a>
</div>
</div>
<div>
<div class="api-jump-group-title">Surveying</div>
<div class="api-jump-chips">
<a class="api-jump-chip" href="#adjustTraverse">adjustTraverse</a>
<a class="api-jump-chip" href="#adjustNetwork">adjustNetwork</a>
</div>
</div>
<div>
<div class="api-jump-group-title">Shapes &amp; Geometry</div>
<div class="api-jump-chips">
<a class="api-jump-chip" href="#adjustRightTriangle">adjustRightTriangle</a>
<a class="api-jump-chip" href="#fitPolygon">fitPolygon</a>
</div>
</div>
<div>
<div class="api-jump-group-title">Curves &amp; Models</div>
<div class="api-jump-chips">
<a class="api-jump-chip" href="#fitLinear">fitLinear</a>
<a class="api-jump-chip" href="#fitLinearL1">fitLinearL1</a>
<a class="api-jump-chip" href="#fitPolynomial">fitPolynomial</a>
<a class="api-jump-chip" href="#fitNonlinear">fitNonlinear</a>
</div>
</div>
</div>
<div class="api-quick-jump-footer">
<span class="api-links-label">Shared types</span>
<a class="api-jump-chip" href="#solver-options">SolverOptions</a>
<a class="api-jump-chip" href="#diagnostics">CoreDiagnostics</a>
</div>
</nav>

<section id="examples">
<h2>Runtime exports</h2>

<div class="api-group-heading">Core &amp; Angle Helpers</div>

<!-- 1. VERSION -->
<article class="api-entry">
<div class="api-entry-head">
<h3 id="VERSION"><code>VERSION</code></h3>
<span class="api-kind-badge">Constant</span>
</div>

```ts
export const VERSION: '1.0.0';
```

<p class="api-desc">
String constant holding the current package version (<code>'1.0.0'</code>). Useful
for logging which library version produced an adjustment report.
</p>
<ul class="api-meta">
<li class="api-meta-row">
<span class="api-meta-term">Returns</span>
<span class="api-meta-detail"><code>string</code> matching <code>package.json</code>.</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term">Errors</span>
<span class="api-meta-detail">None.</span>
</li>
</ul>
<div class="api-links">
<span class="api-links-label">Learn</span>
<a class="api-link-pill" href="./learn-why.html">1. Why Measurements Disagree</a>
<a class="api-link-pill" href="./start-code.html">First Script</a>
</div>
</article>

<!-- 2. adjust -->
<article class="api-entry">
<div class="api-entry-head">
<h3 id="adjust"><code>adjust(inputs, formula, options?)</code></h3>
<span class="api-kind-badge">Core solver</span>
</div>

```ts
export function adjust(
  inputs: Array<number | { value: number; tolerance?: number }>,
  formula: (freeValues: number[]) => number | number[],
  options?: SolverOptions,
): AdjustResult;
```

<p class="api-desc">
Adjusts a list of <strong>Measurements</strong> so the leading free values satisfy
<code>formula</code>. The number of derived outputs <code>k</code> returned by
<code>formula</code> is detected automatically; the last <code>k</code> entries in
<code>inputs</code> act as measured targets for those outputs.
</p>
<ul class="api-meta">
<li class="api-meta-row">
<span class="api-meta-term"><code>inputs</code></span>
<span class="api-meta-detail">At least 2 entries. Plain numbers default to <code>tolerance: 1</code>. Object form accepts <code>{ value, tolerance? }</code>; <code>tolerance: 0</code> locks that value exact.</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term"><code>formula</code></span>
<span class="api-meta-detail">Function receiving the leading <code>freeValues</code> and returning a finite number or non-empty finite number array of length <code>k &lt; inputs.length</code>.</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term"><code>options</code></span>
<span class="api-meta-detail">Optional <a href="#solver-options"><code>SolverOptions</code></a> (<code>loss</code>, <code>maxIterations</code>, <code>costTolerance</code>, <code>stepTolerance</code>, <code>gradientTolerance</code>, <code>initialDamping</code>).</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term">Returns</span>
<span class="api-meta-detail"><code>{ adjusted: number[], residuals: number[], standardizedResiduals: number[], ...diagnostics }</code> (<a href="#diagnostics"><code>CoreDiagnostics</code></a>). Each residual is <code>adjusted[i] - observed[i]</code>; each <a href="./learn-core.html#standardized-residual">standardized residual</a> is <code>residuals[i] / tolerance[i]</code> (or <code>0</code> when locked).</span>
</li>
<li class="api-meta-row is-errors">
<span class="api-meta-term">Errors</span>
<span class="api-meta-detail">Throws if <code>inputs</code> has fewer than 2 items, contains non-finite values or negative <strong>Tolerances</strong>, if <code>formula</code> is not a function or returns non-finite/wrong-length output, if <code>k &gt;= inputs.length</code>, or if all free inputs are locked and a locked derived target cannot be satisfied.</span>
</li>
</ul>
<div class="api-links">
<span class="api-links-label">Learn</span>
<a class="api-link-pill" href="./learn-curves.html#any-formula">Any formula with adjust()</a>
<a class="api-link-pill" href="./learn-core.html#locking">Locking a Measurement</a>
</div>
</article>

<!-- 3. dms -->
<article class="api-entry">
<div class="api-entry-head">
<h3 id="dms"><code>dms(dmmss)</code></h3>
<span class="api-kind-badge">Angle helper</span>
</div>

```ts
export function dms(dmmss: number): number;
```

<p class="api-desc">
Converts compact surveyor <strong>D.MMSS</strong> notation (for example,
<code>45.3015</code> for 45° 30' 15", or negative angles) into decimal degrees.
</p>
<ul class="api-meta">
<li class="api-meta-row">
<span class="api-meta-term"><code>dmmss</code></span>
<span class="api-meta-detail">Finite number packed as <code>D.MMSS</code> (supports fractional seconds such as <code>45.30155</code>).</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term">Returns</span>
<span class="api-meta-detail">Decimal degrees as a <code>number</code> (<code>0</code> without negative zero).</span>
</li>
<li class="api-meta-row is-errors">
<span class="api-meta-term">Errors</span>
<span class="api-meta-detail">Throws if <code>dmmss</code> is not a finite number, if minutes are <code>&gt;= 60</code>, or if seconds are <code>&gt;= 60</code>.</span>
</li>
</ul>
<div class="api-links">
<span class="api-links-label">Learn</span>
<a class="api-link-pill" href="./learn-surveying.html#bearings-and-dms">Bearings and D.MMSS</a>
<a class="api-link-pill" href="./guide-excel.html#dms-vs-decimal">D.MMSS vs decimal in Excel</a>
</div>
</article>

<!-- 4. toDms -->
<article class="api-entry">
<div class="api-entry-head">
<h3 id="toDms"><code>toDms(decimalDegrees, secondDecimals?)</code></h3>
<span class="api-kind-badge">Angle helper</span>
</div>

```ts
export function toDms(decimalDegrees: number, secondDecimals?: number): number;
```

<p class="api-desc">
Converts decimal degrees back into compact surveyor <strong>D.MMSS</strong>
notation. Rounds total seconds first so carry-over rolls cleanly (for example,
<code>45° 59' 59.99999"</code> becomes <code>46</code> instead of
<code>45.5960</code>).
</p>
<ul class="api-meta">
<li class="api-meta-row">
<span class="api-meta-term"><code>decimalDegrees</code></span>
<span class="api-meta-detail">Finite angle in decimal degrees.</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term"><code>secondDecimals</code></span>
<span class="api-meta-detail">Optional integer from <code>0</code> to <code>10</code> (default: <code>4</code>).</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term">Returns</span>
<span class="api-meta-detail">Packed <code>D.MMSS</code> number with trailing floating-point dust stripped.</span>
</li>
<li class="api-meta-row is-errors">
<span class="api-meta-term">Errors</span>
<span class="api-meta-detail">Throws if <code>decimalDegrees</code> is not a finite number, or if <code>secondDecimals</code> is not an integer between <code>0</code> and <code>10</code>.</span>
</li>
</ul>
<div class="api-links">
<span class="api-links-label">Learn</span>
<a class="api-link-pill" href="./learn-surveying.html#bearings-and-dms">Bearings and D.MMSS</a>
<a class="api-link-pill" href="./guide-cases.html#case-traverse">Case 1: Boundary traverse</a>
</div>
</article>

<div class="api-group-heading">Surveying</div>

<!-- 5. adjustTraverse -->
<article class="api-entry">
<div class="api-entry-head">
<h3 id="adjustTraverse"><code>adjustTraverse(legs, options?)</code></h3>
<span class="api-kind-badge">Surveying</span>
</div>

```ts
export function adjustTraverse(
  legs: TraverseLegInput[],
  options?: TraverseOptions,
): TraverseResult;
```

<p class="api-desc">
Adjusts a single ordered closed or open <strong>Traverse</strong> starting from a
<strong>Fixed Point</strong>. Delegates to <a href="#adjustNetwork"><code>adjustNetwork</code></a>
internally with auto-named <strong>Stations</strong> <code>P1..Pn</code>.
</p>
<ul class="api-meta">
<li class="api-meta-row">
<span class="api-meta-term"><code>legs</code></span>
<span class="api-meta-detail">Non-empty array of <code>{ bearing, distance, bearingTolerance?, distanceTolerance? }</code>. Bearing defaults to <code>0.01°</code> tolerance; distance defaults to <code>0.01</code>. Closed <strong>Traverses</strong> require at least 2 <strong>Legs</strong>.</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term"><code>options.startPoint</code></span>
<span class="api-meta-detail">Starting <strong>Fixed Point</strong> <code>{ east, north }</code> (default: <code>{ east: 0, north: 0 }</code>).</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term"><code>options.endPoint</code></span>
<span class="api-meta-detail">Optional ending <strong>Fixed Point</strong> for an open <strong>Traverse</strong>. Omit to close back onto <code>startPoint</code>.</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term"><code>options.lockBearings</code></span>
<span class="api-meta-detail">Boolean shorthand to lock all <strong>Bearings</strong> so only distances move (default: <code>false</code>).</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term"><code>options.distanceScaling</code></span>
<span class="api-meta-detail"><code>'absolute'</code> (default) or <code>'proportional'</code> (scales distance <strong>Tolerance</strong> by leg length relative to mean leg length).</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term"><code>options</code> (solver)</span>
<span class="api-meta-detail">All <a href="#solver-options"><code>SolverOptions</code></a> fields.</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term">Returns</span>
<span class="api-meta-detail"><code>{ legs, points, misclosureBefore, misclosureAfter, ...diagnostics }</code>. Each leg has <code>{ bearing: { observed, adjusted, residual, standardizedResidual }, distance: { ... } }</code> using the effective <strong>Tolerance</strong> (including <code>distanceScaling: 'proportional'</code> and <code>lockBearings</code>; <code>0</code> when locked). Each <strong>Misclosure</strong> has <code>{ east, north, distance }</code>.</span>
</li>
<li class="api-meta-row is-errors">
<span class="api-meta-term">Errors</span>
<span class="api-meta-detail">Throws if <code>legs</code> is empty, if a closed <strong>Traverse</strong> has fewer than 2 legs, if any bearing is non-finite, if any distance is non-positive or non-finite, if any tolerance is negative, if <code>startPoint</code>/<code>endPoint</code> are invalid, or if solver options are invalid.</span>
</li>
</ul>
<div class="api-links">
<span class="api-links-label">Learn</span>
<a class="api-link-pill" href="./learn-surveying.html#traverse-misclosure">Traverse Misclosure</a>
<a class="api-link-pill" href="./learn-surveying.html#distance-scaling">Distance scaling</a>
<a class="api-link-pill" href="./guide-cases.html#case-traverse">Case 1: Boundary traverse</a>
</div>
</article>

<!-- 6. adjustNetwork -->
<article class="api-entry">
<div class="api-entry-head">
<h3 id="adjustNetwork"><code>adjustNetwork(input, options?)</code></h3>
<span class="api-kind-badge">Surveying</span>
</div>

```ts
export function adjustNetwork(
  input: NetworkInput,
  options?: NetworkOptions,
): NetworkResult;
```

<p class="api-desc">
Adjusts any flat 2D Easting/Northing surveying <strong>Network</strong>,
including multi-loop blocks with cross-ties and bearing-only or distance-only
<strong>Legs</strong>. Computes missing free <strong>Station</strong> starting
coordinates automatically via step-by-step chaining from your <strong>Fixed Points</strong>.
</p>
<ul class="api-meta">
<li class="api-meta-row">
<span class="api-meta-term"><code>input.fixedPoints</code></span>
<span class="api-meta-detail">Non-empty map of <strong>Station</strong> names to exact <code>{ east, north }</code> coordinates.</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term"><code>input.initialPoints</code></span>
<span class="api-meta-detail">Optional starting <code>{ east, north }</code> guesses for free <strong>Stations</strong> (needed for distance-only stations).</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term"><code>input.legs</code></span>
<span class="api-meta-detail">Non-empty array of <code>{ from, to, bearing?, distance?, bearingTolerance?, distanceTolerance? }</code>. Each leg must include a bearing, a distance, or both. Defaults: <code>bearingTolerance: 0.01</code>, <code>distanceTolerance: 0.01</code>.</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term"><code>options.lockBearings</code></span>
<span class="api-meta-detail">Boolean (default: <code>false</code>).</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term"><code>options.distanceScaling</code></span>
<span class="api-meta-detail"><code>'absolute'</code> (default) or <code>'proportional'</code>.</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term"><code>options</code> (solver)</span>
<span class="api-meta-detail">All <a href="#solver-options"><code>SolverOptions</code></a> fields.</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term">Returns</span>
<span class="api-meta-detail"><code>{ points: Record&lt;string, Point2D&gt;, legs: NetworkLegResult[], ...diagnostics }</code>. Each leg&rsquo;s <code>bearing</code>/<code>distance</code> includes <code>{ observed, adjusted, residual, standardizedResidual }</code> using the effective <strong>Tolerance</strong>.</span>
</li>
<li class="api-meta-row is-errors">
<span class="api-meta-term">Errors</span>
<span class="api-meta-detail">Throws if <code>fixedPoints</code> is empty or has blank names, if <code>legs</code> is empty, if any leg has <code>from === to</code> or lacks both bearing and distance, if any distance is non-positive, if any <strong>Station</strong> is disconnected from all <strong>Fixed Points</strong>, if a distance-only network has only 1 <strong>Fixed Point</strong>, or if BFS cannot compute starting coordinates for a station without <code>initialPoints</code>. Also throws if two stations collapse to the same point during solving.</span>
</li>
</ul>
<div class="api-links">
<span class="api-links-label">Learn</span>
<a class="api-link-pill" href="./learn-surveying.html#networks">Multi-loop Networks</a>
<a class="api-link-pill" href="./learn-surveying.html#lock-bearings">Locking all Bearings</a>
</div>
</article>

<div class="api-group-heading">Shapes &amp; Geometry</div>

<!-- 7. adjustRightTriangle -->
<article class="api-entry">
<div class="api-entry-head">
<h3 id="adjustRightTriangle"><code>adjustRightTriangle(sides, options?)</code></h3>
<span class="api-kind-badge">Geometry</span>
</div>

```ts
export function adjustRightTriangle(
  sides: { a: AdjustInputEntry; b: AdjustInputEntry; c: AdjustInputEntry },
  options?: SolverOptions,
): RightTriangleResult;
```

<p class="api-desc">
Adjusts the three measured sides of a right-angle triangle so
<code>a² + b² = c²</code> while respecting each side's <strong>Tolerance</strong>
(<code>0</code> locks a side exact).
</p>
<ul class="api-meta">
<li class="api-meta-row">
<span class="api-meta-term"><code>sides</code></span>
<span class="api-meta-detail">Object <code>{ a, b, c }</code> where each side is a positive finite number (default <code>tolerance: 1</code>) or <code>{ value, tolerance? }</code>.</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term"><code>options</code></span>
<span class="api-meta-detail">Optional <a href="#solver-options"><code>SolverOptions</code></a>.</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term">Returns</span>
<span class="api-meta-detail"><code>{ values: { a, b, c }, residuals: { a, b, c }, standardizedResiduals: { a, b, c }, ...diagnostics }</code>. Each residual is <code>adjusted - observed</code>; each <a href="./learn-core.html#standardized-residual">standardized residual</a> is <code>residual / tolerance</code> (or <code>0</code> when locked).</span>
</li>
<li class="api-meta-row is-errors">
<span class="api-meta-term">Errors</span>
<span class="api-meta-detail">Throws if <code>sides</code> is not an object, if any side is missing, non-positive, or non-finite, if any tolerance is negative, or if all sides are locked and disagree with each other.</span>
</li>
</ul>
<div class="api-links">
<span class="api-links-label">Learn</span>
<a class="api-link-pill" href="./learn-shapes.html#right-triangles">Right-angle triangles</a>
<a class="api-link-pill" href="./learn-why.html">1. Why Measurements Disagree</a>
</div>
</article>

<!-- 8. fitPolygon -->
<article class="api-entry">
<div class="api-entry-head">
<h3 id="fitPolygon"><code>fitPolygon(input, options?)</code></h3>
<span class="api-kind-badge">Geometry</span>
</div>

```ts
export function fitPolygon(
  input: { measured: MeasuredPoint2D[]; target: Point2D[] },
  options?: SolverOptions,
): FitPolygonResult;
```

<p class="api-desc">
Finds the best rigid 2D shift and rotation aligning <code>measured</code> corners
onto <code>target</code> corners without stretching or scaling. Rotation
(<code>rotationDeg</code>) is clockwise from North in <code>(-180, 180]</code>.
</p>
<ul class="api-meta">
<li class="api-meta-row">
<span class="api-meta-term"><code>input.measured</code></span>
<span class="api-meta-detail">Array of at least 2 points <code>{ east, north, tolerance? }</code>. Default <code>tolerance: 1</code>; <code>0</code> locks a corner.</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term"><code>input.target</code></span>
<span class="api-meta-detail">Array of <code>{ east, north }</code> target points matching <code>measured.length</code>.</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term"><code>options</code></span>
<span class="api-meta-detail">Optional <a href="#solver-options"><code>SolverOptions</code></a>.</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term">Returns</span>
<span class="api-meta-detail"><code>{ shiftEast, shiftNorth, rotationDeg, fittedPoints, residuals, ...diagnostics }</code>. Each residual is <code>{ east, north, distance, standardizedResidual }</code> using <code>fitted - target</code> and <code>distance / tolerance</code> (or <code>0</code> when locked).</span>
</li>
<li class="api-meta-row is-errors">
<span class="api-meta-term">Errors</span>
<span class="api-meta-detail">Throws if <code>measured</code> has fewer than 2 points, if <code>target.length !== measured.length</code>, if any coordinate is non-finite, or if any tolerance is negative.</span>
</li>
</ul>
<div class="api-links">
<span class="api-links-label">Learn</span>
<a class="api-link-pill" href="./learn-shapes.html#rigid-fit">Rigid polygon best-fit</a>
<a class="api-link-pill" href="./learn-shapes.html#spotting-bumped-peg">Spotting a bumped peg</a>
<a class="api-link-pill" href="./guide-cases.html#case-fenceline">Case 3: Fenceline set-out</a>
</div>
</article>

<div class="api-group-heading">Curves &amp; Models</div>

<!-- 9. fitLinear -->
<article class="api-entry">
<div class="api-entry-head">
<h3 id="fitLinear"><code>fitLinear(data, options?)</code></h3>
<span class="api-kind-badge">Curve fit</span>
</div>

```ts
export function fitLinear(
  data: { x: number[]; y: number[] },
  options?: CurveFitOptions,
): LinearFitResult;
```

<p class="api-desc">
Fits a straight line <code>y = slope * x + intercept</code> to <code>{ x, y }</code>
data using weighted <strong>L2</strong> (default), <strong>L1</strong>, or Huber
loss.
</p>
<ul class="api-meta">
<li class="api-meta-row">
<span class="api-meta-term"><code>data</code></span>
<span class="api-meta-detail">Equal-length finite numeric arrays <code>x</code> and <code>y</code> with at least 2 points.</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term"><code>options.tolerances</code></span>
<span class="api-meta-detail">Optional per-point <strong>Tolerance</strong> array matching <code>y.length</code> (default: <code>1</code> each; <code>0</code> locks).</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term"><code>options</code> (solver)</span>
<span class="api-meta-detail">All <a href="#solver-options"><code>SolverOptions</code></a> fields.</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term">Returns</span>
<span class="api-meta-detail"><code>{ slope, intercept, predict(x), fitted, residuals, standardizedResiduals, rSquared, ...diagnostics }</code>. Residuals are <code>fitted - y</code>; each <a href="./learn-core.html#standardized-residual">standardized residual</a> is <code>residual / tolerance</code> (or <code>0</code> when locked).</span>
</li>
<li class="api-meta-row is-errors">
<span class="api-meta-term">Errors</span>
<span class="api-meta-detail">Throws if <code>x</code>/<code>y</code> are missing, unequal length, contain non-finite numbers, or have fewer than 2 points, or if <code>tolerances</code> has wrong length or negative values.</span>
</li>
</ul>
<div class="api-links">
<span class="api-links-label">Learn</span>
<a class="api-link-pill" href="./learn-curves.html#straight-lines">Fitting straight lines</a>
<a class="api-link-pill" href="./guide-cases.html#case-pricing">Case 4: Fuel-economy typo</a>
</div>
</article>

<!-- 10. fitLinearL1 -->
<article class="api-entry">
<div class="api-entry-head">
<h3 id="fitLinearL1"><code>fitLinearL1(data, options?)</code></h3>
<span class="api-kind-badge">Curve fit</span>
</div>

```ts
export function fitLinearL1(
  data: { x: number[]; y: number[] },
  options?: Omit<CurveFitOptions, 'loss'>,
): LinearFitResult;
```

<p class="api-desc">
Convenience shorthand for <code>fitLinear(data, { ...options, loss: 'l1' })</code>.
Uses <strong>L1 (Least Absolute Error)</strong> so a single gross outlier does not
pull the fitted line away from the rest of the points.
</p>
<ul class="api-meta">
<li class="api-meta-row">
<span class="api-meta-term"><code>data</code></span>
<span class="api-meta-detail">Same as <a href="#fitLinear"><code>fitLinear</code></a> (at least 2 points).</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term"><code>options</code></span>
<span class="api-meta-detail">Same as <a href="#fitLinear"><code>fitLinear</code></a> except <code>loss</code> is fixed to <code>'l1'</code>.</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term">Returns</span>
<span class="api-meta-detail">Same <code>LinearFitResult</code> as <a href="#fitLinear"><code>fitLinear</code></a>.</span>
</li>
<li class="api-meta-row is-errors">
<span class="api-meta-term">Errors</span>
<span class="api-meta-detail">Same validation errors as <a href="#fitLinear"><code>fitLinear</code></a>.</span>
</li>
</ul>
<div class="api-links">
<span class="api-links-label">Learn</span>
<a class="api-link-pill" href="./learn-loss.html#l1">L1 (Least Absolute Error)</a>
<a class="api-link-pill" href="./guide-cases.html#case-pricing">Case 4: Fuel-economy typo</a>
</div>
</article>

<!-- 11. fitPolynomial -->
<article class="api-entry">
<div class="api-entry-head">
<h3 id="fitPolynomial"><code>fitPolynomial(data, options)</code></h3>
<span class="api-kind-badge">Curve fit</span>
</div>

```ts
export function fitPolynomial(
  data: { x: number[]; y: number[] },
  options: CurveFitOptions & { degree: number },
): PolynomialFitResult;
```

<p class="api-desc">
Fits a polynomial <code>c0 + c1*x + c2*x² + ... + c_degree*x^degree</code> to
<code>{ x, y }</code> data. Returns <code>coefficients</code> in ascending power
order.
</p>
<ul class="api-meta">
<li class="api-meta-row">
<span class="api-meta-term"><code>data</code></span>
<span class="api-meta-detail">Equal-length finite numeric arrays with at least <code>degree + 1</code> points.</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term"><code>options.degree</code></span>
<span class="api-meta-detail">Required non-negative integer (<code>1</code> = line, <code>2</code> = quadratic, <code>3</code> = cubic).</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term"><code>options.tolerances</code></span>
<span class="api-meta-detail">Optional per-point <strong>Tolerance</strong> array (default: <code>1</code> each; <code>0</code> locks).</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term"><code>options</code> (solver)</span>
<span class="api-meta-detail">All <a href="#solver-options"><code>SolverOptions</code></a> fields.</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term">Returns</span>
<span class="api-meta-detail"><code>{ coefficients, predict(x), fitted, residuals, standardizedResiduals, rSquared, ...diagnostics }</code>.</span>
</li>
<li class="api-meta-row is-errors">
<span class="api-meta-term">Errors</span>
<span class="api-meta-detail">Throws if <code>options</code> is missing, if <code>degree</code> is not a non-negative integer, if fewer than <code>degree + 1</code> points are provided, or if <code>x</code>/<code>y</code>/<code>tolerances</code> are invalid.</span>
</li>
</ul>
<div class="api-links">
<span class="api-links-label">Learn</span>
<a class="api-link-pill" href="./learn-curves.html#polynomial-curves">Polynomial curves</a>
<a class="api-link-pill" href="./learn-curves.html#coefficients-order">Coefficient order</a>
<a class="api-link-pill" href="./learn-curves.html#overfitting">Overfitting</a>
<a class="api-link-pill" href="./guide-cases.html#case-calibration">Case 2: Thermistor curve</a>
</div>
</article>

<!-- 12. fitNonlinear -->
<article class="api-entry">
<div class="api-entry-head">
<h3 id="fitNonlinear"><code>fitNonlinear(input)</code></h3>
<span class="api-kind-badge">Curve fit</span>
</div>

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

<p class="api-desc">
Fits any custom nonlinear formula <code>y ≈ model(x, params)</code> to
<code>{ x, y }</code> data. Uses small test nudges on each unknown automatically when no
analytic <code>jacobian</code> is supplied.
</p>
<ul class="api-meta">
<li class="api-meta-row">
<span class="api-meta-term"><code>input.x</code> / <code>input.y</code></span>
<span class="api-meta-detail">Equal-length finite numeric arrays with at least <code>initialParams.length</code> points.</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term"><code>input.model</code></span>
<span class="api-meta-detail">Function <code>(x, params) =&gt; number</code> predicting <code>y</code> at one <code>x</code> value.</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term"><code>input.initialParams</code></span>
<span class="api-meta-detail">Non-empty array of finite starting parameter guesses.</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term"><code>input.jacobian</code></span>
<span class="api-meta-detail">Optional shortcut giving how steeply <code>model</code> changes for each parameter; leave it out and the solver estimates this automatically.</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term"><code>input.tolerances</code></span>
<span class="api-meta-detail">Optional per-point <strong>Tolerance</strong> array (default: <code>1</code> each; <code>0</code> locks).</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term"><code>input</code> (solver)</span>
<span class="api-meta-detail">All <a href="#solver-options"><code>SolverOptions</code></a> fields.</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term">Returns</span>
<span class="api-meta-detail"><code>{ params, predict(x), fitted, residuals, standardizedResiduals, ...diagnostics }</code>.</span>
</li>
<li class="api-meta-row is-errors">
<span class="api-meta-term">Errors</span>
<span class="api-meta-detail">Throws if <code>model</code> is not a function, if <code>initialParams</code> is empty or contains non-finite values, if <code>jacobian</code> is supplied and not a function, or if <code>x</code>/<code>y</code>/<code>tolerances</code> are invalid.</span>
</li>
</ul>
<div class="api-links">
<span class="api-links-label">Learn</span>
<a class="api-link-pill" href="./learn-curves.html#custom-curves">Custom nonlinear curves</a>
<a class="api-link-pill" href="./learn-core.html#convergence">Convergence</a>
</div>
</article>
</section>

<div class="ref-grid">
<div>
<h2 id="solver-options" class="ref-subheading">Shared <code>SolverOptions</code></h2>
<div class="table-wrap">
<table class="ref-table">
<thead>
<tr>
<th>Option</th>
<th>Default</th>
<th>What it does</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>loss</code></td>
<td><code>'l2'</code></td>
<td><code>'l2'</code>, <code>'l1'</code>, or <code>{ type: 'huber', k? }</code> (blends L2 for small errors with L1 past cutoff <code>k = 1.345</code>; <code>k</code> must be positive and finite).</td>
</tr>
<tr>
<td><code>maxIterations</code></td>
<td><code>100</code></td>
<td>Positive integer cap on solver steps before stopping.</td>
</tr>
<tr>
<td><code>costTolerance</code></td>
<td><code>1e-12</code></td>
<td>Stop when relative cost change is at or below this value (<code>&gt;= 0</code>).</td>
</tr>
<tr>
<td><code>stepTolerance</code></td>
<td><code>1e-10</code></td>
<td>Stop when step size shrinks past <code>stepTolerance * (1 + current size of the unknowns)</code> (<code>&gt;= 0</code>).</td>
</tr>
<tr>
<td><code>gradientTolerance</code></td>
<td><code>1e-10</code></td>
<td>Stop when the steepest slope of the score is at or below this value (<code>&gt;= 0</code>).</td>
</tr>
<tr>
<td><code>initialDamping</code></td>
<td><code>1e-3</code></td>
<td>Starting Levenberg-Marquardt damping factor (must be positive and finite).</td>
</tr>
</tbody>
</table>
</div>
<p>
See <a href="./learn-core.html#stopping-options">Stopping options</a> and
<a href="./learn-loss.html">L2 vs L1 vs Huber</a> for guidance on choosing values.
</p>
</div>

<div>
<h2 id="diagnostics" class="ref-subheading">Shared <code>CoreDiagnostics</code></h2>
<div class="table-wrap">
<table class="ref-table">
<thead>
<tr>
<th>Field</th>
<th>Type</th>
<th>Meaning</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>converged</code></td>
<td><code>boolean</code></td>
<td><code>true</code> if a stopping threshold was met before <code>maxIterations</code>.</td>
</tr>
<tr>
<td><code>stopReason</code></td>
<td><code>StopReason</code></td>
<td><code>'cost-tolerance'</code>, <code>'step-tolerance'</code>, <code>'gradient-tolerance'</code>, or <code>'max-iterations'</code>.</td>
</tr>
<tr>
<td><code>iterations</code></td>
<td><code>number</code></td>
<td>How many steps the solver ran.</td>
</tr>
<tr>
<td><code>cost</code></td>
<td><code>number</code></td>
<td>Final weighted mismatch score over free <strong>Measurements</strong> (L2: <code>Σ (r/tol)²</code>; L1: <code>Σ |r/tol|</code>).</td>
</tr>
</tbody>
</table>
</div>
<p>
See <a href="./learn-core.html#convergence">Convergence in Learn 2</a> for how to
read these four fields.
</p>
</div>
</div>

<section class="api-section" id="accuracy-and-shortcuts">
<h2>Accuracy &amp; known limits</h2>
<p class="api-section-intro">
Verified across all 7 domains against <strong>NumPy 2.1.3</strong> and
<strong>SciPy 1.15.2</strong> (<code>scripts/cross-verify-scipy.py</code>):
exact match on Kabsch SVD rigid polygon fit (<code>0</code> delta),
<code>1e-15</code>&ndash;<code>1e-9</code> on smooth L2/nonlinear problems, and
<code>&le; 9.7e-6</code> on L1 and penalty-locked constraints.
</p>
<ul class="api-meta">
<li class="api-meta-row">
<span class="api-meta-term">2D flat grid</span>
<span class="api-meta-detail">Surveying helpers use flat Easting/Northing with no Earth curvature, ellipsoid, or map-projection scale factor.</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term">L1 smoothing</span>
<span class="api-meta-detail">Uses a <code>1e-6</code> floor on standardized <strong>Residuals</strong> (<code>1e-12</code> squared) so downhill steps stay stable near zero.</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term">Numeric slopes</span>
<span class="api-meta-detail">Without an analytic <code>jacobian</code>, uses central finite differences with step <code>cbrt(eps) &times; max(1, |p|)</code> (~<code>6.06e-6</code>).</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term"><code>rSquared</code></span>
<span class="api-meta-detail">Always computed from unweighted squared gaps, so it can dip under <code>'l1'</code> or Huber when ignoring an outlier.</span>
</li>
<li class="api-meta-row">
<span class="api-meta-term">Uncertainty</span>
<span class="api-meta-detail">Covariance matrices, error ellipses, and chi-square tests are not yet included in v1.0.</span>
</li>
</ul>
<p>
Full table and plain-language notes:
<a href="./learn-core.html#accuracy-and-shortcuts">Accuracy, deliberate shortcuts, and cross-library checks</a>.
</p>
</section>
