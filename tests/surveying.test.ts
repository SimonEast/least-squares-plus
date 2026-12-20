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
