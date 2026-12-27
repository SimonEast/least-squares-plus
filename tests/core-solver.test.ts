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

  test.each([
    ['invalid covarianceScale', { covarianceScale: 'invalid' as 'a-priori' }, 'covarianceScale'],
    ['confidence 0', { confidence: 0 }, 'confidence'],
    ['confidence 1', { confidence: 1 }, 'confidence'],
    ['confidence negative', { confidence: -0.5 }, 'confidence'],
    ['confidence > 1', { confidence: 1.5 }, 'confidence'],
    ['confidence NaN', { confidence: Number.NaN }, 'confidence'],
  ])('throws clear error for invalid stats option: %s', (_label, options, expected) => {
    expect(() =>
      solveLeastSquares({
        initialParams: [1],
        measurements: [1, 1],
        tolerances: [0.1, 0.1],
        predict: ([x]) => [x!, x!],
        options,
      }),
    ).toThrow(expected);
  });

  test('computes L2 stats, chi-square, covariance, redundancyNumbers, and wTests', () => {
    // Weighted mean of 4 measurements of a single unknown x with equal sigma = 0.1
    const ys = [10.0, 10.1, 9.9, 10.2];
    const tol = 0.1;
    const result = solveLeastSquares({
      initialParams: [10],
      measurements: ys,
      tolerances: ys.map(() => tol),
      predict: ([x]) => ys.map(() => x!),
    });

    expect(result.stats).toBeDefined();
    expect(result.stats!.degreesOfFreedom).toBe(3);
    expect(result.stats!.covarianceScale).toBe('a-priori');
    expect(result.stats!.varianceFactor).toBeCloseTo(result.cost / 3, 12);
    expect(result.stats!.sigma0).toBeCloseTo(Math.sqrt(result.cost / 3), 12);
    expect(result.stats!.chiSquare?.degreesOfFreedom).toBe(3);
    expect(result.stats!.chiSquare?.confidence).toBe(0.95);
    expect(result.stats!.chiSquare?.statistic).toBeCloseTo(result.cost, 12);
    // Exact variance of mean of 4 independent obs: sigma^2 / 4 = 0.01 / 4 = 0.0025
    expect(result.stats!.covariance?.[0]?.[0]).toBeCloseTo(0.0025, 12);
    expect(result.stats!.standardErrors?.[0]).toBeCloseTo(0.05, 12);

    // Leverage h_i = 1/4, redundancy r_i = 3/4 = 0.75 for every observation
    expect(result.redundancyNumbers).toHaveLength(4);
    expect(result.wTests).toHaveLength(4);
    for (let i = 0; i < 4; i += 1) {
      expect(result.redundancyNumbers![i]).toBeCloseTo(0.75, 12);
      const expectedW = result.residuals[i]! / (tol * Math.sqrt(0.75));
      expect(result.wTests![i]).toBeCloseTo(expectedW, 12);
    }

    // A-posteriori scaling multiplies covariance by varianceFactor and standardErrors by sigma0
    const post = solveLeastSquares({
      initialParams: [10],
      measurements: ys,
      tolerances: ys.map(() => tol),
      predict: ([x]) => ys.map(() => x!),
      options: { covarianceScale: 'a-posteriori', confidence: 0.99 },
    });
    expect(post.stats!.covarianceScale).toBe('a-posteriori');
    expect(post.stats!.chiSquare?.confidence).toBe(0.99);
    expect(post.stats!.covariance?.[0]?.[0]).toBeCloseTo(
      0.0025 * post.stats!.varianceFactor!,
      12,
    );
    expect(post.stats!.standardErrors?.[0]).toBeCloseTo(0.05 * post.stats!.sigma0!, 10);
    // Redundancy and Baarda wTest always use a-priori covariance
    expect(post.redundancyNumbers![0]).toBeCloseTo(0.75, 10);
    expect(post.wTests![0]).toBeCloseTo(result.wTests![0]!, 10);
  });

  test('omits Gaussian stats for L1/Huber losses and handles df === 0 cleanly', () => {
    const l1 = solveLeastSquares({
      initialParams: [10],
      measurements: [10.0, 10.1, 9.9, 10.2],
      tolerances: [0.1, 0.1, 0.1, 0.1],
      predict: ([x]) => [x!, x!, x!, x!],
      options: { loss: 'l1' },
    });
    expect(l1.stats).toEqual({ degreesOfFreedom: 3 });
    expect(l1.redundancyNumbers).toEqual([null, null, null, null]);
    expect(l1.wTests).toEqual([null, null, null, null]);

    const huber = solveLeastSquares({
      initialParams: [10],
      measurements: [10.0, 10.1, 9.9, 10.2],
      tolerances: [0.1, 0.1, 0.1, 0.1],
      predict: ([x]) => [x!, x!, x!, x!],
      options: { loss: { type: 'huber', k: 1.345 } },
    });
    expect(huber.stats).toEqual({ degreesOfFreedom: 3 });
    expect(huber.redundancyNumbers).toEqual([null, null, null, null]);
    expect(huber.wTests).toEqual([null, null, null, null]);

    // df === 0: 2 unknowns, 2 free measurements
    const exactFit = solveLeastSquares({
      initialParams: [0, 0],
      measurements: [1, 2],
      tolerances: [0.1, 0.2],
      predict: ([a, b]) => [a!, b!],
    });
    expect(exactFit.stats!.degreesOfFreedom).toBe(0);
    expect(exactFit.stats!.varianceFactor).toBeUndefined();
    expect(exactFit.stats!.sigma0).toBeUndefined();
    expect(exactFit.stats!.chiSquare).toBeUndefined();
    expect(exactFit.stats!.covarianceScale).toBe('a-priori');
    expect(exactFit.stats!.standardErrors?.[0]).toBeCloseTo(0.1, 10);
    expect(exactFit.stats!.standardErrors?.[1]).toBeCloseTo(0.2, 10);
    expect(exactFit.redundancyNumbers?.[0]).toBeCloseTo(0, 10);
    expect(exactFit.wTests).toEqual([null, null]);

    // df === 0 with a-posteriori omits covariance/standardErrors
    const exactPost = solveLeastSquares({
      initialParams: [0, 0],
      measurements: [1, 2],
      tolerances: [0.1, 0.2],
      predict: ([a, b]) => [a!, b!],
      options: { covarianceScale: 'a-posteriori' },
    });
    expect(exactPost.stats!.degreesOfFreedom).toBe(0);
    expect(exactPost.stats!.covariance).toBeUndefined();
    expect(exactPost.stats!.standardErrors).toBeUndefined();
    expect(exactPost.stats!.covarianceScale).toBeUndefined();
  });
});
