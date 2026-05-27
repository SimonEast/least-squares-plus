// ====================================================================
// TRAVERSE CLOSURE ADJUSTMENT - JavaScript version
//
// Adjusts 3 bearing-distance pairs (legs of a traverse triangle) by
// the minimum weighted amount so the traverse closes exactly back to
// the origin (closure condition: ΣΔE = 0, ΣΔN = 0).
//
// Inputs (interleaved):
//   obs         = [θ1, d1, θ2, d2, θ3, d3]
//     θ = bearing in decimal degrees (0–360, clockwise from north)
//     d = distance in any consistent unit
//   tolerances  = [σθ1, σd1, σθ2, σd2, σθ3, σd3]
//     Standard deviations: larger σ → trusted less → adjusted more.
//     Must all be > 0. (To effectively fix a free param, set its
//     gradientDifference entry to 0 in the LM options instead.)
//
// Method: Levenberg-Marquardt weighted least squares
//   Free parameters : [θ1, d1, θ2, d2]  (LM adjusts these directly)
//   Derived exactly : [θ3, d3]           (forced to satisfy closure)
//
// Because leg 3 is derived from legs 1 & 2, closure is exact by
// construction — not a soft penalty. This means leg 3 is "special":
// with equal tolerances it tends to absorb a larger share of the
// adjustment. To redistribute, tighten the tolerances on legs 1 & 2.
//
// Uses ml-levenberg-marquardt
// ====================================================================

import { levenbergMarquardt } from 'ml-levenberg-marquardt';

// ────────────────────────────────────────────────────────────────────
// 1. Configuration — edit these values
// ────────────────────────────────────────────────────────────────────

// Observed bearing-distance pairs (interleaved): [θ1, d1, θ2, d2, θ3, d3]
// This example has a small misclosure: leg 3 is 2 units too long and
// 1° off-bearing, giving a linear closure error of ~2.7 units.
const obs = [
	// 30.0, 100.0, 
	// 150.0, 100.0, 
	// 270.0, 98.0,
	90.0, 50.0, 
	90.0, 50.0, 
	270.0, 99.0,
];

// Standard deviations for each measurement [σθ1, σd1, σθ2, σd2, σθ3, σd3]
// Bearings in degrees, distances in the same unit as obs.
const tolerances = [
	1, .0001, 
	1, 1, 
	1, 4,
];

// ────────────────────────────────────────────────────────────────────
// 2. Validation and derived constants
// ────────────────────────────────────────────────────────────────────

if (obs.length !== 6 || tolerances.length !== 6) {
  throw new Error('obs and tolerances must each have exactly 6 values.');
}
if (tolerances.some(t => t <= 0)) {
  throw new Error(
    'All tolerances must be > 0. ' +
    'To fix a free parameter, set its gradientDifference entry to 0 in the LM options.'
  );
}

const DEG = Math.PI / 180;

// weights[i] = 1/σ², sqrtW[i] = 1/σ
// Baking √w into both scaledY and the model predictions means LM minimises
// Σ (scaledY[i] − model(params)(i))² = Σ w[i]·(obs[i] − adjusted[i])²
// which is exactly the weighted SSR, without using the library's own
// `weights` option (which uses a different 1/w² convention).
const weights = tolerances.map(t => 1 / t);
const sqrtW   = tolerances.map(t => 1 / Math.sqrt(t));            // sqrt(1/t²) = 1/t
const weightedY = obs.map((v, i) => v * sqrtW[i]);

// ────────────────────────────────────────────────────────────────────
// 3. Utilities
// ────────────────────────────────────────────────────────────────────

/**
 * Returns the equivalent of `derived` (degrees) that is numerically
 * closest to `observed` (degrees), by wrapping the difference to [-180, 180].
 *
 * This prevents the cost function from seeing a ~360° spike when the
 * bearing crosses the 0/360 boundary (e.g. observed = 5°, derived = 357°
 * would otherwise look like a residual of 352° instead of -8°).
 */
function normalizeBearingTo(observed, derived) {
  let diff = derived - observed;
  // The double-mod trick works for any real input, including negatives.
  // Step 1: (diff % 360) wraps to (-360, 360)
  // Step 2: adding 540 then mod 360 maps to [0, 360)
  // Step 3: subtracting 180 maps to [-180, 180)
  diff = ((diff % 360) + 540) % 360 - 180;
  return observed + diff;
}

/**
 * Given legs 1 and 2, compute the bearing and distance of leg 3 that
 * exactly satisfies the closure condition (ΣΔE = 0, ΣΔN = 0).
 * θ3 is normalized near obs[4] to keep model residuals smooth across
 * iterations when the solution is near the 0/360 wrap boundary.
 */
function computeLeg3(theta1, dist1, theta2, dist2) {
  // Cartesian increments for legs 1 and 2
  const dE1 = dist1 * sin(theta1);
  const dN1 = dist1 * cos(theta1);
  const dE2 = dist2 * sin(theta2);
  const dN2 = dist2 * cos(theta2);

  // Leg 3 must cancel the sum of legs 1 and 2
  const dE3 = -(dE1 + dE2);
  const dN3 = -(dN1 + dN2);

  const dist3 = Math.sqrt(dE3 * dE3 + dN3 * dN3);

  // atan2(E, N) gives the bearing (clockwise from north) in radians
  const rawDeg = atan2(dE3, dN3);
  // Normalise to [0, 360) first, then snap near the observed bearing
  const theta3_0360 = ((rawDeg % 360) + 360) % 360;
  const theta3 = normalizeBearingTo(obs[4], theta3_0360);

  return [theta3, dist3];
}

/**
 * Linear closure error of the traverse (distance from origin after
 * traversing all three legs). Zero means the traverse closes exactly.
 */
function closureError(theta1, dist1, theta2, dist2, theta3, dist3) {
  const dE = dist1 * sin(theta1)
           + dist2 * sin(theta2)
           + dist3 * sin(theta3);
  const dN = dist1 * cos(theta1)
           + dist2 * cos(theta2)
           + dist3 * cos(theta3);
  return Math.sqrt(dE * dE + dN * dN);
}

// ────────────────────────────────────────────────────────────────────
// 4. Model function
// ────────────────────────────────────────────────────────────────────

// The model takes the 4 free parameters [θ1, d1, θ2, d2], derives
// [θ3, d3] from closure, then returns a function that gives the
// *weighted* prediction for each observation index (0–5).
//
// LM evaluates: residual[i] = scaledY[i] − model(params)(i)
//             = sqrtW[i]·obs[i] − sqrtW[i]·adjusted[i]
//             = sqrtW[i]·(obs[i] − adjusted[i])
//
// So squaring and summing gives exactly the weighted SSR.
function model(params) {
  const [theta1, dist1, theta2, dist2] = params;
  const [theta3, dist3] = computeLeg3(theta1, dist1, theta2, dist2);
  const all = [theta1, dist1, theta2, dist2, theta3, dist3];

  return function (x) {
    // x is the actual value from data.x, which equals the index (0–5)
    return all[x] * sqrtW[x];
  };
}

// ────────────────────────────────────────────────────────────────────
// 5. Data and fit
// ────────────────────────────────────────────────────────────────────

// x values are just indices 0–5 — one "data point" per measurement.
// This is the same dummy-index trick used in main.js.
const data = {
  x: [0, 1, 2, 3, 4, 5],
  y: weightedY,
};

console.time('Time taken');

// Note on convergence: the library's `errorTolerance` check tests whether
// the absolute weighted SSR has dropped below the threshold. For a real
// adjustment problem the minimum WSSR is never 0, so that check never fires
// and `maxIterations` is the de-facto stopping criterion. Empirically the
// solution stabilises in well under 50 iterations; 100 is a safe ceiling.
const result = levenbergMarquardt(data, model, {
  initialValues: obs.slice(0, 4),  // start from the observed θ1, d1, θ2, d2
  maxIterations: 100,
});

console.timeEnd('Time taken');

// ────────────────────────────────────────────────────────────────────
// 6. Reconstruct all 6 adjusted values
// ────────────────────────────────────────────────────────────────────

const [adjTheta1, adjDist1, adjTheta2, adjDist2] = result.parameterValues;
const [adjTheta3, adjDist3] = computeLeg3(adjTheta1, adjDist1, adjTheta2, adjDist2);
const adjusted = [adjTheta1, adjDist1, adjTheta2, adjDist2, adjTheta3, adjDist3];
const residuals = obs.map((v, i) => adjusted[i] - v);

// ────────────────────────────────────────────────────────────────────
// 7. Output
// ────────────────────────────────────────────────────────────────────

console.log('=== TRAVERSE CLOSURE ADJUSTMENT ===\n');

const labels = ['Bearing 1 (°)', 'Distance 1   ', 'Bearing 2 (°)', 'Distance 2   ', 'Bearing 3 (°)', 'Distance 3   '];

for (let i = 0; i < 6; i++) {
  const o = obs[i].toFixed(6).padStart(13);
  const a = adjusted[i].toFixed(6).padStart(13);
  const r = residuals[i].toFixed(6).padStart(10);
  console.log(`  ${labels[i]}   obs: ${o}   adj: ${a}   residual: ${r}`);
}

console.log('');

// Sum of squared residuals (unweighted) — total geometric adjustment
const ssr = residuals.reduce((s, r) => s + r * r, 0);
console.log('  Sum of squared residuals (unweighted):', ssr.toFixed(10));

// Weighted SSR — the quantity LM actually minimised
const wssr = residuals.reduce((s, r, i) => s + weights[i] * r * r, 0);
console.log('  Sum of squared residuals (weighted):  ', wssr.toFixed(10));

// Total absolute adjustment (intuitive summary)
const totalAdj = residuals.reduce((s, r) => s + Math.abs(r), 0);
console.log('  Total absolute adjustment:            ', totalAdj.toFixed(10));

// Closure errors
const closureBefore = closureError(...obs);
const closureAfter  = closureError(...adjusted);
console.log(`\n  Closure error before: ${closureBefore.toFixed(8)}`);
console.log(`  Closure error after:  ${closureAfter.toFixed(8)} (exact by construction)`);

console.log(`\n  Iterations taken:     ${result.iterations}`);
console.log(`  Parameter error:      ${result.parameterError.toExponential(4)}`);



// ------------- Utilities -----------------
// For working in degrees, not radians
function sin(deg) { return Math.sin(deg * DEG); }
function cos(deg) { return Math.cos(deg * DEG); }
function atan2(y, x) { return Math.atan2(y, x) / DEG; }