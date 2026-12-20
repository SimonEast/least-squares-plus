import { describe, expect, test } from 'vitest';
import {
  dotProduct,
  matrixVectorMultiply,
  multiplyTransposeByMatrix,
  multiplyTransposeByVector,
  solveCholesky,
  solveLeastSquaresQR,
  transpose,
  vectorNorm2,
  vectorNormInf,
} from '../src/core/linalg.js';
import { solveLeastSquares } from '../src/core/solver.js';

describe('src/core/linalg.ts', () => {
  test('basic vector and matrix operations produce exact results', () => {
    expect(dotProduct([1, 2, 3], [4, -5, 6])).toBe(12);
    expect(vectorNorm2([3, 4])).toBe(5);
    expect(vectorNorm2([0, 0, 0])).toBe(0);
    expect(vectorNormInf([-7, 3, 5])).toBe(7);

    const matrix = [
      [1, 2],
      [3, 4],
      [5, 6],
    ];
    expect(matrixVectorMultiply(matrix, [2, -1])).toEqual([0, 2, 4]);
    expect(transpose(matrix)).toEqual([
      [1, 3, 5],
      [2, 4, 6],
    ]);
    expect(multiplyTransposeByMatrix(matrix)).toEqual([
      [35, 44],
      [44, 56],
    ]);
    expect(multiplyTransposeByVector(matrix, [1, 2, 3])).toEqual([22, 28]);
    expect(multiplyTransposeByVector(matrix, [1, 2, 3], [2, 1, 0])).toEqual([8, 12]);
  });

  test('solveLeastSquaresQR solves exact and overdetermined systems', () => {
    const solution = solveLeastSquaresQR(
      [
        [1, 0],
        [0, 1],
        [1, 1],
      ],
      [1, 2, 3],
    );
    expect(solution[0]).toBeCloseTo(1, 12);
    expect(solution[1]).toBeCloseTo(2, 12);

    // Noisy overdetermined line fit: y = 2x + 1 with symmetric noise
    const noisy = solveLeastSquaresQR(
      [
        [1, 0],
        [1, 1],
        [1, 2],
        [1, 3],
      ],
      [1.1, 2.9, 5.1, 6.9],
    );
    expect(noisy[0]).toBeCloseTo(1.06, 12);
    expect(noisy[1]).toBeCloseTo(1.96, 12);
  });

  test('solveCholesky solves symmetric positive-definite systems', () => {
    const solution = solveCholesky(
      [
        [4, 2],
        [2, 3],
      ],
      [6, 5],
    );
    expect(solution[0]).toBeCloseTo(1, 12);
    expect(solution[1]).toBeCloseTo(1, 12);
  });

  test('linear algebra helpers throw descriptive errors on bad inputs', () => {
    expect(() => dotProduct([1, 2], [1])).toThrow('mismatch');
    expect(() => solveLeastSquaresQR([[1, 2]], [3])).toThrow('Underdetermined');
    expect(() =>
      solveLeastSquaresQR(
        [
          [1, 2],
          [2, 4],
        ],
        [1, 2],
      ),
    ).toThrow('singular');
    expect(() => solveLeastSquaresQR([[Number.NaN, 1]], [1])).toThrow('finite');
    expect(() =>
      solveCholesky(
        [
          [1, 2],
          [2, 1],
        ],
        [1, 1],
      ),
    ).toThrow('positive definite');
    expect(() => solveCholesky([[1, 2, 3]], [1])).toThrow('square');
  });
});

describe('solveLeastSquares()', () => {
  test('converges before maxIterations on a noisy non-zero-residual linear fit', () => {
    const xs = [0, 1, 2, 3, 4];
    const ys = [1.05, 2.92, 5.08, 6.95, 9.01];
    const tolerances = xs.map(() => 0.1);

    const result = solveLeastSquares({
      initialParams: [0, 0],
      measurements: ys,
      tolerances,
      predict: ([intercept, slope]) => xs.map((x) => intercept! + slope! * x),
    });

    expect(result.converged).toBe(true);
    expect(result.stopReason).not.toBe('max-iterations');
    expect(result.iterations).toBeLessThan(20);
    expect(result.params[0]).toBeCloseTo(1.012, 6);
    expect(result.params[1]).toBeCloseTo(1.995, 6);
    expect(result.cost).toBeGreaterThan(0);

    // Verify residual sign convention: residual = adjusted - observed
    for (let i = 0; i < ys.length; i += 1) {
      expect(result.residuals[i]).toBeCloseTo(result.predicted[i]! - ys[i]!, 12);
    }
  });

  test('passes NIST StRD Misra1a nonlinear benchmark from both official starting points', () => {
    // Official NIST StRD Misra1a dataset (14 observations)
    const x = [
      77.6, 114.9, 141.1, 190.8, 239.9, 289.0, 332.8, 378.4, 434.8, 477.3, 536.8, 593.1, 689.1,
      760.0,
    ];
    const y = [
      10.07, 14.73, 17.94, 23.93, 29.61, 35.18, 40.02, 44.82, 50.76, 55.05, 61.01, 66.4, 75.47,
      81.78,
    ];
    const unitTolerances = y.map(() => 1);

    for (const initialParams of [
      [500, 0.0001],
      [250, 0.0005],
    ]) {
      const result = solveLeastSquares({
        initialParams,
        measurements: y,
        tolerances: unitTolerances,
        predict: ([b1, b2]) => x.map((xi) => b1! * (1 - Math.exp(-b2! * xi))),
        options: {
          maxIterations: 200,
          costTolerance: 1e-14,
          stepTolerance: 1e-12,
          gradientTolerance: 1e-12,
        },
      });

      expect(result.converged).toBe(true);
      expect(result.params[0]).toBeCloseTo(2.3894212918e2, 4);
      expect(result.params[1]).toBeCloseTo(5.5015643181e-4, 8);
      expect(result.cost).toBeCloseTo(1.2455138894e-1, 7);
    }
  });

  test('passes NIST StRD DanWood nonlinear benchmark', () => {
    // Official NIST StRD DanWood dataset (6 observations), model y = b1 * x^b2
    const x = [1.309, 1.471, 1.49, 1.565, 1.611, 1.68];
    const y = [2.138, 3.421, 3.597, 4.34, 4.882, 5.66];
    const unitTolerances = y.map(() => 1);

    const result = solveLeastSquares({
      initialParams: [1.0, 5.0],
      measurements: y,
      tolerances: unitTolerances,
      predict: ([b1, b2]) => x.map((xi) => b1! * xi ** b2!),
      jacobian: ([b1, b2]) =>
        x.map((xi) => {
          const xPow = xi ** b2!;
          return [xPow, b1! * xPow * Math.log(xi)];
        }),
      options: {
        costTolerance: 1e-14,
        stepTolerance: 1e-12,
        gradientTolerance: 1e-12,
      },
    });

    expect(result.converged).toBe(true);
    expect(result.params[0]).toBeCloseTo(0.7688622618, 6);
    expect(result.params[1]).toBeCloseTo(3.8604055871, 6);
    expect(result.cost).toBeCloseTo(0.0043173084, 7);
  });

  test('supports custom residualFn (e.g. angle wrapping across 0/360 degrees)', () => {
    // Observed bearings around North: 359°, 1°, 358°, 2° -> true mean is 0° (or 360°)
    const observed = [359, 1, 358, 2];
    const wrapDeg = (delta: number): number => (((delta % 360) + 540) % 360) - 180;

    const result = solveLeastSquares({
      initialParams: [357],
      measurements: observed,
      tolerances: [1, 1, 1, 1],
      predict: ([bearing]) => observed.map(() => bearing!),
      residualFn: (predicted, obs) =>
        predicted.map((value, idx) => wrapDeg(value - obs[idx]!)),
    });

    expect(result.converged).toBe(true);
    expect(Math.abs(wrapDeg(result.params[0]! - 0))).toBeLessThan(1e-8);
    // Residuals: [1, -1, 2, -2] -> sum of squares = 1 + 1 + 4 + 4 = 10
    expect(result.cost).toBeCloseTo(10, 6);
  });

  test('L1 and Huber losses resist a gross outlier far better than L2', () => {
    const xs = [0, 1, 2, 3, 4, 5, 6];
    // True line is y = 2x + 1, with a massive blunder (+50) at x = 6
    const ys = [1, 3, 5, 7, 9, 11, 63];
    const tolerances = xs.map(() => 1);
    const predict = ([intercept, slope]: number[]) =>
      xs.map((x) => intercept! + slope! * x);

    const l2Result = solveLeastSquares({
      initialParams: [0, 1],
      measurements: ys,
      tolerances,
      predict,
      options: { loss: 'l2' },
    });
    const l1Result = solveLeastSquares({
      initialParams: [0, 1],
      measurements: ys,
      tolerances,
      predict,
      options: { loss: 'l1' },
    });
    const huberResult = solveLeastSquares({
      initialParams: [0, 1],
      measurements: ys,
      tolerances,
      predict,
      options: { loss: { type: 'huber', k: 1.345 } },
    });

    // L2 slope is heavily pulled upward by the blunder at x = 6
    expect(l2Result.params[1]!).toBeGreaterThan(5);
    // L1 recovers the true slope (~2) and intercept (~1) almost completely
    expect(l1Result.params[0]).toBeCloseTo(1, 2);
    expect(l1Result.params[1]).toBeCloseTo(2, 2);
    // Huber resists the blunder far more than L2
    expect(Math.abs(huberResult.params[1]! - 2)).toBeLessThan(Math.abs(l2Result.params[1]! - 2) * 0.25);
  });

  test('throws clear everyday-English errors on invalid inputs and impossible locks', () => {
    expect(() =>
      solveLeastSquares({
        initialParams: [],
        measurements: [1],
        tolerances: [1],
        predict: (p) => p,
      }),
    ).toThrow('non-empty');

    expect(() =>
      solveLeastSquares({
        initialParams: [1],
        measurements: [1, 2],
        tolerances: [1],
        predict: ([x]) => [x!, x!],
      }),
    ).toThrow('same length');

    expect(() =>
      solveLeastSquares({
        initialParams: [1],
        measurements: [1],
        tolerances: [-0.5],
        predict: ([x]) => [x!],
      }),
    ).toThrow('non-negative');

    expect(() =>
      solveLeastSquares({
        initialParams: [1],
        measurements: [1],
        tolerances: [1],
        predict: ([x]) => [x!],
        options: { loss: 'invalid' as 'l2' },
      }),
    ).toThrow('Invalid loss');

    // Contradictory locked measurements: one parameter cannot equal both 1 and 5
    expect(() =>
      solveLeastSquares({
        initialParams: [3],
        measurements: [1, 5],
        tolerances: [0, 0],
        predict: ([x]) => [x!, x!],
      }),
    ).toThrow('Locked measurement');
  });
});
