---
title: "5. Taking Safe Steps: Damping & Convergence — Least Squares Plus"
description: Why pure Gauss-Newton jumps can overshoot on curved problems, how Levenberg-Marquardt damping acts like an adjustable safety leash, and the four stopReason rules.
---

# 5. Taking Safe Steps: Damping & Convergence

In [4. Straightening Curves](./math-linearization.html), we replaced a curved problem with a straight-line approximation and jumped to the bottom of its local bowl.

When you are already close to the answer, that jump lands right on target. When you start far away — or on a sharply curving hill — a bold jump can **overshoot** and land somewhere *worse* than where you started.

**Builds on:** [4. Straightening Curves: Taylor & Sensitivities](./math-linearization.html).

## Why bold jumps can overshoot {#gauss-newton-overshoot}

Taking the full flat-patch jump every round is called **Gauss-Newton** in textbooks.

Picture standing near the edge of a curved canyon looking down through thick fog. Your straight-ruler slope points gently downward, so the bold flat-patch rule tells you: *"Walk 50 metres that way!"*

If the canyon curves sharply, walking 50 metres in a straight line launches you across the valley and **up the far wall**. Your total disagreement (`cost`) goes *up* instead of down.

## Levenberg-Marquardt: a built-in safety leash {#lm-damping}

`least-squares-plus` adds a safety leash called **damping** — a shock absorber that holds back overly bold jumps (written with the Greek letter **`λ`**, pronounced *"lambda"*, configurable via [`initialDamping`](./api.html#shared-solveroptions), default `0.001`). This blend of bold jumps and careful downhill steps is called **Levenberg-Marquardt** in textbooks.

How can one single number (`λ`) both shorten a jump and steer it safer? Inside the math, `λ` adds a penalty for moving far away from where you currently stand — like attaching a bungee cord to your current spot:

- **Small `λ` (loose leash):** barely holds you back, so the solver takes bold **Gauss-Newton** jumps straight toward the valley floor. Fast!
- **Large `λ` (tight leash):** pulls the jump short and steers it straight down the steepest downhill slope (gradient descent). Slower, yet almost guaranteed to step downhill.

On every round, the solver tries a candidate step and checks whether the total weighted squared error actually dropped:

1. **The step made the score worse** (or hit an invalid math result, like dividing by zero):
   - **Reject the step** and stay where you are.
   - **Tighten the leash** (make `λ` much larger) and retry a shorter, safer step.
2. **The step improved the score:**
   - **Accept the step** and move to the new position.
   - Compare the *actual* error drop against what the straight-line patch *predicted*:
     - **Close to (or better than) predicted:** the curve is smooth here, so **loosen the leash** (shrink `λ`) to move faster next round.
     - **Much smaller drop than predicted:** the curve is bending sharply here, so **tighten the leash** (grow `λ`) to stay cautious.
     - **Moderately close:** keep the leash length unchanged.

<figure class="docs-figure-wrap">
  <DocsVisual name="lm-damping-leash" />
  <figcaption>

**Try it:** Drag the damping `λ` slider from `0.001` (loose leash) to `100` (tight leash). A small `λ` steps straight across the curved valley and raises the total error (**Overshoot ↑**). A larger `λ` shortens the step and steers it downhill (**Accepted ↓**).

  </figcaption>
</figure>

::: details Exact damping rules and matrix equivalence (`(J_wᵀ J_w + λ D²) Δp = -J_wᵀ r_w`)
Let $J_w = T^{-1} J \in \mathbb{R}^{m \times n}$ be the weighted Jacobian and $r_w = T^{-1} r \in \mathbb{R}^m$ be the weighted **Residual** vector, with internal objective $F(p) = \frac{1}{2}\|r_w(p)\|_2^2$.

Instead of forming normal equations, `least-squares-plus` appends an $n \times n$ diagonal damping block directly beneath $J_w$ and solves the augmented least-squares problem with Householder QR:

$$\min_{\Delta p} \left\| \begin{bmatrix} J_w \\ \sqrt{\lambda}\,D \end{bmatrix} \Delta p - \begin{bmatrix} -r_w \\ 0 \end{bmatrix} \right\|_2^2$$

Here $D = \operatorname{diag}(d_1, \dots, d_n)$ is the **Marquardt column-scaling matrix**, where $d_j = \|J_w[:, j]\|_2$ (or $1$ if a column's squared norm is $\le 10^{-24}$). Scaling by $D$ keeps damping uniform even when unknowns have wildly different units (such as metres and degrees).

Expanding the objective shows this QR solve is algebraically identical to the classic textbook Levenberg-Marquardt normal equations:

$$\left(J_w^T J_w + \lambda D^2\right)\Delta p = -J_w^T r_w$$

- As $\lambda \to 0$, $\Delta p$ approaches the full **Gauss-Newton** step.
- As $\lambda \to \infty$, $\Delta p \approx -\frac{1}{\lambda} D^{-2} J_w^T r_w$, a short step in the scaled steepest-descent direction.

*Trust-region update constants (internal implementation in `src/core/solver.ts`, not part of the public API):*
- Rejected step (or non-finite evaluation): $\lambda \leftarrow \min(10\,\lambda,\; 10^{16})$, up to `24` retries per iteration.
- Accepted step: compute the gain ratio $\rho = \dfrac{F(p) - F(p + \Delta p)}{F(p) - \frac{1}{2}\|r_w + J_w \Delta p\|_2^2}$ (actual reduction ÷ linear-model predicted reduction):
  - $\rho > 0.75$: $\lambda \leftarrow \max(\lambda / 3,\; 10^{-12})$ (loosen leash)
  - $\rho < 0.25$: $\lambda \leftarrow \min(2\,\lambda,\; 10^{16})$ (tighten leash)
  - $0.25 \le \rho \le 0.75$: keep $\lambda$ unchanged
:::

## How the solver knows when to stop {#stop-reasons}

Real-world **Measurements** rarely agree to zero error, so the solver cannot wait for `cost = 0`. Instead, it checks **four stopping rules** and reports whichever one fired in `stopReason` (all configurable via [`SolverOptions`](./api.html#shared-solveroptions)):

| `stopReason` | Default option | Everyday meaning | `converged` |
| --- | --- | --- | --- |
| `'cost-tolerance'` | `costTolerance: 1e-12` | The total weighted disagreement score stopped shrinking. | `true` |
| `'step-tolerance'` | `stepTolerance: 1e-10` | The next proposed tweak is so tiny that moving further changes nothing meaningful. | `true` |
| `'gradient-tolerance'` | `gradientTolerance: 1e-10` | The slope of the valley floor is essentially flat. | `true` |
| `'max-iterations'` | `maxIterations: 100` | Reached the safety limit on rounds before settling. | `false` |

Here are three of those triggers live in Node 22 (verified against `dist/index.js`):

```js
import { adjust, adjustRightTriangle } from 'least-squares-plus';

// 1. Exact 3-4-5 triangle -> already on flat ground (0 iterations)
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

// 2. Noisy triangle (all 3 sides free) -> score settles in 3 rounds
const noisy = adjust(
  [
    { value: 3.0, tolerance: 0.1 },
    { value: 4.1, tolerance: 0.1 },
    { value: 5.0, tolerance: 0.1 },
  ],
  ([a, b]) => Math.hypot(a, b),
);
console.log({
  converged: noisy.converged,
  stopReason: noisy.stopReason,
  iterations: noisy.iterations,
  cost: noisy.cost,
});
// { converged: true, stopReason: 'cost-tolerance', iterations: 3, cost: 0.32284082389245405 }

// 3. Same noisy triangle limited to 1 round -> hits the safety limit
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

::: details Exact stopping formulas (`src/core/solver.ts`, internal implementation)
Writing $F_{\text{prev}} = F(p)$ and $F_{\text{cur}} = F(p + \Delta p)$ for the internal half-sum-of-squares objective $F(p) = \frac{1}{2}\|r_w(p)\|_2^2$:

- **Cost check (`'cost-tolerance'` — relative change):**
  $$|F_{\text{prev}} - F_{\text{cur}}| \le \text{costTolerance} \cdot \max(1,\; F_{\text{prev}})$$
- **Step check (`'step-tolerance'` — relative step size):**
  $$\|\Delta p\|_2 \le \text{stepTolerance} \cdot \left(1 + \|p\|_2\right)$$
  *(Also returned with `converged: true` if all `24` damping retries fail to find any step that lowers $F(p)$, meaning the solver is already at a local stationary floor.)*
- **Gradient check (`'gradient-tolerance'` — absolute infinity norm of the slope):**
  $$\|J_w^T r_w\|_\infty = \max_j \left|\left(J_w^T r_w\right)_j\right| \le \text{gradientTolerance}$$

Because the solver checks relative changes in `cost` and `step`, plus a near-zero gradient slope, adjustments with realistic non-zero **Residuals** settle cleanly in a handful of rounds instead of spinning until `maxIterations`.
:::

## One last piece: blunders and locked values {#next-up}

So far, every round has assumed clean **L2 (Least Squares)** weights. Next up in [6. Outliers & Locked Values: IRLS & Flags](./math-robust-diagnostics.html), you will see how the exact same Levenberg-Marquardt engine handles **L1**, **Huber**, locked **Measurements** (`tolerance: 0`), and suspect-reading flags (`standardizedResidual`).
