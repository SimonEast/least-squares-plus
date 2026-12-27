import { describe, expect, test } from 'vitest';
import {
  computeConstrainedCovarianceQR,
  computeCovarianceQR,
  invertUpperTriangular,
  multiplyTransposeByMatrix,
} from '../src/core/linalg.js';
import {
  chiSquareCritical,
  chiSquarePValue,
  computeChiSquareTest,
  computeErrorEllipse2D,
  computeRedundancyAndWTest,
  logGamma,
  regularizedGammaP,
  regularizedGammaQ,
} from '../src/core/stats.js';

describe('linalg covariance & upper-triangular inversion', () => {
  describe('invertUpperTriangular()', () => {
    test('inverts a non-trivial 3x3 upper-triangular matrix accurately', () => {
      const R = [
        [2, 1, -1],
        [0, 3, 2],
        [0, 0, 4],
      ];
      const inv = invertUpperTriangular(R);
      expect(inv).not.toBeNull();

      // Verify R * R^-1 = I
      const n = R.length;
      for (let i = 0; i < n; i += 1) {
        for (let j = 0; j < n; j += 1) {
          let sum = 0;
          for (let k = 0; k < n; k += 1) {
            sum += R[i]![k]! * inv![k]![j]!;
          }
          expect(sum).toBeCloseTo(i === j ? 1 : 0, 12);
        }
      }
      // Strictly lower entries must be exact zero
      expect(inv![1]![0]).toBe(0);
      expect(inv![2]![0]).toBe(0);
      expect(inv![2]![1]).toBe(0);
    });

    test.each([
      ['zero matrix', [[0, 0], [0, 0]]],
      ['zero diagonal entry', [[2, 1], [0, 0]]],
      ['near-zero diagonal below threshold', [[1e6, 1], [0, 1e-9]]],
    ])('returns null for singular input: %s', (_label, R) => {
      expect(invertUpperTriangular(R)).toBeNull();
    });

    test('throws for non-square matrix', () => {
      expect(() => invertUpperTriangular([[1, 2, 3], [0, 4, 5]])).toThrow(/square/i);
    });
  });

  describe('computeCovarianceQR()', () => {
    test('matches normal-equations inverse (Jᵀ J)⁻¹ on a well-conditioned design matrix', () => {
      const Jw = [
        [1, 0, 2],
        [0, 3, -1],
        [2, 1, 1],
        [-1, 2, 3],
        [1, -1, 2],
      ];
      const cov = computeCovarianceQR(Jw);
      expect(cov).not.toBeNull();

      // Verify (Jᵀ J) * cov = I and exact symmetry
      const normal = multiplyTransposeByMatrix(Jw);
      for (let i = 0; i < 3; i += 1) {
        for (let j = 0; j < 3; j += 1) {
          expect(cov![i]![j]).toBe(cov![j]![i]);
          let sum = 0;
          for (let k = 0; k < 3; k += 1) {
            sum += normal[i]![k]! * cov![k]![j]!;
          }
          expect(sum).toBeCloseTo(i === j ? 1 : 0, 12);
        }
      }
    });

    test('returns null when underdetermined (m < n)', () => {
      const Jw = [
        [1, 2, 3],
        [4, 5, 6],
      ];
      expect(computeCovarianceQR(Jw)).toBeNull();
    });

    test('returns null when rank-deficient', () => {
      const Jw = [
        [1, 2, 3],
        [2, 4, 6],
        [0, 1, 1],
        [1, 3, 4],
      ];
      expect(computeCovarianceQR(Jw)).toBeNull();
    });
  });

  describe('computeConstrainedCovarianceQR()', () => {
    test('projects covariance exactly onto null space of a locked constraint', () => {
      // 3-4-5 right triangle with locked hypotenuse c = 5:
      // parameters: [a, b], free measurements: a = 3 (±0.1), b = 4 (±0.1)
      // constraint: ∂(sqrt(a²+b²))/∂[a,b] = [a/c, b/c] = [0.6, 0.8]
      const JFreeW = [
        [10, 0],
        [0, 10],
      ];
      const C = [[0.6, 0.8]];
      const cov = computeConstrainedCovarianceQR(JFreeW, C);
      expect(cov).not.toBeNull();

      // Exact null-space vector Z = [-0.8, 0.6]ᵀ
      // Zᵀ Jᵀ J Z = 100 * (0.64 + 0.36) = 100 => Cov = 0.01 * Z Zᵀ
      expect(cov![0]![0]).toBeCloseTo(0.0064, 12);
      expect(cov![1]![1]).toBeCloseTo(0.0036, 12);
      expect(cov![0]![1]).toBeCloseTo(-0.0048, 12);
      expect(cov![1]![0]).toBe(cov![0]![1]);

      // Verify C * cov = 0
      const cCov0 = C[0]![0]! * cov![0]![0]! + C[0]![1]! * cov![1]![0]!;
      const cCov1 = C[0]![0]! * cov![0]![1]! + C[0]![1]! * cov![1]![1]!;
      expect(cCov0).toBeCloseTo(0, 13);
      expect(cCov1).toBeCloseTo(0, 13);
    });

    test('returns exact zero matrix when rankC >= n (no free degrees of freedom)', () => {
      const JFreeW = [
        [10, 0],
        [0, 10],
      ];
      const C = [
        [1, 0],
        [0, 1],
      ];
      const cov = computeConstrainedCovarianceQR(JFreeW, C);
      expect(cov).toEqual([
        [0, 0],
        [0, 0],
      ]);
    });

    test('handles redundant (linearly dependent) constraint rows via column pivoting', () => {
      const JFreeW = [
        [10, 0],
        [0, 10],
      ];
      const C = [
        [0.6, 0.8],
        [1.2, 1.6], // duplicate row
      ];
      const cov = computeConstrainedCovarianceQR(JFreeW, C);
      expect(cov).not.toBeNull();
      expect(cov![0]![0]).toBeCloseTo(0.0064, 12);
      expect(cov![1]![1]).toBeCloseTo(0.0036, 12);
      expect(cov![0]![1]).toBeCloseTo(-0.0048, 12);
    });

    test('falls back to unconstrained covariance when constraint matrix is empty', () => {
      const JFreeW = [
        [2, 0],
        [0, 5],
      ];
      const cov = computeConstrainedCovarianceQR(JFreeW, []);
      expect(cov).not.toBeNull();
      expect(cov![0]![0]).toBeCloseTo(0.25, 12);
      expect(cov![1]![1]).toBeCloseTo(0.04, 12);
      expect(cov![0]![1]).toBeCloseTo(0, 12);
    });
  });
});

describe('core stats primitives', () => {
  describe('logGamma()', () => {
    test.each([
      [1, 0],
      [2, 0],
      [3, Math.log(2)],
      [5, Math.log(24)],
      [0.5, 0.5 * Math.log(Math.PI)],
      [1.5, Math.log(0.5 * Math.sqrt(Math.PI))],
      [10, Math.log(362880)],
    ])('logGamma(%s) ≈ %s', (z, expected) => {
      expect(logGamma(z)).toBeCloseTo(expected, 11);
    });

    test('uses reflection formula accurately for small positive z', () => {
      // Γ(0.25) ≈ 3.6256099082219083
      expect(logGamma(0.25)).toBeCloseTo(Math.log(3.6256099082219083), 11);
    });

    test.each([0, -1, -2, NaN, Infinity])('throws for invalid z = %s', (z) => {
      expect(() => logGamma(z)).toThrow();
    });
  });

  describe('regularizedGammaP() and regularizedGammaQ()', () => {
    test.each([
      [0.5, 0.5],
      [1, 1],
      [1, 5],
      [2.5, 1.2],
      [2.5, 10],
      [25, 20],
      [25, 40],
      [100, 100],
    ])('P(%s, %s) + Q(a, x) = 1', (a, x) => {
      expect(regularizedGammaP(a, x) + regularizedGammaQ(a, x)).toBeCloseTo(1, 12);
    });

    test('handles x = 0 cleanly', () => {
      expect(regularizedGammaP(3, 0)).toBe(0);
      expect(regularizedGammaQ(3, 0)).toBe(1);
    });

    test('matches exact closed form for a = 1 (exponential distribution)', () => {
      expect(regularizedGammaP(1, 2)).toBeCloseTo(1 - Math.exp(-2), 12);
      expect(regularizedGammaQ(1, 2)).toBeCloseTo(Math.exp(-2), 12);
    });
  });

  describe('chiSquarePValue() and chiSquareCritical()', () => {
    // Reference values verified against scipy.stats.chi2
    test.each([
      [1, 0.90, 2.705543454095404],
      [1, 0.95, 3.841458820694124],
      [1, 0.99, 6.6348966010212145],
      [2, 0.95, 5.991464547107979],
      [5, 0.95, 11.070497693516351],
      [10, 0.95, 18.307038053275146],
      [50, 0.95, 67.5048065495412],
      [200, 0.95, 233.99426889232492],
      [500, 0.999, 603.4460057951776],
      [10, 0.001, 1.4787434638356647],
    ])('chiSquareCritical(df=%s, p=%s) ≈ %s', (df, p, expected) => {
      expect(chiSquareCritical(df, p)).toBeCloseTo(expected, 10);
    });

    test.each([
      [1, 3.841458820694124, 0.05],
      [2, 5.991464547107979, 0.05],
      [5, 11.070497693516351, 0.05],
      [10, 18.307038053275146, 0.05],
      [50, 67.5048065495412, 0.05],
      [200, 233.99426889232492, 0.05],
    ])('chiSquarePValue(df=%s, stat=%s) ≈ %s', (df, stat, expectedP) => {
      expect(chiSquarePValue(stat, df)).toBeCloseTo(expectedP, 10);
    });

    test.each([
      [0, 0.5],
      [-1, 0.5],
      [5, 0],
      [5, 1],
      [5, -0.1],
      [5, 1.1],
      [5, NaN],
    ])('chiSquareCritical(%s, %s) throws on invalid inputs', (df, p) => {
      expect(() => chiSquareCritical(df, p)).toThrow();
    });
  });

  describe('computeChiSquareTest()', () => {
    test('returns passing two-tailed result for typical statistic inside 95% interval', () => {
      const result = computeChiSquareTest(10, 10, 0.95);
      expect(result.statistic).toBe(10);
      expect(result.degreesOfFreedom).toBe(10);
      expect(result.confidence).toBe(0.95);
      expect(result.lowerBound).toBeCloseTo(3.2469727802368413, 10);
      expect(result.upperBound).toBeCloseTo(20.483177350807388, 10);
      expect(result.pValue).toBeCloseTo(0.44049328506521257, 10);
      expect(result.passes).toBe(true);
    });

    test('fails when statistic exceeds upper bound or falls below lower bound', () => {
      expect(computeChiSquareTest(25, 10, 0.95).passes).toBe(false);
      expect(computeChiSquareTest(2, 10, 0.95).passes).toBe(false);
    });

    test('validates confidence in (0, 1) and df > 0', () => {
      expect(() => computeChiSquareTest(5, 0)).toThrow();
      expect(() => computeChiSquareTest(5, 5, 0)).toThrow();
      expect(() => computeChiSquareTest(5, 5, 1)).toThrow();
      expect(() => computeChiSquareTest(-0.1, 5)).toThrow();
    });
  });

  describe('computeErrorEllipse2D()', () => {
    const K95 = Math.sqrt(-2 * Math.log(1 - 0.95)); // sqrt(5.991464547107979) ≈ 2.4477468

    test.each([
      // [label, varE, varN, covEN, expMajor, expMinor, expDeg]
      ['North-South aligned (0°)', 1, 4, 0, 2 * K95, 1 * K95, 0],
      ['East-West aligned (90°)', 4, 1, 0, 2 * K95, 1 * K95, 90],
      ['NE-SW 45° CW from North', 2, 2, 1, Math.sqrt(3) * K95, 1 * K95, 45],
      ['SE-NW 135° CW from North', 2, 2, -1, Math.sqrt(3) * K95, 1 * K95, 135],
      ['Exact circle defaults to 0°', 4, 4, 0, 2 * K95, 2 * K95, 0],
    ])('%s', (_label, varE, varN, covEN, expMajor, expMinor, expDeg) => {
      const ellipse = computeErrorEllipse2D(varE, varN, covEN, 0.95);
      expect(ellipse.semiMajor).toBeCloseTo(expMajor, 10);
      expect(ellipse.semiMinor).toBeCloseTo(expMinor, 10);
      expect(ellipse.orientationDeg).toBeCloseTo(expDeg, 10);
      expect(ellipse.orientationDeg).toBeGreaterThanOrEqual(0);
      expect(ellipse.orientationDeg).toBeLessThan(180);
      expect(ellipse.confidence).toBe(0.95);
    });

    test('supports custom confidence level (0.99)', () => {
      const K99 = Math.sqrt(-2 * Math.log(1 - 0.99));
      const ellipse = computeErrorEllipse2D(1, 4, 0, 0.99);
      expect(ellipse.semiMajor).toBeCloseTo(2 * K99, 10);
      expect(ellipse.semiMinor).toBeCloseTo(1 * K99, 10);
      expect(ellipse.confidence).toBe(0.99);
    });

    test('clamps tiny negative numerical noise in minor eigenvalue to 0', () => {
      // Rank-1 singular covariance: det = 1*4 - 2*2 = 0
      const ellipse = computeErrorEllipse2D(1, 4, 2, 0.95);
      expect(ellipse.semiMinor).toBe(0);
      expect(ellipse.semiMajor).toBeCloseTo(Math.sqrt(5) * K95, 10);
    });
  });

  describe('computeRedundancyAndWTest()', () => {
    test('computes leverage, redundancy number, and Baarda w-test accurately', () => {
      // 1D mean of 4 equal-tolerance observations: Jw = [10, 10, 10, 10]ᵀ, tol = 0.1
      // C = (Jwᵀ Jw)⁻¹ = [1/400], leverage h_i = 0.25, redundancy r_i = 0.75
      const JFreeW = [[10], [10], [10], [10]];
      const residualsFree = [0.2, -0.1, -0.05, -0.05];
      const tolerancesFree = [0.1, 0.1, 0.1, 0.1];
      const covParams = [[1 / 400]];

      const results = computeRedundancyAndWTest(JFreeW, residualsFree, tolerancesFree, covParams);
      expect(results).toHaveLength(4);

      let redundancySum = 0;
      for (let i = 0; i < 4; i += 1) {
        expect(results[i]!.leverage).toBeCloseTo(0.25, 12);
        expect(results[i]!.redundancyNumber).toBeCloseTo(0.75, 12);
        expect(results[i]!.wTest).toBeCloseTo(
          residualsFree[i]! / (tolerancesFree[i]! * Math.sqrt(0.75)),
          12,
        );
        redundancySum += results[i]!.redundancyNumber;
      }
      // Sum of redundancy numbers equals degrees of freedom (m - n = 4 - 1 = 3)
      expect(redundancySum).toBeCloseTo(3, 12);
    });

    test('returns wTest = null when redundancy number is zero (uniquely determined observation)', () => {
      const JFreeW = [
        [10, 0],
        [0, 10],
      ];
      const covParams = [
        [0.01, 0],
        [0, 0.01],
      ];
      const results = computeRedundancyAndWTest(JFreeW, [0, 0], [0.1, 0.1], covParams);
      expect(results[0]!.leverage).toBeCloseTo(1, 12);
      expect(results[0]!.redundancyNumber).toBeCloseTo(0, 12);
      expect(results[0]!.wTest).toBeNull();
      expect(results[1]!.wTest).toBeNull();
    });
  });
});
