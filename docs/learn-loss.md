---
title: "3. L2 vs L1 vs Huber: Handling Noise and Blunders — Least Squares Plus"
description: Compare L2 (Least Squares), L1 (Least Absolute Error), and Huber loss using a tug-of-war analogy and a verified typo example.
---

# 3. L2 vs L1 vs Huber: Handling Noise and Blunders

One mistyped number can yank (pull sharply) a standard least-squares fit wildly off course. Choosing the right loss mode tells the solver how hard a big miss is allowed to pull.

**Builds on:** [Measurement](./learn-core.html#measurement), [Tolerance](./learn-core.html#tolerance), and [Residual](./learn-core.html#residual).

## The problem: one typo ruins an average {#tug-of-war}

Imagine measuring the width of a room five times with a tape measure that has a `0.02 m` (2 cm) wiggle room (allowed error):

`4.01, 4.00, 3.99, 4.02, 5.00`

The fifth number (`5.00`) is clearly a typo for `4.00`. If you take the ordinary average, you get `4.204 m` — more than 20 cm away from every real reading.

Think of the adjustment as a **tug-of-war**. Every Measurement pulls the final answer toward itself. The **loss mode** decides how hard each rope is allowed to pull.

## L2 (Least Squares) — the spring rope {#l2}

**L2 (Least Squares)** minimizes the sum of *squared* weighted [Residuals](./learn-core.html#residual). It is the default across this library (`loss: 'l2'`).

- **How it pulls:** Like a stretched spring. Being twice as far away makes the pull twice as strong, and makes the squared penalty **four times** bigger.
- **Best for:** Clean data with small, normal wobble and no big typos.
- **Weak spot:** One reading that is 10 units off creates a penalty of `100`, so it dominates the tug-of-war and drags good readings off track.

## L1 (Least Absolute Error) — the equal tug {#l1}

**L1 (Least Absolute Error)** minimizes the sum of plain absolute weighted [Residuals](./learn-core.html#residual) (`loss: 'l1'`, or [`fitLinearL1`](./api.html#fitlinearl1)).

- **How it pulls:** Every Measurement pulls with the same steady force regardless of how far away it sits.
- **Best for:** Field sheets or spreadsheets that might contain a single gross blunder or mistyped digit.
- **Effect:** Four good readings easily out-vote one wild typo, so the typo barely moves the final answer.

## Huber — best of both worlds {#huber}

**Huber** blends L2 and L1 using a cutoff named `k` (default `k = 1.345`, passed as `loss: { type: 'huber', k: 1.345 }`):

- **Inside the cutoff** (`|standardizedResidual| ≤ k`): it behaves like **L2**, smoothing small random noise gently.
- **Past the cutoff** (`|standardizedResidual| > k`): it caps the pull like **L1**, so a big typo cannot take over.

Here `standardizedResidual` is `residual / tolerance` — how many Tolerances away a Measurement moved (see [Standardized Residual](./learn-core.html#standardized-residual)).

On the room-width example above (with `tolerance: 0.02` on every reading), the cutoff sits at `1.345 × 0.02 = 0.0269 m`. Here is what each mode produces in Node 22:

| Loss mode | Adjusted room width | What happened |
| --- | --- | --- |
| **L2** (ordinary average) | 4.204 m | Pulled 20 cm high by the `5.00` typo |
| **L1** (median) | 4.010 m | Good readings out-voted the typo |
| **Huber** (`k = 1.345`) | 4.012 m | Capped the typo and smoothed the good readings |

## Side-by-side comparison on a line with one typo {#worked-example}

Suppose a lab sensor follows the true line `y = 2x + 1`. Five readings are close, and the reading at `x = 4` was accidentally typed as `19.0` instead of `9.0`.

```js
import { fitLinear, fitLinearL1 } from 'least-squares-plus';

const sensor = {
  x: [0, 1, 2, 3, 4, 5],
  y: [1.0, 3.1, 4.9, 7.0, 19.0, 11.1],
};

const l2 = fitLinear(sensor, { loss: 'l2' });
const l1 = fitLinearL1(sensor);
const huber = fitLinear(sensor, { loss: { type: 'huber', k: 1.345 } });

console.log({
  l2: { slope: l2.slope, intercept: l2.intercept },
  l1: { slope: l1.slope, intercept: l1.intercept },
  huber: { slope: huber.slope, intercept: huber.intercept },
});
```

Exact results from Node 22 (true line has slope `2.00`, intercept `1.00`):

| Method | Slope | Intercept | Residual at typo (`x = 4`) |
| --- | --- | --- | --- |
| True line (no typo) | 2.000 | 1.000 | — |
| [`fitLinear`](./api.html#fitlinear) (`loss: 'l2'`) | 2.866 | 0.519 | -7.018 |
| [`fitLinearL1`](./api.html#fitlinearl1) (`loss: 'l1'`) | 2.020 | 1.000 | -9.920 |
| [`fitLinear`](./api.html#fitlinear) (`huber, k: 1.345`) | 2.176 | 0.902 | -9.395 |

Look at the residual at `x = 4`: L2 tries so hard to shrink the typo that it tilts the whole line upward (slope `2.866`). L1 stays right on the true line (slope `2.020`) and puts the full `-9.920` residual where the typo actually lives. Huber sits safely between the two.

<figure class="docs-figure-wrap">
  <DocsVisual name="loss-slider" />
  <figcaption>

**Try it:** Drag the outlier reading at `x = 4` up and down. Watch **L2** swing hard toward the spike while **L1** stays locked on the clean points and **Huber** bends only slightly.

  </figcaption>
</figure>

## Which loss mode should I pick? {#when-to-pick}

| Situation | Good starting choice |
| --- | --- |
| Clean surveying or lab data you already checked | **L2** (`'l2'`) |
| Hunting for a single big blunder or bad field reading | **L1** (`'l1'`) |
| Everyday sensor or spreadsheet data with occasional spikes | **Huber** (`{ type: 'huber', k: 1.345 }`) |

On a single repeated measurement like this room width, **L2** literally equals the **mean** (ordinary average), and **L1** literally equals the **median** (middle value). On multi-variable problems like lines or surveying loops, the same tug-of-war idea carries straight over: L2 acts like a weighted average, and L1 acts like a weighted median.

## Why L2 beats L1 once blunders are removed {#why-l2-beats-l1}

If L1 shrugs off (mostly ignores) typos, why not leave L1 turned on all the time? On clean data with normal random wobble, **L2 is the better final fit** for three reasons:

- **Uses every reading smoothly:** L2 balances information from every Measurement in your table. L1 mainly leans on the middle readings and ignores exact small differences among the rest.
- **Lowest scatter:** When readings have typical bell-curve noise, L2 produces the tightest, most repeatable estimate across repeated surveys or lab runs.
- **One unique, smooth answer:** L2 has a single smooth valley floor, so tiny nudges in your data produce tiny nudges in the answer. With L1, an even number of readings can create a flat tie between two middle values, where a tiny nudge jumps the answer from one reading to another.

A practical habit is to run **L1** first to spot any giant Residuals, fix or check those suspect readings against your field notes, and then run **L2** on the cleaned data.

::: details Why is the default Huber cutoff `k = 1.345`?
With typical bell-curve noise, setting `k = 1.345` keeps roughly 95% of the smoothing efficiency of plain L2 while still protecting you from wild typos. If your data is noisier or you have set loose Tolerances, Huber checks `|residual / tolerance|` — so always set realistic Tolerances when using Huber.
:::

::: tip See it on real problems
Explore [Real-World Case Studies](./guide-cases.html) for surveying blunder-hunting, rainfall gauge spikes, and lab drift examples — or continue straight to [4. Lines & Curves](./learn-curves.html).
:::

*Curious how the solver runs L1 and Huber using the same least-squares engine?* Read [Behind the Math 6: Outliers & Locked Values](./math-robust-diagnostics.html).
