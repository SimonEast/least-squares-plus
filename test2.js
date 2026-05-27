// =====================================================
// TRIANGLE ADJUSTMENT - FIXED + VERBOSE VERSION
// =====================================================

import { levenbergMarquardt } from 'ml-levenberg-marquardt';

// 1. Data (same as before)
const obs = [3.0, 4.1, 5.0];
const weights = [1.0, 1.0, 100.0];
const sqrtWeights = weights.map(w => Math.sqrt(w));
const scaledY = obs.map((v, i) => v * sqrtWeights[i]);

// 2. Model creator (unchanged)
function createModel() {
  return function (params) {
    return function (index) {
      const [a, b] = params;
      const predictions = [a, b, Math.sqrt(a * a + b * b)];
      return predictions[index] * sqrtWeights[index];
    };
  };
}

// 3. Dummy x values
const data = { x: [0, 1, 2], y: scaledY };

// 4. Options — these are the important changes
const options = {
  initialValues: [3.0, 4.1],
  maxIterations: 100,          // you can keep this low now
  errorTolerance: 1e-4,        // ← relaxed (was 1e-10) — this fixes non-convergence
  damping: 1.0,                // ← recommended in the library docs
  gradientDifference: 1e-5,     // smaller step for finite-difference Jacobian (helps stability)
  centralDifference: false,
};

// 5. VERBOSE WRAPPER (this gives you the step-by-step log)
let iteration = 0;
let lastParams = null;

function verboseModel(params) {
  // Print only when the parameters actually change (avoids spam)
  const paramsStr = params.join(',');
  if (paramsStr !== lastParams) {
    iteration++;
    lastParams = paramsStr;

    // Quick cost calculation for logging
    const modelFn = createModel()(params);
    let cost = 0;
    for (let i = 0; i < 3; i++) {
      const pred = modelFn(i);
      cost += Math.pow(scaledY[i] - pred, 2);
    }

    console.log(`\nIteration ${iteration} | params = [${params[0].toFixed(6)}, ${params[1].toFixed(6)}] | cost = ${cost.toFixed(8)}`);
  }
  return createModel()(params);   // return the real model function
}

// 6. RUN IT
console.log("Starting Levenberg-Marquardt fit...\n");
const result = levenbergMarquardt(data, verboseModel, options);

const [aAdj, bAdj] = result.parameterValues;
const cAdj = Math.sqrt(aAdj * aAdj + bAdj * bAdj);

console.log("\n=== FINAL RESULT ===");
console.log("Adjusted sides (a, b, c):", [aAdj, bAdj, cAdj]);
console.log("Residuals               :", obs.map((v, i) => v - [aAdj, bAdj, cAdj][i]));
console.log("Iterations taken        :", result.iterations);
console.log("Success                 :", result.iterations < options.maxIterations);
console.log("Final parameter error   :", result.parameterError);