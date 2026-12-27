import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';
import { adjustNetwork, adjustTraverse, dms } from '../src/index.js';
import type { NetworkLegInput, TraverseLegInput } from '../src/index.js';

/** Helper to check that two bearings agree modulo 360° within tolerance. */
function wrappedAngleDiff(a: number, b: number): number {
  return ((a - b) % 360 + 540) % 360 - 180;
}

describe('adjustTraverse()', () => {
  test('distributes misclosure symmetrically across a 4-leg square traverse', () => {
    // 100 m square where leg 1 (North) is 0.04 m too long: true square has 100 m sides
    const legs: TraverseLegInput[] = [
      { bearing: 0, distance: 100.04, bearingTolerance: 0.01, distanceTolerance: 0.01 },
      { bearing: 90, distance: 100.0, bearingTolerance: 0.01, distanceTolerance: 0.01 },
      { bearing: 180, distance: 100.0, bearingTolerance: 0.01, distanceTolerance: 0.01 },
      { bearing: 270, distance: 100.0, bearingTolerance: 0.01, distanceTolerance: 0.01 },
    ];

    const result = adjustTraverse(legs, { startPoint: { east: 1000, north: 2000 } });

    expect(result.converged).toBe(true);
    expect(result.points).toHaveLength(4);
    expect(result.points[0]).toEqual({ east: 1000, north: 2000 });

    // Raw misclosure is +0.04 m North
    expect(result.misclosureBefore.east).toBeCloseTo(0, 8);
    expect(result.misclosureBefore.north).toBeCloseTo(0.04, 8);
    expect(result.misclosureBefore.distance).toBeCloseTo(0.04, 8);

    // Adjusted traverse closes tightly back onto the starting Fixed Point
    expect(result.misclosureAfter.distance).toBeCloseTo(0, 10);

    // Because 0.01° over 100 m is ~0.0175 m of lateral swing, the East/West bearings
    // share the 0.04 m North misclosure alongside the North/South distances.
    // Check exact symmetry: North and South legs adjust by equal & opposite distances,
    // and East/West legs swing symmetrically.
    expect(result.legs[0]!.distance.residual).toBeCloseTo(-result.legs[2]!.distance.residual, 6);
    expect(Math.abs(result.legs[0]!.distance.residual)).toBeGreaterThan(0);
    expect(Math.abs(result.legs[1]!.distance.residual)).toBeLessThan(1e-5);
    expect(Math.abs(result.legs[3]!.distance.residual)).toBeLessThan(1e-5);
    expect(result.legs[1]!.bearing.residual).toBeCloseTo(-result.legs[3]!.bearing.residual, 6);

    // Residual sign convention: residual = adjusted - observed
    for (const leg of result.legs) {
      expect(leg.distance.residual).toBeCloseTo(leg.distance.adjusted - leg.distance.observed, 10);
      expect(leg.bearing.residual).toBeCloseTo(
        wrappedAngleDiff(leg.bearing.adjusted, leg.bearing.observed),
        10,
      );
    }
  });

  test('wraps bearing residuals smoothly across the 0° / 360° boundary', () => {
    // True rectangle: 0° (100 m), 90° (100 m), 180° (100 m), 270° (100 m)
    // Observe leg 1 slightly west of North at 359.9° (should adjust +0.1° across 0°)
    const result = adjustTraverse([
      { bearing: 359.9, distance: 100, bearingTolerance: 0.1, distanceTolerance: 0.01 },
      { bearing: 90, distance: 100, bearingTolerance: 0.01, distanceTolerance: 0.01 },
      { bearing: 180, distance: 100, bearingTolerance: 0.01, distanceTolerance: 0.01 },
      { bearing: 270, distance: 100, bearingTolerance: 0.01, distanceTolerance: 0.01 },
    ]);

    expect(result.converged).toBe(true);
    expect(result.misclosureAfter.distance).toBeCloseTo(0, 10);
    // Wrapped residual should be small and positive (~+0.1°), NOT ~-359.9°
    expect(result.legs[0]!.bearing.residual).toBeGreaterThan(0);
    expect(result.legs[0]!.bearing.residual).toBeCloseTo(0.1, 2);
    expect(Math.abs(result.legs[0]!.bearing.residual)).toBeLessThan(1);

    // Also test the opposite crossing: observed 0.1° adjusting slightly west to ~359.9x°
    const reverseResult = adjustTraverse([
      { bearing: 0.1, distance: 100, bearingTolerance: 0.1, distanceTolerance: 0.01 },
      { bearing: 90, distance: 100, bearingTolerance: 0.01, distanceTolerance: 0.01 },
      { bearing: 180, distance: 100, bearingTolerance: 0.01, distanceTolerance: 0.01 },
      { bearing: 270, distance: 100, bearingTolerance: 0.01, distanceTolerance: 0.01 },
    ]);

    expect(reverseResult.converged).toBe(true);
    expect(reverseResult.legs[0]!.bearing.residual).toBeLessThan(0);
    expect(reverseResult.legs[0]!.bearing.residual).toBeCloseTo(-0.1, 2);
    expect(Math.abs(reverseResult.legs[0]!.bearing.residual)).toBeLessThan(1);
  });

  test('lockBearings: true holds every bearing exact and adjusts only distances', () => {
    const legs: TraverseLegInput[] = [
      { bearing: 0, distance: 100.05, bearingTolerance: 0.05, distanceTolerance: 0.02 },
      { bearing: 90, distance: 100.03, bearingTolerance: 0.05, distanceTolerance: 0.02 },
      { bearing: 180, distance: 100.0, bearingTolerance: 0.05, distanceTolerance: 0.02 },
      { bearing: 270, distance: 100.0, bearingTolerance: 0.05, distanceTolerance: 0.02 },
    ];

    const result = adjustTraverse(legs, { lockBearings: true });

    expect(result.converged).toBe(true);
    expect(result.misclosureAfter.distance).toBeCloseTo(0, 10);
    for (const leg of result.legs) {
      expect(Math.abs(leg.bearing.residual)).toBeLessThan(1e-6);
    }
    // Distances absorbed the entire misclosure
    expect(result.legs[0]!.distance.residual).toBeCloseTo(-0.025, 5);
    expect(result.legs[2]!.distance.residual).toBeCloseTo(0.025, 5);
    expect(result.legs[1]!.distance.residual).toBeCloseTo(-0.015, 5);
    expect(result.legs[3]!.distance.residual).toBeCloseTo(0.015, 5);
  });

  test('locks a single leg bearing and distance when tolerances are 0', () => {
    const result = adjustTraverse([
      { bearing: 0, distance: 100.04, bearingTolerance: 0, distanceTolerance: 0 },
      { bearing: 90, distance: 100.0, bearingTolerance: 0, distanceTolerance: 0.01 },
      { bearing: 180, distance: 100.0, bearingTolerance: 0, distanceTolerance: 0.01 },
      { bearing: 270, distance: 100.0, bearingTolerance: 0, distanceTolerance: 0.01 },
    ]);

    expect(result.converged).toBe(true);
    expect(result.misclosureAfter.distance).toBeCloseTo(0, 10);
    // Leg 0 stayed locked
    expect(Math.abs(result.legs[0]!.bearing.residual)).toBeLessThan(1e-6);
    expect(Math.abs(result.legs[0]!.distance.residual)).toBeLessThan(1e-6);
    // Opposite leg (leg 2, heading South) absorbs the +0.04 m excess
    expect(result.legs[2]!.distance.residual).toBeCloseTo(0.04, 5);
  });

  test('distanceScaling: proportional flexes a 200 m leg more than a 100 m leg', () => {
    // Rectangle: 100 m North, 200 m East, 100 m South, 200 m West
    // Introduce 0.06 m East misclosure via an extra 100 m leg split, or simpler:
    // 3 collinear-ish East legs: 100 m + 200 m going East, returning 300 m West?
    // Cleanest test: open traverse going strictly East from (0, 0) to (299.94, 0)
    // with two legs: 100 m (East) + 200 m (East) -> total 300 m (0.06 m misclosure)
    const openLegs: TraverseLegInput[] = [
      { bearing: 90, distance: 100, bearingTolerance: 0, distanceTolerance: 0.01 },
      { bearing: 90, distance: 200, bearingTolerance: 0, distanceTolerance: 0.01 },
    ];
    const openOpts = {
      startPoint: { east: 0, north: 0 },
      endPoint: { east: 299.94, north: 0 },
    };

    const absoluteResult = adjustTraverse(openLegs, {
      ...openOpts,
      distanceScaling: 'absolute',
    });
    const proportionalResult = adjustTraverse(openLegs, {
      ...openOpts,
      distanceScaling: 'proportional',
    });

    // Under 'absolute', equal tolerances split -0.06 m equally: -0.03 m each
    expect(absoluteResult.legs[0]!.distance.residual).toBeCloseTo(-0.03, 5);
    expect(absoluteResult.legs[1]!.distance.residual).toBeCloseTo(-0.03, 5);

    // Under 'proportional', weight ∝ 1/L² so residual ∝ L²: 200 m leg adjusts ~4× as much as 100 m leg
    // (-0.06 * 1/5 = -0.012 m vs -0.06 * 4/5 = -0.048 m)
    const r0 = Math.abs(proportionalResult.legs[0]!.distance.residual);
    const r1 = Math.abs(proportionalResult.legs[1]!.distance.residual);
    expect(r0).toBeCloseTo(0.012, 4);
    expect(r1).toBeCloseTo(0.048, 4);
    expect(r1).toBeGreaterThan(2 * r0);
  });

  test('integrates cleanly with dms() surveyor notation', () => {
    // 45° 30' 00" = 45.5°, 100 m North-East, return via 225° 30' 00"
    const result = adjustTraverse(
      [
        { bearing: dms(45.3), distance: 100 },
        { bearing: dms(135.3), distance: 100 },
        { bearing: dms(225.3), distance: 100 },
        { bearing: dms(315.3), distance: 100 },
      ],
      { startPoint: { east: 500, north: 500 } },
    );

    expect(result.converged).toBe(true);
    expect(result.misclosureBefore.distance).toBeCloseTo(0, 10);
    expect(result.misclosureAfter.distance).toBeCloseTo(0, 10);
    expect(result.cost).toBeCloseTo(0, 10);
  });
});

describe('adjustNetwork()', () => {
  test('adjusts a 4-sided block with 1 cross-tie under L2', () => {
    // 100 m x 100 m square A(0,0), B(0,100), C(100,100), D(100,0) with diagonal A->C
    const diag = Math.SQRT2 * 100;
    const legs: NetworkLegInput[] = [
      { from: 'A', to: 'B', bearing: 0, distance: 100.02, bearingTolerance: 0.01, distanceTolerance: 0.01 },
      { from: 'B', to: 'C', bearing: 90, distance: 99.99, bearingTolerance: 0.01, distanceTolerance: 0.01 },
      { from: 'C', to: 'D', bearing: 180, distance: 100.01, bearingTolerance: 0.01, distanceTolerance: 0.01 },
      { from: 'D', to: 'A', bearing: 270, distance: 100.0, bearingTolerance: 0.01, distanceTolerance: 0.01 },
      { from: 'A', to: 'C', bearing: 45, distance: diag, bearingTolerance: 0.01, distanceTolerance: 0.01 },
    ];

    const result = adjustNetwork({
      fixedPoints: { A: { east: 0, north: 0 } },
      legs,
    });

    expect(result.converged).toBe(true);
    expect(result.points['A']).toEqual({ east: 0, north: 0 });
    expect(result.points['B']!.east).toBeCloseTo(0, 1);
    expect(result.points['B']!.north).toBeCloseTo(100, 1);
    expect(result.points['C']!.east).toBeCloseTo(100, 1);
    expect(result.points['C']!.north).toBeCloseTo(100, 1);
    expect(result.points['D']!.east).toBeCloseTo(100, 1);
    expect(result.points['D']!.north).toBeCloseTo(0, 1);
    expect(result.legs).toHaveLength(5);
  });

  test('adjusts a 4-sided block with 2 cross-ties and isolates a gross blunder better with L1 than L2', () => {
    const diag = Math.SQRT2 * 100;
    // Inject a 0.50 m gross blunder on the A->C diagonal
    const legs: NetworkLegInput[] = [
      { from: 'A', to: 'B', bearing: 0, distance: 100, bearingTolerance: 0.01, distanceTolerance: 0.01 },
      { from: 'B', to: 'C', bearing: 90, distance: 100, bearingTolerance: 0.01, distanceTolerance: 0.01 },
      { from: 'C', to: 'D', bearing: 180, distance: 100, bearingTolerance: 0.01, distanceTolerance: 0.01 },
      { from: 'D', to: 'A', bearing: 270, distance: 100, bearingTolerance: 0.01, distanceTolerance: 0.01 },
      { from: 'A', to: 'C', bearing: 45, distance: diag + 0.5, bearingTolerance: 0.01, distanceTolerance: 0.01 },
      { from: 'B', to: 'D', bearing: 135, distance: diag, bearingTolerance: 0.01, distanceTolerance: 0.01 },
    ];

    const input = { fixedPoints: { A: { east: 0, north: 0 } }, legs };
    const l2Result = adjustNetwork(input, { loss: 'l2' });
    const l1Result = adjustNetwork(input, { loss: 'l1', maxIterations: 250 });

    expect(l2Result.converged).toBe(true);
    expect(l1Result.converged).toBe(true);

    // Under L1, the clean outer legs should stay much closer to 0 residual than under L2,
    // and the blundered diagonal (index 4) should absorb almost the entire -0.50 m correction.
    const l2OuterMax = Math.max(...l2Result.legs.slice(0, 4).map((l) => Math.abs(l.distance!.residual)));
    const l1OuterMax = Math.max(...l1Result.legs.slice(0, 4).map((l) => Math.abs(l.distance!.residual)));
    expect(l1OuterMax).toBeLessThan(l2OuterMax);
    expect(Math.abs(l1Result.legs[4]!.distance!.residual)).toBeGreaterThan(
      Math.abs(l2Result.legs[4]!.distance!.residual),
    );
    expect(l1Result.legs[4]!.distance!.residual).toBeCloseTo(-0.5, 1);
  });

  test('handles all-fixed network without invoking the iterative solver (and validates loss + Huber cost)', () => {
    const allFixedInput = {
      fixedPoints: {
        A: { east: 0, north: 0 },
        B: { east: 100, north: 0 },
      },
      legs: [{ from: 'A', to: 'B', bearing: 90, distance: 100.05, distanceTolerance: 0.01 }],
    };

    const l2Result = adjustNetwork(allFixedInput);
    expect(l2Result.converged).toBe(true);
    expect(l2Result.iterations).toBe(0);
    expect(l2Result.legs[0]!.distance!.residual).toBeCloseTo(-0.05, 10);
    expect(l2Result.legs[0]!.bearing!.residual).toBeCloseTo(0, 10);
    expect(l2Result.cost).toBeCloseTo(25, 10);

    const l1Result = adjustNetwork(allFixedInput, { loss: 'l1' });
    expect(l1Result.cost).toBeCloseTo(5, 10);

    const huberResult = adjustNetwork(allFixedInput, { loss: { type: 'huber', k: 1.345 } });
    expect(huberResult.cost).toBeCloseTo(2 * 1.345 * 5 - 1.345 * 1.345, 10);

    expect(() =>
      adjustNetwork(allFixedInput, { loss: 'invalid_loss' as unknown as 'l2' }),
    ).toThrow('Invalid loss option');
    expect(() =>
      adjustNetwork(allFixedInput, { loss: { type: 'huber', k: -1 } }),
    ).toThrow('Huber tuning parameter k');
  });

  test.each([
    [
      'empty fixedPoints',
      { fixedPoints: {}, legs: [{ from: 'A', to: 'B', bearing: 90, distance: 100 }] },
      'At least one Fixed Point',
    ],
    [
      'empty legs',
      { fixedPoints: { A: { east: 0, north: 0 } }, legs: [] },
      'non-empty array',
    ],
    [
      'zero-length self-loop leg',
      { fixedPoints: { A: { east: 0, north: 0 } }, legs: [{ from: 'A', to: 'A', bearing: 0, distance: 10 }] },
      'zero-length Leg',
    ],
    [
      'leg missing both bearing and distance',
      { fixedPoints: { A: { east: 0, north: 0 } }, legs: [{ from: 'A', to: 'B' }] },
      'must include a bearing, a distance, or both',
    ],
    [
      'negative distance',
      { fixedPoints: { A: { east: 0, north: 0 } }, legs: [{ from: 'A', to: 'B', distance: -5 }] },
      'positive finite number',
    ],
    [
      'negative bearingTolerance',
      {
        fixedPoints: { A: { east: 0, north: 0 } },
        legs: [{ from: 'A', to: 'B', bearing: 90, distance: 10, bearingTolerance: -0.1 }],
      },
      'non-negative finite number',
    ],
    [
      'disconnected component',
      {
        fixedPoints: { A: { east: 0, north: 0 } },
        legs: [
          { from: 'A', to: 'B', bearing: 0, distance: 100 },
          { from: 'C', to: 'D', bearing: 90, distance: 100 },
        ],
      },
      'Disconnected Station',
    ],
    [
      'distance-only network with 1 fixed point',
      {
        fixedPoints: { A: { east: 0, north: 0 } },
        legs: [{ from: 'A', to: 'B', distance: 100 }],
      },
      'rotate freely',
    ],
  ])('throws clear validation error for %s', (_label, input, expectedMessage) => {
    expect(() => adjustNetwork(input)).toThrow(expectedMessage);
  });

  test('reports standardizedResidual using effective tolerance (absolute, proportional, and lockBearings)', () => {
    const legs = [
      { bearing: 0, distance: 50, bearingTolerance: 0.05, distanceTolerance: 0.02 },
      { bearing: 90, distance: 150, bearingTolerance: 0.05, distanceTolerance: 0.02 },
      { bearing: 180, distance: 50.06, bearingTolerance: 0.05, distanceTolerance: 0.02 },
      { bearing: 270, distance: 150.12, bearingTolerance: 0.05, distanceTolerance: 0.02 },
    ];

    const absResult = adjustTraverse(legs, { distanceScaling: 'absolute' });
    for (let i = 0; i < legs.length; i += 1) {
      expect(absResult.legs[i]!.bearing.standardizedResidual).toBeCloseTo(
        absResult.legs[i]!.bearing.residual / 0.05,
        12,
      );
      expect(absResult.legs[i]!.distance.standardizedResidual).toBeCloseTo(
        absResult.legs[i]!.distance.residual / 0.02,
        12,
      );
    }

    const propResult = adjustTraverse(legs, { distanceScaling: 'proportional', lockBearings: true });
    const meanDist = legs.reduce((sum, l) => sum + l.distance, 0) / legs.length;
    for (let i = 0; i < legs.length; i += 1) {
      const effectiveDistTol = 0.02 * (legs[i]!.distance / meanDist);
      expect(propResult.legs[i]!.bearing.standardizedResidual).toBe(0);
      expect(Object.is(propResult.legs[i]!.bearing.standardizedResidual, -0)).toBe(false);
      expect(propResult.legs[i]!.distance.standardizedResidual).toBeCloseTo(
        propResult.legs[i]!.distance.residual / effectiveDistTol,
        12,
      );
    }

    // Degenerate all-fixed-points network with a locked leg
    const fixedOnly = adjustNetwork({
      fixedPoints: {
        A: { east: 0, north: 0 },
        B: { east: 0, north: 100 },
      },
      legs: [
        { from: 'A', to: 'B', bearing: 0, distance: 100.2, bearingTolerance: 0, distanceTolerance: 0.1 },
      ],
    });
    expect(fixedOnly.legs[0]!.bearing!.standardizedResidual).toBe(0);
    expect(fixedOnly.legs[0]!.distance!.standardizedResidual).toBeCloseTo(-2, 12);
  });
});

describe('v1.1 stats, 2D error ellipses & Baarda wTest', () => {
  const squareWithCrossTie: NetworkLegInput[] = [
    { from: 'A', to: 'B', bearing: 0, distance: 100.02, bearingTolerance: 0.01, distanceTolerance: 0.01 },
    { from: 'B', to: 'C', bearing: 90, distance: 99.99, bearingTolerance: 0.01, distanceTolerance: 0.01 },
    { from: 'C', to: 'D', bearing: 180, distance: 100.01, bearingTolerance: 0.01, distanceTolerance: 0.01 },
    { from: 'D', to: 'A', bearing: 270, distance: 100.0, bearingTolerance: 0.01, distanceTolerance: 0.01 },
    { from: 'A', to: 'C', bearing: 45, distance: Math.SQRT2 * 100, bearingTolerance: 0.01, distanceTolerance: 0.01 },
  ];

  test('adjustNetwork returns stats, errorEllipses (omitting Fixed Points), and leg redundancy/wTest under L2', () => {
    const result = adjustNetwork({
      fixedPoints: { A: { east: 0, north: 0 } },
      legs: squareWithCrossTie,
    });

    // 5 legs × 2 obs = 10 free measurements; 3 free stations × 2 params = 6 unknowns -> df = 4
    expect(result.stats).toBeDefined();
    expect(result.stats!.degreesOfFreedom).toBe(4);
    expect(result.stats!.covarianceScale).toBe('a-priori');
    expect(result.stats!.varianceFactor).toBeCloseTo(result.cost / 4, 12);
    expect(result.stats!.sigma0).toBeCloseTo(Math.sqrt(result.cost / 4), 12);
    expect(result.stats!.chiSquare).toBeDefined();
    expect(result.stats!.chiSquare!.confidence).toBe(0.95);
    expect(result.stats!.chiSquare!.statistic).toBeCloseTo(result.cost, 12);
    expect(result.stats!.covariance).toHaveLength(6);

    // Fixed Point 'A' must be omitted from standardErrors and errorEllipses
    expect(result.stats!.standardErrors).toBeDefined();
    expect(Object.keys(result.stats!.standardErrors!).sort()).toEqual(['B', 'C', 'D']);
    expect('A' in result.stats!.standardErrors!).toBe(false);

    expect(result.errorEllipses).toBeDefined();
    expect(Object.keys(result.errorEllipses!).sort()).toEqual(['B', 'C', 'D']);
    expect('A' in result.errorEllipses!).toBe(false);

    for (const [idx, name] of ['B', 'C', 'D'].entries()) {
      const cov = result.stats!.covariance!;
      const se = result.stats!.standardErrors![name]!;
      expect(se.x).toBeCloseTo(Math.sqrt(cov[2 * idx]![2 * idx]!), 12);
      expect(se.y).toBeCloseTo(Math.sqrt(cov[2 * idx + 1]![2 * idx + 1]!), 12);

      const ellipse = result.errorEllipses![name]!;
      expect(ellipse.confidence).toBe(0.95);
      expect(ellipse.semiMajor).toBeGreaterThanOrEqual(ellipse.semiMinor);
      expect(ellipse.orientationDeg).toBeGreaterThanOrEqual(0);
      expect(ellipse.orientationDeg).toBeLessThan(180);
    }

    // Per-leg redundancy numbers sum to df = 4, and wTests match standardizedResidual / sqrt(r)
    let redundancySum = 0;
    for (const leg of result.legs) {
      expect(leg.bearingRedundancyNumber).not.toBeNull();
      expect(leg.distanceRedundancyNumber).not.toBeNull();
      expect(leg.bearingWTest).not.toBeNull();
      expect(leg.distanceWTest).not.toBeNull();
      redundancySum += leg.bearingRedundancyNumber! + leg.distanceRedundancyNumber!;
      expect(leg.bearingWTest!).toBeCloseTo(
        leg.bearing!.standardizedResidual / Math.sqrt(leg.bearingRedundancyNumber!),
        10,
      );
      expect(leg.distanceWTest!).toBeCloseTo(
        leg.distance!.standardizedResidual / Math.sqrt(leg.distanceRedundancyNumber!),
        10,
      );
    }
    expect(redundancySum).toBeCloseTo(4, 8);
  });

  test('adjustNetwork respects covarianceScale: a-posteriori and confidence: 0.99', () => {
    const aPriori = adjustNetwork(
      { fixedPoints: { A: { east: 0, north: 0 } }, legs: squareWithCrossTie },
      { covarianceScale: 'a-priori', confidence: 0.95 },
    );
    const aPosteriori = adjustNetwork(
      { fixedPoints: { A: { east: 0, north: 0 } }, legs: squareWithCrossTie },
      { covarianceScale: 'a-posteriori', confidence: 0.99 },
    );

    expect(aPosteriori.stats!.covarianceScale).toBe('a-posteriori');
    expect(aPosteriori.stats!.chiSquare!.confidence).toBe(0.99);
    const sigma0 = aPosteriori.stats!.sigma0!;
    const confScale = Math.sqrt(Math.log(1 - 0.99) / Math.log(1 - 0.95));

    for (const name of ['B', 'C', 'D']) {
      expect(aPosteriori.stats!.standardErrors![name]!.x).toBeCloseTo(
        aPriori.stats!.standardErrors![name]!.x * sigma0,
        12,
      );
      expect(aPosteriori.errorEllipses![name]!.confidence).toBe(0.99);
      expect(aPosteriori.errorEllipses![name]!.semiMajor).toBeCloseTo(
        aPriori.errorEllipses![name]!.semiMajor * sigma0 * confScale,
        10,
      );
    }
  });

  test('adjustNetwork handles lockBearings: true by setting bearing redundancy/wTest to null', () => {
    const result = adjustNetwork(
      { fixedPoints: { A: { east: 0, north: 0 } }, legs: squareWithCrossTie },
      { lockBearings: true },
    );

    expect(result.errorEllipses).toBeDefined();
    expect('A' in result.errorEllipses!).toBe(false);
    for (const leg of result.legs) {
      expect(leg.bearingRedundancyNumber).toBeNull();
      expect(leg.bearingWTest).toBeNull();
      expect(typeof leg.distanceRedundancyNumber).toBe('number');
    }
  });

  test.each([
    ['East-West (90°)', 0, 0.01, 0.05, 90],
    ['North-South (0°)', 0, 0.05, 0.01, 0],
    ['NE-SW (45°)', 45, 0.05, 0.01, 45],
    ['Circle (0°)', 0, 0.02, 0.02, 0],
  ])('adjustNetwork produces exact ellipse orientation: %s', (_label, bearingDeg, distTol, latTol, expectedOrientation) => {
    // Place station B at 100 m along `bearingDeg`. Bearing tolerance is converted to lateral tolerance.
    const dist = 100;
    const bearingTolDeg = (latTol / dist) * (180 / Math.PI);
    const result = adjustNetwork({
      fixedPoints: { A: { east: 0, north: 0 } },
      legs: [{ from: 'A', to: 'B', bearing: bearingDeg, distance: dist, bearingTolerance: bearingTolDeg, distanceTolerance: distTol }],
    });

    const ellipse = result.errorEllipses!['B']!;
    const chi2Scale = Math.sqrt(-2 * Math.log(1 - 0.95));
    expect(ellipse.semiMajor).toBeCloseTo(chi2Scale * Math.max(distTol, latTol), 4);
    expect(ellipse.semiMinor).toBeCloseTo(chi2Scale * Math.min(distTol, latTol), 4);
    expect(ellipse.orientationDeg).toBeCloseTo(expectedOrientation, 3);
  });

  test.each([
    ['l1', 'l1' as const],
    ['huber', { type: 'huber' as const, k: 1.345 }],
  ])('adjustNetwork omits Gaussian stats and errorEllipses under %s loss', (_label, loss) => {
    const result = adjustNetwork(
      { fixedPoints: { A: { east: 0, north: 0 } }, legs: squareWithCrossTie },
      { loss },
    );

    expect(result.stats).toEqual({ degreesOfFreedom: 4 });
    expect(result.errorEllipses).toBeUndefined();
    for (const leg of result.legs) {
      expect(leg.bearingRedundancyNumber).toBeNull();
      expect(leg.bearingWTest).toBeNull();
      expect(leg.distanceRedundancyNumber).toBeNull();
      expect(leg.distanceWTest).toBeNull();
    }
  });

  test('adjustNetwork handles zero-free-stations cleanly with v1.1 stats', () => {
    const result = adjustNetwork({
      fixedPoints: {
        A: { east: 0, north: 0 },
        B: { east: 100, north: 0 },
      },
      legs: [
        { from: 'A', to: 'B', bearing: 90, distance: 100.05, bearingTolerance: 0, distanceTolerance: 0.01 },
      ],
    });

    expect(result.stats).toBeDefined();
    expect(result.stats!.degreesOfFreedom).toBe(1);
    expect(result.stats!.varianceFactor).toBeCloseTo(25, 10);
    expect(result.stats!.sigma0).toBeCloseTo(5, 10);
    expect(result.stats!.chiSquare).toBeDefined();
    expect(result.errorEllipses).toBeUndefined();
    expect(result.legs[0]!.bearingRedundancyNumber).toBeNull();
    expect(result.legs[0]!.bearingWTest).toBeNull();
    expect(result.legs[0]!.distanceRedundancyNumber).toBeCloseTo(1, 12);
    expect(result.legs[0]!.distanceWTest).toBeCloseTo(-5, 10);

    expect(() =>
      adjustNetwork(
        {
          fixedPoints: { A: { east: 0, north: 0 }, B: { east: 100, north: 0 } },
          legs: [{ from: 'A', to: 'B', bearing: 90, distance: 100 }],
        },
        { confidence: 1.5 },
      ),
    ).toThrow('confidence');
  });

  test('adjustTraverse returns aligned errorEllipses (null at Fixed Points) and leg redundancy/wTest', () => {
    const legs: TraverseLegInput[] = [
      { bearing: 0, distance: 100.04, bearingTolerance: 0.01, distanceTolerance: 0.01 },
      { bearing: 90, distance: 100.0, bearingTolerance: 0.01, distanceTolerance: 0.01 },
      { bearing: 180, distance: 100.0, bearingTolerance: 0.01, distanceTolerance: 0.01 },
      { bearing: 270, distance: 100.0, bearingTolerance: 0.01, distanceTolerance: 0.01 },
    ];

    const closed = adjustTraverse(legs, {
      startPoint: { east: 1000, north: 2000 },
      distanceScaling: 'proportional',
      confidence: 0.99,
    });
    expect(closed.stats).toBeDefined();
    expect(closed.stats!.degreesOfFreedom).toBe(2);
    expect(closed.stats!.chiSquare!.confidence).toBe(0.99);
    expect(closed.errorEllipses).toHaveLength(closed.points.length);
    expect(closed.errorEllipses![0]).toBeNull();
    for (let i = 1; i < closed.points.length; i += 1) {
      expect(closed.errorEllipses![i]).not.toBeNull();
      expect(closed.errorEllipses![i]!.confidence).toBe(0.99);
    }

    // Open traverse: both index 0 and index N are Fixed Points -> null
    const open = adjustTraverse(
      [
        { bearing: 90, distance: 100, bearingTolerance: 0.01, distanceTolerance: 0.01 },
        { bearing: 90, distance: 100.02, bearingTolerance: 0.01, distanceTolerance: 0.01 },
      ],
      {
        startPoint: { east: 0, north: 0 },
        endPoint: { east: 200, north: 0 },
      },
    );
    expect(open.errorEllipses).toHaveLength(3);
    expect(open.errorEllipses![0]).toBeNull();
    expect(open.errorEllipses![1]).not.toBeNull();
    expect(open.errorEllipses![2]).toBeNull();

    // lockBearings: bearing redundancy/wTest are null
    const locked = adjustTraverse(legs, { lockBearings: true });
    for (const leg of locked.legs) {
      expect(leg.bearingRedundancyNumber).toBeNull();
      expect(leg.bearingWTest).toBeNull();
      expect(typeof leg.distanceRedundancyNumber).toBe('number');
    }

    // L1 / Huber omit errorEllipses and Gaussian stats
    const l1 = adjustTraverse(legs, { loss: 'l1' });
    expect(l1.stats).toEqual({ degreesOfFreedom: 2 });
    expect(l1.errorEllipses).toBeUndefined();
    for (const leg of l1.legs) {
      expect(leg.bearingRedundancyNumber).toBeNull();
      expect(leg.bearingWTest).toBeNull();
      expect(leg.distanceRedundancyNumber).toBeNull();
      expect(leg.distanceWTest).toBeNull();
    }
  });
});

describe('package ergonomics & universal runtime', () => {
  test('imports cleanly from compiled dist/index.js in plain JS', async () => {
    const distUrl = new URL('../dist/index.js', import.meta.url).href;
    const mod = await import(/* @vite-ignore */ distUrl);
    expect(typeof mod.adjustTraverse).toBe('function');
    expect(typeof mod.adjustNetwork).toBe('function');

    const res = mod.adjustTraverse([
      { bearing: 0, distance: 10 },
      { bearing: 90, distance: 10 },
      { bearing: 180, distance: 10 },
      { bearing: 270, distance: 10 },
    ]);
    expect(res.converged).toBe(true);
    expect(res.misclosureAfter.distance).toBeCloseTo(0, 10);
  });

  test('src/surveying.ts contains zero Node-only imports', () => {
    const source = readFileSync(resolve(process.cwd(), 'src/surveying.ts'), 'utf8');
    expect(source).not.toMatch(/from\s+['"]node:/);
    expect(source).not.toMatch(/require\s*\(/);
  });
});
