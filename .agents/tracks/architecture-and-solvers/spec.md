# Architecture & Solver Specification — `least-squares-plus`

- **Ticket:** [01 — Solver Evaluation & Public API Discovery](./01-solver-and-api-discovery.md)
- **Track:** `architecture-and-solvers`
- **Status:** Updated with CEO API grilling decisions (ready for final `"Approved"` gate)
- **Date:** 2026-12-20
- **Baseline commit:** `da8aba58d6268938c292954a1bef84b65bd55b86`

---

## Executive Summary + Action Steps

### Executive Summary
`least-squares-plus` is currently three small experimental JavaScript scripts (`main.js`, `closure-adjust.js`, `test2.js`) built on `ml-levenberg-marquardt`. That package works for quick experiments, but it has two real drawbacks for a proper npm library: it expects error to drop to *zero* (real surveying data almost never has zero error, so it just runs until it hits `maxIterations`), and it pulls in 6 runtime packages without giving clean convergence checks or proper handling of mixed units like degrees and metres.

**What we should build:**
1. **A small, zero-dependency TypeScript/JavaScript math core (~250–300 lines)** that runs identically in **both Node.js and browsers** (pure ES2022, zero Node-only APIs). It stops as soon as the answer actually settles (convergence threshold), supports both **least squares (`l2`)** and **least absolute error (`l1`)** for blunder resistance, and handles locked measurements cleanly.
2. **A two-layer public API:**
   - **Layer 1 — Core `adjust(inputs, formula, options)`:** Lets anyone pass an array of measurements (each with a `tolerance`, where `0` locks it in place) plus their own formula function (like `main.js`).
   - **Layer 2 — Friendly domain helpers** that plug in the right math automatically:
     - `adjustRightTriangle(...)` — weighted/locked 3-side right-triangle adjustment.
     - `adjustTraverse(...)` — symmetric single-loop bearing + distance closure, with per-leg tolerances, `tolerance: 0` locking, `lockBearings: true` shorthand, and an `absolute` vs. `proportional` distance-scaling toggle.
     - `adjustNetwork(...)` — multi-loop 2D planar Easting/Northing bearing + distance networks (e.g., a 4-sided block with 1–2 cross-ties), aligned with [GeoscienceAustralia/DynAdjust](https://github.com/GeoscienceAustralia/DynAdjust)'s core parametric math while staying light and approachable.
     - `fitPolygon(...)` — rigid shift + rotate best-fit calculator for lining up measured fencelines/points against title dimensions (supports both `l2` and `l1`).
     - `fitLinear(...)`, `fitPolynomial(...)`, `fitNonlinear(...)` — general best-fit lines and curves.
     - `dms(45.3015)` / `toDms(45.504167)` — tiny helpers for `D.MMSS` surveyor bearings.
3. **Lean v0.1 diagnostics:** Return adjusted values, residuals (`adjusted - observed`), minimized cost (weighted sum of squared/absolute residuals), and convergence status (`converged`, `stopReason`, `iterations`). Defer DynAdjust-style error ellipses, chi-square tests, and dynamic weighting algorithms to v0.2.

### Action Steps
1. **Approve Ticket 01 (`Review: gate`)** — merge this spec into `main` to lock in the v0.1 architecture and API.
2. **Ticket 02 (`ts-vitest-foundation`)** — *already merged to `main` (`ba9af37`, 7/7 baseline tests passing).*
3. **Ticket 03 (`core-solver`)** — build the zero-dependency universal TS math engine (QR/Cholesky, damped LM/Gauss-Newton with real convergence thresholds, IRLS `l1`/`huber`, `adjust()`, and `dms()`/`toDms()`).
4. **Ticket 04 (`surveying-adjustments`)** — build `adjustTraverse` and `adjustNetwork` (2D planar Easting/Northing parametric adjustment, `tolerance: 0` locking, `lockBearings: true`, `distanceScaling: 'absolute' | 'proportional'`).
5. **Ticket 05 (`triangles-and-best-fit`)** — build `adjustRightTriangle`, `fitPolygon` (rigid shift + rotate for fencelines-to-title), and `fitLinear` / `fitPolynomial` / `fitNonlinear`.
6. **Ticket 06 (`npm-release-and-docs`)** — package name check (`least-squares-plus`), Node + browser verification, friendly README with everyday examples, and npm v0.1 release prep.
7. **Ticket 07 (`showcase-site`)** — interactive one-pager website (GitHub Pages) powered directly by the library in the browser.

---

## 0. Findings from Existing Prototypes

Reviewing `main.js`, `closure-adjust.js`, `test2.js`, `docs/closure plan.md`, `package.json`, and `package-lock.json` surfaced four concrete issues that this architecture resolves:

| File | Observation | Impact on Library Design |
| --- | --- | --- |
| `package.json` / `package-lock.json` | Depends on `ml-levenberg-marquardt@^5.0.1` plus 5 transitive dependencies (`ml-matrix@^6.12.2`, `ml-array-rescale`, `ml-array-max`, `ml-array-min`, `is-any-array`) = **6 runtime packages total**. | Replacing it with a clean zero-dep TS core removes all 6 runtime packages and keeps the browser bundle tiny. |
| `main.js`, `closure-adjust.js`, `test2.js` | `ml-levenberg-marquardt`'s `errorTolerance` checks whether total error drops near zero. In `closure-adjust.js` (lines 185–193), `maxIterations: 100` is the de-facto stopping rule. | Our solver stops on real convergence (step size, gradient size, or relative cost change), never on absolute error alone. |
| `closure-adjust.js` (lines 55, 74–81) | Comment states `weights[i] = 1/σ²` and `sqrtW[i] = 1/σ`, but `tolerancePower = 1` actually computes `weights[i] = 1/σ` and `sqrtW[i] = 1/√σ`. | Mixes units (`deg²/deg` vs. `m²/m`) instead of dimensionless ratios `(r / tolerance)²`. Library will consistently use `weight = 1 / tolerance²`. |
| `main.js` (line 72 vs 76) & `test2.js` (line 70) | `main.js` computes `adjusted - obs` but prints `"Residuals (obs - adjusted):"`; `test2.js` computes `obs - adjusted`. | Lock one sign convention everywhere: **`residual = adjusted - observed`** (the correction added to your measurement). |

---

## 1. Core Solver Engine (Universal Node + Browser, Zero Dependencies)

### Options Compared

| Option | Stops Properly on Noisy Data? | Runtime Deps | Node + Browser? | Clarity & Control |
| --- | --- | --- | --- | --- |
| **Build-your-own TS Gauss-Newton / LM** (QR/Cholesky + central finite diff + optional exact derivatives) | **Yes.** Stops when step size, slope (gradient), or cost change falls below threshold. | **0** | **Yes** (pure ES2022) | Full control over `tolerance`, `tolerance: 0` locking, `l1`/`l2`, and readable code. |
| **`ml-levenberg-marquardt` v5.0.1** (current) | **No.** Expects zero error; stops at `maxIterations` on real survey data. | 6 packages | Yes (larger) | Awkward curried `model(params)(index)` API; no `stopReason`. |
| **`@mytskine/curve-fitting`** | Good (passes 17 NIST benchmarks vs. 3/17 for `ml-levenberg-marquardt`). | Minimal | Yes | Curve-fitting callback API; not shaped for general/surveying adjustments. |
| **`numopt-js`** | Good. | Small | Yes | Low-level `Float64Array` optimization API; heavy for beginners. |

### Recommended Core Design
- **Solver:** Textbook damped **Levenberg-Marquardt / Gauss-Newton** (~200–250 lines of clean TypeScript in `src/core/`):
  - **Stopping rules (all configurable with sensible defaults):**
    - Relative cost change: `|C_k - C_{k+1}| <= costTolerance * max(1, C_k)` (default `1e-12`)
    - Parameter step size: `‖Δp‖ <= stepTolerance * (1 + ‖p‖)` (default `1e-10`)
    - Slope (gradient) size: `‖Jᵀ r_w‖_∞ <= gradientTolerance` (default `1e-10`)
    - Iteration cap: `iterations >= maxIterations` (default `100`, reported as `converged: false, stopReason: 'max-iterations'`)
  - **Derivatives (Jacobian):**
    - Exact analytic derivatives used internally by `adjustTraverse`, `adjustNetwork`, `fitPolygon`, and linear/polynomial helpers (fast and exact).
    - Central finite differences (`h_j = eps^(1/3) * max(1, |p_j|) ≈ 6e-6`) used automatically when a user passes a custom `formula` into `adjust()`.
  - **Linear algebra (`src/core/linalg.ts`):** Small, readable Householder **QR** and **Cholesky** (`LLᵀ` with damping fallback) helpers — zero external dependencies, pure ES2022.
  - **Future-proofing for v0.2:** Keep the unweighted Jacobian `J` and weighted normal matrix `Jᵀ W J` cleanly accessible internally so v0.2 can add DynAdjust-style variance factor (`s₀²`), standardized residuals, chi-square tests, and 2D error ellipses without rewriting the solver.

---

## 2. Surveying Adjustments (2D Planar, DynAdjust-Aligned)

### Why `closure-adjust.js` Feels Asymmetric (and Cannot Handle Multi-Loop Networks)
1. Starting at `obs.slice(0, -2)` dumps 100% of the initial misclosure onto the final derived leg on step 0.
2. `ml-levenberg-marquardt`'s default `gradientDifference` is `10e-2` (`0.1`) — perturbing a bearing by `0.1°` on a 100 m leg shifts position by `~0.175 m`, skewing finite differences alongside tiny bearing tolerances.
3. Combining that with `tolerancePower = 1` (unit mismatch) and zero-residual stopping causes premature stops.
4. **Structural limit:** Deriving the "last leg" cannot express a 4-sided block with 1–2 cross-ties across the middle, where two loops share a leg.

### Recommended Method: 2D Planar Parametric Adjustment (Variation of Coordinates)
This is the same foundational least-squares method used by **Geoscience Australia's DynAdjust** (and Star\*Net / Ghilani & Wolf), kept cleanly 2D planar `(East, North)` for Node + browser speed and simplicity (omitting 3D ellipsoids, geoids, and continental phased segmentation for v0.1).

- **Model:** Each station has coordinates `(east, north)`. Each leg from station `A` to `B` predicts:
  - `ΔE = E_B - E_A`, `ΔN = N_B - N_A`
  - Distance: `d = √(ΔE² + ΔN²)`
  - Bearing (decimal degrees, clockwise from North): `θ = atan2(ΔE, ΔN) * (180 / π)`
  - **Angle wrapping:** Bearing residual always wraps cleanly across `0° / 360°`: `((θ_model - θ_obs) % 360 + 540) % 360 - 180`.
  - **Exact derivatives:**
    - `∂d/∂E_B = ΔE / d`, `∂d/∂N_B = ΔN / d` (negated for `A`)
    - `∂θ_deg/∂E_B = (180/π) · (ΔN / d²)`, `∂θ_deg/∂N_B = (180/π) · (-ΔE / d²)` (negated for `A`)
- **Auto-starting coordinates:** BFS/DFS dead-reckoning from the first fixed station (or `(0, 0)` for a closed loop) so users never have to type initial `(E, N)` guesses.
- **Locking measurements (`tolerance: 0` & `lockBearings: true`):**
  - Fixed control stations are held exact (excluded from unknown parameters).
  - Individual measurements with `tolerance: 0` (or `lockBearings: true` on `adjustTraverse` / `adjustNetwork`) are held tight (negligible/zero movement via exact constraint or tight penalty/elimination, verified to machine precision in tests).
  - Note: If a distance-only network has no bearings and only 1 fixed point, flag rotational under-constraint clearly.
- **Distance-scaling toggle (`distanceScaling`):**
  - `'absolute'` (default): each leg uses its `distanceTolerance` as-is (e.g., `0.01` m on both a 20 m leg and a 200 m leg).
  - `'proportional'`: scales tolerance proportionally with leg length (e.g., `effectiveTolerance = distanceTolerance * (distance / referenceLength)` or per-unit rate, so a 200 m leg gets 2× the flex of a 100 m leg).

---

## 3. Least Absolute Error (`l1`) & Outlier Resistance

- **v0.1 approach:** **IRLS (Iteratively Reweighted Least Squares)** with clipped smoothed L1 weight `w_eff[i] = w_i / max(ε, |r_i / tolerance_i|)` (and optional Huber `{ type: 'huber', k: 1.345 }`).
- **Why:** Adds only ~40 lines on top of our own solver, adds zero dependencies, and works uniformly across **every** function (`adjust`, `adjustRightTriangle`, `adjustTraverse`, `adjustNetwork`, `fitPolygon`, `fitLinear`, `fitNonlinear`).
- **v0.2+ backlog:** Dynamic weighting algorithms for blunder detection and optional exact Simplex LP for linear L1 if needed.

---

## 4. Public API Design (v0.1 — Agreed With CEO)

### Shared Conventions
- **Universal ES2022 ESM** (Node + browser, zero Node builtins, zero runtime dependencies).
- **Plain, tree-shakeable functions** with plain-object inputs and outputs.
- **Wiggle room is called `tolerance`** (bigger = more stretch, same units as measurement).
- **Locking:** `tolerance: 0` locks an individual measurement; `lockBearings: true` locks all bearings on a traverse or network.
- **Residual sign:** `residual = adjusted - observed` everywhere.
- **Lean v0.1 diagnostics:** `{ converged, stopReason, iterations, cost }` on every result (error ellipses & chi-square deferred to v0.2).

### Layer 1 — Core `adjust()` + Bearing Helpers
```ts
export type LossFunction = 'l2' | 'l1' | { type: 'huber'; k?: number };

export type StopReason =
  | 'cost-tolerance'
  | 'step-tolerance'
  | 'gradient-tolerance'
  | 'max-iterations';

export interface SolverOptions {
  loss?: LossFunction;          // default: 'l2'
  maxIterations?: number;       // default: 100
  costTolerance?: number;       // default: 1e-12
  stepTolerance?: number;       // default: 1e-10
  gradientTolerance?: number;   // default: 1e-10
}

export interface CoreDiagnostics {
  converged: boolean;
  stopReason: StopReason;
  iterations: number;
  /** Minimized weighted objective (L2: Σ (r / tolerance)²; L1: Σ |r / tolerance|). */
  cost: number;
}

// Bearing helpers (D.MMSS <-> decimal degrees)
export function dms(dmmss: number): number;         // e.g. dms(45.3015) -> 45.5041666...
export function toDms(decimalDeg: number): number;  // e.g. toDms(45.5041666...) -> 45.3015

// Layer 1: General custom adjustment (like main.js, with locking & real convergence)
export interface AdjustInput {
  value: number;
  /** Allowed stretch (same units as value). Default: 1. Use 0 to lock this input. */
  tolerance?: number;
}

// Formula receives the free/leading values and returns the derived value(s)
// (or a constraint residual when used in general mode).
export function adjust(
  inputs: Array<number | AdjustInput>,
  formula: (freeValues: number[]) => number | number[],
  options?: SolverOptions
): CoreDiagnostics & {
  adjusted: number[];
  residuals: number[];
};
```

### Layer 2 — Friendly Domain Helpers

#### 1. Right-Angle Triangle (`adjustRightTriangle`)
```ts
const tri = adjustRightTriangle(
  {
    a: { value: 3.0, tolerance: 0.1 },
    b: { value: 4.1, tolerance: 0.1 },
    c: { value: 5.0, tolerance: 0 }, // locked!
  },
  { loss: 'l2' }
);
// tri.values -> { a, b, c } with a² + b² === c²
// tri.residuals -> { a, b, c }
```

#### 2. Single-Loop Traverse (`adjustTraverse`)
```ts
export interface TraverseLegInput {
  /** Decimal degrees clockwise from North (use dms(D.MMSS) for surveyor notation). */
  bearing: number;
  distance: number;
  /** Allowed bearing stretch in degrees. Use 0 to lock this leg's bearing. */
  bearingTolerance?: number;
  /** Allowed distance stretch (same unit as distance). Use 0 to lock this leg's distance. */
  distanceTolerance?: number;
}

export interface TraverseOptions extends SolverOptions {
  /** Shorthand to lock all bearings so only distances adjust. */
  lockBearings?: boolean;
  /** 'absolute' (same stretch for every leg) or 'proportional' (longer legs flex more). Default: 'absolute'. */
  distanceScaling?: 'absolute' | 'proportional';
}

export interface TraverseResult extends CoreDiagnostics {
  legs: Array<{
    bearing: { observed: number; adjusted: number; residual: number };
    distance: { observed: number; adjusted: number; residual: number };
  }>;
  points: Array<{ east: number; north: number }>;
  closureErrorBefore: number;
  closureErrorAfter: number;
}
```

#### 3. Multi-Loop Surveying Network (`adjustNetwork`)
```ts
export interface Point2D {
  east: number;
  north: number;
}

export interface NetworkLegInput {
  from: string;
  to: string;
  bearing?: number;
  distance?: number;
  bearingTolerance?: number;   // 0 = locked
  distanceTolerance?: number;  // 0 = locked
}

export interface NetworkInput {
  fixedPoints: Record<string, Point2D>;
  legs: NetworkLegInput[];
}

export interface NetworkResult extends CoreDiagnostics {
  points: Record<string, Point2D>;
  legs: Array<{
    from: string;
    to: string;
    bearing?: { observed: number; adjusted: number; residual: number };
    distance?: { observed: number; adjusted: number; residual: number };
  }>;
}
```

#### 4. Rigid Shift + Rotate Best-Fit (`fitPolygon` — e.g. Fencelines to Title)
```ts
// Aligns measured points/corners to target (title) points/corners by finding the
// best rigid shift (dEast, dNorth) and rotation (angleDeg) — using L2 or L1!
export interface FitPolygonInput {
  measured: Array<Point2D & { tolerance?: number }>;
  target: Point2D[];
}

export interface FitPolygonResult extends CoreDiagnostics {
  shiftEast: number;
  shiftNorth: number;
  rotationDeg: number;
  fittedPoints: Point2D[];
  residuals: Array<{ east: number; north: number; distance: number }>;
}
```

#### 5. General Best-Fit Lines & Curves (`fitLinear`, `fitPolynomial`, `fitNonlinear`)
- `fitLinear({ x, y }, { tolerances?, loss? })`
- `fitPolynomial({ x, y }, { degree, tolerances?, loss? })`
- `fitNonlinear({ x, y, model, initialParams, tolerances?, loss? })`

---

## 5. Implementation Roadmap (Tickets 02–07 + v0.2 Backlog)

| Ticket | Track | Scope | Review Tier | Status |
| --- | --- | --- | --- | --- |
| **02** | `ts-vitest-foundation` | Strict TS, Vitest, ESM build, baseline prototype tests | `batch` | Merged to `main` (`ready-for-review`) |
| **03** | `core-solver` | Zero-dep universal TS math engine (QR/Cholesky, damped LM with real convergence, IRLS `l1`/`huber`, `adjust()`, `dms()`/`toDms()`) + NIST/unit tests | `batch` | Next after Ticket 01 approved |
| **04** | `surveying-adjustments` | `adjustTraverse` + `adjustNetwork` (2D planar parametric adjustment, `tolerance: 0` locking, `lockBearings: true`, `distanceScaling: 'absolute' \| 'proportional'`) | `batch` | Blocked by 03 |
| **05** | `triangles-and-best-fit` | `adjustRightTriangle`, `fitPolygon` (rigid shift+rotate for fencelines to title), `fitLinear`, `fitPolynomial`, `fitNonlinear` | `batch` | Blocked by 03 |
| **06** | `npm-release-and-docs` | Package name (`least-squares-plus`), Node + browser bundle check, friendly README with examples, npm v0.1 release prep | `gate` | Blocked by 04, 05 |
| **07** | `showcase-site` | Interactive one-pager demo/docs website (GitHub Pages) powered directly by the library in the browser | `gate` | Blocked by 06 |

### v0.2 Backlog (Explicitly Deferred)
- DynAdjust-style statistical diagnostics: a posteriori variance factor (`s₀²`), chi-square test, standardized residuals for blunder flagging, and 2D station error ellipses.
- Dynamic weighting algorithms for automated blunder down-weighting.
- Optional uniform scale factor on `fitPolygon` (2D Helmert similarity transform).
- Optional exact Simplex LP solver for linear L1 if needed.
