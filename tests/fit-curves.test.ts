import { describe, expect, test } from 'vitest';
import { existsSync } from 'node:fs';
import { fitLinear, fitLinearL1, fitNonlinear, fitPolynomial } from '../src/index.js';

describe('fitLinear() and fitLinearL1()', () => {
  test('fits an exact line and exposes predict(), fitted, residuals, and rSquared', () => {
    const result = fitLinear({ x: [0, 1, 2, 3], y: [1, 3, 5, 7] });

    expect(result.converged).toBe(true);
    expect(result.slope).toBeCloseTo(2, 10);
    expect(result.intercept).toBeCloseTo(1, 10);
    expect(result.rSquared).toBeCloseTo(1, 12);
    expect(result.predict(5)).toBeCloseTo(11, 10);
    expect(result.fitted).toEqual(expect.arrayContaining([expect.closeTo(1, 10), expect.closeTo(7, 10)]));
    for (const r of result.residuals) {
      expect(r).toBeCloseTo(0, 10);
    }
  });

  test('respects per-point tolerances in weighted linear fit', () => {
    const result = fitLinear(
      { x: [0, 1, 2], y: [0, 2, 10] },
      { tolerances: [0.01, 0.01, 10] },
    );

    expect(result.converged).toBe(true);
    expect(result.slope).toBeCloseTo(2, 2);
    expect(result.intercept).toBeCloseTo(0, 2);
    // Residuals follow fitted - y
    expect(result.residuals[2]).toBeCloseTo(result.fitted[2]! - 10, 12);
  });

  test('fitLinearL1 resists a gross outlier (y = [2, 4, 6, 8, 100] tracks y = 2x)', () => {
    const data = { x: [1, 2, 3, 4, 5], y: [2, 4, 6, 8, 100] };

    const l2 = fitLinear(data);
    const l1 = fitLinearL1(data);

    expect(l1.converged).toBe(true);
    // Smoothed IRLS L1 recovers y ≈ 2x (slope ~2.008 vs L2's ~19.8)
    expect(l1.slope).toBeCloseTo(2, 1);
    expect(l1.intercept).toBeCloseTo(0, 1);
    expect(Math.abs(l1.slope - 2)).toBeLessThan(Math.abs(l2.slope - 2) / 10);
    expect(l1.residuals[4]).toBeCloseTo(10 - 100, 0);
  });

  test('handles constant y series without returning NaN for rSquared', () => {
    const result = fitLinear({ x: [1, 2, 3], y: [5, 5, 5] });
    expect(result.slope).toBeCloseTo(0, 10);
    expect(result.intercept).toBeCloseTo(5, 10);
    expect(result.rSquared).toBe(1);
  });
});

describe('fitPolynomial()', () => {
  test('fits a quadratic curve y = 1 - 2x + 3x² exactly', () => {
    const x = [-2, -1, 0, 1, 2, 3];
    const y = x.map((xi) => 1 - 2 * xi + 3 * xi * xi);

    const result = fitPolynomial({ x, y }, { degree: 2 });

    expect(result.converged).toBe(true);
    expect(result.coefficients).toHaveLength(3);
    expect(result.coefficients[0]).toBeCloseTo(1, 8);
    expect(result.coefficients[1]).toBeCloseTo(-2, 8);
    expect(result.coefficients[2]).toBeCloseTo(3, 8);
    expect(result.rSquared).toBeCloseTo(1, 10);
    expect(result.predict(4)).toBeCloseTo(1 - 8 + 48, 8);
  });

  test('throws clear error when degree is invalid or not enough points', () => {
    expect(() => fitPolynomial({ x: [0, 1], y: [0, 1] }, { degree: -1 })).toThrow('non-negative integer');
    expect(() => fitPolynomial({ x: [0, 1], y: [0, 1] }, { degree: 2 })).toThrow('at least 3');
  });
});

describe('fitNonlinear()', () => {
  test('fits an exponential curve y = a * exp(b * x)', () => {
    const trueA = 2.5;
    const trueB = 0.4;
    const x = [0, 1, 2, 3, 4, 5];
    const y = x.map((xi) => trueA * Math.exp(trueB * xi));

    const result = fitNonlinear({
      x,
      y,
      model: (xi, params) => params[0]! * Math.exp(params[1]! * xi),
      initialParams: [1, 0.1],
    });

    expect(result.converged).toBe(true);
    expect(result.params[0]).toBeCloseTo(trueA, 6);
    expect(result.params[1]).toBeCloseTo(trueB, 6);
    expect(result.predict(6)).toBeCloseTo(trueA * Math.exp(trueB * 6), 5);
    expect(result.cost).toBeCloseTo(0, 10);
  });

  test('throws clear errors for missing model or invalid initialParams', () => {
    expect(() =>
      // @ts-expect-error testing invalid runtime input
      fitNonlinear({ x: [0, 1], y: [0, 1], model: 'nope', initialParams: [1] }),
    ).toThrow('model function');

    expect(() =>
      fitNonlinear({ x: [0, 1], y: [0, 1], model: (x, p) => p[0]! * x, initialParams: [] }),
    ).toThrow('non-empty');
  });

  test('all curve fitters return signed standardizedResiduals and 0 for locked tolerances', () => {
    const tolerances = [0, 0.2, 0.5, 1];
    const x = [0, 1, 2, 3];
    const y = [1, 3.2, 4.9, 8];

    const lin = fitLinear({ x, y }, { tolerances });
    expect(lin.standardizedResiduals[0]).toBe(0);
    expect(Number.isFinite(lin.standardizedResiduals[0])).toBe(true);
    for (let i = 1; i < x.length; i += 1) {
      expect(lin.standardizedResiduals[i]).toBeCloseTo(lin.residuals[i]! / tolerances[i]!, 12);
    }

    const linL1 = fitLinearL1({ x: [1, 2, 3, 4, 5], y: [2, 4, 6, 8, 100] });
    for (let i = 0; i < 5; i += 1) {
      expect(linL1.standardizedResiduals[i]).toBeCloseTo(linL1.residuals[i]!, 12);
    }

    const poly = fitPolynomial({ x, y }, { degree: 1, tolerances });
    expect(poly.standardizedResiduals[0]).toBe(0);
    for (let i = 1; i < x.length; i += 1) {
      expect(poly.standardizedResiduals[i]).toBeCloseTo(poly.residuals[i]! / tolerances[i]!, 12);
    }

    const nonlin = fitNonlinear({
      x,
      y,
      tolerances,
      model: (xi, p) => p[0]! * xi + p[1]!,
      initialParams: [2, 1],
    });
    expect(nonlin.standardizedResiduals[0]).toBe(0);
    for (let i = 1; i < x.length; i += 1) {
      expect(nonlin.standardizedResiduals[i]).toBeCloseTo(nonlin.residuals[i]! / tolerances[i]!, 12);
    }
  });
});

describe('compiled dist/index.js plain-JS import check', () => {
  test('exports Ticket 05 helpers cleanly from built ESM bundle when dist exists', async () => {
    const distUrl = new URL('../dist/index.js', import.meta.url);
    if (!existsSync(distUrl)) {
      return;
    }

    const pkg = await import(distUrl.href);
    expect(typeof pkg.adjustRightTriangle).toBe('function');
    expect(typeof pkg.fitPolygon).toBe('function');
    expect(typeof pkg.fitLinear).toBe('function');
    expect(typeof pkg.fitLinearL1).toBe('function');
    expect(typeof pkg.fitPolynomial).toBe('function');
    expect(typeof pkg.fitNonlinear).toBe('function');

    const line = pkg.fitLinearL1({ x: [1, 2, 3, 4, 5], y: [2, 4, 6, 8, 100] });
    expect(line.slope).toBeCloseTo(2, 1);
  });
});
