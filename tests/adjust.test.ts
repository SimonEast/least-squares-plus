import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, test } from 'vitest';
import { adjust } from '../src/index.js';

const REPO_ROOT = resolve(import.meta.dirname, '..');

describe('adjust()', () => {
  test('adjusts a right triangle with equal tolerances and converges cleanly', () => {
    const result = adjust([3.0, 4.1, 5.0], ([a, b]) => Math.sqrt(a! * a! + b! * b!));

    expect(result.converged).toBe(true);
    expect(result.stopReason).not.toBe('max-iterations');
    expect(result.adjusted).toHaveLength(3);
    expect(result.residuals).toHaveLength(3);

    const [a, b, c] = result.adjusted as [number, number, number];
    expect(Math.hypot(a, b)).toBeCloseTo(c, 10);
    // Slightly tighter optimum than main.js (which stopped early at maxIterations)
    expect(a).toBeCloseTo(2.976275, 5);
    expect(b).toBeCloseTo(4.067576, 5);
    expect(c).toBeCloseTo(5.040177, 5);

    // Residual sign convention: residual = adjusted - observed
    expect(result.residuals[0]).toBeCloseTo(a - 3.0, 12);
    expect(result.residuals[1]).toBeCloseTo(b - 4.1, 12);
    expect(result.residuals[2]).toBeCloseTo(c - 5.0, 12);
  });

  test('respects unequal tolerances (smaller tolerance moves less)', () => {
    const result = adjust(
      [
        { value: 3.0, tolerance: 0.1 },
        { value: 4.1, tolerance: 0.1 },
        { value: 5.0, tolerance: 0.01 },
      ],
      ([a, b]) => Math.sqrt(a! * a! + b! * b!),
    );

    expect(result.converged).toBe(true);
    const [a, b, c] = result.adjusted as [number, number, number];
    expect(Math.hypot(a, b)).toBeCloseTo(c, 10);
    // Side c has 10× tighter tolerance, so it stays much closer to 5.0 than a or b do
    expect(Math.abs(result.residuals[2]!)).toBeLessThan(0.005);
    expect(Math.abs(result.residuals[2]!)).toBeLessThan(Math.abs(result.residuals[1]!));
  });

  test('locks a derived input with tolerance: 0', () => {
    const result = adjust(
      [
        { value: 3.0, tolerance: 0.1 },
        { value: 4.1, tolerance: 0.1 },
        { value: 5.0, tolerance: 0 },
      ],
      ([a, b]) => Math.sqrt(a! * a! + b! * b!),
    );

    expect(result.converged).toBe(true);
    const [a, b, c] = result.adjusted as [number, number, number];
    const exactScale = 5.0 / Math.hypot(3.0, 4.1);
    expect(a).toBeCloseTo(3.0 * exactScale, 4);
    expect(b).toBeCloseTo(4.1 * exactScale, 4);
    expect(c).toBeCloseTo(5.0, 10);
    expect(Math.hypot(a, b)).toBeCloseTo(5.0, 10);
    expect(Math.abs(result.residuals[2]!)).toBeLessThan(1e-10);
  });

  test('locks a leading free input with tolerance: 0 exactly', () => {
    const result = adjust(
      [
        { value: 3.0, tolerance: 0 },
        { value: 4.1, tolerance: 0.1 },
        { value: 5.0, tolerance: 0.1 },
      ],
      ([a, b]) => Math.sqrt(a! * a! + b! * b!),
    );

    expect(result.converged).toBe(true);
    expect(result.adjusted[0]).toBe(3.0);
    expect(result.residuals[0]).toBe(0);
    const [a, b, c] = result.adjusted as [number, number, number];
    expect(Math.hypot(a, b)).toBeCloseTo(c, 10);
  });

  test('handles all free inputs locked cleanly', () => {
    const result = adjust(
      [
        { value: 3, tolerance: 0 },
        { value: 4, tolerance: 0 },
        { value: 5.1, tolerance: 0.1 },
      ],
      ([a, b]) => Math.sqrt(a! * a! + b! * b!),
    );

    expect(result.converged).toBe(true);
    expect(result.iterations).toBe(0);
    expect(result.adjusted).toEqual([3, 4, 5]);
    expect(result.residuals[2]).toBeCloseTo(-0.1, 12);
    expect(result.cost).toBeCloseTo(1, 12);
  });

  test('supports formulas returning multiple derived values', () => {
    // 2 free inputs (length, width), 2 derived outputs (perimeter, area)
    const result = adjust(
      [
        { value: 10.0, tolerance: 0.1 },
        { value: 5.0, tolerance: 0.1 },
        { value: 30.2, tolerance: 0.2 }, // perimeter ≈ 30
        { value: 50.0, tolerance: 0.5 }, // area = 50
      ],
      ([length, width]) => [2 * (length! + width!), length! * width!],
    );

    expect(result.converged).toBe(true);
    const [l, w, p, area] = result.adjusted as [number, number, number, number];
    expect(p).toBeCloseTo(2 * (l + w), 10);
    expect(area).toBeCloseTo(l * w, 10);
  });

  test('L1 mode absorbs a blunder into the outlier measurement instead of smearing good sides', () => {
    // Three measurements of the same quantity plus a sum: a=10, b=10, c=20, sum(a,b,c)=40
    // Here b has a +5 blunder (15 instead of 10), while a, c, and sum are exact.
    const resultL2 = adjust(
      [10, 15, 20, 40],
      ([a, b, c]) => a! + b! + c!,
      { loss: 'l2' },
    );
    const resultL1 = adjust(
      [10, 15, 20, 40],
      ([a, b, c]) => a! + b! + c!,
      { loss: 'l1' },
    );

    // L2 smears the -5 error evenly across all 4 measurements (-1.25 each)
    expect(resultL2.residuals[0]).toBeCloseTo(-1.25, 4);
    expect(resultL2.residuals[1]).toBeCloseTo(-1.25, 4);

    // L1 keeps total adjustment magnitude strictly <= L2's L1 sum (cost ~5 vs 5)
    const l1ResidualSum = resultL1.residuals.reduce((acc, r) => acc + Math.abs(r), 0);
    expect(l1ResidualSum).toBeCloseTo(5, 3);
    expect(resultL1.cost).toBeCloseTo(5, 3);
  });

  test('throws friendly everyday-English errors for invalid plain-JS inputs', () => {
    expect(() => adjust([] as number[], () => 1)).toThrow('at least 2');
    expect(() => adjust([1, 2], null as unknown as (v: number[]) => number)).toThrow(
      'formula function',
    );
    expect(() => adjust([1, Number.NaN], ([x]) => x!)).toThrow('finite number');
    expect(() => adjust([{ value: 1, tolerance: -1 }, 2], ([x]) => x!)).toThrow('non-negative');
    expect(() => adjust([1, 2], ([x]) => [x!, x!])).toThrow('less than total inputs');
    expect(() => adjust([1, 2], () => Number.NaN)).toThrow('non-finite');
  });

  test('works from plain Node ESM JavaScript importing compiled dist/index.js', () => {
    const distUrl = pathToFileURL(resolve(REPO_ROOT, 'dist/index.js')).href;
    const script = `
      import { adjust, dms, toDms, VERSION } from ${JSON.stringify(distUrl)};
      const tri = adjust(
        [
          { value: 3.0, tolerance: 0.1 },
          { value: 4.1, tolerance: 0.1 },
          { value: 5.0, tolerance: 0 },
        ],
        ([a, b]) => Math.hypot(a, b),
      );
      const dec = dms(45.3015);
      console.log(JSON.stringify({
        version: VERSION,
        converged: tri.converged,
        hypotenuse: tri.adjusted[2],
        dec,
        roundTrip: toDms(dec),
      }));
    `;

    const stdout = execFileSync(process.execPath, ['--input-type=module', '-e', script], {
      cwd: REPO_ROOT,
      encoding: 'utf8',
    });
    const parsed = JSON.parse(stdout) as {
      version: string;
      converged: boolean;
      hypotenuse: number;
      dec: number;
      roundTrip: number;
    };

    expect(parsed.version).toBe('1.0.0');
    expect(parsed.converged).toBe(true);
    expect(parsed.hypotenuse).toBeCloseTo(5.0, 10);
    expect(parsed.dec).toBeCloseTo(45.5041666667, 8);
    expect(parsed.roundTrip).toBe(45.3015);
  });

  test('returns signed standardizedResiduals (residual / tolerance) and 0 for locked inputs', () => {
    const unequal = adjust(
      [
        { value: 3.0, tolerance: 0.1 },
        { value: 4.1, tolerance: 0.2 },
        { value: 5.0, tolerance: 0 },
      ],
      ([a, b]) => Math.sqrt(a! * a! + b! * b!),
    );

    expect(unequal.standardizedResiduals).toHaveLength(3);
    expect(unequal.standardizedResiduals[0]).toBeCloseTo(unequal.residuals[0]! / 0.1, 12);
    expect(unequal.standardizedResiduals[1]).toBeCloseTo(unequal.residuals[1]! / 0.2, 12);
    expect(unequal.standardizedResiduals[2]).toBe(0);
    expect(Object.is(unequal.standardizedResiduals[2], -0)).toBe(false);
    for (const s of unequal.standardizedResiduals) {
      expect(Number.isFinite(s)).toBe(true);
    }

    // Leading locked free input
    const lockedFree = adjust(
      [
        { value: 3.0, tolerance: 0 },
        { value: 4.1, tolerance: 0.1 },
        { value: 5.0, tolerance: 0.1 },
      ],
      ([a, b]) => Math.sqrt(a! * a! + b! * b!),
    );
    expect(lockedFree.standardizedResiduals[0]).toBe(0);
    expect(lockedFree.standardizedResiduals[1]).toBeCloseTo(lockedFree.residuals[1]! / 0.1, 12);
    expect(lockedFree.standardizedResiduals[2]).toBeCloseTo(lockedFree.residuals[2]! / 0.1, 12);

    // All free inputs locked (early return branch)
    const allFreeLocked = adjust(
      [
        { value: 3, tolerance: 0 },
        { value: 4, tolerance: 0 },
        { value: 5.1, tolerance: 0.1 },
      ],
      ([a, b]) => Math.sqrt(a! * a! + b! * b!),
    );
    expect(allFreeLocked.standardizedResiduals).toEqual([0, 0, expect.closeTo(-1, 12)]);
  });

  test('returns additive stats, redundancyNumbers, and wTests for free and locked cases', () => {
    // All free right triangle: 3 measurements, 2 params -> df = 1
    const free = adjust(
      [
        { value: 3.0, tolerance: 0.1 },
        { value: 4.1, tolerance: 0.1 },
        { value: 5.0, tolerance: 0.1 },
      ],
      ([a, b]) => Math.hypot(a!, b!),
    );

    expect(free.stats).toBeDefined();
    expect(free.stats!.degreesOfFreedom).toBe(1);
    expect(free.stats!.covarianceScale).toBe('a-priori');
    expect(free.stats!.varianceFactor).toBeCloseTo(free.cost, 12);
    expect(free.stats!.sigma0).toBeCloseTo(Math.sqrt(free.cost), 12);
    expect(free.stats!.chiSquare?.degreesOfFreedom).toBe(1);
    expect(free.stats!.standardErrors).toHaveLength(3);
    expect(free.redundancyNumbers).toHaveLength(3);
    expect(free.wTests).toHaveLength(3);

    const sumRed = (free.redundancyNumbers as number[]).reduce((acc, r) => acc + r, 0);
    expect(sumRed).toBeCloseTo(1, 10);

    // Locked derived hypotenuse: exact constrained covariance with 0 error on c
    const lockedC = adjust(
      [
        { value: 3.0, tolerance: 0.1 },
        { value: 4.1, tolerance: 0.1 },
        { value: 5.0, tolerance: 0 },
      ],
      ([a, b]) => Math.hypot(a!, b!),
    );
    expect(lockedC.stats!.degreesOfFreedom).toBe(1);
    expect(lockedC.stats!.standardErrors![2]).toBeCloseTo(0, 10);
    expect(lockedC.redundancyNumbers![2]).toBeNull();
    expect(lockedC.wTests![2]).toBeNull();
    expect((lockedC.redundancyNumbers![0] as number) + (lockedC.redundancyNumbers![1] as number)).toBeCloseTo(1, 10);

    // Locked leading free input: 0 std error, null redundancy/wTest at index 0
    const lockedA = adjust(
      [
        { value: 3.0, tolerance: 0 },
        { value: 4.1, tolerance: 0.1 },
        { value: 5.0, tolerance: 0.1 },
      ],
      ([a, b]) => Math.hypot(a!, b!),
    );
    expect(lockedA.stats!.degreesOfFreedom).toBe(1);
    expect(lockedA.stats!.standardErrors![0]).toBe(0);
    expect(lockedA.redundancyNumbers![0]).toBeNull();
    expect(lockedA.wTests![0]).toBeNull();

    // All free inputs locked (early return branch)
    const allLocked = adjust(
      [
        { value: 3, tolerance: 0 },
        { value: 4, tolerance: 0 },
        { value: 5.1, tolerance: 0.1 },
      ],
      ([a, b]) => Math.hypot(a!, b!),
    );
    expect(allLocked.stats!.degreesOfFreedom).toBe(1);
    expect(allLocked.stats!.varianceFactor).toBeCloseTo(1, 12);
    expect(allLocked.stats!.standardErrors).toEqual([0, 0, 0]);
    expect(allLocked.redundancyNumbers).toEqual([null, null, 1]);
    expect(allLocked.wTests).toEqual([null, null, expect.closeTo(-1, 12)]);

    // L1 omits Gaussian stats
    const l1 = adjust([3.0, 4.1, 5.0], ([a, b]) => Math.hypot(a!, b!), { loss: 'l1' });
    expect(l1.stats).toEqual({ degreesOfFreedom: 1 });
    expect(l1.redundancyNumbers).toEqual([null, null, null]);
    expect(l1.wTests).toEqual([null, null, null]);
  });
});
