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

describe('v1.1 stats, redundancyNumbers, and Baarda wTests (Ticket 39)', () => {
  test('fitLinear() returns a-priori and a-posteriori stats, redundancyNumbers, and wTests', () => {
    const x = [0, 1, 2, 3, 4];
    const y = [1.05, 2.92, 5.15, 6.88, 9.12];
    const tolerances = [0.1, 0.2, 0.15, 0.2, 0.1];

    const apriori = fitLinear({ x, y }, { tolerances });
    expect(apriori.stats).toBeDefined();
    expect(apriori.stats!.degreesOfFreedom).toBe(3);
    expect(apriori.stats!.covarianceScale).toBe('a-priori');
    expect(apriori.stats!.varianceFactor).toBeCloseTo(apriori.cost / 3, 12);
    expect(apriori.stats!.sigma0).toBeCloseTo(Math.sqrt(apriori.cost / 3), 12);
    expect(apriori.stats!.chiSquare!.confidence).toBe(0.95);
    expect(apriori.stats!.chiSquare!.degreesOfFreedom).toBe(3);
    expect(apriori.stats!.chiSquare!.statistic).toBeCloseTo(apriori.cost, 12);

    const cov = apriori.stats!.covariance!;
    expect(cov).toHaveLength(2);
    expect(cov[0]).toHaveLength(2);
    expect(cov[0]![1]).toBeCloseTo(cov[1]![0]!, 12);
    expect(apriori.stats!.standardErrors!.slope).toBeCloseTo(Math.sqrt(cov[0]![0]!), 12);
    expect(apriori.stats!.standardErrors!.intercept).toBeCloseTo(Math.sqrt(cov[1]![1]!), 12);

    const redSum = apriori.redundancyNumbers!.reduce<number>((sum, r) => sum + (r ?? 0), 0);
    expect(redSum).toBeCloseTo(3, 10);
    for (let i = 0; i < x.length; i += 1) {
      const r = apriori.redundancyNumbers![i]!;
      expect(r).toBeGreaterThanOrEqual(0);
      expect(r).toBeLessThanOrEqual(1);
      const expectedW = apriori.residuals[i]! / (tolerances[i]! * Math.sqrt(r));
      expect(apriori.wTests![i]).toBeCloseTo(expectedW, 10);
    }

    const apost = fitLinear(
      { x, y },
      { tolerances, covarianceScale: 'a-posteriori', confidence: 0.99 },
    );
    expect(apost.stats!.covarianceScale).toBe('a-posteriori');
    expect(apost.stats!.chiSquare!.confidence).toBe(0.99);
    const s0 = apost.stats!.sigma0!;
    const vf = apost.stats!.varianceFactor!;
    expect(apost.stats!.standardErrors!.slope).toBeCloseTo(apriori.stats!.standardErrors!.slope * s0, 10);
    expect(apost.stats!.standardErrors!.intercept).toBeCloseTo(apriori.stats!.standardErrors!.intercept * s0, 10);
    expect(apost.stats!.covariance![0]![0]).toBeCloseTo(cov[0]![0]! * vf, 10);
    expect(apost.stats!.covariance![0]![1]).toBeCloseTo(cov[0]![1]! * vf, 10);
  });

  test('fitLinearL1() and Huber omit Gaussian stats and return null redundancy/wTest arrays', () => {
    const data = { x: [1, 2, 3, 4, 5], y: [2, 4, 6, 8, 100] };

    for (const result of [
      fitLinearL1(data),
      fitLinear(data, { loss: { type: 'huber', k: 1.345 } }),
    ]) {
      expect(result.stats).toEqual({ degreesOfFreedom: 3 });
      expect(result.stats!.varianceFactor).toBeUndefined();
      expect(result.stats!.sigma0).toBeUndefined();
      expect(result.stats!.chiSquare).toBeUndefined();
      expect(result.stats!.covariance).toBeUndefined();
      expect(result.stats!.standardErrors).toBeUndefined();
      expect(result.stats!.covarianceScale).toBeUndefined();
      expect(result.redundancyNumbers).toEqual([null, null, null, null, null]);
      expect(result.wTests).toEqual([null, null, null, null, null]);
    }
  });

  test('fitLinear() with df === 0 omits varianceFactor/sigma0/chiSquare (and covariance under a-posteriori)', () => {
    const data = { x: [0, 2], y: [1, 5] };
    const apriori = fitLinear(data);
    expect(apriori.stats!.degreesOfFreedom).toBe(0);
    expect(apriori.stats!.varianceFactor).toBeUndefined();
    expect(apriori.stats!.sigma0).toBeUndefined();
    expect(apriori.stats!.chiSquare).toBeUndefined();
    expect(apriori.stats!.covarianceScale).toBe('a-priori');
    expect(apriori.stats!.standardErrors!.slope).toBeGreaterThan(0);
    expect(apriori.redundancyNumbers![0]).toBeCloseTo(0, 10);
    expect(apriori.wTests).toEqual([null, null]);

    const apost = fitLinear(data, { covarianceScale: 'a-posteriori' });
    expect(apost.stats).toEqual({ degreesOfFreedom: 0 });
  });

  test('fitLinear() with locked point sets its redundancyNumber and wTest to null', () => {
    const result = fitLinear(
      { x: [0, 1, 2, 3], y: [1, 3.2, 4.9, 8] },
      { tolerances: [0, 0.2, 0.5, 1] },
    );
    expect(result.stats!.degreesOfFreedom).toBe(2);
    expect(result.redundancyNumbers![0]).toBeNull();
    expect(result.wTests![0]).toBeNull();
    expect(result.redundancyNumbers![1]).not.toBeNull();
    expect(result.wTests![1]).not.toBeNull();
  });

  test('fitPolynomial() returns stats matching ascending coefficients order and handles robust loss', () => {
    const x = [-2, -1, 0, 1, 2, 3];
    const y = [11.1, 5.9, 3.1, 2.0, 3.2, 5.8];
    const tolerances = [0.2, 0.15, 0.25, 0.1, 0.2, 0.15];

    const apriori = fitPolynomial({ x, y }, { degree: 2, tolerances });
    expect(apriori.stats!.degreesOfFreedom).toBe(3);
    expect(apriori.stats!.covarianceScale).toBe('a-priori');
    expect(apriori.stats!.standardErrors).toHaveLength(3);
    for (let j = 0; j < 3; j += 1) {
      expect(apriori.stats!.standardErrors![j]).toBeCloseTo(
        Math.sqrt(apriori.stats!.covariance![j]![j]!),
        12,
      );
    }
    const redSum = apriori.redundancyNumbers!.reduce<number>((sum, r) => sum + (r ?? 0), 0);
    expect(redSum).toBeCloseTo(3, 10);

    const apost = fitPolynomial(
      { x, y },
      { degree: 2, tolerances, covarianceScale: 'a-posteriori' },
    );
    const s0 = apost.stats!.sigma0!;
    for (let j = 0; j < 3; j += 1) {
      expect(apost.stats!.standardErrors![j]).toBeCloseTo(
        apriori.stats!.standardErrors![j]! * s0,
        10,
      );
    }

    const l1 = fitPolynomial({ x, y }, { degree: 2, loss: 'l1' });
    expect(l1.stats).toEqual({ degreesOfFreedom: 3 });
    expect(l1.redundancyNumbers).toEqual(new Array(x.length).fill(null));
    expect(l1.wTests).toEqual(new Array(x.length).fill(null));

    const exact = fitPolynomial({ x: [0, 1, 2], y: [1, 2, 5] }, { degree: 2, covarianceScale: 'a-posteriori' });
    expect(exact.stats).toEqual({ degreesOfFreedom: 0 });
  });

  test('fitNonlinear() returns stats matching params order and handles robust loss', () => {
    const x = [0, 1, 2, 3, 4, 5];
    const y = [5.1, 3.8, 2.9, 2.2, 1.8, 1.5];
    const tolerances = [0.1, 0.12, 0.08, 0.15, 0.1, 0.1];
    const model = (xi: number, p: number[]) => p[0]! * Math.exp(-p[1]! * xi) + p[2]!;

    const apriori = fitNonlinear({
      x,
      y,
      tolerances,
      model,
      initialParams: [4, 0.3, 1],
    });
    expect(apriori.stats!.degreesOfFreedom).toBe(3);
    expect(apriori.stats!.covarianceScale).toBe('a-priori');
    expect(apriori.stats!.standardErrors).toHaveLength(3);
    for (let j = 0; j < 3; j += 1) {
      expect(apriori.stats!.standardErrors![j]).toBeCloseTo(
        Math.sqrt(apriori.stats!.covariance![j]![j]!),
        12,
      );
    }
    const redSum = apriori.redundancyNumbers!.reduce<number>((sum, r) => sum + (r ?? 0), 0);
    expect(redSum).toBeCloseTo(3, 8);

    const apost = fitNonlinear({
      x,
      y,
      tolerances,
      model,
      initialParams: [4, 0.3, 1],
      covarianceScale: 'a-posteriori',
      confidence: 0.9,
    });
    expect(apost.stats!.chiSquare!.confidence).toBe(0.9);
    expect(apost.stats!.standardErrors![0]).toBeCloseTo(
      apriori.stats!.standardErrors![0]! * apost.stats!.sigma0!,
      10,
    );

    const huber = fitNonlinear({
      x,
      y,
      tolerances,
      model,
      initialParams: [4, 0.3, 1],
      loss: { type: 'huber', k: 1.345 },
    });
    expect(huber.stats).toEqual({ degreesOfFreedom: 3 });
    expect(huber.redundancyNumbers).toEqual(new Array(x.length).fill(null));
    expect(huber.wTests).toEqual(new Array(x.length).fill(null));
  });

  test.each([
    // Invalid covarianceScale / confidence options
    ['invalid covarianceScale', { covarianceScale: 'bad' }, 'covarianceScale'],
    ['confidence 0', { confidence: 0 }, 'confidence'],
    ['confidence 1', { confidence: 1 }, 'confidence'],
    ['confidence NaN', { confidence: Number.NaN }, 'confidence'],
  ])('curve fitters reject %s', (_label, opts, expectedMsg) => {
    const data = { x: [0, 1, 2], y: [1, 3, 5] };
    // @ts-expect-error testing runtime validation
    expect(() => fitLinear(data, opts)).toThrow(expectedMsg);
    // @ts-expect-error testing runtime validation
    expect(() => fitPolynomial(data, { degree: 1, ...opts })).toThrow(expectedMsg);
    expect(() =>
      // @ts-expect-error testing runtime validation
      fitNonlinear({ ...data, model: (xi, p) => p[0]! * xi + p[1]!, initialParams: [2, 1], ...opts }),
    ).toThrow(expectedMsg);
  });
});

