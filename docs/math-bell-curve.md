---
title: "1. Why Squaring Works: The Bell Curve — Least Squares Plus"
description: Why squaring residuals isn't arbitrary, how independent measurement errors form a bell curve, and how Tolerances put mixed units onto one shared scale.
---

# 1. Why Squaring Works: The Bell Curve

When you first meet least squares, one rule feels suspicious: **why square every Residual** before adding them up? Why not just add their sizes without squaring?

The short answer is **probability**. Squaring drops straight out of how small, random **Measurement** errors pile up in the real world.

**Builds on:** [1. Why Measurements Disagree](./learn-why.html), [2. Core Concepts](./learn-core.html), and [3. L2 vs L1 vs Huber](./learn-loss.html).

## Many tiny nudges make a bell curve {#bell-curve}

Suppose you measure a hallway with a tape measure. No real reading is perfect. A dozen tiny things nudge your reading slightly high or slightly low:

- how hard you pull the tape
- slight warmth expanding the steel
- reading between two millimetre ticks
- setting the hook slightly crooked

Each nudge is small and random. Most of the time, some nudges push high while others push low, so they mostly cancel out. Only rarely do *all* of them line up in the same direction.

When lots of tiny independent nudges add together, the readings pile up into a symmetric hump: tall in the middle (near the true value) and tapering smoothly on both sides. Statisticians call this a **normal distribution**, or more casually, a **bell curve**.

## From "most likely answer" to "smallest sum of squares" {#most-likely}

Now flip the problem around. Suppose you already have several **Measurements** in your notebook, and you want the *single most likely* true value. In textbooks, that idea is called **maximum likelihood**.

Each **Measurement** sits on a bell curve centered at the true value. To score how believable a candidate answer is, you multiply the heights of the bell curve at every **Residual** (how far the answer sits from each **Measurement**).

Here is the neat trick: the bell curve's formula uses an exponential ($e^{-\text{something}^2}$). When you multiply exponentials together, their exponents simply **add up**.

So:

- **Multiplying bell-curve chances** becomes
- **Adding up `- (Residual / Tolerance)²`**!

To make the combined chance as **big** as possible, you want the total negative penalty to be as **small** as possible. In other words: **minimize the sum of `(Residual / Tolerance)²`**.

That is why squaring isn't a guess or a tradition. Under bell-curve wobble, least squares is literally the mathematically *most likely* answer.

::: details The algebra in 4 short lines
For a single **Measurement** $y_i$ with true value $\hat{y}_i$, **Residual** $r_i = \hat{y}_i - y_i$, and **Tolerance** $t_i$, the bell curve density is:

$$p_i \propto \exp\!\left(-\frac{1}{2}\left(\frac{r_i}{t_i}\right)^2\right)$$

For $n$ independent **Measurements**, the combined likelihood multiplies all $n$ densities together:

$$L = \prod_{i=1}^{n} p_i \propto \exp\!\left(-\frac{1}{2}\sum_{i=1}^{n}\left(\frac{r_i}{t_i}\right)^2\right)$$

Taking the natural log turns the product into a sum (and keeps the peak in the exact same place):

$$\ln L = \text{constant} - \frac{1}{2}\sum_{i=1}^{n}\left(\frac{r_i}{t_i}\right)^2$$

Maximizing $\ln L$ is 100% identical to minimizing $\sum (r_i / t_i)^2$.
:::

## How Tolerances act as weights {#tolerances-as-weights}

A **Tolerance** sets the width of the bell curve for a single **Measurement**:

- A **tight Tolerance** (like `0.05 m`) means a narrow, steep bell curve. A `0.20 m` miss is four Tolerances away — very unlikely!
- A **loose Tolerance** (like `0.50 m`) means a wide, flat bell curve. A `0.20 m` miss is only 0.4 Tolerances away — completely normal!

Look at what squaring does to those two numbers:

| Measurement type | Tolerance | Sample Residual | Standardized (`r / tol`) | Squared penalty `(r / tol)²` |
| --- | --- | --- | --- | --- |
| Tight tape reading | `0.05 m` | `+0.20 m` | `4.0` | `16.00` |
| Balanced reading | `0.15 m` | `+0.20 m` | `1.33` | `1.78` |
| Loose pace estimate | `0.50 m` | `+0.20 m` | `0.40` | `0.16` |

Even though all three readings missed by the exact same `0.20 m`, the tight reading carries **100× more penalty** (`16.00` vs `0.16`) than the loose estimate!

Dividing by **Tolerance** also solves the **mixed-units problem**. A distance **Residual** in metres divided by a distance **Tolerance** in metres is a pure, unitless number. A **Bearing** **Residual** in degrees divided by a **Bearing** **Tolerance** in degrees is also a pure, unitless number. That lets the solver balance metres and degrees inside one fair sum.

<figure class="docs-figure-wrap">
  <DocsVisual name="bell-curve-weights" />
  <figcaption>

**Try it:** Slide the **Tolerance** from tight (`0.05 m`) to loose (`0.50 m`). Watch the bell curve widen on the left while the squared penalty curve flattens on the right. The red dot tracks a fixed `+0.20 m` **Residual**.

  </figcaption>
</figure>

## When the bell curve breaks down {#when-it-breaks}

The bell-curve story works brilliantly for small, everyday random wobble. It breaks down when a reading contains a **gross blunder** — like typing `5.00` instead of `4.00`, or reading the wrong peg.

Bell curves have very thin tails. They treat a `10× Tolerance` miss as nearly impossible, so L2 bends over backwards trying to shrink that giant square (`10² = 100`). When blunders might be hiding in your data, switch to `loss: 'l1'` or `loss: { type: 'huber' }` as shown in [3. L2 vs L1 vs Huber](./learn-loss.html).

::: tip Ready for the next step?
Now that you know *why* we minimize the sum of squares, see how the computer actually finds the best numbers: [2. Do You Really Need Matrices?](./math-matrices.html).
:::
