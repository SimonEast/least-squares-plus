import vm from 'node:vm';
import { describe, expect, test } from 'vitest';
import {
  buildCurveSnippet,
  buildFormulaSnippet,
  buildNetworkSnippet,
  buildPolygonSnippet,
  buildTraverseSnippet,
  buildTriangleSnippet,
  formatLossJs,
} from '../docs/playground/code-snippet.js';

/**
 * Assert that a generated ES module snippet is syntactically valid JS.
 * Validates the leading `import { ... } from 'least-squares-plus';` line and
 * compiles the remaining body with `vm.Script` (tests only — never in `docs/`).
 */
function expectValidEsModuleSnippet(snippet: string): string {
  const lines = snippet.split('\n');
  expect(lines[0], `Expected leading install/.mjs comment:\n${lines[0]}`).toBe(
    '// Run: npm install least-squares-plus  (save as adjust.mjs)',
  );
  const importMatch = lines[1]?.match(/^import \{ ([A-Za-z0-9_,\s]+) \} from 'least-squares-plus';$/);
  expect(importMatch, `Invalid import header:\n${lines[1]}`).not.toBeNull();

  const body = lines.slice(2).join('\n');
  // Provide stub bindings for every imported name so vm.Script parses cleanly.
  const stub = `const { ${importMatch![1]} } = {};\n`;
  expect(() => new vm.Script(stub + body)).not.toThrow();
  return body;
}

describe('formatLossJs()', () => {
  test.each([
    ['l2', "'l2'"],
    [undefined, "'l2'"],
    ['unknown', "'l2'"],
    ['l1', "'l1'"],
    ['huber', '{ type: \'huber\', k: 1.345 }'],
    [{ type: 'huber', k: 1.345 }, '{ type: \'huber\', k: 1.345 }'],
    [{ type: 'huber', k: 2.5 }, '{ type: \'huber\', k: 2.5 }'],
    [{ type: 'huber', k: Number.NaN }, '{ type: \'huber\', k: 1.345 }'],
  ])('formats %j as %s', (input, expected) => {
    expect(formatLossJs(input)).toBe(expected);
  });
});

describe('buildTriangleSnippet()', () => {
  const inputs = {
    a: { value: 3, tolerance: 0.1 },
    b: { value: 4.1, tolerance: 0.1 },
    c: { value: 5, tolerance: 0 },
  };

  test.each([
    ['l2', "loss: 'l2'"],
    ['l1', "loss: 'l1'"],
    ['huber', "loss: { type: 'huber', k: 1.345 }"],
    [{ type: 'huber', k: 1.345 }, "loss: { type: 'huber', k: 1.345 }"],
  ])('generates valid JS with loss=%j', (loss, expectedLoss) => {
    const snippet = buildTriangleSnippet(inputs, { loss });
    expectValidEsModuleSnippet(snippet);
    expect(snippet).toContain('adjustRightTriangle');
    expect(snippet).toContain(expectedLoss);
    expect(snippet).toContain('a: { value: 3, tolerance: 0.1 }');
    expect(snippet).toContain('c: { value: 5, tolerance: 0 }');
  });
});

describe('buildPolygonSnippet()', () => {
  const rows = [
    { measuredEast: 5, measuredNorth: 3, targetEast: 0, targetNorth: 0, tolerance: 0.05 },
    { measuredEast: 24.56, measuredNorth: -1.16, targetEast: 20, targetNorth: 0, tolerance: 0.05 },
  ];

  test.each([
    ['l2', "loss: 'l2'"],
    ['l1', "loss: 'l1'"],
    [{ type: 'huber', k: 1.345 }, "loss: { type: 'huber', k: 1.345 }"],
  ])('generates valid JS with loss=%j', (loss, expectedLoss) => {
    const snippet = buildPolygonSnippet(rows, { loss });
    expectValidEsModuleSnippet(snippet);
    expect(snippet).toContain('fitPolygon');
    expect(snippet).toContain(expectedLoss);
    expect(snippet).toContain('{ east: 24.56, north: -1.16, tolerance: 0.05 }');
  });
});

describe('buildCurveSnippet()', () => {
  const rows = [
    { x: 0, y: 1, tolerance: 0.15 },
    { x: 1, y: 2.3, tolerance: 0.15 },
    { x: 2, y: 4.1, tolerance: 0.15 },
  ];

  test.each([
    ['linear-l2', 'fitLinear', "loss: 'l2'"],
    ['linear-l1', 'fitLinearL1', 'fitLinearL1('],
    ['linear-huber', 'fitLinear', "loss: { type: 'huber', k: 1.345 }"],
  ])('generates valid JS for linear model=%s', (model, expectedImport, expectedToken) => {
    const snippet = buildCurveSnippet(rows, { model });
    expectValidEsModuleSnippet(snippet);
    expect(snippet).toContain(expectedImport);
    expect(snippet).toContain(expectedToken);
  });

  test.each([
    [2, 'l2', "loss: 'l2'"],
    [3, 'l1', "loss: 'l1'"],
    [4, 'huber', "loss: { type: 'huber', k: 1.345 }"],
    [5, { type: 'huber', k: 1.345 }, "loss: { type: 'huber', k: 1.345 }"],
    [6, 'l2', "loss: 'l2'"],
  ])('generates valid JS for polynomial degree=%d loss=%j', (degree, loss, expectedLoss) => {
    const snippet = buildCurveSnippet(rows, { model: 'polynomial', degree, loss });
    expectValidEsModuleSnippet(snippet);
    expect(snippet).toContain('fitPolynomial');
    expect(snippet).toContain(`degree: ${degree}`);
    expect(snippet).toContain(expectedLoss);
  });
});

describe('buildFormulaSnippet()', () => {
  test.each([
    ['right-triangle', [3, 4.1, 5], [0.1, 0.1, 0], 'l2', 'Math.sqrt(a * a + b * b)', "loss: 'l2'"],
    ['rectangle', [4, 6.1, 20, 24], [0.1, 0.1, 0.05, 0.2], 'l1', '[2 * (w + h), w * h]', "loss: 'l1'"],
    ['elevation-loop', [1.25, 2.1, -3.32, 0], [0.02, 0.02, 0.02, 0], { type: 'huber', k: 1.345 }, 'dh1 + dh2 + dh3', "loss: { type: 'huber', k: 1.345 }"],
  ])('generates valid JS for preset=%s loss=%j', (presetId, values, tolerances, loss, expectedFormula, expectedLoss) => {
    const snippet = buildFormulaSnippet(presetId, values, tolerances, { loss });
    expectValidEsModuleSnippet(snippet);
    expect(snippet).toContain('adjust(');
    expect(snippet).toContain(expectedFormula);
    expect(snippet).toContain(expectedLoss);
  });
});

describe('buildTraverseSnippet()', () => {
  const legs = [
    { bearing: 45.5, distance: 100.04, bearingTolerance: 0.01, distanceTolerance: 0.01 },
    { bearing: 135.25, distance: 99.98, bearingTolerance: 0.01, distanceTolerance: 0.01 },
  ];

  test.each([
    [true, 'l2', 'dms(', "loss: 'l2'"],
    [false, 'l1', 'bearing: 45.5,', "loss: 'l1'"],
    [true, { type: 'huber', k: 1.345 }, 'dms(', "loss: { type: 'huber', k: 1.345 }"],
  ])('generates valid JS with dmsMode=%s loss=%j', (dmsMode, loss, expectedBearing, expectedLoss) => {
    const snippet = buildTraverseSnippet(legs, {
      dmsMode,
      loss,
      startPoint: { east: 1000, north: 2000 },
      endPoint: { east: 1200, north: 2100 },
      lockBearings: true,
      distanceScaling: 'proportional',
      formatDms: (deg: number) => deg.toFixed(4),
    });
    expectValidEsModuleSnippet(snippet);
    expect(snippet).toContain(expectedBearing);
    expect(snippet).toContain(expectedLoss);
    expect(snippet).toContain('endPoint: { east: 1200, north: 2100 }');
    expect(snippet).toContain('lockBearings: true');
    expect(snippet).toContain("distanceScaling: 'proportional'");
    if (dmsMode) {
      expect(snippet).toContain('adjustTraverse, dms');
    } else {
      expect(snippet).not.toContain(', dms');
      expect(snippet).not.toContain('dms(');
    }
  });
});

describe('buildNetworkSnippet()', () => {
  test('escapes single quotes and backslashes in station names cleanly', () => {
    const stationA = "O'Connor\\North";
    const stationB = "Stn 'B'\\2";
    const fixedPoints = {
      [stationA]: { east: 1000, north: 1000 },
      [stationB]: { east: 1100, north: 1000 },
    };
    const legs = [
      {
        from: stationA,
        to: stationB,
        bearing: 90,
        distance: 100,
        bearingTolerance: 0.01,
        distanceTolerance: 0.01,
      },
      {
        from: stationB,
        to: "P'3\\end",
        distance: 50,
        bearingTolerance: 0.01,
        distanceTolerance: 0.01,
      },
    ];

    const snippet = buildNetworkSnippet(fixedPoints, legs, {
      dmsMode: true,
      loss: { type: 'huber', k: 1.345 },
      formatDms: (deg: number) => deg.toFixed(4),
    });

    const body = expectValidEsModuleSnippet(snippet);

    // Execute just the declarations inside a sandboxed vm context to confirm
    // the escaped literals round-trip back to the exact station names.
    const declsOnly = body.split('const result =')[0]!;
    const sandbox: Record<string, unknown> = { dms: (v: number) => v };
    vm.runInNewContext(`${declsOnly}\nthis.fp = fixedPoints; this.l = legs;`, sandbox);

    expect(Object.keys(sandbox.fp as Record<string, unknown>)).toEqual([stationA, stationB]);
    const parsedLegs = sandbox.l as Array<{ from: string; to: string; bearing?: number; distance?: number }>;
    expect(parsedLegs[0]?.from).toBe(stationA);
    expect(parsedLegs[0]?.to).toBe(stationB);
    expect(parsedLegs[1]?.from).toBe(stationB);
    expect(parsedLegs[1]?.to).toBe("P'3\\end");
    expect(parsedLegs[1]?.bearing).toBeUndefined();
    expect(snippet).toContain("loss: { type: 'huber', k: 1.345 }");
  });

  test.each([
    [true, 'l2', "loss: 'l2'"],
    [false, 'l1', "loss: 'l1'"],
    [false, { type: 'huber', k: 1.345 }, "loss: { type: 'huber', k: 1.345 }"],
  ])('generates valid JS for dmsMode=%s loss=%j', (dmsMode, loss, expectedLoss) => {
    const snippet = buildNetworkSnippet(
      { A: { east: 0, north: 0 } },
      [{ from: 'A', to: 'B', bearing: 45, distance: 10, bearingTolerance: 0.01, distanceTolerance: 0.01 }],
      { dmsMode, loss, formatDms: (deg: number) => deg.toFixed(4) },
    );
    expectValidEsModuleSnippet(snippet);
    expect(snippet).toContain(expectedLoss);
    if (dmsMode) {
      expect(snippet).toContain('adjustNetwork, dms');
      expect(snippet).toContain('dms(');
    } else {
      expect(snippet).not.toContain('dms(');
    }
  });
});
