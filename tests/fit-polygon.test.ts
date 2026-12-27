import { describe, expect, test } from 'vitest';
import { fitPolygon, type Point2D } from '../src/index.js';

/** Apply a known clockwise rigid transform to generate ground-truth target points. */
function applyRigidTransform(
  points: Point2D[],
  shiftEast: number,
  shiftNorth: number,
  rotationDeg: number,
): Point2D[] {
  const theta = (rotationDeg * Math.PI) / 180;
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);

  return points.map((p) => ({
    east: p.east * cosT + p.north * sinT + shiftEast,
    north: -p.east * sinT + p.north * cosT + shiftNorth,
  }));
}

describe('fitPolygon()', () => {
  const lotCorners: Point2D[] = [
    { east: 0, north: 0 },
    { east: 20, north: 0 },
    { east: 20, north: 35 },
    { east: 0, north: 35 },
  ];

  test.each([
    ['identity', 0, 0, 0],
    ['pure shift', 12.5, -7.25, 0],
    ['small clockwise rotation', 100.4, 250.8, 12.3],
    ['90° clockwise rotation', 5, 2, 90],
    ['-90° (counter-clockwise) rotation', -15.5, 42.1, -90],
    ['180° rotation', 50, 80, 180],
    ['-135° rotation', 3.2, -9.8, -135],
  ])('recovers exact rigid transform: %s', (_label, shiftEast, shiftNorth, rotationDeg) => {
    const target = applyRigidTransform(lotCorners, shiftEast, shiftNorth, rotationDeg);
    const fit = fitPolygon({ measured: lotCorners, target });

    expect(fit.converged).toBe(true);
    expect(fit.shiftEast).toBeCloseTo(shiftEast, 8);
    expect(fit.shiftNorth).toBeCloseTo(shiftNorth, 8);
    // 180° and -180° represent the same rotation
    if (Math.abs(rotationDeg) === 180) {
      expect(Math.abs(fit.rotationDeg)).toBeCloseTo(180, 8);
    } else {
      expect(fit.rotationDeg).toBeCloseTo(rotationDeg, 8);
    }

    for (let i = 0; i < lotCorners.length; i += 1) {
      expect(fit.fittedPoints[i]!.east).toBeCloseTo(target[i]!.east, 8);
      expect(fit.fittedPoints[i]!.north).toBeCloseTo(target[i]!.north, 8);
      expect(fit.residuals[i]!.distance).toBeCloseTo(0, 8);
    }
  });

  test('aligns a noisy street fenceline to title corners without stretching lengths', () => {
    const measured = lotCorners;
    const trueTarget = applyRigidTransform(measured, 10, 20, 15);
    const noisyTarget = trueTarget.map((pt, idx) => ({
      east: pt.east + (idx % 2 === 0 ? 0.04 : -0.03),
      north: pt.north + (idx < 2 ? -0.02 : 0.05),
    }));

    const fit = fitPolygon({ measured, target: noisyTarget });

    expect(fit.converged).toBe(true);
    expect(fit.shiftEast).toBeCloseTo(10, 1);
    expect(fit.shiftNorth).toBeCloseTo(20, 1);
    expect(fit.rotationDeg).toBeCloseTo(15, 0);

    // Rigid transform preserves edge length between corner 0 and corner 1 (20 m)
    const d01 = Math.hypot(
      fit.fittedPoints[1]!.east - fit.fittedPoints[0]!.east,
      fit.fittedPoints[1]!.north - fit.fittedPoints[0]!.north,
    );
    expect(d01).toBeCloseTo(20, 10);

    // Residuals follow fitted - target
    for (let i = 0; i < measured.length; i += 1) {
      expect(fit.residuals[i]!.east).toBeCloseTo(fit.fittedPoints[i]!.east - noisyTarget[i]!.east, 12);
      expect(fit.residuals[i]!.north).toBeCloseTo(fit.fittedPoints[i]!.north - noisyTarget[i]!.north, 12);
      expect(fit.residuals[i]!.distance).toBeCloseTo(
        Math.hypot(fit.residuals[i]!.east, fit.residuals[i]!.north),
        12,
      );
    }
  });

  test('resists a single gross fence-corner blunder in L1 mode', () => {
    const fiveCorners: Point2D[] = [
      { east: 0, north: 0 },
      { east: 20, north: 0 },
      { east: 25, north: 15 },
      { east: 20, north: 35 },
      { east: 0, north: 35 },
    ];
    const trueTarget = applyRigidTransform(fiveCorners, 5, -3, 25);

    // Introduce a 15 m blunder on the 5th corner only
    const targetWithBlunder = trueTarget.map((pt, idx) =>
      idx === 4 ? { east: pt.east + 15, north: pt.north - 10 } : pt,
    );

    const l2Fit = fitPolygon({ measured: fiveCorners, target: targetWithBlunder }, { loss: 'l2' });
    const l1Fit = fitPolygon({ measured: fiveCorners, target: targetWithBlunder }, { loss: 'l1' });

    expect(l1Fit.converged).toBe(true);
    // L1 should recover the transform much closer to the 4 clean corners than L2
    const l1GoodError = Math.max(
      l1Fit.residuals[0]!.distance,
      l1Fit.residuals[1]!.distance,
      l1Fit.residuals[2]!.distance,
      l1Fit.residuals[3]!.distance,
    );
    const l2GoodError = Math.max(
      l2Fit.residuals[0]!.distance,
      l2Fit.residuals[1]!.distance,
      l2Fit.residuals[2]!.distance,
      l2Fit.residuals[3]!.distance,
    );

    expect(l1GoodError).toBeLessThan(0.05);
    expect(l1GoodError).toBeLessThan(l2GoodError / 10);
    // Blunder corner still shows its full offset
    expect(l1Fit.residuals[4]!.distance).toBeGreaterThan(15);
  });

  test('respects per-point tolerance weights', () => {
    const measured = [
      { east: 0, north: 0, tolerance: 0.01 },
      { east: 10, north: 0, tolerance: 0.01 },
      { east: 10, north: 10, tolerance: 10 },
    ];
    const target = [
      { east: 0, north: 0 },
      { east: 10, north: 0 },
      { east: 10, north: 13 }, // stretched outlier on loose corner
    ];

    const fit = fitPolygon({ measured, target });

    expect(fit.converged).toBe(true);
    expect(fit.residuals[0]!.distance).toBeLessThan(0.01);
    expect(fit.residuals[1]!.distance).toBeLessThan(0.01);
    expect(fit.residuals[2]!.distance).toBeGreaterThan(2.9);
  });

  test.each([
    ['null input', null, 'requires an object'],
    ['fewer than 2 measured points', { measured: [{ east: 0, north: 0 }], target: [{ east: 0, north: 0 }] }, 'at least 2 points'],
    ['length mismatch', { measured: [{ east: 0, north: 0 }, { east: 1, north: 0 }], target: [{ east: 0, north: 0 }] }, 'same length'],
    ['NaN coordinate', { measured: [{ east: NaN, north: 0 }, { east: 1, north: 0 }], target: [{ east: 0, north: 0 }, { east: 1, north: 0 }] }, 'finite number'],
    ['negative tolerance', { measured: [{ east: 0, north: 0, tolerance: -1 }, { east: 1, north: 0 }], target: [{ east: 0, north: 0 }, { east: 1, north: 0 }] }, 'tolerance'],
  ])('throws clear error for invalid input: %s', (_label, input, expectedMessage) => {
    // @ts-expect-error testing invalid runtime inputs for plain JS callers
    expect(() => fitPolygon(input)).toThrow(expectedMessage);
  });

  test('returns standardizedResidual (distance / tolerance) and 0 for locked points', () => {
    const measured = [
      { east: 0, north: 0, tolerance: 0 },
      { east: 10, north: 0, tolerance: 0.2 },
      { east: 10, north: 10, tolerance: 0.5 },
    ];
    const target = [
      { east: 0, north: 0 },
      { east: 10.1, north: 0 },
      { east: 10, north: 11 },
    ];

    const fit = fitPolygon({ measured, target });
    expect(fit.residuals[0]!.standardizedResidual).toBe(0);
    expect(Number.isFinite(fit.residuals[0]!.standardizedResidual)).toBe(true);
    expect(fit.residuals[1]!.standardizedResidual).toBeCloseTo(fit.residuals[1]!.distance / 0.2, 12);
    expect(fit.residuals[2]!.standardizedResidual).toBeCloseTo(fit.residuals[2]!.distance / 0.5, 12);

    // Default tolerance = 1
    const defaultFit = fitPolygon({
      measured: [{ east: 0, north: 0 }, { east: 10, north: 0 }, { east: 10, north: 10 }],
      target,
    });
    for (let i = 0; i < defaultFit.residuals.length; i += 1) {
      expect(defaultFit.residuals[i]!.standardizedResidual).toBeCloseTo(
        defaultFit.residuals[i]!.distance,
        12,
      );
    }
  });

  test('returns a-priori and a-posteriori stats in [shiftEast, shiftNorth, rotationDeg] units', () => {
    const measured = [
      { east: 0, north: 0, tolerance: 0.1 },
      { east: 10, north: 0, tolerance: 0.15 },
      { east: 10, north: 5, tolerance: 0.1 },
      { east: 0, north: 5, tolerance: 0.2 },
    ];
    const target = [
      { east: 100.12, north: 200.05 },
      { east: 108.61, north: 195.02 },
      { east: 111.15, north: 199.31 },
      { east: 102.58, north: 204.39 },
    ];

    const apriori = fitPolygon({ measured, target });
    expect(apriori.stats).toBeDefined();
    expect(apriori.stats!.degreesOfFreedom).toBe(5);
    expect(apriori.stats!.covarianceScale).toBe('a-priori');
    expect(apriori.stats!.varianceFactor).toBeCloseTo(apriori.cost / 5, 12);
    expect(apriori.stats!.sigma0).toBeCloseTo(Math.sqrt(apriori.cost / 5), 12);
    expect(apriori.stats!.chiSquare!.confidence).toBe(0.95);
    expect(apriori.stats!.chiSquare!.statistic).toBeCloseTo(apriori.cost, 12);

    const cov = apriori.stats!.covariance!;
    expect(cov).toHaveLength(3);
    expect(cov[0]).toHaveLength(3);
    expect(cov[0]![2]).toBeCloseTo(cov[2]![0]!, 12);
    expect(apriori.stats!.standardErrors!.shiftEast).toBeCloseTo(Math.sqrt(cov[0]![0]!), 12);
    expect(apriori.stats!.standardErrors!.shiftNorth).toBeCloseTo(Math.sqrt(cov[1]![1]!), 12);
    expect(apriori.stats!.standardErrors!.rotationDeg).toBeCloseTo(Math.sqrt(cov[2]![2]!), 12);

    // Rotation SE is converted to degrees (~0.5° - 1.5° for ~10m span with ~0.1m tolerance)
    expect(apriori.stats!.standardErrors!.rotationDeg).toBeGreaterThan(0.1);
    expect(apriori.stats!.standardErrors!.rotationDeg).toBeLessThan(10);

    // Per-point redundancy numbers sum to df = 2 * 4 - 3 = 5
    const redSum = apriori.redundancyNumbers!.reduce(
      (sum, pt) => sum + (pt.east ?? 0) + (pt.north ?? 0),
      0,
    );
    expect(redSum).toBeCloseTo(5, 10);

    for (let i = 0; i < measured.length; i += 1) {
      const tol = measured[i]!.tolerance;
      const re = apriori.redundancyNumbers![i]!.east!;
      const rn = apriori.redundancyNumbers![i]!.north!;
      expect(apriori.wTests![i]!.east).toBeCloseTo(apriori.residuals[i]!.east / (tol * Math.sqrt(re)), 10);
      expect(apriori.wTests![i]!.north).toBeCloseTo(apriori.residuals[i]!.north / (tol * Math.sqrt(rn)), 10);
    }

    const apost = fitPolygon(
      { measured, target },
      { covarianceScale: 'a-posteriori', confidence: 0.99 },
    );
    expect(apost.stats!.covarianceScale).toBe('a-posteriori');
    expect(apost.stats!.chiSquare!.confidence).toBe(0.99);
    const s0 = apost.stats!.sigma0!;
    const vf = apost.stats!.varianceFactor!;
    expect(apost.stats!.standardErrors!.shiftEast).toBeCloseTo(
      apriori.stats!.standardErrors!.shiftEast * s0,
      10,
    );
    expect(apost.stats!.standardErrors!.rotationDeg).toBeCloseTo(
      apriori.stats!.standardErrors!.rotationDeg * s0,
      10,
    );
    expect(apost.stats!.covariance![2]![2]).toBeCloseTo(cov[2]![2]! * vf, 10);
  });

  test('omits Gaussian stats under L1/Huber losses and returns null per-point diagnostics', () => {
    const measured = [
      { east: 0, north: 0 },
      { east: 10, north: 0 },
      { east: 10, north: 5 },
      { east: 0, north: 5 },
    ];
    const target = applyRigidTransform(measured, 5, 10, 15);

    for (const fit of [
      fitPolygon({ measured, target }, { loss: 'l1' }),
      fitPolygon({ measured, target }, { loss: { type: 'huber', k: 1.345 } }),
    ]) {
      expect(fit.stats).toEqual({ degreesOfFreedom: 5 });
      expect(fit.redundancyNumbers).toEqual(
        measured.map(() => ({ east: null, north: null })),
      );
      expect(fit.wTests).toEqual(
        measured.map(() => ({ east: null, north: null })),
      );
    }
  });

  test('sets redundancyNumbers and wTests to null for locked points', () => {
    const measured = [
      { east: 0, north: 0, tolerance: 0 },
      { east: 10, north: 0, tolerance: 0.2 },
      { east: 10, north: 10, tolerance: 0.5 },
    ];
    const target = [
      { east: 0, north: 0 },
      { east: 10.1, north: 0 },
      { east: 10, north: 11 },
    ];

    const fit = fitPolygon({ measured, target });
    // 4 free obs, 3 params, 2 locked constraints => df = 4 - (3 - 2) = 3
    expect(fit.stats!.degreesOfFreedom).toBe(3);
    expect(fit.redundancyNumbers![0]).toEqual({ east: null, north: null });
    expect(fit.wTests![0]).toEqual({ east: null, north: null });
    expect(fit.redundancyNumbers![1]!.east).not.toBeNull();
    expect(fit.redundancyNumbers![1]!.north).not.toBeNull();
  });

  test.each([
    ['invalid covarianceScale', { covarianceScale: 'bad' }, 'covarianceScale'],
    ['confidence out of range', { confidence: 1.2 }, 'confidence'],
  ])('throws clear error for %s', (_label, opts, expectedMsg) => {
    const pts = [{ east: 0, north: 0 }, { east: 1, north: 0 }];
    // @ts-expect-error testing invalid runtime options
    expect(() => fitPolygon({ measured: pts, target: pts }, opts)).toThrow(expectedMsg);
  });
});

