import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, test } from 'vitest';
import {
  CURVE_PRESETS,
  FORMULA_PRESETS,
  POLYGON_PRESET_TEXT,
  TRIANGLE_DEFAULT,
  runCurveFitDemo,
  runFormulaPresetDemo,
  runPolygonFitDemo,
  runTriangleDemo,
} from '../docs/playground/shapes-curves-demos.js';

const REPO_ROOT = resolve(import.meta.dirname, '..');
const DOCS_DIR = resolve(REPO_ROOT, 'docs');

/** Verify strict XML 1.0 well-formedness using Python's stdlib ElementTree parser. */
function expectWellFormedXml(svg: string): void {
  execFileSync(
    'python3',
    ['-c', 'import sys, xml.etree.ElementTree as ET; ET.fromstring(sys.stdin.read())'],
    { input: svg, encoding: 'utf8' },
  );
}

/** Recursively collect every `.js` file inside a directory. */
function listJsFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    if (statSync(fullPath).isDirectory()) {
      files.push(...listJsFiles(fullPath));
    } else if (entry.endsWith('.js')) {
      files.push(fullPath);
    }
  }
  return files.sort();
}

describe('runPolygonFitDemo()', () => {
  test('built-in 5-post preset: L1 keeps the 4 clean posts tighter than L2', () => {
    const l2 = runPolygonFitDemo(POLYGON_PRESET_TEXT, { loss: 'l2' });
    const l1 = runPolygonFitDemo(POLYGON_PRESET_TEXT, { loss: 'l1' });
    const huber = runPolygonFitDemo(POLYGON_PRESET_TEXT, { loss: 'huber' });

    expect(l2.ok).toBe(true);
    expect(l1.ok).toBe(true);
    expect(huber.ok).toBe(true);

    // First 4 posts are clean boundary posts; post 5 is knocked over.
    const cleanMaxL2 = Math.max(...l2.result.residuals.slice(0, 4).map((r: { distance: number }) => r.distance));
    const cleanMaxL1 = Math.max(...l1.result.residuals.slice(0, 4).map((r: { distance: number }) => r.distance));

    expect(cleanMaxL1).toBeLessThan(cleanMaxL2);
    expect(cleanMaxL1).toBeLessThan(0.05);
    expect(l1.result.residuals[4].distance).toBeGreaterThan(1.0);

    expect(l1.svg).toContain('<svg');
    expect(l1.svg).toContain('</svg>');
    expectWellFormedXml(l1.svg);
    expect(l1.tsv).toContain('Label\tMeasured East');
    expect(l1.tsv.split('\n')).toHaveLength(6); // header + 5 posts
  });

  test('guards fewer than 2 valid points without throwing', () => {
    const onePoint = runPolygonFitDemo('P1\t0\t0\t0\t0\n');
    expect(onePoint.ok).toBe(false);
    expect(onePoint.errors.length).toBeGreaterThan(0);

    const empty = runPolygonFitDemo('   \n  ');
    expect(empty.ok).toBe(false);
    expect(empty.errors.length).toBeGreaterThan(0);
  });

  test('returns row-level errors for non-numeric coordinates', () => {
    const bad = runPolygonFitDemo(
      'Label\tME\tMN\tTE\tTN\nP1\t0\t0\t0\t0\nP2\tabc\t10\t10\t10\n',
    );
    expect(bad.ok).toBe(false);
    expect(bad.errors[0].rowNumber).toBe(3);
  });
});

describe('runCurveFitDemo()', () => {
  test('outlier line preset: L1 beats L2 on clean points and Huber runs cleanly', () => {
    const presetText = CURVE_PRESETS['outlier-line'].text;
    const l2 = runCurveFitDemo(presetText, { model: 'linear-l2' });
    const l1 = runCurveFitDemo(presetText, { model: 'linear-l1' });
    const huber = runCurveFitDemo(presetText, { model: 'linear-huber' });

    expect(l2.ok).toBe(true);
    expect(l1.ok).toBe(true);
    expect(huber.ok).toBe(true);

    // First 6 points lie on y = 2x + 1; last point is a gross outlier.
    const cleanMaxL2 = Math.max(...l2.result.residuals.slice(0, 6).map((r: number) => Math.abs(r)));
    const cleanMaxL1 = Math.max(...l1.result.residuals.slice(0, 6).map((r: number) => Math.abs(r)));

    expect(cleanMaxL1).toBeLessThan(cleanMaxL2);
    expect(l1.result.slope).toBeCloseTo(2, 1);
    expect(l1.result.intercept).toBeCloseTo(1, 1);

    expect(l1.svg).toContain('<svg');
    expect(l1.svg).toContain('<polyline');
    expectWellFormedXml(l1.svg);
    expect(l1.tsv).toContain('x\ty\tTolerance\tFitted y\tResidual');
    expect(l1.equation).toMatch(/y\s*=/);
  });

  test('curved calibration preset fits polynomial degrees 2..6 with highest-power-first equation', () => {
    const presetText = CURVE_PRESETS['curved-calibration'].text;
    const rSquaredByDegree: Record<number, number> = {};
    for (const degree of [2, 3, 4, 5, 6]) {
      const fit = runCurveFitDemo(presetText, { model: 'polynomial', degree });
      expect(fit.ok).toBe(true);
      expect(fit.result.coefficients).toHaveLength(degree + 1);
      expect(fit.result.rSquared).toBeGreaterThan(0.85);
      rSquaredByDegree[degree] = fit.result.rSquared;
      expect(fit.svg).toContain('<svg');
      expectWellFormedXml(fit.svg);
      expect(fit.tsv).toContain('Fitted y');
    }
    // Noisy S-curve shows a clear jump from degree 2 (underfit) to degree 3 (S-curve) and degree 6 (wiggle).
    expect(rSquaredByDegree[3]).toBeGreaterThan(rSquaredByDegree[2] + 0.03);
    expect(rSquaredByDegree[6]).toBeGreaterThan(rSquaredByDegree[3]);

    const cubic = runCurveFitDemo(presetText, { model: 'polynomial', degree: 3 });
    expect(cubic.ok).toBe(true);
    expect(cubic.equation).toMatch(/^y\s*=\s*[−-]?\d+\.\d{3}x³\s+[+−]\s+\d+\.\d{3}x²\s+[+−]\s+\d+\.\d{3}x\s+[+−]\s+\d+\.\d{3}$/);

    const line = runCurveFitDemo('0,1\n1,3\n2,5\n', { model: 'linear-l2' });
    expect(line.ok).toBe(true);
    expect(line.equation).toBe('y = 2.000x + 1.000');
  });

  test.each([
    ['3 points with degree 4', '0,1\n1,2\n2,5\n', 4, 'at least 5 distinct x values'],
    ['4 rows with only 2 distinct x values and degree 3', '0,1\n0,1.2\n1,2\n1,2.3\n', 3, 'at least 4 distinct x values'],
    ['6 points with degree 6', '0,1\n1,2\n2,5\n3,4\n4,6\n5,7\n', 6, 'at least 7 distinct x values'],
  ])('polynomial degree guard handles %s cleanly without throwing', (_label, text, degree, expectedMsg) => {
    const res = runCurveFitDemo(text, { model: 'polynomial', degree });
    expect(res.ok).toBe(false);
    expect(res.errors.length).toBeGreaterThan(0);
    expect(res.errors[0].message).toContain(expectedMsg);
  });

  test('polynomial degree validation reports 2 to 6 range', () => {
    const res = runCurveFitDemo(CURVE_PRESETS['curved-calibration'].text, { model: 'polynomial', degree: 7 });
    expect(res.ok).toBe(false);
    expect(res.errors[0].message).toContain('between 2 and 6');
  });

  test('linear model rejects fewer than 2 points', () => {
    const res = runCurveFitDemo('1, 2\n', { model: 'linear-l2' });
    expect(res.ok).toBe(false);
    expect(res.errors.length).toBeGreaterThan(0);
  });

  test('polynomial model passes loss (l2 / l1 / huber) through to fitPolynomial()', () => {
    const curvedWithOutlier = [
      'x\ty\tTolerance',
      '0\t1.0\t0.15',
      '1\t2.0\t0.15',
      '2\t5.0\t0.15',
      '3\t10.0\t0.15',
      '4\t35.0\t0.15', // gross outlier
      '5\t26.0\t0.15',
      '6\t37.0\t0.15',
    ].join('\n');

    const l2 = runCurveFitDemo(curvedWithOutlier, { model: 'polynomial', degree: 2, loss: 'l2' });
    const l1 = runCurveFitDemo(curvedWithOutlier, { model: 'polynomial', degree: 2, loss: 'l1' });
    const huber = runCurveFitDemo(curvedWithOutlier, { model: 'polynomial', degree: 2, loss: 'huber' });

    expect(l2.ok).toBe(true);
    expect(l1.ok).toBe(true);
    expect(huber.ok).toBe(true);

    // Outlier at index 4 pulls L2 further from the true y = x^2 + 1 curve than L1.
    const cleanMaxL2 = Math.max(
      ...l2.result.residuals.filter((_: number, i: number) => i !== 4).map((r: number) => Math.abs(r)),
    );
    const cleanMaxL1 = Math.max(
      ...l1.result.residuals.filter((_: number, i: number) => i !== 4).map((r: number) => Math.abs(r)),
    );
    expect(cleanMaxL1).toBeLessThan(cleanMaxL2);
    expect(huber.result.coefficients).not.toEqual(l2.result.coefficients);
  });
});

describe('runTriangleDemo()', () => {
  test.each(['l2', 'l1', 'huber'] as const)('solves default 3, 4.1, 5.0 triangle with loss=%s', (loss) => {
    const res = runTriangleDemo(TRIANGLE_DEFAULT, { loss });
    expect(res.ok).toBe(true);
    expect(res.result.values.c).toBeCloseTo(5, 8);
    expect(res.closureError).toBeLessThan(1e-6);
    expect(res.svg).toContain('<svg');
    expect(res.svg).toContain('right-angle');
    expectWellFormedXml(res.svg);
  });

  test('all sides locked (tolerance: 0) returns cleanly without crashing or NaN', () => {
    const locked = {
      a: { value: 3.0, tolerance: 0 },
      b: { value: 4.1, tolerance: 0 },
      c: { value: 5.0, tolerance: 0 },
    };
    const res = runTriangleDemo(locked, { loss: 'l2' });
    expect(res.ok).toBe(true);
    expect(Number.isFinite(res.result.values.a)).toBe(true);
    expect(Number.isFinite(res.result.values.b)).toBe(true);
    expect(Number.isFinite(res.result.values.c)).toBe(true);
    expect(res.result.values.a).toBeCloseTo(3.0, 10);
    expect(res.result.values.b).toBeCloseTo(4.1, 10);
    expect(res.result.values.c).toBeCloseTo(5.0, 10);
    expect(res.svg).toContain('<svg');
    expectWellFormedXml(res.svg);
  });

  test('renders compact frameless SVG with 3-decimal labels matching table precision', () => {
    const res = runTriangleDemo(TRIANGLE_DEFAULT, { loss: 'l2' });
    expect(res.ok).toBe(true);
    expect(res.svg).toContain('viewBox="0 0 300 210"');
    expect(res.svg).toContain('background:transparent');
    expect(res.svg).toContain('a = 2.953');
    expect(res.svg).toContain('b = 4.035');
    expect(res.svg).toContain('c = 5.000');
    expectWellFormedXml(res.svg);
  });

  test('rejects zero or negative side lengths', () => {
    const bad = runTriangleDemo({
      a: { value: -3, tolerance: 0.1 },
      b: { value: 4, tolerance: 0.1 },
      c: { value: 5, tolerance: 0 },
    });
    expect(bad.ok).toBe(false);
    expect(bad.errors.length).toBeGreaterThan(0);
  });
});

describe('runFormulaPresetDemo()', () => {
  test.each([
    ['right-triangle', [3.0, 4.1, 5.0], [0.1, 0.1, 0]],
    ['rectangle', [4.0, 6.1, 20.0, 24.0], [0.1, 0.1, 0.05, 0.2]],
    ['elevation-loop', [1.25, 2.1, -3.32, 0.0], [0.02, 0.02, 0.02, 0]],
  ])('runs preset "%s" across L2, L1, and Huber', (presetId, values, tolerances) => {
    expect(FORMULA_PRESETS[presetId].snippet.length).toBeGreaterThan(10);
    for (const loss of ['l2', 'l1', 'huber'] as const) {
      const res = runFormulaPresetDemo(presetId, values, tolerances, { loss });
      expect(res.ok).toBe(true);
      expect(res.result.adjusted).toHaveLength(values.length);
      expect(res.result.residuals).toHaveLength(values.length);
      expect(res.result.adjusted.every((v: number) => Number.isFinite(v))).toBe(true);
    }
  });

  test('rejects unknown preset ID cleanly', () => {
    const res = runFormulaPresetDemo('not-a-preset', [1, 2], [0.1, 0.1]);
    expect(res.ok).toBe(false);
    expect(res.errors.length).toBeGreaterThan(0);
  });
});

describe('security hygiene and README playground link', () => {
  test('zero eval(), new Function, or innerHTML anywhere in docs/playground/ JS files', () => {
    const jsFiles = listJsFiles(resolve(DOCS_DIR, 'playground'));
    expect(jsFiles.length).toBeGreaterThan(0);

    const forbidden: Array<[string, RegExp]> = [
      ['eval()', /\beval\s*\(/],
      ['new Function', /\bnew\s+Function\b/],
      ['innerHTML', /\.innerHTML\b/],
      ['outerHTML', /\.outerHTML\b/],
    ];

    for (const file of jsFiles) {
      const source = readFileSync(file, 'utf8');
      for (const [label, regex] of forbidden) {
        expect(source, `${file} must not contain ${label}`).not.toMatch(regex);
      }
    }
  });

  test('README.md links directly to https://simoneast.github.io/least-squares-plus/#playground', () => {
    const readme = readFileSync(resolve(REPO_ROOT, 'README.md'), 'utf8');
    expect(readme).toContain('https://simoneast.github.io/least-squares-plus/#playground');
  });

  test('docs/.vitepress/theme/custom.css protects [hidden] against flex/inline-flex/grid overrides', () => {
    const css = readFileSync(resolve(DOCS_DIR, '.vitepress', 'theme', 'custom.css'), 'utf8');
    expect(css).toMatch(/\[hidden\]\s*\{[^}]*display:\s*none\s*!important\s*;/);
  });
});
