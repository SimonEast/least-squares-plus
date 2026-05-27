// ====================================================================
// TRIANGLE ADJUSTMENT WITH WEIGHTS - JavaScript version
// This code performs a weighted least squares adjustment of the 
// sides of a triangle to fit the Pythagorean theorem, given observed 
// side lengths and weights.
// The weights indicate how much we trust each observed side length.
// 
// Uses ml-levenberg-marquardt (Levenberg-Marquardt algorithm)
// ====================================================================

import { levenbergMarquardt } from 'ml-levenberg-marquardt';

//------ Configuration and setup ------

// 1. Your observed side lengths: a, b, c
const obs = [3.0, 4.1, 5.0];

// 2. Weights
// If you want to trust all sides equally, use [1, 1, 1]
// This tends to adjust larger values more than smaller ones
// To adjust the sides more equally, use the observed values as weights
// const weights = [...obs]; //[1.0, 1.0, 1];
// const weights = [100000.0, 1.1, 100000.0];
const weights = [1, 1, 1];

function formula(a, b) {
  return Math.sqrt(a ** 2 + b ** 2);
}

//-------- Algorithm -------

// Pre-compute sqrt(weights) — this is the same trick we used in Python
const sqrtWeights = weights.map(w => Math.sqrt(w));

// Scale the observed values so the algorithm minimises the *weighted* sum of squares
const scaledY = obs.map((val, i) => val * sqrtWeights[i]);

// 3. The "model" function (this is how ml-levenberg-marquardt expects it)
// It takes a parameter array (in our case, [a, b]) and returns a function that gives the weighted y values for each index
let i = 0;
function model(params) {
  params = [...params, formula(...params)]; // add predicted c to the parameters array

  // For debugging: print parameters at each iteration (uncomment if needed)
  console.log('Iteration', i++, 'Params:', params, 'Cost:', sum(square(subtract(params, obs))));

  return function (index) {
    // console.log(index);
    // Scale each prediction by sqrt(weight) so the cost becomes weighted
    return params[index] * sqrtWeights[index];
  };
};

// 4. Dummy x values — just indices 0,1,2 (one for each side)
const data = {
  x: [0, 1, 2],
  y: scaledY
};

// 6. Run the fit
const result = levenbergMarquardt(data, model, {
  initialValues: obs.slice(0, 2),  // start with observed a and b
  maxIterations: 5,              // plenty for this tiny problem
  // damping: 0.5,                    // default is 1.0, but this can help with convergence
  // errorTolerance: 1e-6,            // very tight tolerance (optional)
  // gradientDifference: 10e-2,
});
// console.log(result);

// 7. Extract results
const adjusted = [...result.parameterValues, formula(...result.parameterValues)]; // [a, b, c]
const residuals = obs.map((val, i) => adjusted[i] - val);

// 8. Print everything nicely
console.log("Adjusted sides (a, b, c):  ", adjusted);
console.log("Residuals (obs - adjusted):", residuals);

// Sum of absolute residuals (unweighted)
const sumAbsResiduals = residuals.reduce((sum, r) => sum + Math.abs(r), 0);
console.log("Sum of absolute residuals: ", sumAbsResiduals);

// Sum of squared residuals (unweighted)
const ssr = residuals.reduce((sum, r) => sum + r ** 2, 0);
console.log("Sum of squared residuals:  ", ssr);

// Sum of weighted squared residuals (should be what the algorithm minimized)
const weightedSSR = residuals.reduce((sum, r, i) => sum + weights[i] * r ** 2, 0);
console.log("Sum of weighted squared residuals:", weightedSSR);

console.log("Iterations taken:          ", result.iterations);
console.log("Parameter error estimate:  ", result.parameterError);



// Simple utilities
function sum(arr) {
  return arr.reduce((a, b) => a + b, 0);
}
function subtract(arr1, arr2) {
  return arr1.map((v, i) => v - arr2[i]);
}
function square(arr) {
  return arr.map(v => v ** 2);
}