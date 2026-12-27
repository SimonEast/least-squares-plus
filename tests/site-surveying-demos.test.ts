import { execFileSync } from 'node:child_process';
import { describe, expect, test } from 'vitest';
// @ts-expect-error — Pure browser JS module without TypeScript declaration file
import {
  NETWORK_PRESETS,
  TRAVERSE_PRESETS,
  runNetworkDemo,
  runTraverseDemo,
} from '../docs/playground/surveying-demos.js';
// @ts-expect-error — Pure browser JS module without TypeScript declaration file
import { parseTablePaste } from '../docs/playground/table-paste.js';

/** Verify strict XML 1.0 well-formedness using Python's stdlib ElementTree parser. */
function expectWellFormedXml(svg: string): void {
  execFileSync(
    'python3',
    ['-c', 'import sys, xml.etree.ElementTree as ET; ET.fromstring(sys.stdin.read())'],
    { input: svg, encoding: 'utf8' },
  );
}

const DMS_BEARING_REGEX = /^\d+° \d{2}’ \d{2}(?:\.\d)?”$/;
const DMS_RESIDUAL_REGEX = /^(?:0° 00’ 00”|[+-]\d+° \d{2}’ \d{2}(?:\.\d)?”)$/;

describe('TRAVERSE_PRESETS & runTraverseDemo()', () => {
  test('exports closed-square and open-two-fixed presets', () => {
    expect(TRAVERSE_PRESETS.length).toBeGreaterThanOrEqual(2);
    const ids = TRAVERSE_PRESETS.map((p: { id: string }) => p.id);
    expect(ids).toContain('closed-square');
    expect(ids).toContain('open-two-fixed');
  });

  test('closed square preset solves symmetrically with SVG and Excel-ready TSV', () => {
    const preset = TRAVERSE_PRESETS.find((p: { id: string }) => p.id === 'closed-square');
    const out = runTraverseDemo(preset.legsText, {
      dmsMode: preset.dmsMode,
      startPoint: preset.startPoint,
      endPoint: preset.endPoint,
      loss: 'l2',
    });

    expect(out.ok).toBe(true);
    expect(out.result.converged).toBe(true);
    expect(out.misclosureBefore.distance).toBeGreaterThan(0);
    expect(out.misclosureAfter.distance).toBeLessThan(1e-6);
    expect(out.svg).toContain('<svg');
    expect(out.svg).not.toMatch(/NaN|Infinity/);
    expectWellFormedXml(out.svg);

    // Table display bearings & residuals render as D° MM’ SS” in DMS mode
    for (const row of out.tableRows) {
      expect(row.bearingObserved).toMatch(DMS_BEARING_REGEX);
      expect(row.bearingAdjusted).toMatch(DMS_BEARING_REGEX);
      expect(row.bearingResidual).toMatch(DMS_RESIDUAL_REGEX);
    }
    expect(out.tableRows[0].bearingObserved).toBe('0° 00’ 30”');
    expect(out.tableRows[1].bearingObserved).toBe('89° 59’ 15”');

    // Verify TSV remains numeric (D.MMSS) and round-trips cleanly back through parseTablePaste
    const lines = out.tsv.trim().split('\n');
    expect(lines.length).toBe(out.tableRows.length + 1);
    const headerCols = lines[0].split('\t');
    expect(headerCols).toContain('Leg');
    expect(headerCols.some((h: string) => h.includes('Residual'))).toBe(true);
    const firstDataCols = lines[1].split('\t');
    expect(firstDataCols[1]).toBe('0.0030');
    expect(Number.isFinite(Number(firstDataCols[1]))).toBe(true);
    expect(Number.isFinite(Number(firstDataCols[2]))).toBe(true);
    expect(Number.isFinite(Number(firstDataCols[3]))).toBe(true);
  });

  test('open traverse preset closes between two Fixed Points', () => {
    const preset = TRAVERSE_PRESETS.find((p: { id: string }) => p.id === 'open-two-fixed');
    const out = runTraverseDemo(preset.legsText, {
      dmsMode: preset.dmsMode,
      startPoint: preset.startPoint,
      endPoint: preset.endPoint,
      loss: 'l2',
    });

    expect(out.ok).toBe(true);
    expect(out.result.converged).toBe(true);
    expect(out.misclosureAfter.distance).toBeLessThan(1e-6);
    expectWellFormedXml(out.svg);
    const lastPt = out.result.points[out.result.points.length - 1];
    expect(lastPt.east).toBeCloseTo(preset.endPoint.east, 5);
    expect(lastPt.north).toBeCloseTo(preset.endPoint.north, 5);
  });

  test.each([
    ['l2', 'l2'],
    ['l1', 'l1'],
    ['huber', { type: 'huber', k: 1.345 }],
  ])('supports loss mode %s', (_label, loss) => {
    const preset = TRAVERSE_PRESETS.find((p: { id: string }) => p.id === 'closed-square');
    const out = runTraverseDemo(preset.legsText, {
      dmsMode: preset.dmsMode,
      startPoint: preset.startPoint,
      loss,
    });
    expect(out.ok).toBe(true);
    expect(out.result.converged).toBe(true);
  });

  test('lockBearings keeps all bearing residuals at zero', () => {
    const preset = TRAVERSE_PRESETS.find((p: { id: string }) => p.id === 'closed-square');
    const out = runTraverseDemo(preset.legsText, {
      dmsMode: preset.dmsMode,
      startPoint: preset.startPoint,
      lockBearings: true,
    });

    expect(out.ok).toBe(true);
    for (const leg of out.result.legs) {
      expect(Math.abs(leg.bearing.residual)).toBeLessThan(1e-6);
    }
    for (const row of out.tableRows) {
      expect(row.bearingResidual).toBe('0° 00’ 00”');
    }
  });

  test('distanceScaling toggle accepts absolute and proportional', () => {
    const legs = [
      '0.0000\t200',
      '90.0000\t100',
      '180.0000\t200',
      '270.0000\t99.8',
    ].join('\n');
    const absOut = runTraverseDemo(legs, { dmsMode: true, distanceScaling: 'absolute' });
    const propOut = runTraverseDemo(legs, { dmsMode: true, distanceScaling: 'proportional' });
    expect(absOut.ok).toBe(true);
    expect(propOut.ok).toBe(true);
    expect(absOut.result.converged).toBe(true);
    expect(propOut.result.converged).toBe(true);
  });

  test('handles 0° / 360° boundary in D.MMSS mode with wrapped residuals (never ±360°)', () => {
    const legs = [
      '359.5400\t100',
      '90.0000\t100',
      '180.0000\t100',
      '270.0000\t100',
    ].join('\n');
    const out = runTraverseDemo(legs, { dmsMode: true, loss: 'l2' });
    expect(out.ok).toBe(true);
    for (const leg of out.result.legs) {
      expect(Math.abs(leg.bearing.residual)).toBeLessThan(180);
    }
    for (const row of out.tableRows) {
      expect(Math.abs(row.bearingResidualDeg)).toBeLessThan(180);
      expect(row.bearingResidual).toMatch(DMS_RESIDUAL_REGEX);
      expect(Math.abs(Number(row.bearingResidualTsv))).toBeLessThan(180);
    }
    expect(out.tableRows[0].bearingObserved).toBe('359° 54’ 00”');
  });

  test('handles decimal degree bearings crossing 0° / 360° cleanly', () => {
    const legs = [
      '0.1\t100',
      '90\t100',
      '180\t100',
      '270\t100',
    ].join('\n');
    const out = runTraverseDemo(legs, { dmsMode: false, loss: 'l2' });
    expect(out.ok).toBe(true);
    expect(Math.abs(out.result.legs[0].bearing.residual)).toBeLessThan(5);
    expect(out.tableRows[0].bearingObserved).toBe('0.10000');
  });

  test.each([
    ['empty paste', ''],
    ['non-numeric bearing', 'abc\t100'],
    ['negative distance', '90.0000\t-10'],
    ['missing distance column', '90.0000'],
    ['invalid D.MMSS minutes', '45.7500\t100'],
  ])('returns { ok: false, errors } cleanly on %s', (_label, badText) => {
    const out = runTraverseDemo(badText, { dmsMode: true });
    expect(out.ok).toBe(false);
    expect(Array.isArray(out.errors)).toBe(true);
    expect(out.errors.length).toBeGreaterThan(0);
  });
});

describe('NETWORK_PRESETS & runNetworkDemo()', () => {
  test('exports flagship 4-sided block + 2 cross-ties blunder preset', () => {
    expect(NETWORK_PRESETS.length).toBeGreaterThanOrEqual(1);
    const flagship = NETWORK_PRESETS.find((p: { id: string }) => p.id === 'block-blunder');
    expect(flagship).toBeDefined();
    expect(flagship.fixedText).toBeTruthy();
    expect(flagship.legsText).toBeTruthy();
  });

  test('flagship blunder preset converges under L2, L1, and Huber, and L1 isolates the blunder', () => {
    const preset = NETWORK_PRESETS.find((p: { id: string }) => p.id === 'block-blunder');
    const l2 = runNetworkDemo(preset.fixedText, preset.legsText, {
      dmsMode: preset.dmsMode,
      loss: 'l2',
    });
    const l1 = runNetworkDemo(preset.fixedText, preset.legsText, {
      dmsMode: preset.dmsMode,
      loss: 'l1',
    });
    const huber = runNetworkDemo(preset.fixedText, preset.legsText, {
      dmsMode: preset.dmsMode,
      loss: { type: 'huber', k: 1.345 },
    });

    expect(l2.ok).toBe(true);
    expect(l1.ok).toBe(true);
    expect(huber.ok).toBe(true);
    expect(l2.result.converged).toBe(true);
    expect(l1.result.converged).toBe(true);
    expect(huber.result.converged).toBe(true);

    // Clean perimeter leg B-C should have a much smaller distance residual under L1 than L2
    const findLeg = (res: { result: { legs: Array<{ from: string; to: string; distance?: { residual: number } }> } }, from: string, to: string) =>
      res.result.legs.find((l) => l.from === from && l.to === to);

    const l2BC = Math.abs(findLeg(l2, 'B', 'C')?.distance?.residual ?? Infinity);
    const l1BC = Math.abs(findLeg(l1, 'B', 'C')?.distance?.residual ?? Infinity);
    expect(l1BC).toBeLessThan(l2BC);
    expect(l1BC).toBeLessThan(0.02);

    // Blunder diagonal A-C should be flagged as largest residual under L1
    const blunderLeg = l1.result.legs[l1.maxResidualLegIndex];
    expect(blunderLeg.from).toBe('A');
    expect(blunderLeg.to).toBe('C');
    expect(Math.abs(blunderLeg.distance.residual)).toBeGreaterThan(0.4);

    // SVG and TSV checks
    expect(l1.svg).toContain('<svg');
    expect(l1.svg).not.toMatch(/NaN|Infinity/);
    expectWellFormedXml(l1.svg);
    expect(l1.tsv.trim().split('\n').length).toBe(l1.legRows.length + 1);
    expect(l1.stationsTsv.trim().split('\n').length).toBe(l1.stationRows.length + 1);
    for (const row of l1.legRows) {
      expect(row.bearingObserved).toMatch(DMS_BEARING_REGEX);
      expect(row.bearingAdjusted).toMatch(DMS_BEARING_REGEX);
      expect(row.bearingResidual).toMatch(DMS_RESIDUAL_REGEX);
      expect(Number.isFinite(Number(row.bearingObservedTsv))).toBe(true);
    }

    // Round-trip station TSV through parseTablePaste
    const reparsed = parseTablePaste(l1.stationsTsv, {
      columns: [
        { key: 'station', type: 'string' },
        { key: 'type', type: 'string' },
        { key: 'east', type: 'number' },
        { key: 'north', type: 'number' },
      ],
    });
    expect(reparsed.errors).toHaveLength(0);
    expect(reparsed.rows.length).toBe(l1.stationRows.length);
  });

  test('returns { ok: false, errors } cleanly on disconnected station', () => {
    const fixed = 'A\t1000\t1000';
    const legs = [
      'A\tB\t90.0000\t100',
      'X\tY\t0.0000\t50',
    ].join('\n');
    const out = runNetworkDemo(fixed, legs, { dmsMode: true });
    expect(out.ok).toBe(false);
    expect(out.errors.length).toBeGreaterThan(0);
  });

  test('returns { ok: false, errors } cleanly on missing fixed points or malformed paste', () => {
    expect(runNetworkDemo('', 'A\tB\t90\t100').ok).toBe(false);
    expect(runNetworkDemo('A\t1000\t1000', '').ok).toBe(false);
    expect(runNetworkDemo('A\tnotanumber\t1000', 'A\tB\t90\t100').ok).toBe(false);
    expect(runNetworkDemo('A\t1000\t1000', 'A\tB\t\t').ok).toBe(false);
  });

  test('renders magnified 95% error ellipses and statsSummary under L2, omitted under L1/Huber or when toggled off', () => {
    const preset = NETWORK_PRESETS.find((p: { id: string }) => p.id === 'block-blunder');
    const l2On = runNetworkDemo(preset.fixedText, preset.legsText, {
      dmsMode: preset.dmsMode,
      loss: 'l2',
      showErrorEllipses: true,
    });
    expect(l2On.ok).toBe(true);
    expectWellFormedXml(l2On.svg);
    expect(l2On.svg).not.toMatch(/NaN|Infinity/);
    expect(l2On.svg).toContain('<ellipse');
    expect(l2On.svg).toContain('data-role="error-ellipse"');
    expect(l2On.svg).toContain('95% ellipses ×');
    expect(l2On.ellipseMagnify).toBeGreaterThanOrEqual(1);
    expect(l2On.statsSummary).not.toBeNull();
    expect(Number.isFinite(l2On.statsSummary.sigma0)).toBe(true);
    expect(l2On.statsSummary.chiSquareLabel).toMatch(/^(Passes|Outside) 95% χ²$/);

    const l2Off = runNetworkDemo(preset.fixedText, preset.legsText, {
      dmsMode: preset.dmsMode,
      loss: 'l2',
      showErrorEllipses: false,
    });
    expect(l2Off.ok).toBe(true);
    expect(l2Off.svg).not.toContain('<ellipse');

    const l1 = runNetworkDemo(preset.fixedText, preset.legsText, {
      dmsMode: preset.dmsMode,
      loss: 'l1',
    });
    expect(l1.ok).toBe(true);
    expect(l1.svg).not.toContain('<ellipse');
    expect(l1.statsSummary).toBeNull();

    const huber = runNetworkDemo(preset.fixedText, preset.legsText, {
      dmsMode: preset.dmsMode,
      loss: { type: 'huber', k: 1.345 },
    });
    expect(huber.ok).toBe(true);
    expect(huber.svg).not.toContain('<ellipse');
    expect(huber.statsSummary).toBeNull();
  });

  test('traverse demo renders magnified 95% error ellipses and statsSummary under L2', () => {
    const preset = TRAVERSE_PRESETS.find((p: { id: string }) => p.id === 'closed-square');
    const l2 = runTraverseDemo(preset.legsText, {
      dmsMode: preset.dmsMode,
      startPoint: preset.startPoint,
      loss: 'l2',
    });
    expect(l2.ok).toBe(true);
    expectWellFormedXml(l2.svg);
    expect(l2.svg).toContain('<ellipse');
    expect(l2.svg).toContain('95% ellipses ×');
    expect(l2.ellipseMagnify).toBeGreaterThanOrEqual(1);
    expect(l2.statsSummary).not.toBeNull();
    expect(Number.isFinite(l2.statsSummary.sigma0)).toBe(true);

    const l2Off = runTraverseDemo(preset.legsText, {
      dmsMode: preset.dmsMode,
      startPoint: preset.startPoint,
      loss: 'l2',
      showErrorEllipses: false,
    });
    expect(l2Off.ok).toBe(true);
    expect(l2Off.svg).not.toContain('<ellipse');
  });
});
