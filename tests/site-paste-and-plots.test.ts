import { execFileSync } from 'node:child_process';
import { describe, expect, test } from 'vitest';

// Import pure browser ES modules directly from docs/playground/
// @ts-expect-error -- plain browser JS modules without .d.ts declarations
import { formatTsv, parseTablePaste } from '../docs/playground/table-paste.js';
// @ts-expect-error -- plain browser JS modules without .d.ts declarations
import {
  renderPlanPlot,
  renderScatterPlot,
  renderTrianglePlot,
} from '../docs/playground/svg-plots.js';

/** Verify strict XML 1.0 well-formedness using Python's stdlib ElementTree parser. */
function expectWellFormedXml(svg: string): void {
  execFileSync(
    'python3',
    ['-c', 'import sys, xml.etree.ElementTree as ET; ET.fromstring(sys.stdin.read())'],
    { input: svg, encoding: 'utf8' },
  );
}

/** Extract every numeric value inside a `viewBox="..."` attribute. */
function parseViewBox(svg: string): number[] {
  const match = svg.match(/viewBox="([^"]+)"/);
  expect(match, 'SVG should include a viewBox attribute').not.toBeNull();
  return match![1].trim().split(/\s+/).map(Number);
}

/** Find the `cy` (circle) or `y` coordinate associated with a station marker via data-station-id. */
function extractStationSvgCoords(svg: string, stationId: string): { x: number; y: number } {
  const escapedId = stationId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`data-station-id="${escapedId}"[^>]*?data-x="([^"]+)"[^>]*?data-y="([^"]+)"`);
  const match = svg.match(pattern);
  expect(match, `Expected marker coordinates for station "${stationId}"`).not.toBeNull();
  return { x: Number(match![1]), y: Number(match![2]) };
}

/** Assert an SVG string is valid XML 1.0, has positive viewBox, and contains zero NaN/Infinity. */
function expectCleanSvg(svg: string): void {
  expect(svg).toContain('<svg');
  expect(svg).toContain('</svg>');
  expect(svg).not.toMatch(/\bNaN\b/);
  expect(svg).not.toMatch(/\bInfinity\b/);
  const [, , width, height] = parseViewBox(svg);
  expect(width).toBeGreaterThan(0);
  expect(height).toBeGreaterThan(0);
  expectWellFormedXml(svg);
}

describe('parseTablePaste()', () => {
  const traverseSchema = {
    columns: [
      { key: 'from', label: 'From Station', type: 'string' },
      { key: 'to', label: 'To Station', type: 'string' },
      { key: 'bearing', label: 'Bearing', type: 'bearing' },
      { key: 'distance', label: 'Distance', type: 'number', min: 0 },
    ],
  };

  test('detects tab-delimited Excel pastes, skips header row, strips CRLF and trailing empty tabs', () => {
    // Failure mode #4: CRLF lines with trailing empty tabs and blank lines
    const raw = [
      'From\tTo\tBearing\tDistance\t',
      'A\tB\t90.0\t100.0\t',
      'B\tC\t180.0\t50.25\t',
      '\t\t\t\t',
      '',
    ].join('\r\n');

    const result = parseTablePaste(raw, traverseSchema);
    expect(result.delimiter).toBe('tab');
    expect(result.skippedHeader).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.rows).toEqual([
      { from: 'A', to: 'B', bearing: 90, distance: 100 },
      { from: 'B', to: 'C', bearing: 180, distance: 50.25 },
    ]);
  });

  test('handles CSV with quoted values and whitespace-delimited pastes', () => {
    const csv = 'Station,East,North\n"Pt, 1",100.5,200.25\nPt2,150,250\n';
    const coordSchema = {
      columns: [
        { key: 'id', type: 'string' },
        { key: 'east', type: 'number' },
        { key: 'north', type: 'number' },
      ],
    };
    const csvResult = parseTablePaste(csv, coordSchema);
    expect(csvResult.delimiter).toBe('comma');
    expect(csvResult.skippedHeader).toBe(true);
    expect(csvResult.errors).toEqual([]);
    expect(csvResult.rows).toEqual([
      { id: 'Pt, 1', east: 100.5, north: 200.25 },
      { id: 'Pt2', east: 150, north: 250 },
    ]);

    const wsResult = parseTablePaste('10 20\n30 40\n', {
      columns: [
        { key: 'x', type: 'number' },
        { key: 'y', type: 'number' },
      ],
    });
    expect(wsResult.delimiter).toBe('whitespace');
    expect(wsResult.skippedHeader).toBe(false);
    expect(wsResult.errors).toEqual([]);
    expect(wsResult.rows).toEqual([
      { x: 10, y: 20 },
      { x: 30, y: 40 },
    ]);
  });

  test('handles mixed delimiters per line (Excel tab rows plus typed comma or space rows)', () => {
    const raw = [
      'From\tTo\tBearing\tDistance',
      'A\tB\t90.0\t100.0',
      'B, C, 180.0, 50.25',
      'C D 270.0 100.0',
    ].join('\n');

    const result = parseTablePaste(raw, traverseSchema);
    expect(result.delimiter).toBe('tab');
    expect(result.skippedHeader).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.rows).toEqual([
      { from: 'A', to: 'B', bearing: 90, distance: 100 },
      { from: 'B', to: 'C', bearing: 180, distance: 50.25 },
      { from: 'C', to: 'D', bearing: 270, distance: 100 },
    ]);
  });

  test('keeps thousands commas intact on tab-separated lines even in mixed pastes', () => {
    const raw = [
      'A\tB\t45.5°\t1,234.5m',
      'B, C, 180, 50',
    ].join('\n');

    const result = parseTablePaste(raw, { ...traverseSchema, skipHeader: false });
    expect(result.errors).toEqual([]);
    expect(result.rows).toEqual([
      { from: 'A', to: 'B', bearing: 45.5, distance: 1234.5 },
      { from: 'B', to: 'C', bearing: 180, distance: 50 },
    ]);
  });

  // Failure mode #5: D.MMSS vs decimal toggle
  test.each([
    [true, 45 + 30 / 60 + 15 / 3600],
    [false, 45.3015],
  ])('parses bearing 45.3015 with dmsMode=%s -> %f', (dmsMode, expectedBearing) => {
    const result = parseTablePaste('A\tB\t45.3015\t100', {
      ...traverseSchema,
      dmsMode,
    });
    expect(result.errors).toEqual([]);
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0].bearing).toBeCloseTo(expectedBearing, 10);
  });

  test('strips common unit symbols and thousands commas on numeric fields', () => {
    const result = parseTablePaste('A\tB\t45.5°\t1,234.5m\nB\tC\t180 deg\t50.0 ft', traverseSchema);
    expect(result.errors).toEqual([]);
    expect(result.rows).toEqual([
      { from: 'A', to: 'B', bearing: 45.5, distance: 1234.5 },
      { from: 'B', to: 'C', bearing: 180, distance: 50 },
    ]);
  });

  test('reports structured per-row errors in plain English without throwing on bad cells', () => {
    const raw = [
      'A\tB\t90\t100',
      'B\tC\tnot-a-number\t50',
      'C\tD\t45.7500\t10', // invalid D.MMSS minutes (75 >= 60)
      'D\tE\t180\t-5', // violates min: 0
      'E\tF\t270', // missing required distance
    ].join('\n');

    const result = parseTablePaste(raw, {
      ...traverseSchema,
      dmsMode: true,
      skipHeader: false,
    });

    // Only the first valid row should be included in rows
    expect(result.rows).toEqual([{ from: 'A', to: 'B', bearing: 90, distance: 100 }]);
    expect(result.errors).toHaveLength(4);
    expect(result.errors[0]).toMatchObject({ rowNumber: 2, column: 'bearing', rawValue: 'not-a-number' });
    expect(result.errors[1]).toMatchObject({ rowNumber: 3, column: 'bearing', rawValue: '45.7500' });
    expect(result.errors[2]).toMatchObject({ rowNumber: 4, column: 'distance', rawValue: '-5' });
    expect(result.errors[3]).toMatchObject({ rowNumber: 5, column: 'distance', rawValue: '' });
  });

  test('returns empty result cleanly on blank or whitespace-only input', () => {
    const result = parseTablePaste('   \r\n\t\t\r\n', traverseSchema);
    expect(result).toEqual({
      rows: [],
      errors: [],
      delimiter: 'tab',
      skippedHeader: false,
    });
  });

  test('handles boolean columns and optional default values', () => {
    const result = parseTablePaste('A\t10\t20\tyes\nB\t30\t40\t', {
      columns: [
        { key: 'id', type: 'string' },
        { key: 'east', type: 'number' },
        { key: 'north', type: 'number' },
        { key: 'fixed', type: 'boolean', required: false, defaultValue: false },
      ],
      skipHeader: false,
    });
    expect(result.errors).toEqual([]);
    expect(result.rows).toEqual([
      { id: 'A', east: 10, north: 20, fixed: true },
      { id: 'B', east: 30, north: 40, fixed: false },
    ]);
  });
});

describe('formatTsv()', () => {
  test('formats array rows and object rows into clean Excel-ready TSV', () => {
    const arrayTsv = formatTsv(
      ['From', 'To', 'Distance'],
      [
        ['A', 'B', 100.5],
        ['B\t1', 'C\n2', 50],
      ],
    );
    expect(arrayTsv).toBe('From\tTo\tDistance\nA\tB\t100.5\nB 1\tC 2\t50');

    const objectTsv = formatTsv(
      ['id', 'east', 'north'],
      [
        { id: 'A', east: 100, north: 200 },
        { id: 'B', east: null, north: undefined },
      ],
    );
    expect(objectTsv).toBe('id\teast\tnorth\nA\t100\t200\nB\t\t');
  });
});

describe('renderPlanPlot()', () => {
  test('inverts Northing axis so larger north gets smaller SVG y (North-up)', () => {
    // Failure mode #1: SVG Y grows down while surveying North grows up
    const svg = renderPlanPlot({
      stations: [
        { id: 'SOUTH', east: 100, north: 100, fixed: true },
        { id: 'NORTH', east: 100, north: 300 },
      ],
      adjustedLegs: [{ from: 'SOUTH', to: 'NORTH' }],
    });
    expectCleanSvg(svg);

    const south = extractStationSvgCoords(svg, 'SOUTH');
    const north = extractStationSvgCoords(svg, 'NORTH');
    expect(north.y).toBeLessThan(south.y);
    expect(north.x).toBeCloseTo(south.x, 6);
  });

  test('renders zero NaN/Infinity when all stations share identical coordinates', () => {
    // Failure mode #2: zero-span bounding box
    const svg = renderPlanPlot({
      stations: [
        { id: 'A', east: 500, north: 500, fixed: true },
        { id: 'B', east: 500, north: 500 },
      ],
    });
    expectCleanSvg(svg);
    expect(svg).toContain('A');
    expect(svg).toContain('B');
  });

  test('escapes XML special characters in station names and titles', () => {
    // Failure mode #3: XSS via pasted station name
    const malicious = '<script>alert("xss")</script> & \'test\'';
    const svg = renderPlanPlot(
      {
        stations: [
          { id: malicious, east: 0, north: 0, fixed: true },
          { id: 'SAFE', east: 10, north: 10 },
        ],
      },
      { title: 'Plan <b>&</b> "Plot"' },
    );
    expectCleanSvg(svg);
    expect(svg).not.toContain('<script>');
    expect(svg).toContain('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; &#39;test&#39;');
    expect(svg).toContain('Plan &lt;b&gt;&amp;&lt;/b&gt; &quot;Plot&quot;');
  });

  test('renders fixed-point triangle, free circle, observed/adjusted legs, blunder, and misclosure', () => {
    const svg = renderPlanPlot({
      stations: [
        { id: 'A', east: 0, north: 0, fixed: true },
        { id: 'B', east: 100, north: 0 },
        { id: 'C', east: 100, north: 80 },
      ],
      observedLegs: [{ from: 'A', to: 'B' }],
      adjustedLegs: [
        { from: 'A', to: 'B' },
        { from: 'B', to: 'C', blunder: true },
      ],
      misclosure: {
        from: { east: 100, north: 80 },
        to: { east: 0, north: 0 },
        label: 'Misclosure 0.12 m',
      },
    });
    expectCleanSvg(svg);
    expect(svg).toContain('<polygon'); // fixed-point triangle marker
    expect(svg).toContain('<circle'); // free station marker
    expect(svg).toContain('stroke-dasharray'); // observed / misclosure dashed line
    expect(svg).toContain('Misclosure 0.12 m');
    expect(svg).toContain('#b42318'); // blunder / misclosure danger color
  });

  test('returns polite empty-state SVG when given no valid stations', () => {
    const svg = renderPlanPlot({ stations: [] });
    expectCleanSvg(svg);
    expect(svg).toContain('No valid station coordinates');
  });

  test('renders magnified 95% error ellipses with rotation, badge, and non-red legend swatch', () => {
    const svg = renderPlanPlot(
      {
        stations: [
          { id: 'A', east: 0, north: 0, fixed: true },
          { id: 'B', east: 100, north: 0 },
          { id: 'C', east: 100, north: 100 },
        ],
        adjustedLegs: [
          { from: 'A', to: 'B' },
          { from: 'B', to: 'C' },
        ],
        errorEllipses: [
          {
            stationId: 'B',
            east: 100,
            north: 0,
            semiMajor: 0.04,
            semiMinor: 0.02,
            orientationDeg: 35,
            confidence: 0.95,
          },
        ],
      },
      { ellipseMagnify: 500 },
    );
    expectCleanSvg(svg);
    expect(svg).toContain('<ellipse');
    expect(svg).toContain('data-role="error-ellipse"');
    expect(svg).toContain('data-station-id="B"');
    expect(svg).toContain('rotate(35 ');
    expect(svg).toContain('95% ellipses ×500');
    expect(svg).toContain('#7c3aed');
    // Must not use danger red for error ellipses when no blunder/misclosure exists
    expect(svg).not.toContain('#b42318');
  });

  test('guards against non-finite or negative error ellipse dimensions without NaN/Infinity', () => {
    const svg = renderPlanPlot({
      stations: [
        { id: 'A', east: 0, north: 0, fixed: true },
        { id: 'B', east: 100, north: 100 },
      ],
      errorEllipses: [
        { stationId: 'B', east: 100, north: 100, semiMajor: Number.NaN, semiMinor: 0.01, orientationDeg: 0 },
        { stationId: 'C', east: 50, north: 50, semiMajor: -1, semiMinor: 0.01, orientationDeg: 45 },
      ],
    });
    expectCleanSvg(svg);
    expect(svg).not.toContain('<ellipse');
  });
});

describe('renderScatterPlot()', () => {
  test('renders scatter points, fitted curve polyline, residual drop-lines, and outliers', () => {
    const svg = renderScatterPlot(
      {
        points: [
          { x: 0, y: 1 },
          { x: 5, y: 11 },
          { x: 10, y: 21, outlier: true },
        ],
        curve: [
          { x: 0, y: 1.5 },
          { x: 5, y: 10.5 },
          { x: 10, y: 19.5 },
        ],
      },
      { xLabel: 'Time (s)', yLabel: 'Distance (m)' },
    );
    expectCleanSvg(svg);
    expect(svg).toContain('<polyline');
    expect(svg).toContain('<circle');
    expect(svg).toContain('Time (s)');
    expect(svg).toContain('Distance (m)');
    expect(svg).toContain('data-role="residual"');
    expect(svg).toContain('#b42318');
  });

  test('handles identical x/y coordinates and empty input without NaN/Infinity', () => {
    expectCleanSvg(
      renderScatterPlot({
        points: [
          { x: 5, y: 5 },
          { x: 5, y: 5 },
        ],
      }),
    );
    const emptySvg = renderScatterPlot({ points: [] });
    expectCleanSvg(emptySvg);
    expect(emptySvg).toContain('No valid (x, y) points');
  });
});

describe('renderTrianglePlot()', () => {
  test('renders observed dashed vs adjusted solid right triangle with 90° marker and labels', () => {
    const svg = renderTrianglePlot(
      {
        observed: { a: 3.1, b: 4.0, c: 5.05 },
        adjusted: { a: 3.0, b: 4.0, c: 5.0 },
      },
      { unit: 'm' },
    );
    expectCleanSvg(svg);
    expect(svg).toContain('data-role="right-angle"');
    expect(svg).toContain('stroke-dasharray');
    expect(svg).toContain('3.00 m');
    expect(svg).toContain('4.00 m');
    expect(svg).toContain('5.00 m');
  });

  test('guards against degenerate zero or negative side lengths without NaN/Infinity', () => {
    const svg = renderTrianglePlot({ adjusted: { a: 0, b: -3, c: Number.NaN } });
    expectCleanSvg(svg);
    expect(svg).toContain('positive side lengths');
  });
});
