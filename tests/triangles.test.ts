import { describe, expect, test } from 'vitest';
import { adjustRightTriangle } from '../src/index.js';

describe('adjustRightTriangle()', () => {
  test('leaves an exact 3-4-5 right triangle unchanged with zero residuals', () => {
    const result = adjustRightTriangle({ a: 3, b: 4, c: 5 });

    expect(result.converged).toBe(true);
    expect(result.values.a).toBeCloseTo(3, 10);
    expect(result.values.b).toBeCloseTo(4, 10);
    expect(result.values.c).toBeCloseTo(5, 10);
    expect(result.residuals.a).toBeCloseTo(0, 10);
    expect(result.residuals.b).toBeCloseTo(0, 10);
    expect(result.residuals.c).toBeCloseTo(0, 10);
    expect(result.cost).toBeCloseTo(0, 12);
  });

  test('adjusts a noisy triangle with equal tolerances so a² + b² = c²', () => {
    const result = adjustRightTriangle({ a: 3.0, b: 4.1, c: 5.0 });

    expect(result.converged).toBe(true);
    const { a, b, c } = result.values;
    expect(a * a + b * b).toBeCloseTo(c * c, 10);

    // Residuals follow adjusted - observed
    expect(result.residuals.a).toBeCloseTo(a - 3.0, 12);
    expect(result.residuals.b).toBeCloseTo(b - 4.1, 12);
    expect(result.residuals.c).toBeCloseTo(c - 5.0, 12);
  });

  test('respects unequal tolerances by stretching the looser side more', () => {
    const result = adjustRightTriangle({
      a: { value: 3.0, tolerance: 0.01 },
      b: { value: 4.2, tolerance: 0.5 },
      c: { value: 5.0, tolerance: 0.01 },
    });

    expect(result.converged).toBe(true);
    const { a, b, c } = result.values;
    expect(a * a + b * b).toBeCloseTo(c * c, 10);

    // Side b has 50x the tolerance of a and c, so it should absorb almost all the adjustment
    expect(Math.abs(result.residuals.b)).toBeGreaterThan(Math.abs(result.residuals.a) * 10);
    expect(Math.abs(result.residuals.b)).toBeGreaterThan(Math.abs(result.residuals.c) * 10);
  });

  test('holds a locked hypotenuse (tolerance: 0) exact', () => {
    const result = adjustRightTriangle({
      a: { value: 3.0, tolerance: 0.1 },
      b: { value: 4.1, tolerance: 0.1 },
      c: { value: 5.0, tolerance: 0 },
    });

    expect(result.converged).toBe(true);
    expect(result.values.c).toBeCloseTo(5.0, 6);
    expect(result.residuals.c).toBeCloseTo(0, 6);
    expect(result.values.a ** 2 + result.values.b ** 2).toBeCloseTo(result.values.c ** 2, 6);
  });

  test('holds a locked leg (tolerance: 0) exact', () => {
    const result = adjustRightTriangle({
      a: { value: 3.0, tolerance: 0 },
      b: { value: 4.1, tolerance: 0.1 },
      c: { value: 5.0, tolerance: 0.1 },
    });

    expect(result.converged).toBe(true);
    expect(result.values.a).toBe(3.0);
    expect(result.residuals.a).toBe(0);
    expect(result.values.a ** 2 + result.values.b ** 2).toBeCloseTo(result.values.c ** 2, 8);
  });

  test('supports L1 and Huber robust loss modes', () => {
    const l1 = adjustRightTriangle(
      {
        a: { value: 3.0, tolerance: 0.1 },
        b: { value: 4.0, tolerance: 0.1 },
        c: { value: 5.5, tolerance: 0.1 },
      },
      { loss: 'l1', maxIterations: 200 },
    );

    expect(l1.converged).toBe(true);
    expect(l1.values.a ** 2 + l1.values.b ** 2).toBeCloseTo(l1.values.c ** 2, 8);
    expect(l1.cost).toBeGreaterThan(0);

    const huber = adjustRightTriangle(
      {
        a: { value: 3.0, tolerance: 0.1 },
        b: { value: 4.0, tolerance: 0.1 },
        c: { value: 5.5, tolerance: 0.1 },
      },
      { loss: { type: 'huber', k: 1.0 } },
    );

    expect(huber.converged).toBe(true);
    expect(huber.values.a ** 2 + huber.values.b ** 2).toBeCloseTo(huber.values.c ** 2, 8);
  });

  test.each([
    ['null input', null, 'requires an object'],
    ['array input', [3, 4, 5], 'requires an object'],
    ['zero side a', { a: 0, b: 4, c: 5 }, 'side "a"'],
    ['negative side b', { a: 3, b: -4, c: 5 }, 'side "b"'],
    ['NaN side c', { a: 3, b: 4, c: NaN }, 'side "c"'],
    ['Infinity side a', { a: Infinity, b: 4, c: 5 }, 'side "a"'],
    ['negative tolerance', { a: { value: 3, tolerance: -0.1 }, b: 4, c: 5 }, 'tolerance'],
    ['string side value', { a: '3', b: 4, c: 5 }, 'side "a"'],
  ])('throws clear error for invalid input: %s', (_label, input, expectedMessage) => {
    // @ts-expect-error testing invalid runtime inputs for plain JS callers
    expect(() => adjustRightTriangle(input)).toThrow(expectedMessage);
  });

  test('returns standardizedResiduals { a, b, c } with 0 for locked sides', () => {
    const result = adjustRightTriangle({
      a: { value: 3.0, tolerance: 0.1 },
      b: { value: 4.2, tolerance: 0.2 },
      c: { value: 5.0, tolerance: 0 },
    });

    expect(result.standardizedResiduals.a).toBeCloseTo(result.residuals.a / 0.1, 12);
    expect(result.standardizedResiduals.b).toBeCloseTo(result.residuals.b / 0.2, 12);
    expect(result.standardizedResiduals.c).toBe(0);
    expect(Number.isFinite(result.standardizedResiduals.c)).toBe(true);
    expect(Object.is(result.standardizedResiduals.c, -0)).toBe(false);

    // Plain numeric defaults use tolerance 1
    const defaults = adjustRightTriangle({ a: 3.0, b: 4.1, c: 5.0 });
    expect(defaults.standardizedResiduals.a).toBeCloseTo(defaults.residuals.a, 12);
    expect(defaults.standardizedResiduals.b).toBeCloseTo(defaults.residuals.b, 12);
    expect(defaults.standardizedResiduals.c).toBeCloseTo(defaults.residuals.c, 12);
  });

  test('returns keyed stats.standardErrors, redundancyNumbers, and wTests', () => {
    const free = adjustRightTriangle({
      a: { value: 3.0, tolerance: 0.1 },
      b: { value: 4.1, tolerance: 0.1 },
      c: { value: 5.0, tolerance: 0.1 },
    });

    expect(free.stats).toBeDefined();
    expect(free.stats!.degreesOfFreedom).toBe(1);
    expect(free.stats!.covarianceScale).toBe('a-priori');
    expect(free.stats!.varianceFactor).toBeCloseTo(free.cost, 12);
    expect(free.stats!.sigma0).toBeCloseTo(Math.sqrt(free.cost), 12);
    expect(free.stats!.chiSquare?.confidence).toBe(0.95);
    expect(free.stats!.standardErrors?.a).toBeGreaterThan(0);
    expect(free.stats!.standardErrors?.b).toBeGreaterThan(0);
    expect(free.stats!.standardErrors?.c).toBeGreaterThan(0);
    expect(
      free.redundancyNumbers!.a! + free.redundancyNumbers!.b! + free.redundancyNumbers!.c!,
    ).toBeCloseTo(1, 10);
    expect(free.wTests!.a).not.toBeNull();
    expect(free.wTests!.b).not.toBeNull();
    expect(free.wTests!.c).not.toBeNull();

    // Locked hypotenuse c
    const lockedC = adjustRightTriangle({
      a: { value: 3.0, tolerance: 0.1 },
      b: { value: 4.1, tolerance: 0.1 },
      c: { value: 5.0, tolerance: 0 },
    });
    expect(lockedC.stats!.degreesOfFreedom).toBe(1);
    expect(lockedC.stats!.standardErrors?.c).toBeCloseTo(0, 10);
    expect(lockedC.redundancyNumbers?.c).toBeNull();
    expect(lockedC.wTests?.c).toBeNull();

    // A-posteriori scaling
    const post = adjustRightTriangle(
      {
        a: { value: 3.0, tolerance: 0.1 },
        b: { value: 4.1, tolerance: 0.1 },
        c: { value: 5.0, tolerance: 0.1 },
      },
      { covarianceScale: 'a-posteriori', confidence: 0.99 },
    );
    expect(post.stats!.covarianceScale).toBe('a-posteriori');
    expect(post.stats!.chiSquare?.confidence).toBe(0.99);
    expect(post.stats!.standardErrors?.a).toBeCloseTo(
      free.stats!.standardErrors!.a * free.stats!.sigma0!,
      12,
    );

    // L1 omits Gaussian stats
    const l1 = adjustRightTriangle(
      { a: 3.0, b: 4.1, c: 5.0 },
      { loss: 'l1' },
    );
    expect(l1.stats).toEqual({ degreesOfFreedom: 1 });
    expect(l1.redundancyNumbers).toEqual({ a: null, b: null, c: null });
    expect(l1.wTests).toEqual({ a: null, b: null, c: null });
  });
});
