---
title: "1. Why Squaring Works: The Bell Curve — Least Squares Plus"
description: Why squaring residuals isn't arbitrary, how independent measurement errors form a bell curve, and how Tolerances put mixed units onto one shared scale.
---

# 1. Why Squaring Works: The Bell Curve

When you first meet least squares, one rule feels suspicious: **why square every Residual** before adding them up? Why not just add their sizes without squaring?

The short answer is **probability**. Squaring comes directly from how small, random **Measurement** errors pile up in the real world.

**Builds on:** [1. Why Measurements Disagree](./learn-why.html), [2. Core Concepts](./learn-core.html), and [3. L2 vs L1 vs Huber](./learn-loss.html).

## Many tiny nudges make a bell curve {#bell-curve}

Suppose you measure a hallway with a tape measure. No real reading is perfect. A dozen tiny things nudge your reading slightly high or slightly low:

- how hard you pull the tape
- slight warmth expanding the steel
- reading between two millimetre ticks
- setting the hook slightly crooked

Each nudge is small and random. Most of the time, some nudges push high while others push low, so they mostly cancel out. Only rarely do *all* of them line up in the same direction.

When lots of tiny independent nudges add together, the readings pile up into a symmetric hump: tall in the middle (near the true value) and fading smoothly toward zero on both sides. Statisticians call this a **normal distribution**, or more casually, a **bell curve**.

The height of the bell curve at any spot tells you **how likely** a reading is to land there. Readings close to the true value sit near the tall peak (very likely). Readings far away sit near the low outer edges (very unlikely).

## How Tolerances set the width of the bell curve {#tolerances-as-weights}

Your **Tolerance** controls how wide or narrow that bell curve is for a single **Measurement**:

- A **tight Tolerance** (like `0.05 m`) means a narrow, steep bell curve. A `0.20 m` miss is four Tolerances away — very unlikely.
- A **loose Tolerance** (like `0.50 m`) means a wide, flat bell curve. A `0.20 m` miss is only `0.4` Tolerances away — completely normal.

Because you divide each **Residual** by its **Tolerance**, the units cancel out:

- A distance **Residual** in metres divided by a distance **Tolerance** in metres is a pure, unitless number.
- A **Bearing** (compass angle) **Residual** in degrees divided by a **Bearing** **Tolerance** in degrees is also a pure, unitless number.

That lets the solver weigh metres and degrees together on one fair scale.

## From "most likely answer" to "smallest sum of squares" {#most-likely}

Now flip the problem around. Suppose you already have several **Measurements** in your notebook, and you want the *single most likely* true value. In textbooks, that idea is called **maximum likelihood**.

Two simple rules of arithmetic connect the bell curve straight to least squares:

1. **Independent chances multiply.** Think of flipping a coin: getting one head has chance `1/2`, so getting two heads in a row has chance `1/2 × 1/2 = 1/4`. In the same way, to score how believable a candidate answer is, you **multiply** the bell-curve heights at every **Measurement's** **Residual**.
2. **Multiplying powers adds their exponents.** Remember from school that `10² × 10³ = 10^(2 + 3)`. The bell curve's height drops off smoothly as a negative power of `(Residual / Tolerance)²` — moving twice as far away makes the chance drop much faster than twice as fast, because lining up twice as many random nudges in one direction is exponentially rarer.

Put those two rules together:

- **Multiplying bell-curve chances** turns into
- **Adding up `- (Residual / Tolerance)²`** in the exponent.

To make the combined chance as **big** as possible, you want that negative penalty total to be as **small** as possible. In other words: **minimize the sum of `(Residual / Tolerance)²`**.

That is why squaring is not an arbitrary choice. Under bell-curve wobble, least squares gives the mathematically *most likely* answer.

Look at how squaring treats a fixed `+0.20 m` **Residual** across three different **Tolerances**:

| Measurement type | Tolerance | Sample Residual | Standardized (`r / tol`) | Squared penalty `(r / tol)²` |
| --- | --- | --- | --- | --- |
| Tight tape reading | `0.05 m` | `+0.20 m` | `4.00` | `16.00` |
| Balanced reading | `0.15 m` | `+0.20 m` | `1.33` | `1.78` |
| Loose pace estimate (counting footsteps) | `0.50 m` | `+0.20 m` | `0.40` | `0.16` |

Even though all three readings missed by the exact same `0.20 m`, the tight reading carries **100× more penalty** (`16.00` vs `0.16`) than the loose estimate.

<figure class="docs-figure-wrap">
  <DocsVisual name="bell-curve-weights" />
  <figcaption>

**Try it:** Slide the **Tolerance** from tight (`0.05 m`) to loose (`0.50 m`). Watch the bell curve widen on the left while the squared penalty curve flattens on the right. The red dot tracks a fixed `+0.20 m` **Residual**.

  </figcaption>
</figure>

::: details The formal algebra (maximum likelihood and Gaussian noise)
Suppose we have $m$ independent **Measurements** $y_1, \dots, y_m$ with model predictions $\hat{y}_i(p)$ at unknown parameters $p \in \mathbb{R}^n$, **Residuals** $r_i(p) = \hat{y}_i(p) - y_i$, and known **Tolerances** $t_i > 0$.

In statistics textbooks, each **Tolerance** $t_i$ plays the role of the Gaussian standard deviation $\sigma_i$. Under independent zero-mean normal errors, the probability density of reading $i$ is:

$$p_i = \frac{1}{t_i\sqrt{2\pi}} \exp\!\left(-\frac{1}{2}\left(\frac{r_i}{t_i}\right)^2\right)$$

Because the $m$ readings are independent, their joint likelihood is the product of all $m$ densities:

$$L(p) = \prod_{i=1}^{m} p_i = \left(\prod_{i=1}^{m} \frac{1}{t_i\sqrt{2\pi}}\right) \exp\!\left(-\frac{1}{2}\sum_{i=1}^{m}\left(\frac{r_i(p)}{t_i}\right)^2\right)$$

Taking the natural logarithm $\ln L(p)$ preserves the exact location of the peak while turning the product into a sum. Because every $t_i$ is fixed, the leading factor is a constant $C$ that does not depend on $p$:

$$\ln L(p) = C - \frac{1}{2}\sum_{i=1}^{m}\left(\frac{r_i(p)}{t_i}\right)^2$$

Maximizing $\ln L(p)$ is mathematically identical to minimizing the weighted sum of squares $\sum_{i=1}^{m} (r_i(p) / t_i)^2$.

*Note on `cost`:* Inside the solver's derivative math, keeping the $\frac{1}{2}$ factor is convenient because it cancels a factor of $2$ when differentiating squares. In user-facing results, `least-squares-plus` reports `cost` without that constant half: $\text{cost}_{\text{L2}} = \sum_{i=1}^{m} u_i^2$ over free **Measurements**, where $u_i = r_i / t_i$ is the standardized residual.
:::

## When the bell curve breaks down {#when-it-breaks}

The bell-curve story works well for small, everyday random wobble. It breaks down when a reading contains a **big mistake** — like typing `5.00` instead of `4.00`, or measuring to the wrong survey peg (wooden marker stake).

Bell curves drop close to zero very quickly at their far edges. They treat a `10× Tolerance` miss as nearly impossible, so L2 tries desperately to shrink that giant square (`10² = 100`), pulling healthy readings off course. When typos or field mistakes might be hiding in your data, switch to `loss: 'l1'` or `loss: { type: 'huber' }` as shown in [3. L2 vs L1 vs Huber](./learn-loss.html).

::: tip Ready for the next step?
Now that you know *why* we minimize the sum of squares, see how the computer actually finds the best numbers: [2. Do You Really Need Matrices?](./math-matrices.html).
:::
