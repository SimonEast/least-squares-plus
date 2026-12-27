---
title: 1. Why Measurements Disagree — Least Squares Plus
description: Why real-world measurements never quite agree, when a simple average is enough, and why you need least squares when numbers are linked together.
---

# 1. Why Measurements Disagree

Every real-world measurement has a little wobble. Measure the same thing twice and you almost always get two slightly different numbers.

## The problem: reality is slightly messy {#the-problem}

No ruler, scale, stopwatch, or survey instrument is perfect. Small nudges creep in (gradually appear) every time you take a reading:

- **Surveying a fence boundary:** Tape tension, heat, and slope change a length by a few millimetres each time you pull it.
- **Weighing kitchen ingredients:** Digital scales wobble by a gram or two depending on where the bowl sits.
- **Timing a sensor or runner:** Reaction time and tiny clock drift turn five identical runs into five slightly different times.

When you measure **one** number five times — say, the width of a room — the fix is easy. You take the average.

## Where a simple average stops working {#where-averaging-stops}

Averaging breaks down the moment several numbers are **linked together by a rule**.

Picture a builder checking a square corner on a deck frame using a 3–4–5 right-angle triangle:

- Side `a` = `3.00 m`
- Side `b` = `4.10 m`
- Diagonal `c` = `5.00 m`

Pythagoras' theorem says the diagonal should be `√(3.00² + 4.10²) = 5.0804 m`. That does not match the `5.00 m` diagonal on the tape. All three numbers disagree with the rule at once.

You cannot simply average them together — they are different sides of the same frame. If you nudge only side `b` back to `4.00 m`, you assume side `a` and diagonal `c` had zero error. That may not be fair.

## The solution: share the adjustment fairly {#the-solution}

A **least squares** adjustment finds the smallest set of tweaks so every number satisfies the rule at the same time.

On that deck frame, holding the diagonal `c` fixed at `5.00 m` and letting sides `a` and `b` share the tweak with [`adjustRightTriangle`](./api.html#adjustrighttriangle) gives:

| Side | Measured | Adjusted | Change |
| --- | --- | --- | --- |
| `a` | 3.000 m | 2.953 m | -0.047 m |
| `b` | 4.100 m | 4.035 m | -0.065 m |
| `c` (held exact) | 5.000 m | 5.000 m | 0.000 m |

Check the rule on the adjusted sides: `2.9525² + 4.0352² = 25.000`, which matches `5.000² = 25.000`. Both flexible sides moved smoothly, and you can see exactly how much each one changed.

## The same idea works everywhere {#beyond-triangles}

Once you think of an adjustment as "make disagreeing numbers obey a rule with the smallest fair tweaks," the exact same method solves much bigger jobs:

- Closing a loop of surveyed fence lines back onto its starting peg.
- Drawing the single best-fit straight line or curve through noisy spreadsheet data.
- Snapping a measured building outline onto known plan corners without stretching it.
- Spotting a single mistyped reading before it ruins your final report.

Browse [Real-World Case Studies](./guide-cases.html) to see this idea used across surveying, science, and everyday data.

::: details Why is it called "least squares"?
Suppose one tweak is `+2 cm` and another is `-2 cm`. If you just added them up, they would cancel out to zero! Squaring each tweak first turns both into `4`, so every tweak counts as a positive cost. Making the sum of those squares as small as possible is why it is called *least squares*.

You will see when squaring helps — and when it hurts — in [3. L2 vs L1 vs Huber](./learn-loss.html).
:::

Next up: [2. Measurements, Tolerances, Residuals & Convergence](./learn-core.html) introduces the five core terms used by every calculator and function in this library.

*Curious why squaring works mathematically?* Read [Behind the Math 1: Why Squaring Works](./math-bell-curve.html).
