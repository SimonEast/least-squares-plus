# Architecture & Solver Specification — `least-squares-plus`

- **Ticket:** [01 — Solver Evaluation & Public API Discovery](./01-solver-and-api-discovery.md)
- **Track:** `architecture-and-solvers`
- **Status:** Draft for gate review (pending `/verify-simon` and CEO approval)
- **Date:** 2026-12-20
- **Baseline commit:** `da8aba58d6268938c292954a1bef84b65bd55b86`

---

## Executive Summary + Action Steps

### Executive Summary (Plain Language)
`least-squares-plus` is currently three small experimental JavaScript scripts (`main.js`, `closure-adjust.js`, `test2.js`) that rely on `ml-levenberg-marquardt`. That package works for tiny demos, but it has two problems that make it a poor foundation for a real npm library: it tries to stop when error hits *zero* (real surveying measurements almost never have zero error, so it just runs until it hits the maximum loop count), and it doesn't give us error estimates, clean diagnostics, or proper handling of mixed units like degrees and meters.

**Our recommendation is to build a small, zero-dependency TypeScript math core from scratch** instead of pulling in external solver packages. The math needed for surveying networks, triangle adjustments, curve fitting, and outlier-resistant (L1) fitting is compact (~250–350 lines of clean, well-commented TypeScript total). Keeping it in-house gives us:
- **Exact control over stopping rules** so real, noisy surveying data converges cleanly and tells you *why* it stopped.
- **Zero extra runtime dependencies** (tiny npm package, works identically in Node, browsers, and bundlers).
- **Clear, readable math** that matches our `AGENTS.md` goal of transparency over cleverness.

For **surveying traverses and networks**, we recommend switching from the current "calculate the last leg from the rest" trick to **station-coordinate adjustment** (finding the best `(Easting, Northing)` position for each corner so *every* bearing and distance measurement is treated equally). This eliminates the awkward special treatment of the final leg, fixes a unit-mixing bug we spotted in `closure-adjust.js`, and naturally scales from a 3-leg triangle up to full multi-loop networks with known control points and fixed measurements.

For **outlier-resistant (L1 / least absolute error) adjustments**, we recommend **iteratively reweighted least squares (IRLS)** for v0.1 because it reuses our own solver in ~40 lines of code and works for both straight lines and curved/surveying problems. We can optionally add an exact linear-programming L1 solver later if users ask for exact piecewise-linear median fits.

### Action Steps
1. **Approve this spec (Ticket 01)** — confirm the zero-dependency solver approach, station-coordinate surveying model, and API naming/conventions.
2. **Finish Ticket 02 (`ts-vitest-foundation`)** — set up TypeScript, Vitest, build scripts, and baseline tests of the existing prototype scripts.
3. **Build the core math engine (Ticket 03)** — zero-dependency linear algebra helpers (QR / Cholesky) and weighted Levenberg-Marquardt / Gauss-Newton solver with proper stopping rules and standard-error output.
4. **Ship the four domain modules (Tickets 04–07)**:
   - Best-fit regression (linear, polynomial, nonlinear) + L1/Huber robust fitting.
   - Surveying traverses & networks (station-coordinate parametric adjustment).
   - Triangles & general constrained adjustments.
   - Public entry point, runtime validation, friendly error messages, and API polish.
5. **Publish v0.1 + docs + one-pager site (Tickets 08–09)** — README with everyday examples, textbook/NIST benchmark tests, npm package release prep, and a simple GitHub Pages showcase.

---

## 0. Findings from Existing Prototypes

Reviewing `main.js`, `closure-adjust.js`, `test2.js`, `docs/closure plan.md`, `package.json`, and `package-lock.json` surfaced four concrete issues that this architecture resolves:

| File | Observation | Impact on Library Design |
| --- | --- | --- |
| `package.json` / `package-lock.json` | Depends on `ml-levenberg-marquardt@^5.0.1`, which pulls in `ml-matrix@^6.12.2`, `ml-array-rescale`, `ml-array-max`, `ml-array-min`, `is-any-array` (6 runtime packages total). | Replacing it with a clean zero-dep TS core removes all 6 transitive runtime dependencies and cuts bundle size dramatically. |
| `main.js`, `closure-adjust.js`, `test2.js` | `ml-levenberg-marquardt`'s `errorTolerance` checks whether total error drops below a threshold (designed for zero-residual fits). In `closure-adjust.js` (lines 185–193), `maxIterations: 100` is the de-facto stopping rule. | Our solver must stop on **stationarity** (gradient norm, step size, or relative cost change), never on absolute cost alone. |
| `closure-adjust.js` (lines 55, 74–81) | Comment states `weights[i] = 1/σ²` and `sqrtW[i] = 1/σ`, but `tolerancePower = 1` actually computes `weights[i] = 1/σ` and `sqrtW[i] = 1/√σ`. | This mixes units (`deg²/deg` vs. `m²/m`) instead of minimizing dimensionless z-scores `(r / σ)²`. Library must default strictly to `weight = 1 / σ²`. |
| `main.js` (line 72 vs 76) & `test2.js` (line 70) | `main.js` computes `adjusted - obs` but prints label `"Residuals (obs - adjusted):"`; `test2.js` computes `obs - adjusted`. | Public API must lock one explicit sign convention and document it clearly everywhere (recommended: `residual = adjusted - observed`, matching surveying "correction" sign). |

---

## 1. Core WLS / Nonlinear Least Squares Solver

**Question:** Should we build a clean, zero-dependency weighted Gauss-Newton / Levenberg-Marquardt solver in TypeScript instead of `ml-levenberg-marquardt` or another npm package?

### Options Compared

| Option | Non-Zero-Residual Convergence | Mixed-Unit Scaling & Diagnostics | Runtime Deps | TS Ergonomics & Clarity | Maintenance Burden |
| --- | --- | --- | --- | --- | --- |
| **Build-your-own TS Gauss-Newton / LM** (Cholesky/QR + central finite diff + optional analytic Jacobian) | **Excellent.** Explicit stopping rules: `‖Δx‖`, `‖JᵀWr‖∞`, relative cost change `|ΔC|/max(1,C)`, plus `maxIterations` fallback. | **Full control.** Native covariance `(JᵀWJ)⁻¹`, standard errors, `s₀²` unit variance, z-scores, `stopReason`. | **0** | High — designed for our exact API types and readable per `AGENTS.md`. | Low–medium (~200–250 LOC core linear algebra + LM, covered by NIST/textbook tests). |
| **`ml-levenberg-marquardt` v5.0.1** (current) | **Poor.** Stops on absolute error tolerance rather than stationarity; community reports note failures on standard NIST problems. | Limited — no covariance/standard errors, no `stopReason`, awkward `model(params)(xIndex)` curried interface. | 6 packages (`ml-matrix` + 4 helpers) | Weak — forces dummy `x: [0, 1, 2]` arrays and manual `√w` baking. | External, slow to fix upstream issues. |
| **`@mytskine/curve-fitting`** | Good (reportedly passes 17 NIST benchmarks vs. 3/17 for `ml-levenberg-marquardt`). | Curve-fitting focus; lacks general covariance/surveying network ergonomics. | Small / minimal | Moderate — callback style aimed at `(x, y)` curves, not vector residuals. | External, single-maintainer package with low adoption. |
| **`numopt-js`** | Good (supports GN/LM + constrained GN/LM). | Uses `Float64Array` low-level optimization API; no built-in surveying/statistics result shaping. | Small | Lower for beginners — overkill API surface for `least-squares-plus`. | External, relatively niche. |

*External package notes verified against npm/GitHub metadata as of 2026-12-20:*
- [`ml-levenberg-marquardt` on npm](https://www.npmjs.com/package/ml-levenberg-marquardt)
- [`ml-matrix` on npm](https://www.npmjs.com/package/ml-matrix)
- [`@mytskine/curve-fitting` on npm](https://www.npmjs.com/package/@mytskine/curve-fitting)
- [`numopt-js` on GitHub](https://github.com/takuto-NA/numopt-js)

### Recommendation: **Build our own zero-dependency TS solver**
Implementing a clean, textbook **damped Levenberg-Marquardt (with Gauss-Newton step)** using **QR or Cholesky with diagonal damping (Marquardt scaling)** gives us:
1. **Proper non-zero-residual stopping criteria** (all configurable with sensible defaults):
   - **Relative cost change:** `|C_k - C_{k+1}| <= ftol * max(1, C_k)`
   - **Step norm:** `‖Δp‖ <= xtol * (1 + ‖p‖)`
   - **Gradient norm:** `‖Jᵀ r_w‖_∞ <= gtol`
   - **Iteration limit:** `iterations >= maxIterations` (reported clearly as `stopReason: 'max-iterations'`, `converged: false`)
2. **Accurate Jacobians:**
   - Support optional **analytic Jacobians** (used internally by our surveying network & linear/polynomial modules for exact derivatives and speed).
   - Default to **central finite differences** with scale-aware step `h_j = eps^(1/3) * max(1, |p_j|)` (`eps ≈ 2.22e-16` → `h ≈ 6e-6`) when users pass a custom nonlinear function without derivatives.
3. **Proper weighting and covariance:**
   - User provides `sigmas` (standard deviations `σ_i > 0`) or `weights` (`w_i`). Internally, weighted residual is `r_w[i] = √w_i * (model_i(p) - obs_i)` where `w_i = 1 / σ_i²`.
   - At convergence, compute:
     - **Degrees of freedom:** `dof = m - n` (observations minus free parameters).
     - **A posteriori variance of unit weight:** `s₀² = C / dof` (when `dof > 0`; `NaN`/`undefined` when `dof === 0`).
     - **Parameter covariance matrix:** `Cov = (Jᵀ W J)⁻¹` (a priori) and `Cov_post = s₀² · (Jᵀ W J)⁻¹` (a posteriori, scaled by observed fit quality).
     - **Standard errors:** `σ̂_j = √Cov[j][j]`.
4. **Linear algebra building blocks (`src/core/linalg.ts`):**
   - Plain `number[]` / `number[][]` (or flat `Float64Array` behind a tiny Matrix helper — prefer plain typed arrays or simple `number[][]` for readability; for surveying networks up to ~100 stations, both are sub-millisecond).
   - Householder **QR decomposition** for well-conditioned linear/overdetermined least squares (avoids squaring the condition number in `JᵀJ`).
   - **Cholesky decomposition** (`LDLᵀ` or `LLᵀ`) with fallback to damped solve for symmetric positive-definite normal equations `(JᵀWJ + λ · diag(JᵀWJ)) Δp = -JᵀWr` and matrix inversion for covariance.
   - Zero external runtime dependencies!

---

## 2. Constrained Adjustments (Surveying Closures & Networks)

**Question:** Compare Parametric adjustment (unknown station coordinates) vs. Condition equations / Lagrange multipliers vs. Derived-final-leg elimination.

### Why the Current Prototype (`closure-adjust.js`) Feels Asymmetric
Mathematically, minimizing `∑ (r_i / σ_i)²` subject to `ΣΔE = 0, ΣΔN = 0` has the **same unique global minimum** whether you eliminate the final leg analytically or use Lagrange multipliers — *provided the solver converges accurately*. The prototype exhibits asymmetry and fragility because:
1. Starting at `obs.slice(0, -2)` puts 100% of the initial misclosure error onto the derived final leg on iteration 0.
2. With `ml-levenberg-marquardt`'s default forward-difference step (`1e-2` in degrees vs. meters!), a `0.01°` perturbation on a 100 m leg shifts position by `~0.017 m`, which badly skews finite-difference Jacobians alongside `σ_θ = 0.0006°` and `σ_d = 0.01 m`.
3. Combining that with `tolerancePower = 1` (unit mismatch) and zero-residual stopping causes premature stops where the derived leg carries disproportionate leftover error.
4. **Structural limitation:** derived-final-leg elimination **cannot** handle multi-loop networks, branching traverses, cross-ties, or holding the final leg fixed without rewriting the model.

### Approaches Compared

| Approach | Treats All Legs Symmetrically? | Handles Closed Loops & Open Traverses? | Handles Multi-Loop Networks & Cross-Ties? | Handles Fixed / Held Measurements? | Implementation Complexity |
| --- | --- | --- | --- | --- | --- |
| **Parametric adjustment (Variation of Coordinates)** — solve for unknown station `(E, N)` coordinates directly | **Yes — 100% symmetric.** Every leg is an identical observation equation between two stations. | **Yes.** Closed loop = fix 1 start station; open traverse = fix start & end control stations. | **Yes — naturally.** Arbitrary graph topology of stations, legs, ties, and redundant shots. | **Yes.** Fix station coordinates directly, or give an observation a tiny `σ` / explicit `fixed: true` (or constraint). | **Low–moderate.** Exact analytic Jacobian for bearing & distance is just 4 simple trig formulas per leg! |
| **Condition equations / Lagrange multipliers** — adjust observations subject to `c(l + v) = 0` | Yes. | Yes (2 equations per loop). | Hard — requires automated graph cycle-basis detection to generate independent loop equations. | Easy for observed legs, awkward for arbitrary control networks. | **High** for general networks (cycle finding + saddle-point linear solver). |
| **Derived-final-leg elimination** (`closure-adjust.js`) | Theoretically at exact optimum; practically fragile with finite-diff LM. | Single loop or single open traverse only. | **No.** | Cannot fix the final leg without reordering inputs. | Low for 1 loop, dead-end for networks. |

### Recommendation: **Parametric Adjustment (Variation of Coordinates)**
This is the industry-standard method used by Star*Net, Trimble Business Center, Move3, and surveying textbooks (Ghilani & Wolf, *Adjustment Computations*).

For each leg from station `A = (E_A, N_A)` to station `B = (E_B, N_B)`:
- `ΔE = E_B - E_A`, `ΔN = N_B - N_A`
- `d = √(ΔE² + ΔN²)` (modeled distance)
- `θ = atan2(ΔE, ΔN)` in degrees (modeled whole-circle bearing clockwise from North)
- **Angle wrapping:** always wrap bearing residual `Δθ = ((θ_model - θ_obs) % 360 + 540) % 360 - 180` into `[-180, 180)` so crossings through `0° / 360°` are smooth and never spike by `360°`.
- **Exact analytic Jacobian** (no finite-difference scaling bugs!):
  - `∂d/∂E_B = ΔE / d`, `∂d/∂N_B = ΔN / d` (and negatives for station `A`)
  - `∂θ_deg/∂E_B = (180/π) · (ΔN / d²)`, `∂θ_deg/∂N_B = (180/π) · (-ΔE / d²)` (and negatives for station `A`)
- **Initial coordinates:** automatic BFS/DFS dead-reckoning traversal from the first fixed control station along observed legs (handles closed loops, open traverses, and connected networks without the user manually typing starting guesses!).
- **Datum / rank-deficiency check:** for a closed loop with no fixed stations specified, automatically fix the start station at `(0, 0)` (or throw a clear error if a disconnected component has no fixed station).
- **Fixed / held measurements:**
  - Fixed station coordinates → omit that station's `(E, N)` from the unknown parameter vector.
  - Fixed bearing or fixed distance on a leg → either enforce via a high-weight penalty / exact projection for single-leg cases, or better yet, document exact `sigma` semantics (e.g., `sigma: 1e-6` is effectively held) AND support `fixed: true` via an augmented-Lagrangian / small equality-constraint wrapper when strict exact holding is required.
- **Degenerate guard:** guard against `d ≈ 0` (coincident stations) with a descriptive error rather than dividing by zero.
- **Closure convenience:** `adjustTraverse(legs, options)` is a thin, friendly wrapper around `adjustNetwork(...)` that auto-names stations `P1, P2, ..., Pn`, fixes `P1` at `(0, 0)`, and reports `closureErrorBefore` and `closureErrorAfter` (which equals `0` because station coordinates are single-valued by definition!).

---

## 3. L1 (Least Absolute Error) Solver

**Question:** Compare IRLS (Iteratively Reweighted Least Squares — Huber / smoothed L1) vs. Simplex / Linear Programming for linear and nonlinear L1 adjustments.

### Options Compared

| Approach | Exactness | Nonlinear Support? | Code Size & Complexity | Zero-Dep Fit | Bundle Impact |
| --- | --- | --- | --- | --- | --- |
| **IRLS — Huber loss** | Smooth convex hybrid (L2 for `|r| ≤ k·σ`, L1 tail for `|r| > k·σ`). | **Yes — trivial.** Reuses our LM/GN solver directly. | **~25 LOC** | **Perfect** | Negligible (< 0.5 KB) |
| **IRLS — Smoothed L1 (`√(r² + ε²)`)** | Arbitrarily close to exact L1 as `ε → 0` (e.g. `ε = 1e-6 * scale`). Note: may exhibit slight non-uniqueness on ties/flat plateaus, which `ε` safely regularizes. | **Yes — trivial.** Same ~25 LOC helper works for curves, polynomials, and surveying networks (robust blunder detection!). | **~25 LOC** | **Perfect** | Negligible (< 0.5 KB) |
| **Exact Simplex / LP** (e.g. Barrodale-Roberts algorithm or `javascript-lp-solver`) | **Exact** linear L1 (`min Σ |r_i|`). | **No** (linear models only; nonlinear requires sequential LP). | High (~300–500 LOC custom, or external dep [`javascript-lp-solver`](https://www.npmjs.com/package/javascript-lp-solver?activeTab=versions)). | External dep adds weight/API surface; custom Simplex is harder to keep readable. | Larger (+10–40 KB min) |

### Recommendation: **IRLS (Huber & Smoothed L1) first; optional exact Simplex LP later**
1. **Why IRLS wins for v0.1:**
   - Minimizing `∑ w_i · ρ(r_i / σ_i)` via IRLS updates effective weights each outer iteration:
     - **L1 (smoothed):** `w_eff[i] = w_i / max(ε, |r_i / σ_i|)`
     - **Huber (tuning `k`, default `1.345` for 95% Gaussian efficiency):** `w_eff[i] = w_i` if `|r_i / σ_i| ≤ k`, else `w_i * k / |r_i / σ_i|`
   - Reuses the **exact same** core WLS / LM solver — zero extra dependencies, ~40 lines of crystal-clear code.
   - Works uniformly across **all 4 domains**: linear regression, polynomial fitting, nonlinear curves, and robust surveying blunder detection (where a single bad shot shouldn't pull the whole traverse off!).
2. **Trade-off to document honestly for users:**
   - Smoothed L1 converges to the exact L1 solution to machine-practical accuracy (typically `1e-6` to `1e-8`) for well-posed problems, with a tiny `ε` preventing division by zero when a residual lands exactly on a data point.
   - Exact linear L1 (Barrodale-Roberts Simplex) can be evaluated as a dedicated v1.x enhancement ticket if users need exact vertex-solution L1 for linear models without smoothing.

---

## 4. Ergonomic Public API Design

### Design Principles
- **Plain objects and arrays** — no mandatory `new Matrix(...)` wrappers for end users.
- **One residual sign convention everywhere:** `residual = adjusted - observed` (the correction added to the observed measurement). Document clearly in README and JSDoc.
- **Tolerances (`sigma`) first:** users naturally think in measurement uncertainty (`bearingSigma: 0.0006`, `distanceSigma: 0.01`); library converts internally to `weight = 1 / sigma²`. Direct `weights` supported as an optional alternative.
- **Consistent result envelope:** every solver returns `converged`, `stopReason`, `iterations`, `cost` (minimized objective), `residuals`, `zScores`, `unitVariance` (`s₀²`), and optional `covariance` / `standardErrors`.
- **Tree-shakeable ESM named exports** (plus `.d.ts` types and CJS compatibility if needed).

### Shared Core Types
```ts
export type LossFunction =
  | 'l2'                     // Standard weighted least squares (default)
  | 'l1'                     // Outlier-resistant smoothed L1 (IRLS)
  | { type: 'huber'; k?: number }; // Hybrid L2/L1 (default k = 1.345)

export type StopReason =
  | 'cost-tolerance'
  | 'step-tolerance'
  | 'gradient-tolerance'
  | 'max-iterations';

export interface SolverOptions {
  /** Loss function for outlier handling. Default: 'l2'. */
  loss?: LossFunction;
  /** Maximum iterations. Default: 100. */
  maxIterations?: number;
  /** Relative cost change stopping tolerance. Default: 1e-12. */
  costTolerance?: number;
  /** Parameter step norm stopping tolerance. Default: 1e-10. */
  stepTolerance?: number;
  /** Gradient infinity-norm stopping tolerance. Default: 1e-10. */
  gradientTolerance?: number;
  /** Initial Levenberg-Marquardt damping λ. Default: 1e-3. */
  initialDamping?: number;
}

export interface AdjustmentDiagnostics {
  converged: boolean;
  stopReason: StopReason;
  iterations: number;
  /** Minimized weighted objective (for L2: Σ (r_i / σ_i)²). */
  cost: number;
  /** Observations minus free parameters. */
  degreesOfFreedom: number;
  /** A posteriori variance of unit weight (cost / dof), or null if dof === 0. */
  unitVariance: number | null;
  /** Standard error of unit weight (√unitVariance), or null if dof === 0. */
  sigma0: number | null;
}
```

### Domain 1 — Surveying Networks & Traverses
```ts
export interface Point2D {
  east: number;
  north: number;
}

export interface NetworkObservation {
  from: string;
  to: string;
  /** Observed bearing in decimal degrees (0–360, clockwise from North). */
  bearing?: number;
  /** Observed horizontal distance (any consistent unit, e.g. meters). */
  distance?: number;
  /** Bearing standard deviation in degrees (default e.g. 0.001° if omitted when bearing given). */
  bearingSigma?: number;
  /** Distance standard deviation in same unit as distance. */
  distanceSigma?: number;
}

export interface NetworkInput {
  /** Known fixed control stations (coordinates held exact). */
  fixedPoints: Record<string, Point2D>;
  /** Optional initial coordinate guesses for unknown stations. */
  initialPoints?: Record<string, Point2D>;
  /** Measured bearing and/or distance legs between stations. */
  observations: NetworkObservation[];
}

export interface NetworkResult extends AdjustmentDiagnostics {
  points: Record<string, Point2D>;
  pointStdErrors: Record<string, { east: number; north: number }>;
  observations: Array<{
    from: string;
    to: string;
    bearing?: { observed: number; adjusted: number; residual: number; zScore: number };
    distance?: { observed: number; adjusted: number; residual: number; zScore: number };
  }>;
  covariance: number[][];
}

// Convenience wrapper for a single closed or open traverse
export interface TraverseLeg {
  bearing: number;
  distance: number;
  bearingSigma: number;
  distanceSigma: number;
}

// Example usage:
const result = adjustTraverse(
  [
    { bearing: 0,   distance: 100.0,   bearingSigma: 0.0006, distanceSigma: 0.01 },
    { bearing: 90,  distance: 100.0,   bearingSigma: 0.0006, distanceSigma: 0.01 },
    { bearing: 180, distance: 100.0,   bearingSigma: 0.0006, distanceSigma: 0.01 },
    { bearing: 270, distance: 99.990,  bearingSigma: 0.0006, distanceSigma: 0.01 },
  ],
  { loss: 'l2' }
);
// result.legs[i].distance.adjusted -> all 4 legs share the 0.010 m misclosure symmetrically!
// result.closureErrorBefore -> 0.01
// result.closureErrorAfter  -> 0
```

### Domain 2 — Triangles & Trigonometry
```ts
// Example 1: Right-triangle (Pythagorean) weighted adjustment (replaces main.js & test2.js)
const tri = adjustRightTriangle({
  a: { value: 3.0, sigma: 1.0 },
  b: { value: 4.1, sigma: 1.0 },
  c: { value: 5.0, sigma: 0.1 }, // trust hypotenuse 10x more
});
// tri.values -> { a, b, c } where a² + b² === c² exactly
// tri.residuals -> { a, b, c } (adjusted - observed)

// Example 2: General triangle (sides + optional interior angles, a/b/c & A/B/C)
const genTri = adjustTriangle({
  sides:  { a: { value: 3.0, sigma: 0.01 }, b: { value: 4.0, sigma: 0.01 }, c: { value: 5.02, sigma: 0.01 } },
  angles: { C: { value: 90.0, sigma: 0.1 } }, // degrees
});
// Enforces law of cosines / angle sum = 180° symmetrically
```

### Domain 3 — Best-Fit Curves & Lines
```ts
// Linear regression (weighted or unweighted, optional L1 / Huber)
const line = fitLinear(
  { x: [0, 1, 2, 3, 4], y: [1.1, 2.9, 5.2, 6.8, 9.1] },
  { sigmas: [0.2, 0.2, 0.2, 0.2, 0.2] }
);
// line.slope, line.intercept, line.rSquared, line.predict(x), line.standardErrors

// Polynomial regression
const poly = fitPolynomial({ x, y }, { degree: 2 });
// poly.coefficients ([c0, c1, c2]), poly.predict(x), poly.residuals

// General nonlinear weighted least squares (core engine)
const curve = fitNonlinear({
  x: [0, 1, 2, 3],
  y: [2.1, 5.4, 14.8, 40.2],
  sigmas: [0.1, 0.2, 0.5, 1.0],
  model: (params, x) => params[0] * Math.exp(params[1] * x),
  initialParams: [2, 1],
  // optional: jacobian: (params, x) => [Math.exp(params[1] * x), params[0] * x * Math.exp(params[1] * x)]
});
// curve.params, curve.standardErrors, curve.covariance, curve.converged, curve.stopReason
```

### Domain 4 — Least Absolute Error (L1) & Robust Adjustments
Rather than a separate confusing API, L1 and Huber are first-class options on **every** fitting and adjustment function:
```ts
// Outlier-resistant line fit (L1)
const robustLine = fitLinear(
  { x: [1, 2, 3, 4, 5], y: [2, 4, 6, 8, 100] }, // point 5 is a gross outlier
  { loss: 'l1' }
);
// Tracks y = 2x instead of getting pulled toward 100!

// Robust surveying network adjustment (blunder-resistant)
const robustNet = adjustNetwork(networkInput, { loss: { type: 'huber', k: 1.345 } });

// Standalone L1 solver alias for discoverability in docs / imports
const l1Fit = fitLinearL1({ x, y }); // convenience alias for fitLinear(data, { loss: 'l1' })
```

---

## 5. Recommended Roadmap & Track Breakdown

Building on the existing tickets (`01` discovery, `02` TS/Vitest foundation):

| Ticket | Track | Scope | Blocked By | Review Tier |
| --- | --- | --- | --- | --- |
| **01** (this ticket) | `architecture-and-solvers` | Solver evaluation & public API spec (`spec.md`). | — | `gate` |
| **02** (exists) | `ts-vitest-foundation` | TS + Vitest + build setup + baseline tests of existing JS prototypes. | — | `batch` |
| **03** | `core-solver` | Zero-dep `linalg.ts` (Householder QR, Cholesky/damped solve, matrix inverse) + `solveLevenbergMarquardt()` with explicit stopping rules, covariance, central/analytic Jacobian, and IRLS (`l1` / `huber`) wrapper. Benchmarked against analytical/NIST test cases. | 01, 02 | `batch` |
| **04** | `fitting-and-l1` | `fitLinear`, `fitLinearL1`, `fitPolynomial`, `fitNonlinear` with full diagnostics, `predict()`, and outlier/robust tests. | 03 | `batch` |
| **05** | `surveying-networks` | `adjustNetwork` & `adjustTraverse` (parametric station-coordinate adjustment, auto initial coords, angle wrapping, analytic Jacobian, fixed control points, closed/open/multi-loop tests, symmetry verification vs `closure-adjust.js`). | 03 | `batch` |
| **06** | `triangles-and-trig` | `adjustRightTriangle` & `adjustTriangle` (law of cosines / angle sum, weighted sides + angles) replacing `main.js` / `test2.js`. | 03 | `batch` |
| **07** | `npm-release-and-docs` | Clean `src/index.ts` exports, runtime input validation & friendly error messages, ESM + CJS + `.d.ts` build, remove `ml-levenberg-marquardt` dependency, friendly README with worked examples (v0.1 ready). | 04, 05, 06 | `gate` |
| **08** | `showcase-site` | Polished one-pager website (interactive browser demos for traverse closure, triangle adjust, best-fit vs L1 outlier resistance) deployed via GitHub Pages. | 07 | `gate` |

*Post-v0.1 candidate:* Exact Simplex / Barrodale-Roberts linear L1 solver, 3D surveying adjustments (`E, N, RL` / elevation), and optional GeoJSON/CSV helpers.
