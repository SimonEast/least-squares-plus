---
title: "4. Fitting Lines, Curves & Custom Formulas — Least Squares Plus"
description: Fit straight lines, polynomial curves, custom nonlinear models, and arbitrary formulas with verified JavaScript examples.
---

# 4. Fitting Lines, Curves & Custom Formulas

You have a table of paired readings and want one clean rule that predicts new values. Pick the simplest shape that matches how your system actually behaves.

**Builds on:** [Measurement](./learn-core.html#measurement), [Tolerance](./learn-core.html#tolerance), [Residual](./learn-core.html#residual), and [L2 vs L1 vs Huber](./learn-loss.html#l2).

## Straight lines {#straight-lines}

Many everyday relationships climb or fall at a steady rate. Think of a spring stretching under load or a sensor voltage rising with temperature.

Use [`fitLinear`](./api.html#fitLinear) to find the best straight line `y = slope × x + intercept`. If a stray typo might sit in the table, use [`fitLinearL1`](./api.html#fitLinearL1) (or pass `loss: 'l1'`) so that single spike does not tilt the line.

```js
import { fitLinear } from 'least-squares-plus';

const line = fitLinear({
  x: [0, 10, 20, 30, 40],
  y: [1.2, 2.9, 5.1, 6.8, 9.0],
});

console.log({
  slope: line.slope,         // 0.195
  intercept: line.intercept, // 1.1
  rSquared: line.rSquared,   // 0.998
  at50: line.predict(50),    // 10.85
  residuals: line.residuals, // [-0.1, 0.15, -0.1, 0.15, -0.1]
});
```

Each [Residual](./learn-core.html#residual) equals `fitted - y`. Small, balanced positive and negative Residuals tell you a straight line is a good match.

## Polynomial curves and `degree` {#polynomial-curves}

Real data often bends. A thrown ball traces an arch. A warming curve accelerates and then flattens out.

Use [`fitPolynomial`](./api.html#fitPolynomial) to fit a smooth bend by choosing a `degree`:

| `degree` | Shape | Minimum data points |
| --- | --- | --- |
| `1` | Straight line | 2 distinct `x` values |
| `2` | Single bend (U-shape or arch) | 3 distinct `x` values |
| `3` | S-curve (two gentle bends) | 4 distinct `x` values |
| `4`–`6` | Complex multi-bend curves | `degree + 1` distinct `x` values |

Always keep more points than `degree + 1`. If you have only 4 points and ask for `degree: 3`, the curve has zero room left to average out noise.

## Reading `coefficients` in the right order {#coefficients-order}

Textbooks and calculators usually write a curve with the highest power first, like `0.2357x² + 0.51x + 1.0486`.

In JavaScript, [`fitPolynomial`](./api.html#fitPolynomial) returns `coefficients` in **ascending power order**: `[c0, c1, c2,...]`. That means `c0` is the constant term, `c1` multiplies `x`, and `c2` multiplies `x²`.

```js
import { fitPolynomial } from 'least-squares-plus';

const quad = fitPolynomial(
  {
    x: [-2, -1, 0, 1, 2, 3],
    y: [1.0, 0.7, 1.1, 1.8, 3.0, 4.7],
  },
  { degree: 2 },
);

console.log({
  coefficients: quad.coefficients, // [1.0486, 0.51, 0.2357]
  rSquared: quad.rSquared,         // 0.9992
  at4: quad.predict(4),            // 6.86
});
```

Here `[1.0486, 0.51, 0.2357]` means `1.0486 + 0.51x + 0.2357x²` (written highest-power-first as `0.2357x² + 0.51x + 1.0486`).

## The overfitting trap: why higher degrees wiggle {#overfitting}

It is tempting to crank `degree` up until `rSquared` hits `1.000`. Resist that urge. A curve with too many bends memorizes random measurement noise and **wiggles wildly** between and beyond your readings. (`rSquared` scores how tightly points hug the line or curve from `0` to `1` — closer to `1` means a tighter fit.)

Look at 6 slightly noisy readings taken from `y = 1 + x²`. In Node 22, comparing `degree: 2` against `degree: 5` shows the trap clearly:

```js
import { fitPolynomial } from 'least-squares-plus';

const noisyQuad = {
  x: [0, 1, 2, 3, 4, 5],
  y: [1.1, 1.8, 5.2, 9.7, 17.2, 25.8],
};

const deg2 = fitPolynomial(noisyQuad, { degree: 2 });
const deg5 = fitPolynomial(noisyQuad, { degree: 5 });

console.log({
  deg2R2: deg2.rSquared,       // 0.9995
  deg5R2: deg5.rSquared,       // 1
  deg2At0_5: deg2.predict(0.5), // 1.26  (true value: 1.25)
  deg5At0_5: deg5.predict(0.5), // 0.676 (dips far below!)
  deg2At5_5: deg2.predict(5.5), // 31.137 (true value: 31.25)
  deg5At5_5: deg5.predict(5.5), // 27.083 (veers off fast: turns sharply away from the true curve!)
});
```

| Model | `rSquared` | Predict `x = 0.5` (true 1.25) | Predict `x = 5.5` (true 31.25) |
| --- | --- | --- | --- |
| `degree: 2` | 0.9995 | 1.260 | 31.137 |
| `degree: 5` | 1.0000 | 0.676 | 27.083 |

The degree-5 curve hits every measured dot perfectly, yet misses badly everywhere in between and just outside the data. Stick with the lowest degree that leaves small, random Residuals.

<figure class="docs-figure-wrap">
  <DocsVisual name="degree-slider" />
  <figcaption>

**Try it:** Slide the polynomial degree from `1` to `6`. Degree `2` tracks the true parabola smoothly, while degree `5–6` chases tiny noise and wiggles between the readings.

  </figcaption>
</figure>

## Custom curves with `fitNonlinear` {#custom-curves}

Some patterns never look like a polynomial. Cooling coffee, fading radio signals, and battery discharge follow exponential curves that level off toward zero.

Pass your own formula to [`fitNonlinear`](./api.html#fitNonlinear) along with a rough starting guess in `initialParams`:

```js
import { fitNonlinear } from 'least-squares-plus';

const cooling = {
  x: [0, 5, 10, 15, 20, 25],
  y: [80.0, 54.1, 37.2, 24.8, 17.0, 11.4],
};

const expFit = fitNonlinear({
  x: cooling.x,
  y: cooling.y,
  model: (x, [a, b]) => a * Math.exp(b * x),
  initialParams: [80, -0.05],
});

console.log({
  params: expFit.params,         // [79.9849, -0.0776]
  at30Min: expFit.predict(30),   // 7.81
  converged: expFit.converged,   // true
});
```

The solver starts near `80` and `-0.05`, then refines the curve until the Residuals settle cleanly.

## Arbitrary formulas with `adjust` {#any-formula}

Sometimes you do not have an `x` and `y` table at all. You have a few separate [Measurements](./learn-core.html#measurement) tied together by a known rule.

For example, imagine you measure a rectangle’s length (`10.0 m`) and width (`6.1 m`) with `0.05 m` Tolerance, and you know the exact perimeter is `32.0 m`. Pass all three to [`adjust`](./api.html#adjust) with the rule connecting them:

```js
import { adjust } from 'least-squares-plus';

const rect = adjust(
  [
    { value: 10.0, tolerance: 0.05 },
    { value: 6.1, tolerance: 0.05 },
    { value: 32.0, tolerance: 0 }, // locked perimeter
  ],
  ([length, width]) => 2 * (length + width),
);

console.log({
  adjusted: rect.adjusted,    // [9.95, 6.05, 32]
  residuals: rect.residuals,  // [-0.05, -0.05, 0]
  stopReason: rect.stopReason, // 'step-tolerance'
});
```

Because both sides share the same Tolerance, the solver splits the `0.10 m` shortfall evenly: `-0.05 m` from length and `-0.05 m` from width.

::: details How `predict(x)` and `residuals` work together
Every curve helper ([`fitLinear`](./api.html#fitLinear), [`fitLinearL1`](./api.html#fitLinearL1), [`fitPolynomial`](./api.html#fitPolynomial), and [`fitNonlinear`](./api.html#fitNonlinear)) returns a ready-to-use `predict(x)` function.

At every input point, `fitted[i]` is the same as `predict(x[i])`, and `residuals[i]` is always `fitted[i] - y[i]`. Check those Residuals before trusting predictions far beyond your measured range.
:::

::: tip See it on real problems
Browse [Real-World Case Studies](./guide-cases.html) for sensor drift, calibration curves, and typo hunting — or continue to [5. Surveying Adjustments](./learn-surveying.html).
:::
