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
	0, 100.0, 
	90.0, 100.0, 
	180.0, 100.0,
	270.0, 99.990,
];

// Standard deviations for each measurement [σθ1, σd1, σθ2, σd2, σθ3, σd3]
// Bearings in degrees, distances in the same unit as obs.
const tolerances = [
	.0006, .01, 
	.0006, .01, 
	.0006, .01,
	.0006, .01,
];

const tolerancePower = 1;  // 1 = linear, 2 = quadratic (SSR), etc. Higher → more extreme adjustments to outliers.

// ────────────────────────────────────────────────────────────────────
// 2. Validation and derived constants
// ────────────────────────────────────────────────────────────────────

if (obs.length % 2 || obs.length != tolerances.length || obs.length < 2) {
  throw new Error('obs and tolerances must each have an even number of values.');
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
const weights = tolerances.map(t => 1 / t ** tolerancePower);
const sqrtW   = tolerances.map(t => 1 / Math.sqrt(t ** tolerancePower));            // sqrt(1/t²) = 1/t
const weightedObs = multiply(obs, sqrtW);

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

  // Clamp the difference to [-180, 180] using the double-mod trick:
  // The double-mod trick works for any real input, including negatives.
  // Step 1: (diff % 360) wraps to (-360, 360)
  // Step 2: adding 540 then mod 360 maps to [0, 360)
  // Step 3: subtracting 180 maps to [-180, 180)
  diff = ((diff % 360) + 540) % 360 - 180;

  return observed + diff;
}

/**
 * Given a variable number of legs [bearing1, dist1, bearing2, dist2, ...],
 * compute the bearing and distance of the final closing leg that exactly
 * satisfies the closure condition (ΣΔE = 0, ΣΔN = 0).
 * The final bearing is normalized near the last observed bearing to keep
 * model residuals smooth across iterations when the solution is near the
 * 0/360 wrap boundary.
 */
function computeFinalLeg(legs) {
  // Cartesian increments for all known legs
  let sumDE = 0;
  let sumDN = 0;

  for (let i = 0; i < legs.length; i += 2) {
    const bearing = legs[i];
    const distance = legs[i + 1];
    sumDE += distance * sin(bearing);
    sumDN += distance * cos(bearing);
  }

  // Final leg must cancel the sum of all known legs
  const dEFinal = -sumDE;
  const dNFinal = -sumDN;

  const distFinal = Math.sqrt(dEFinal ** 2 + dNFinal ** 2);

  // atan2(E, N) gives the bearing (clockwise from north) in radians
  const rawDeg = atan2(dEFinal, dNFinal);

  // Normalise to [0, 360) first, then snap near the observed bearing
  const theta_0360 = ((rawDeg % 360) + 360) % 360;
  const thetaFinal = normalizeBearingTo(obs[obs.length - 2], theta_0360);

  return [thetaFinal, distFinal];
}


// ────────────────────────────────────────────────────────────────────
// 4. Model function
// ────────────────────────────────────────────────────────────────────

// The model takes the free parameters [θ1, d1, θ2, d2], derives the
// final [θ3, d3] from closure, then returns a function that gives the
// *weighted* prediction for each observation index (0–5).
//
// LM evaluates: residual[i] = scaledY[i] − model(params)(i)
//             = sqrtW[i]·obs[i] − sqrtW[i]·adjusted[i]
//             = sqrtW[i]·(obs[i] − adjusted[i])
//
// So squaring and summing gives exactly the weighted SSR.
let iterationCount = 0;
function model(freeParams) {
  // const [theta1, dist1, theta2, dist2] = freeParams;
  // const [theta3, dist3] = computeFinalLeg([theta1, dist1, theta2, dist2]);
  const all = [...freeParams, ...computeFinalLeg(freeParams)];

  // For debugging: print parameters at each iteration (uncomment if needed)
  // console.log(++iterationCount, 'Params:', all);
  // console.log(String(++iterationCount).padStart(3), 'Squared weighted residuals:', sum(multiply(square(subtract(all, obs)), weights)).toFixed(15).padStart(20));

  return function (index) {
    return all[index] * sqrtW[index];
  };
}

// ────────────────────────────────────────────────────────────────────
// 5. Data and fit
// ────────────────────────────────────────────────────────────────────

// x values are just indices 0,1,2,3,4,5 (one for each observed value)
const data = {
  x: [...obs.keys()],
  y: weightedObs,
};

console.time('Time taken');

// Note on convergence: the library's `errorTolerance` check tests whether
// the absolute weighted SSR has dropped below the threshold. For a real
// adjustment problem the minimum WSSR is never 0, so that check never fires
// and `maxIterations` is the de-facto stopping criterion. Empirically the
// solution stabilises in well under 50 iterations; 100 is a safe ceiling.
const result = levenbergMarquardt(data, model, {
  initialValues: obs.slice(0, -2),  // start from the observed θ1, d1, θ2, d2
  maxIterations: 8,
});

console.timeEnd('Time taken');

// ────────────────────────────────────────────────────────────────────
// 6. Reconstruct all 6 adjusted values
// ────────────────────────────────────────────────────────────────────
// console.log(result);
const adjustedParams = [...result.parameterValues, ...computeFinalLeg(result.parameterValues)];
const residuals = subtract(adjustedParams, obs);
const zScoreResiduals = divide(residuals, tolerances);

// ────────────────────────────────────────────────────────────────────
// 7. Output
// ────────────────────────────────────────────────────────────────────

console.log('\n===== TRAVERSE CLOSURE ADJUSTMENT =====\n');

for (let i = 0; i < obs.length; i+=2) {
  const o = obs[i].toFixed(5).padStart(10) + ', ' + obs[i+1].toFixed(5).padStart(10);
  const a = adjustedParams[i].toFixed(5).padStart(10) + ', ' + adjustedParams[i+1].toFixed(5).padStart(10);
  const r = residuals[i].toFixed(5).padStart(8) + ', ' + residuals[i+1].toFixed(5).padStart(8);
  const z = zScoreResiduals[i].toFixed(5).padStart(8) + ', ' + zScoreResiduals[i+1].toFixed(5).padStart(8);
  console.log(`LEG ${(i / 2 + 1).toString().padEnd(2)}   Obs: ${o}`);
  console.log(`         Adj: ${a}      Residuals: ${r}`);
  console.log(`                                           Z-scores: ${z}\n`);
}

console.log('');

// Sum of squared residuals (unweighted) — total geometric adjustment
const ssr = sum(square(residuals));
console.log('  Sum of squared residuals (unweighted):', ssr.toFixed(10));

// Weighted SSR — the quantity LM actually minimised
const wssr = sum(multiply(weights, square(residuals)));
console.log('  Sum of squared residuals (weighted):  ', wssr.toFixed(10));

// Total absolute adjustment (intuitive summary)
const totalAdj = sum(residuals.map(Math.abs));
console.log('  Total absolute adjustment:            ', totalAdj.toFixed(10));

// Closure errors
const closureBefore = closureError(...obs);
const closureAfter  = closureError(...adjustedParams);
console.log(`\n  Closure error before: ${closureBefore.toFixed(8)}`);
console.log(`  Closure error after:  ${closureAfter.toFixed(8)} (exact by construction)`);

console.log(`\n  Iterations taken:     ${result.iterations}`);
console.log(`  Parameter error:      ${result.parameterError.toExponential(4)}`);



// ------------- Utilities -----------------
// For working in degrees, not radians
function sin(deg) { return Math.sin(deg * DEG); }
function cos(deg) { return Math.cos(deg * DEG); }
function atan2(y, x) { return Math.atan2(y, x) / DEG; }

// For arrays
function sum(arr) { return arr.reduce((a, b) => a + b, 0); }
function subtract(arr1, arr2) { return arr1.map((v, i) => v - arr2[i]); }
function multiply(arr1, arr2) { return arr1.map((v, i) => v * arr2[i]); }
function divide(arr1, arr2) { return arr1.map((v, i) => v / arr2[i]); }
function square(arr) { return arr.map(v => v ** 2); }


/**
 * Linear closure error of the traverse (distance from origin after
 * traversing all legs). Zero means the traverse closes exactly.
 */
function closureError(...legs) {
  let dE = 0;
  let dN = 0;

  for (let i = 0; i < legs.length; i += 2) {
    const bearing = legs[i];
    const distance = legs[i + 1];
    dE += distance * sin(bearing);
    dN += distance * cos(bearing);
  }

  return Math.sqrt(dE * dE + dN * dN);
}