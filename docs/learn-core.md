---
title: "2. Measurements, Tolerances, Residuals & Convergence — Least Squares Plus"
description: "The five core concepts behind least-squares-plus: Measurement, Tolerance, locking with 0, Residual, redundancy, and Convergence."
---

# 2. Measurements, Tolerances, Residuals & Convergence

Every tool in `least-squares-plus` speaks the same small set of words. Learn them once here and the rest of the library reads naturally.

**Builds on:** [1. Why Measurements Disagree](./learn-why.html).

## Measurement {#measurement}

**The problem:** You need to feed raw numbers from the field or a spreadsheet into an adjustment without mixing them up with the final cleaned-up answers.

**The concept:** A **Measurement** is a raw field value fed into an adjustment — such as a side length, a **Bearing**, a horizontal distance, or a sensor reading.

In code, a Measurement is often written as a small object pairing its measured value with how much wiggle room (allowed error) it has: `{ value: 4.1, tolerance: 0.1 }`.

::: details Common textbook names for these terms
Surveying and statistics textbooks sometimes use slightly different words for the same ideas:

- A **Measurement** is sometimes called an *observation*.
- A **Bearing** is sometimes called an *azimuth*.
- A **Fixed Point** is sometimes called a *control point*.

This site uses **Measurement**, **Bearing**, and **Fixed Point** consistently everywhere.
:::

## Tolerance {#tolerance}

**The problem:** Not every tool is equally accurate. A total station or steel tape might be good to a few millimetres, while a paced estimate could be off by half a metre. Letting the solver move both by the exact same amount would be unfair.

**The concept:** A **Tolerance** is the expected wiggle room on a Measurement, written in the *same units* as the Measurement itself.

- A **smaller Tolerance** tells the solver: "I trust this reading — keep it close to what I typed."
- A **larger Tolerance** tells the solver: "This reading is rougher — you may stretch it more."

For example, compare three runs of [`adjustRightTriangle`](./api.html#adjustrighttriangle) on the same triangle (`a = 3.0`, `b = 4.1`, `c = 5.0`):

| Tolerance setup | Adjusted `a` | Adjusted `b` | Adjusted `c` |
| --- | --- | --- | --- |
| Equal wiggle room (`0.1` each) | 2.976 m | 4.068 m | 5.040 m |
| Locked `c` (`0.1, 0.1, 0`) | 2.953 m | 4.035 m | 5.000 m |
| Tight `a`, loose `b`, locked `c` (`0.02, 0.2, 0`) | 2.999 m | 4.001 m | 5.000 m |

Notice the third row: giving `b` ten times more wiggle room than `a` lets `b` absorb almost the entire adjustment while `a` barely moves.

<figure class="docs-figure-wrap">
  <DocsVisual name="triangle-tolerance" />
  <figcaption>

**Try it:** Drag the **Tolerance** sliders for sides `a` and `b`, or lock diagonal `c` (`tolerance: 0`). The bar chart on the right shows how much each side shifts (its **Residual**) in metres and millimetres.

  </figcaption>
</figure>

::: details Does Tolerance have to be exact?
Only the **ratios** between your Tolerances change the adjusted values. Setting Tolerances to `0.1` and `0.2` produces the exact same adjusted sides as `1` and `2`. Using real units (like metres or degrees) keeps the solver's final `cost` meaningful and helps Huber's cutoff behave properly, which you will meet in [3. L2 vs L1 vs Huber](./learn-loss.html).
:::

## Locking a Measurement (`tolerance: 0`) {#locking}

**The problem:** Sometimes a number is already known from a survey mark, plan sheet, or calibration certificate. It must not budge during the adjustment.

**The concept:** Setting a Measurement's Tolerance to `0` **locks** it in place. The solver holds that value exact while letting the remaining free Measurements adjust around it.

You saw this in the middle row of the table above: with `c: { value: 5.0, tolerance: 0 }`, side `c` stays at `5.000 m` (to roughly 12 decimal places).

## Residual {#residual}

**The problem:** After an adjustment finishes, you need a quick way to check how much each raw reading had to move.

**The concept:** A **Residual** is the correction added to a Measurement to reach its adjusted value:

```text
residual = adjusted - observed
```

- A **positive** Residual means the adjusted value is *bigger* than your original reading.
- A **negative** Residual means the adjusted value is *smaller* than your original reading.
- A Residual of **0** means the reading did not move at all.

Always check your Residuals against your expected Tolerance. If a tape reading has a Tolerance of `0.02 m` and its Residual comes back as `-0.45 m`, something is wrong — usually a typo or a misread mark.

### Standardized Residual (`residual / tolerance`) {#standardized-residual}

**The concept:** Dividing a Residual by its Tolerance gives its **standardized residual** — how many Tolerances away a Measurement moved:

```text
standardizedResidual = residual / tolerance
```

Because the units cancel out, you can compare bearings in degrees, distances in metres, and sensor readings in volts on the same scale:

- Between `-1` and `+1`: the reading moved less than its expected wiggle room.
- Past `±2` or `±3`: worth checking for a typo, bumped peg (survey stake knocked out of place), or misread mark.
- Locked Measurements (`tolerance: 0`): always report `0` (never `NaN` or `Infinity`).

In [`adjustTraverse`](./api.html#adjusttraverse) and [`adjustNetwork`](./api.html#adjustnetwork), the solver divides by the *effective* Tolerance (after applying `distanceScaling: 'proportional'` or `lockBearings`). In [`fitPolygon`](./api.html#fitpolygon), each corner reports `distance / tolerance` (always zero or positive).

## Redundancy (more Measurements than unknowns) {#redundancy}

**The problem:** You take just enough readings to calculate an answer — for example, two sides of a right-angle triangle, or two X/Y points for a straight line. You get an answer, yet you have zero way to tell if a reading contained a typo.

**The concept:** **Redundancy** means having *more* Measurements than you strictly need to solve for your unknown numbers.

- A right-angle triangle needs **2** sides to compute the third. Measuring all **3** gives 1 extra check.
- A straight line needs **2** points to draw. Measuring **6** points gives 4 extra checks.

Extra Measurements give the solver room to cross-check your data and reveal big Residuals when something disagrees.

## When you can enter a Measurement twice {#duplicates}

In the field, you often measure the same distance, angle, or point twice as a check. Whether you can simply paste both rows depends on which function you call:

| Function | Duplicate rows work directly? | What to do |
| --- | --- | --- |
| [`adjustNetwork`](./api.html#adjustnetwork) | **Yes** | Add another **Leg** with the same `from` and `to` Stations. |
| [`fitLinear`](./api.html#fitlinear), [`fitLinearL1`](./api.html#fitlinearl1), [`fitPolynomial`](./api.html#fitpolynomial), [`fitNonlinear`](./api.html#fitnonlinear) | **Yes** | Repeat the same `x` value with each measured `y` reading. |
| [`adjust`](./api.html#adjust) | **Yes** | Include both readings in your input list and repeat the same formula output twice. |
| [`adjustTraverse`](./api.html#adjusttraverse) | **No** | A **Traverse** chains **Legs** end-to-end. A duplicate row adds an extra leg instead of a re-check — average first, or use [`adjustNetwork`](./api.html#adjustnetwork). |
| [`adjustRightTriangle`](./api.html#adjustrighttriangle) | **No** | Accepts one `{ a, b, c }` object. Average repeat readings first, or pass them to [`adjust`](./api.html#adjust). |
| [`fitPolygon`](./api.html#fitpolygon) | **No** | Pairs measured corners one-to-one with target corners. Average repeat corners first, or duplicate both the measured and target entry. |

## Convergence {#convergence}

**The problem:** Many simple solvers only stop when a residual hits exactly zero. Real-world Measurements almost never hit zero residual because of normal wobble, so those solvers keep spinning until they hit a step limit.

**The concept:** **Convergence** is the point where further solver steps change the answer by less than a tiny threshold, ending the adjustment cleanly without waiting for `maxIterations`.

Every helper — including [`adjust`](./api.html#adjust) and [`adjustRightTriangle`](./api.html#adjustrighttriangle) — returns four diagnostic fields so you always know how the run ended:

| Field | What it tells you |
| --- | --- |
| `converged` | `true` if the solver settled cleanly before hitting `maxIterations`. |
| `stopReason` | Which rule stopped the solver: `'cost-tolerance'`, `'step-tolerance'`, `'gradient-tolerance'`, or `'max-iterations'`. |
| `iterations` | How many adjustment rounds the solver took to settle. |
| `cost` | The solver’s total weighted disagreement **score**. Every free Measurement contributes based on `residual / tolerance`; smaller means closer agreement, and `0` means an exact fit with zero corrections needed. |

### Tuning the stopping thresholds {#stopping-options}

The default thresholds work for almost every problem. You can pass any of these options when you want tighter or looser control:

- `costTolerance` (default `1e-12`): stops when the overall score stops shrinking.
- `stepTolerance` (default `1e-10`): stops when the proposed parameter tweak becomes tiny.
- `gradientTolerance` (default `1e-10`): stops when the slope of the score reaches flat ground.
- `maxIterations` (default `100`): safety cap on the number of rounds.

### Working example with `adjust()` {#adjust-example}

Here is the same locked-hypotenuse triangle written with the general [`adjust`](./api.html#adjust) function. Notice how the formula links the first two Measurements (`a` and `b`) to the third (`c`):

```js
import { adjust } from 'least-squares-plus';

const adj = adjust(
  [
    { value: 3.0, tolerance: 0.1 },
    { value: 4.1, tolerance: 0.1 },
    { value: 5.0, tolerance: 0 },
  ],
  ([a, b]) => Math.hypot(a, b),
);

console.log(adj);
```

Exact output from Node 22:

```text
{
  "adjusted": [
    2.952547913912442,
    4.035153134151926,
    5.000000000000483
  ],
  "residuals": [
    -0.0474520860875578,
    -0.06484686584807342,
    4.831690603168681e-13
  ],
  "standardizedResiduals": [
    -0.474520860875578,
    -0.6484686584807342,
    0
  ],
  "cost": 0.6456816484379027,
  "converged": true,
  "stopReason": "step-tolerance",
  "iterations": 12
}
```

::: details How does the solver find the best answer? (Zero matrices needed)
Imagine standing on a foggy hillside where your height represents the total disagreement (`cost`). Your goal is to walk down to the bottom of the valley.

At each round, the solver checks which direction slopes downhill and tries a step there. This method is called **Levenberg-Marquardt**:

- If a big, confident step lowers the score, it takes it and steps more boldly next round.
- If a step overshoots and raises the score, it shrinks the step and tries a more careful downhill direction.
- When the ground flattens out or the steps become tiny, it stops and reports `converged: true`.

That simple try-and-adjust loop handles both straight-line problems and curved formulas like triangles and surveying loops.
:::

<div id="non-linear"></div>

::: details Why is a right triangle called a “curved” (non-linear) problem?
A triangle has three straight sides, so it sounds linear at first glance. What makes it “curved” is the formula linking the sides: `a² + b² = c²`. Just like `y = x²` bends into a curve rather than a straight line, squaring each side curves the error valley.

Because the valley slopes change as you move, the solver cannot jump straight to the bottom in one formula. It takes a handful of small downhill steps until it reaches Convergence.
:::

## Reading uncertainty & fit checks (`result.stats`) {#stats-and-checks}

When you run a default `'l2'` adjustment with extra checks (`degreesOfFreedom > 0`), every result includes a `stats` summary so you can tell whether your **Tolerances** match the real scatter in your **Measurements**:

| Field | What it tells you |
| --- | --- |
| `degreesOfFreedom` | How many extra **Measurements** you have beyond the minimum needed to solve (`free readings - free unknowns`). |
| `sigma0` | Reference standard error (`√(cost / degreesOfFreedom)`). Near **`1.0`** means your **Residuals** match your stated **Tolerances** well. |
| `chiSquare` | A two-tailed pass/fail test (`passes`, `pValue`, `lowerBound`, `upperBound`) checking whether `sigma0` is reasonable at your chosen `confidence` (default `0.95`). |
| `standardErrors` | Estimated spread (one standard error, roughly a 68% typical error range) on each adjusted value or parameter, shaped to match the helper's output. |
| `covarianceScale` | `'a-priori'` (default, uses your stated **Tolerances**) or `'a-posteriori'` (scales uncertainties by `sigma0` when `degreesOfFreedom > 0`). |
| `wTests` | Blunder-check score adjusted for local **Redundancy** (see [Behind the Math 6](./math-robust-diagnostics.html#statistical-checks)). |

On our locked-hypotenuse triangle (`a = 3.0 ± 0.1`, `b = 4.1 ± 0.1`, `c = 5.0` locked), there is `1` extra check (`degreesOfFreedom: 1`), `sigma0` is `0.8035` (comfortably near `1.0`), and the 95% chi-square test passes (`pValue: 0.4217`).

Under `'l1'` or Huber loss, `stats` still reports `degreesOfFreedom`, while the L2-only uncertainty fields are omitted because squared-error uncertainty formulas assume standard L2 weighting, not robust outlier reweighting. See the [API Reference](./api.html) for every field and type.

<div id="accuracy-and-shortcuts"></div>

::: details Accuracy, deliberate shortcuts, and cross-library checks
`least-squares-plus` stays tiny and zero-dependency by choosing simple, practical approximations where full geodetic or statistical suites go further. Here is where those shortcuts live:

- **Flat 2D Easting/Northing:** Surveying helpers assume a flat grid with no Earth curvature, ellipsoid model, or map-projection scale factor. That is accurate for property, fence, and site surveys, not continental geodesy.
- **Tiny L1 smoothing floor (`1e-6`):** Plain absolute value has a sharp V-shaped corner at zero **Residual** that makes downhill steps bounce. The solver rounds that corner with a tiny floor of `1e-6` on the scaled **Residual** (`|r / tol|`, equivalent to `1e-12` when squared). Against exact linear programming, answers still match to within about `1e-6`.
- **Estimated slopes when no `jacobian` is given:** When you do not supply exact formulas for how a model moves, the solver nudges each parameter up and down by a tiny step (`cbrt(eps) × max(1, |p|)`, about `6.06e-6` at scale 1) and takes the middle slope (central finite differences).
- **Unweighted `rSquared` on curve fits:** Even when you choose `'l1'` or Huber loss, `rSquared` (the share of spread in `y` explained by the line, from 0 to 1) still uses standard squared gaps. That number can look lower when the solver wisely ignores a huge outlier.
- **L2-only covariance and hypothesis tests:** Standard errors, covariance matrices, error ellipses, chi-square tests, and Baarda `wTest` scores are computed under `'l2'` loss only (omitted under `'l1'` and Huber).

Every solver domain is cross-checked against **NumPy 2.1.3** and **SciPy 1.15.2** in `scripts/cross-verify-scipy.py` and locked into Vitest regression tests:

| Domain | Independent reference | Max difference |
| --- | --- | --- |
| Linear L2 (unweighted / weighted) | `numpy.polyfit` & normal equations | `1.2e-15` / `1.4e-10` |
| Polynomial L2 (degrees 2, 3, 5) | `numpy.polyfit` | `8.2e-12` – `1.3e-10` |
| 1D L1 & Linear L1 | `numpy.median` & SciPy HiGHS LP | `3.0e-12` / `5.3e-7` |
| Linear Huber (`k = 1.345`) | `scipy.optimize.least_squares` | `1.7e-7` |
| Nonlinear curve (exp decay) | `scipy.optimize.least_squares` (LM) | `2.0e-9` |
| Right triangle (locked / free) | `scipy.optimize.least_squares` | `2.1e-6` / `1.4e-9` |
| Closed traverse & multi-loop network | `scipy.optimize.least_squares` | `1.1e-8` – `9.7e-6` |
| Rigid polygon fit (L2 / Huber) | Kabsch SVD & SciPy Huber | `0` (exact) / `3.5e-8` |

Notice that the two `2e-6`–`9.7e-6` gaps come from penalty-enforced locked constraints (`tolerance: 0` or `lockBearings: true`), not a mismatch in the underlying equations.
:::

Next up: see how the solver treats small noise versus big typos in [3. L2 vs L1 vs Huber](./learn-loss.html).

*Curious how damping and stopping rules work inside the solver?* Read [Behind the Math 5: Taking Safe Steps](./math-iterations.html).
