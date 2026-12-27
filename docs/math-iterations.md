---
title: "5. Taking Safe Steps: Damping & Convergence — Least Squares Plus"
description: Why pure Gauss-Newton jumps can overshoot on curved problems, how Levenberg-Marquardt damping adapts automatically, and the four stopReason rules in src/core/solver.ts.
---

# 5. Taking Safe Steps: Damping & Convergence

In [4. Straightening Curves](./math-linearization.html), we replaced a curved problem with a tiny flat patch and jumped to the bottom of that patch.

When you are already close to the answer, that jump lands right on target. When you start far away — or on a sharply curving hill — that jump can **overshoot** and land somewhere *worse* than where you started.

**Builds on:** [4. Straightening Curves: Taylor & Sensitivities](./math-linearization.html).

## Why bold jumps can overshoot {#gauss-newton-overshoot}

Taking the full flat-patch jump every round is called **Gauss-Newton** in textbooks.

Picture standing near the lip of a curved canyon looking down through thick fog. Your local flat patch slopes gently downward, so a bold flat-patch rule tells you: *"Walk 50 metres that way!"*

If the canyon curves sharply, walking 50 metres in a straight line launches you straight across the valley and **up the far wall**. Your total disagreement (`cost`) goes *up* instead of down.

## Levenberg-Marquardt: a built-in safety leash {#lm-damping}

`least-squares-plus` adds a safety leash called **damping** (often written with the Greek letter **`λ`**, configurable via `initialDamping`, default `1e-3`). This combination of bold jumps and cautious downhill steps is called **Levenberg-Marquardt** in textbooks.

Think of `λ` as a dial between two ways of walking:

- **Small `λ` (loose leash):** trusts the flat-patch model and takes bold **Gauss-Newton** jumps straight toward the valley bottom. Fast!
- **Large `λ` (tight leash):** shortens the step and hugs the steepest downhill direction (gradient descent). Slower, yet almost always goes downhill.

At each round inside `src/core/solver.ts`, the solver tries a candidate step and checks whether the weighted squared error actually dropped:

1. **Step made the score worse** (or produced `NaN`/`Infinity`):
   - **Reject the step** and stay put.
   - **Tighten the leash:** multiply `λ` by **`10`** (capped at `1e16`) and retry (up to `24` retries per round).
2. **Step improved the score:**
   - **Accept the step** and move to the new position.
   - Compare the *actual* drop to what the flat patch *predicted* (`gainRatio = actualReduction / predictedReduction`):
     - Better than `75%` of the prediction (`gainRatio > 0.75`): **loosen the leash** (`λ = λ / 3`, floored at `1e-12`) to speed up.
     - Worse than `25%` of the prediction (`gainRatio < 0.25`): **tighten the leash** (`λ = λ * 2`) to stay safe.

::: details How `λ` sits inside the Householder QR grid
Instead of modifying the normal equations, `src/core/solver.ts` stacks a tiny damping block directly beneath the weighted sensitivity grid and hands the whole block to `solveLeastSquaresQR`:

$$\begin{bmatrix} J_w \\ \sqrt{\lambda}\,D \end{bmatrix} \Delta p = \begin{bmatrix} -r_w \\ 0 \end{bmatrix}$$

Here $D$ is the Marquardt column-scaling diagonal ($d_j = \|J_w[:, j]\|_2$, or `1` if a column is tiny), so unknowns with completely different units — like metres and degrees — get damped evenly.
:::

## How the solver knows when to stop {#stop-reasons}

Real-world **Measurements** rarely agree to zero error, so the solver cannot wait for `cost === 0`. Instead, `src/core/solver.ts` checks **four stopping rules** and reports whichever one fired in `stopReason`:

| `stopReason` | Default option | Everyday meaning | `converged` |
| --- | --- | --- | --- |
| `'cost-tolerance'` | `costTolerance: 1e-12` | The total weighted disagreement score stopped shrinking. | `true` |
| `'step-tolerance'` | `stepTolerance: 1e-10` | The next proposed tweak is so tiny that moving further changes nothing meaningful. | `true` |
| `'gradient-tolerance'` | `gradientTolerance: 1e-10` | The slope of the valley floor is essentially flat. | `true` |
| `'max-iterations'` | `maxIterations: 100` | Hit the safety cap on rounds before settling. | `false` |

Let's see three of these triggers live in Node 22:

```js
import { adjust, adjustRightTriangle } from 'least-squares-plus';

// 1. Already an exact 3-4-5 triangle -> flat floor immediately (0 iterations)
const exact = adjustRightTriangle({
  a: { value: 3, tolerance: 0.1 },
  b: { value: 4, tolerance: 0.1 },
  c: { value: 5, tolerance: 0 },
});
console.log({
  converged: exact.converged,
  stopReason: exact.stopReason,
  iterations: exact.iterations,
  cost: exact.cost,
});
// { converged: true, stopReason: 'gradient-tolerance', iterations: 0, cost: 0 }

// 2. Noisy triangle capped at 1 round -> hits safety cap
const capped = adjust(
  [
    { value: 3.0, tolerance: 0.1 },
    { value: 4.1, tolerance: 0.1 },
    { value: 5.0, tolerance: 0.1 },
  ],
  ([a, b]) => Math.hypot(a, b),
  { maxIterations: 1 },
);
console.log({
  converged: capped.converged,
  stopReason: capped.stopReason,
  iterations: capped.iterations,
});
// { converged: false, stopReason: 'max-iterations', iterations: 1 }
```

::: details Exact stopping formulas in `src/core/solver.ts`
- **Cost check:** `|prevObj - currentObj| <= costTolerance * max(1, prevObj)`
- **Step check:** `‖Δp‖₂ <= stepTolerance * (1 + ‖p‖₂)` (also returned if all `24` damping retries fail to improve the objective)
- **Gradient check:** `‖J_wᵀ r_w‖∞ <= gradientTolerance`

Because `src/core/solver.ts` checks the relative change in `cost`, `step`, and `gradient`, adjustments with realistic non-zero **Residuals** settle cleanly in a handful of rounds instead of spinning forever.
:::

## One last piece: blunders and locked values {#next-up}

So far, every round has assumed clean **L2 (Least Squares)** weights. Next up in [6. Outliers & Locked Values: IRLS & Flags](./math-robust-diagnostics.html), you will see how the exact same Levenberg-Marquardt engine handles **L1**, **Huber**, locked **Measurements** (`tolerance: 0`), and suspect-reading flags (`standardizedResidual`).
