/**
 * Interactive playground controllers and DOM builders for:
 * - Right Triangle (`adjustRightTriangle`) with L2 / L1 / Huber loss toggle
 * - Fenceline / Polygon Fit (`fitPolygon`) with Excel paste, SVG plan overlay & TSV export
 * - Line & Curve Fit (`fitLinear`, `fitLinearL1`, `fitPolynomial`) with degree slider & TSV export
 * - Safe Formula Presets (`adjust()`) with static built-in JS formulas
 *
 * Pure ES2022 browser module with zero Node APIs, zero dynamic code execution,
 * and safe DOM construction only (createElement + textContent + DOMParser for SVG).
 */

import {
  adjust,
  adjustRightTriangle,
  fitLinear,
  fitLinearL1,
  fitPolygon,
  fitPolynomial,
} from 'least-squares-plus';
import {
  TAB_KEY_HINT_TEXT,
  enableTabKeyInTextarea,
  formatTsv,
  parseTablePaste,
} from './table-paste.js';
import { renderPlanPlot, renderScatterPlot, renderTrianglePlot } from './svg-plots.js';
import {
  buildCurveSnippet,
  buildFormulaSnippet,
  buildPolygonSnippet,
  buildTriangleSnippet,
  createShowCodeWidget,
} from './code-snippet.js';

// ---------------------------------------------------------------------------
// Built-in presets (shared by controllers, UI, and tests)
// ---------------------------------------------------------------------------

/**
 * Default 3-4-5-style right triangle from the README (hypotenuse locked at 5.0).
 */
export const TRIANGLE_DEFAULT = {
  a: { value: 3.0, tolerance: 0.1 },
  b: { value: 4.1, tolerance: 0.1 },
  c: { value: 5.0, tolerance: 0 },
};

/**
 * 5-post boundary fence preset.
 *
 * Posts P1-P4 were measured with a ~12° clockwise rotation and shift (+5, +3)
 * relative to the title boundary. Post P5 is knocked over by ~4 m so L1/Huber
 * clearly separate from L2.
 */
export const POLYGON_PRESET_TEXT = [
  'Label\tMeasured East\tMeasured North\tTarget East\tTarget North\tTolerance',
  'P1\t5.00\t3.00\t0.00\t0.00\t0.05',
  'P2\t24.56\t-1.16\t20.00\t0.00\t0.05',
  'P3\t44.13\t-5.32\t40.00\t0.00\t0.05',
  'P4\t47.25\t9.36\t40.00\t15.00\t0.05',
  'P5\t21.80\t16.40\t20.00\t15.00\t0.05',
].join('\n');

/**
 * Built-in (x, y) presets for the Line & Curve Fit playground tab.
 */
export const CURVE_PRESETS = {
  'outlier-line': {
    label: 'Noisy line with one outlier (y = 2x + 1)',
    defaultModel: 'linear-l1',
    defaultDegree: 2,
    text: [
      'x\ty\tTolerance',
      '1\t3.0\t0.2',
      '2\t5.0\t0.2',
      '3\t7.0\t0.2',
      '4\t9.0\t0.2',
      '5\t11.0\t0.2',
      '6\t13.0\t0.2',
      '7\t45.0\t0.2',
    ].join('\n'),
  },
  'curved-calibration': {
    label: 'Curved sensor calibration (polynomial degree 2–6)',
    defaultModel: 'polynomial',
    defaultDegree: 3,
    text: [
      'x\ty\tTolerance',
      '0\t1.2\t0.8',
      '1\t6.4\t0.8',
      '2\t5.1\t0.8',
      '3\t9.5\t0.8',
      '4\t7.6\t0.8',
      '5\t11.4\t0.8',
      '6\t9.8\t0.8',
      '7\t15.8\t0.8',
      '8\t19.2\t0.8',
    ].join('\n'),
  },
};

/**
 * Static built-in formula presets for Layer 1 `adjust(inputs, formula)`.
 * Each formula is a pre-written plain JS function; no user text is ever executed.
 */
export const FORMULA_PRESETS = {
  'right-triangle': {
    id: 'right-triangle',
    label: 'Right Triangle (a² + b² = c²)',
    description: 'Balance the two legs and hypotenuse so they form an exact 90° corner.',
    snippet: [
      'const result = adjust(',
      '  [',
      '    { value: a, tolerance: tolA },',
      '    { value: b, tolerance: tolB },',
      '    { value: c, tolerance: tolC },',
      '  ],',
      '  ([a, b]) => Math.sqrt(a * a + b * b),',
      '  { loss },',
      ');',
    ].join('\n'),
    fields: [
      { key: 'a', label: 'Side a', value: 3.0, tolerance: 0.1 },
      { key: 'b', label: 'Side b', value: 4.1, tolerance: 0.1 },
      { key: 'c', label: 'Hypotenuse c', value: 5.0, tolerance: 0 },
    ],
    formula: ([a, b]) => Math.sqrt(Math.max(1e-12, a * a + b * b)),
  },
  rectangle: {
    id: 'rectangle',
    label: 'Rectangle Area & Perimeter',
    description: 'Adjust measured width, height, perimeter, and area together in one pass.',
    snippet: [
      'const result = adjust(',
      '  [',
      '    { value: width, tolerance: tolW },',
      '    { value: height, tolerance: tolH },',
      '    { value: perimeter, tolerance: tolP },',
      '    { value: area, tolerance: tolA },',
      '  ],',
      '  ([w, h]) => [2 * (w + h), w * h],',
      '  { loss },',
      ');',
    ].join('\n'),
    fields: [
      { key: 'width', label: 'Width', value: 4.0, tolerance: 0.1 },
      { key: 'height', label: 'Height', value: 6.1, tolerance: 0.1 },
      { key: 'perimeter', label: 'Perimeter (2w + 2h)', value: 20.0, tolerance: 0.05 },
      { key: 'area', label: 'Area (w × h)', value: 24.0, tolerance: 0.2 },
    ],
    formula: ([w, h]) => [2 * (w + h), w * h],
  },
  'elevation-loop': {
    id: 'elevation-loop',
    label: 'Simple Elevation Loop (dh1 + dh2 + dh3 = 0)',
    description: 'Close a 3-leg leveling loop so the height changes sum back to 0.',
    snippet: [
      'const result = adjust(',
      '  [',
      '    { value: dh1, tolerance: tol1 },',
      '    { value: dh2, tolerance: tol2 },',
      '    { value: dh3, tolerance: tol3 },',
      '    { value: 0, tolerance: tolSum }, // target closure',
      '  ],',
      '  ([dh1, dh2, dh3]) => dh1 + dh2 + dh3,',
      '  { loss },',
      ');',
    ].join('\n'),
    fields: [
      { key: 'dh1', label: 'Height change dh1', value: 1.25, tolerance: 0.02 },
      { key: 'dh2', label: 'Height change dh2', value: 2.1, tolerance: 0.02 },
      { key: 'dh3', label: 'Height change dh3', value: -3.32, tolerance: 0.02 },
      { key: 'closure', label: 'Target sum (0 = closed)', value: 0, tolerance: 0 },
    ],
    formula: ([dh1, dh2, dh3]) => dh1 + dh2 + dh3,
  },
};

// ---------------------------------------------------------------------------
// Shared formatting & validation helpers
// ---------------------------------------------------------------------------

/** Normalize UI loss selector strings into the library's `LossFunction` option. */
function normalizeLoss(loss) {
  if (loss && typeof loss === 'object' && loss.type === 'huber') {
    return loss;
  }
  if (loss === 'l1') return 'l1';
  if (loss === 'huber') return { type: 'huber', k: 1.345 };
  return 'l2';
}

/** Human-readable label for a normalized loss setting. */
function formatLossLabel(loss) {
  if (loss === 'l1') return 'L1';
  if (loss === 'huber' || (loss && typeof loss === 'object' && loss.type === 'huber')) {
    return 'Huber';
  }
  return 'L2';
}

/** Format a number with fixed decimals, suppressing `-0.000` sign noise. */
function formatNum(value, decimals = 3) {
  if (!Number.isFinite(value)) return '—';
  const rounded = Math.abs(value) < 10 ** -(decimals + 1) ? 0 : value;
  return rounded.toFixed(decimals);
}

/** Format a residual with explicit `+` / `-` sign when non-zero. */
function formatResidual(value, decimals = 4) {
  if (!Number.isFinite(value)) return '—';
  if (Math.abs(value) < 10 ** -(decimals + 1)) {
    return (0).toFixed(decimals);
  }
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(decimals)}`;
}

/** Compute the median of a non-empty numeric array. */
function median(values) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Format a polynomial equation `[c0, c1, c2, ...]` highest-power-first for human reading. */
function formatPolynomialEquation(coefficients) {
  if (!Array.isArray(coefficients) || coefficients.length === 0) return 'y = —';
  const parts = [];
  for (let i = coefficients.length - 1; i >= 0; i -= 1) {
    const c = coefficients[i];
    if (Math.abs(c) < 1e-6 && coefficients.length > 1) continue;
    const absStr = Math.abs(c).toFixed(3);
    const term =
      i === 0 ? absStr : i === 1 ? `${absStr}x` : `${absStr}x${i === 2 ? '²' : i === 3 ? '³' : '^' + i}`;
    if (parts.length === 0) {
      parts.push(c < 0 ? `−${term}` : term);
    } else {
      parts.push(c < 0 ? `− ${term}` : `+ ${term}`);
    }
  }
  return parts.length > 0 ? `y = ${parts.join(' ')}` : 'y = 0';
}

/** Return a single generic error object matching `parseTablePaste` shape. */
function makeError(message, column = 'input') {
  return { rowNumber: 0, column, rawValue: '', message };
}

// ---------------------------------------------------------------------------
// 1. Pure controller: Fenceline / Polygon Fit
// ---------------------------------------------------------------------------

/**
 * Parse pasted paired coordinates and run `fitPolygon()` with live SVG & TSV outputs.
 *
 * Columns: `Label`, `Measured East`, `Measured North`, `Target East`, `Target North`, optional `Tolerance`.
 *
 * Example:
 * `runPolygonFitDemo(POLYGON_PRESET_TEXT, { loss: 'l1' })`
 *
 * @param {string} rawPointsText - Pasted TSV/CSV/whitespace rows
 * @param {Object} [options={}] - `{ loss?: 'l2' | 'l1' | 'huber' }`
 * @returns {{ ok: boolean, result?: Object, rows?: Array<Object>, svg?: string, tsv?: string, summary?: string, errors?: Array<Object> }}
 */
export function runPolygonFitDemo(rawPointsText, options = {}) {
  const loss = normalizeLoss(options.loss);
  const parsed = parseTablePaste(rawPointsText, {
    columns: [
      { key: 'label', label: 'Label', type: 'string' },
      { key: 'measuredEast', label: 'Measured East', type: 'number' },
      { key: 'measuredNorth', label: 'Measured North', type: 'number' },
      { key: 'targetEast', label: 'Target East', type: 'number' },
      { key: 'targetNorth', label: 'Target North', type: 'number' },
      { key: 'tolerance', label: 'Tolerance', type: 'number', required: false, defaultValue: 1, min: 0 },
    ],
  });

  if (parsed.errors.length > 0) {
    return { ok: false, errors: parsed.errors };
  }

  if (parsed.rows.length < 2) {
    return {
      ok: false,
      errors: [makeError('Enter at least 2 paired points (measured and target) to fit a fenceline or polygon.', 'points')],
    };
  }

  try {
    const measured = parsed.rows.map((row) => ({
      east: row.measuredEast,
      north: row.measuredNorth,
      tolerance: row.tolerance ?? 1,
    }));
    const target = parsed.rows.map((row) => ({
      east: row.targetEast,
      north: row.targetNorth,
    }));

    const result = fitPolygon({ measured, target }, { loss });

    // Build SVG plan view: dashed target boundary vs solid fitted boundary.
    const distances = result.residuals.map((r) => r.distance);
    const medDist = median(distances);
    const outlierThreshold = Math.max(0.5, medDist * 4);

    const plotStations = parsed.rows.map((row, idx) => ({
      id: row.label,
      east: result.fittedPoints[idx].east,
      north: result.fittedPoints[idx].north,
      fixed: false,
    }));

    const observedStations = parsed.rows.map((row) => ({
      id: row.label,
      east: row.targetEast,
      north: row.targetNorth,
    }));

    const adjustedLegs = [];
    const observedLegs = [];
    for (let i = 0; i < parsed.rows.length - 1; i += 1) {
      const a = parsed.rows[i].label;
      const b = parsed.rows[i + 1].label;
      const isBlunder =
        result.residuals[i].distance > outlierThreshold ||
        result.residuals[i + 1].distance > outlierThreshold;
      adjustedLegs.push({ from: a, to: b, blunder: isBlunder });
      observedLegs.push({ from: a, to: b, blunder: isBlunder });
    }

    const svg = renderPlanPlot(
      {
        stations: plotStations,
        observedStations,
        observedLegs,
        adjustedLegs,
        polygon: {
          observed: target,
          adjusted: result.fittedPoints,
        },
      },
      {
        title: `Fenceline fit (${formatLossLabel(loss)})`,
      },
    );

    const enrichedRows = parsed.rows.map((row, idx) => ({
      ...row,
      fittedEast: result.fittedPoints[idx].east,
      fittedNorth: result.fittedPoints[idx].north,
      residualEast: result.residuals[idx].east,
      residualNorth: result.residuals[idx].north,
      residualDistance: result.residuals[idx].distance,
      outlier: result.residuals[idx].distance > outlierThreshold,
    }));

    const tsv = formatTsv(
      [
        'Label',
        'Measured East',
        'Measured North',
        'Target East',
        'Target North',
        'Fitted East',
        'Fitted North',
        'Residual East',
        'Residual North',
        'Residual Distance',
        'Tolerance',
      ],
      enrichedRows.map((row) => [
        row.label,
        row.measuredEast,
        row.measuredNorth,
        row.targetEast,
        row.targetNorth,
        Number(row.fittedEast.toFixed(4)),
        Number(row.fittedNorth.toFixed(4)),
        Number(row.residualEast.toFixed(4)),
        Number(row.residualNorth.toFixed(4)),
        Number(row.residualDistance.toFixed(4)),
        row.tolerance ?? 1,
      ]),
    );

    const stopStatus = formatStopStatus(result.stopReason, result.iterations);
    const summaryItems = [
      { text: formatLossLabel(loss), tooltip: getLossTooltip(loss), strong: true },
      {
        text: `Shift: (${formatResidual(result.shiftEast, 3)}, ${formatResidual(result.shiftNorth, 3)})`,
        tooltip: 'How far the measured shape moved in Easting and Northing to line up with the targets.',
      },
      {
        text: `Rotation: ${formatResidual(result.rotationDeg, 3)}° clockwise`,
        tooltip: 'How much the measured shape rotated clockwise as one rigid piece.',
      },
      stopStatus,
    ];
    const summary = formatSummaryText(summaryItems);

    return { ok: true, result, rows: enrichedRows, svg, tsv, summary, summaryItems };
  } catch (err) {
    return {
      ok: false,
      errors: [makeError(err instanceof Error ? err.message : 'Unable to fit polygon points.')],
    };
  }
}

// ---------------------------------------------------------------------------
// 2. Pure controller: Line & Curve Fit
// ---------------------------------------------------------------------------

/**
 * Parse pasted `(x, y, optional Tolerance)` rows and fit a line or polynomial curve.
 *
 * Options:
 * - `model` ('linear-l2' | 'linear-l1' | 'linear-huber' | 'polynomial'): Fit model (default: `'linear-l2'`)
 * - `degree` (number): Polynomial degree when `model === 'polynomial'` (default: `2`)
 * - `loss` ('l2' | 'l1' | 'huber'): Optional override loss function
 *
 * Example:
 * `runCurveFitDemo('0,1\n1,3\n2,5', { model: 'linear-l2' })`
 *
 * @param {string} rawXYText - Pasted TSV/CSV/whitespace rows
 * @param {Object} [options={}] - Model and solver options
 * @returns {{ ok: boolean, model?: string, degree?: number, equation?: string, result?: Object, rows?: Array<Object>, svg?: string, tsv?: string, summary?: string, errors?: Array<Object> }}
 */
export function runCurveFitDemo(rawXYText, options = {}) {
  const model = options.model ?? 'linear-l2';
  const degree = Number.isInteger(options.degree) ? options.degree : 2;
  const parsed = parseTablePaste(rawXYText, {
    columns: [
      { key: 'x', label: 'x', type: 'number' },
      { key: 'y', label: 'y', type: 'number' },
      { key: 'tolerance', label: 'Tolerance', type: 'number', required: false, defaultValue: 1, min: 0 },
    ],
  });

  if (parsed.errors.length > 0) {
    return { ok: false, errors: parsed.errors };
  }

  const x = parsed.rows.map((row) => row.x);
  const y = parsed.rows.map((row) => row.y);
  const tolerances = parsed.rows.map((row) => row.tolerance ?? 1);
  const distinctXCount = new Set(x).size;

  if (model === 'polynomial') {
    if (!Number.isInteger(degree) || degree < 1 || degree > 6) {
      return {
        ok: false,
        errors: [makeError('Choose a polynomial degree between 2 and 6.', 'degree')],
      };
    }
    if (distinctXCount < degree + 1) {
      return {
        ok: false,
        errors: [
          makeError(
            `Degree ${degree} needs at least ${degree + 1} distinct x values, but only ${distinctXCount} were found. Lower the degree or add more points.`,
            'data',
          ),
        ],
      };
    }
  } else if (parsed.rows.length < 2) {
    return {
      ok: false,
      errors: [makeError('Enter at least 2 (x, y) rows to fit a straight line.', 'data')],
    };
  }

  try {
    let result;
    let equation;
    let activeLoss;

    if (model === 'linear-l1') {
      activeLoss = 'l1';
      result = fitLinearL1({ x, y }, { tolerances });
      equation = formatPolynomialEquation([result.intercept, result.slope]);
    } else if (model === 'linear-huber') {
      activeLoss = { type: 'huber', k: 1.345 };
      result = fitLinear({ x, y }, { tolerances, loss: activeLoss });
      equation = formatPolynomialEquation([result.intercept, result.slope]);
    } else if (model === 'polynomial') {
      activeLoss = normalizeLoss(options.loss);
      result = fitPolynomial({ x, y }, { degree, tolerances, loss: activeLoss });
      equation = formatPolynomialEquation(result.coefficients);
    } else {
      activeLoss = 'l2';
      result = fitLinear({ x, y }, { tolerances, loss: 'l2' });
      equation = formatPolynomialEquation([result.intercept, result.slope]);
    }

    // Build smooth curve polyline across the pasted x range.
    const minX = Math.min(...x);
    const maxX = Math.max(...x);
    const sampleCount = model === 'polynomial' ? 64 : 24;
    const curve = [];
    for (let i = 0; i <= sampleCount; i += 1) {
      const sx = minX === maxX ? minX : minX + ((maxX - minX) * i) / sampleCount;
      curve.push({ x: sx, y: result.predict(sx) });
    }

    // Flag gross residual outliers for visual highlighting.
    const absResiduals = result.residuals.map((r) => Math.abs(r));
    const medAbs = median(absResiduals);
    const outlierThreshold = Math.max(0.5, medAbs * 4);

    const plotPoints = parsed.rows.map((row, idx) => ({
      x: row.x,
      y: row.y,
      outlier: Math.abs(result.residuals[idx]) > outlierThreshold,
    }));

    const svg = renderScatterPlot(
      { points: plotPoints, curve },
      {
        title: `${model === 'polynomial' ? `Polynomial (degree ${degree})` : `Linear ${formatLossLabel(activeLoss)}`} fit`,
        xLabel: 'x',
        yLabel: 'y',
      },
    );

    const enrichedRows = parsed.rows.map((row, idx) => ({
      x: row.x,
      y: row.y,
      tolerance: row.tolerance ?? 1,
      fitted: result.fitted[idx],
      residual: result.residuals[idx],
      outlier: Math.abs(result.residuals[idx]) > outlierThreshold,
    }));

    const tsv = formatTsv(
      ['x', 'y', 'Tolerance', 'Fitted y', 'Residual'],
      enrichedRows.map((row) => [
        row.x,
        row.y,
        row.tolerance,
        Number(row.fitted.toFixed(4)),
        Number(row.residual.toFixed(4)),
      ]),
    );

    const rSq = Number.isFinite(result.rSquared) ? result.rSquared.toFixed(4) : '—';
    const stopStatus = formatStopStatus(result.stopReason, result.iterations);
    const summaryItems = [
      { text: equation, strong: true },
      {
        text: `R² = ${rSq}`,
        tooltip:
          'Goodness of fit (0 to 1). Values closer to 1 mean the fitted line or curve explains more of the spread in your y values.',
      },
      {
        text: `Weighted error: ${result.cost.toFixed(3)}`,
        tooltip:
          'Total weighted error minimized by the solver (returned as cost in the API). Lower means a tighter fit; each residual is scaled by its Tolerance before adding up.',
      },
      stopStatus,
    ];
    const summary = formatSummaryText(summaryItems);

    return { ok: true, model, degree, equation, result, rows: enrichedRows, svg, tsv, summary, summaryItems };
  } catch (err) {
    return {
      ok: false,
      errors: [makeError(err instanceof Error ? err.message : 'Unable to fit curve data.')],
    };
  }
}

// ---------------------------------------------------------------------------
// 3. Pure controller: Right Triangle (`adjustRightTriangle`)
// ---------------------------------------------------------------------------

/**
 * Validate and adjust a right-angle triangle (`a² + b² = c²`) with live SVG plot.
 *
 * Handles the all-sides-locked edge case (`tolerance: 0` on a, b, and c) cleanly
 * without crashing or producing `NaN`.
 *
 * @param {{ a: { value: number, tolerance: number }, b: { value: number, tolerance: number }, c: { value: number, tolerance: number } }} inputs
 * @param {Object} [options={}] - `{ loss?: 'l2' | 'l1' | 'huber' }`
 * @returns {{ ok: boolean, result?: Object, svg?: string, closureError?: number, summary?: string, errors?: Array<Object> }}
 */
export function runTriangleDemo(inputs, options = {}) {
  const loss = normalizeLoss(options.loss);
  const errors = [];

  const normalized = {};
  for (const key of ['a', 'b', 'c']) {
    const entry = inputs?.[key];
    const value = typeof entry === 'number' ? entry : entry?.value;
    const tolerance = typeof entry === 'number' ? 1 : (entry?.tolerance ?? 1);

    if (!Number.isFinite(value) || value <= 0) {
      errors.push(makeError(`Side ${key} must be a positive number.`, key));
      continue;
    }
    if (!Number.isFinite(tolerance) || tolerance < 0) {
      errors.push(makeError(`Side ${key} tolerance must be 0 or greater.`, key));
      continue;
    }
    normalized[key] = { value, tolerance };
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const allLocked =
    normalized.a.tolerance === 0 &&
    normalized.b.tolerance === 0 &&
    normalized.c.tolerance === 0;

  if (allLocked) {
    const values = {
      a: normalized.a.value,
      b: normalized.b.value,
      c: normalized.c.value,
    };
    const residuals = { a: 0, b: 0, c: 0 };
    const closureError = Math.abs(values.a ** 2 + values.b ** 2 - values.c ** 2);
    const result = {
      values,
      residuals,
      converged: true,
      stopReason: 'all-locked',
      iterations: 0,
      cost: 0,
    };
    const svg = renderTrianglePlot(
      { observed: values, adjusted: values },
      { title: 'Right triangle adjustment', width: 300, height: 210, frameless: true, decimals: 3 },
    );
    const summaryItems = [
      {
        text: `All 3 sides locked (${formatLossLabel(loss)})`,
        tooltip: 'Every side has Tolerance = 0, so the solver kept all measurements fixed.',
        strong: true,
      },
      { text: 'Nothing moved' },
      {
        text: `Closure error: ${closureError.toExponential(1)}`,
        tooltip: 'How close the adjusted sides are to an exact right triangle (|a² + b² − c²|). Zero means exact closure.',
      },
    ];
    const summary = formatSummaryText(summaryItems);
    return { ok: true, result, svg, closureError, summary, summaryItems };
  }

  try {
    const result = adjustRightTriangle(normalized, { loss });
    const closureError = Math.abs(
      result.values.a ** 2 + result.values.b ** 2 - result.values.c ** 2,
    );

    const svg = renderTrianglePlot(
      {
        observed: { a: normalized.a.value, b: normalized.b.value, c: normalized.c.value },
        adjusted: result.values,
      },
      { title: 'Right triangle adjustment', width: 300, height: 210, frameless: true, decimals: 3 },
    );

    const stopStatus = formatStopStatus(result.stopReason, result.iterations);
    const summaryItems = [
      { text: formatLossLabel(loss), tooltip: getLossTooltip(loss), strong: true },
      stopStatus,
      {
        text: `Weighted error: ${result.cost.toFixed(3)}`,
        tooltip:
          'Total weighted error minimized by the solver (returned as cost in the API). Lower means smaller adjustments relative to each Tolerance.',
      },
      {
        text: `Closure error: ${closureError.toExponential(1)}`,
        tooltip: 'How close the adjusted sides are to an exact right triangle (|a² + b² − c²|). Zero means exact closure.',
      },
    ];
    const summary = formatSummaryText(summaryItems);

    return { ok: true, result, svg, closureError, summary, summaryItems };
  } catch (err) {
    return {
      ok: false,
      errors: [makeError(err instanceof Error ? err.message : 'Unable to adjust right triangle.')],
    };
  }
}

// ---------------------------------------------------------------------------
// 4. Pure controller: Safe Formula Presets (`adjust()` — static functions only)
// ---------------------------------------------------------------------------

/**
 * Run one of the static built-in `FORMULA_PRESETS` through `adjust()`.
 * Never evaluates user-supplied strings.
 *
 * @param {string} presetId - One of `'right-triangle'`, `'rectangle'`, `'elevation-loop'`
 * @param {Array<number>} values - Measured input values matching preset field order
 * @param {Array<number>} tolerances - Tolerances matching preset field order (`0` locks)
 * @param {Object} [options={}] - `{ loss?: 'l2' | 'l1' | 'huber' }`
 * @returns {{ ok: boolean, preset?: Object, result?: Object, summary?: string, errors?: Array<Object> }}
 */
export function runFormulaPresetDemo(presetId, values, tolerances, options = {}) {
  const preset = Object.hasOwn(FORMULA_PRESETS, presetId) ? FORMULA_PRESETS[presetId] : null;
  if (!preset) {
    return {
      ok: false,
      errors: [makeError(`Unknown formula preset "${String(presetId)}".`, 'preset')],
    };
  }

  const expectedLen = preset.fields.length;
  if (!Array.isArray(values) || values.length !== expectedLen) {
    return {
      ok: false,
      errors: [makeError(`Expected ${expectedLen} values for "${preset.label}".`, 'values')],
    };
  }
  if (!Array.isArray(tolerances) || tolerances.length !== expectedLen) {
    return {
      ok: false,
      errors: [makeError(`Expected ${expectedLen} tolerances for "${preset.label}".`, 'tolerances')],
    };
  }

  const entries = [];
  for (let i = 0; i < expectedLen; i += 1) {
    const val = values[i];
    const tol = tolerances[i];
    const label = preset.fields[i].label;
    if (!Number.isFinite(val)) {
      return { ok: false, errors: [makeError(`${label} must be a valid number.`, preset.fields[i].key)] };
    }
    if (!Number.isFinite(tol) || tol < 0) {
      return {
        ok: false,
        errors: [makeError(`${label} tolerance must be 0 or greater.`, preset.fields[i].key)],
      };
    }
    entries.push({ value: val, tolerance: tol });
  }

  try {
    const loss = normalizeLoss(options.loss);
    const result = adjust(entries, preset.formula, { loss });
    const stopStatus = formatStopStatus(result.stopReason, result.iterations);
    const summaryItems = [
      { text: preset.label, strong: true },
      { text: formatLossLabel(loss), tooltip: getLossTooltip(loss) },
      {
        text: `Weighted error: ${result.cost.toFixed(3)}`,
        tooltip:
          'Total weighted error minimized by the solver (returned as cost in the API). Lower means smaller adjustments relative to each Tolerance.',
      },
      stopStatus,
    ];
    const summary = formatSummaryText(summaryItems);
    return { ok: true, preset, result, summary, summaryItems };
  } catch (err) {
    return {
      ok: false,
      errors: [makeError(err instanceof Error ? err.message : 'Unable to adjust formula preset.')],
    };
  }
}

// ---------------------------------------------------------------------------
// Safe DOM helpers (createElement + textContent + DOMParser)
// ---------------------------------------------------------------------------

/** Replace a container's contents with a parsed SVG DOM element safely. */
function mountSvg(container, svgString) {
  container.textContent = '';
  const parsed = new DOMParser().parseFromString(svgString, 'image/svg+xml');
  const root = parsed.documentElement;
  if (!parsed.querySelector('parsererror') && root && root.nodeName.toLowerCase() === 'svg') {
    container.appendChild(document.importNode(root, true));
  }
}

/** Create a DOM element with optional className and textContent. */
function el(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== '') node.textContent = text;
  return node;
}

/** Copy text to the clipboard with temporary button state feedback. */
async function copyTextWithFeedback(button, text) {
  if (!text) return;
  const original = button.textContent;
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = 'Copied TSV';
    button.classList.add('is-copied');
  } catch {
    button.textContent = 'Copy failed';
  }
  window.setTimeout(() => {
    button.textContent = original;
    button.classList.remove('is-copied');
  }, 1500);
}

/** Build a reusable segmented `L2` / `L1` / `Huber` loss toggle control. */
function createLossToggle(initialLoss, onChange) {
  const wrap = el('div', 'demo-loss-group');
  wrap.setAttribute('role', 'group');
  wrap.setAttribute('aria-label', 'Loss method');

  const label = el('span', 'demo-control-label', 'Loss:');
  wrap.appendChild(label);

  const buttons = [];
  const options = [
    { value: 'l2', text: 'L2' },
    { value: 'l1', text: 'L1' },
    { value: 'huber', text: 'Huber' },
  ];

  for (const opt of options) {
    const btn = el('button', 'demo-seg-btn', opt.text);
    btn.type = 'button';
    btn.dataset.loss = opt.value;
    btn.setAttribute('aria-pressed', String(opt.value === initialLoss));
    btn.addEventListener('click', () => {
      for (const other of buttons) {
        other.setAttribute('aria-pressed', String(other === btn));
      }
      onChange(opt.value);
    });
    buttons.push(btn);
    wrap.appendChild(btn);
  }

  return wrap;
}

/** Join structured status items into a plain summary string. */
function formatSummaryText(items) {
  return items.map((item) => item.text).join(' · ');
}

/** Return an everyday tooltip explaining the active loss function. */
function getLossTooltip(loss) {
  if (loss === 'l1') {
    return 'Least Absolute Error (L1): minimizes absolute weighted residuals so big outliers cannot pull the fit off course.';
  }
  if (typeof loss === 'object' && loss?.type === 'huber') {
    return `Huber loss: acts like L2 for small errors and L1 past cutoff k = ${loss.k}.`;
  }
  return 'Least Squares (L2): minimizes squared weighted residuals — ideal for normal random measurement noise.';
}

/** Convert solver `stopReason` and step count into a friendly label + hover explanation. */
function formatStopStatus(stopReason, iterations) {
  const stepWord = iterations === 1 ? 'step' : 'steps';
  switch (stopReason) {
    case 'cost-tolerance':
      return {
        text: `Converged (settled in ${iterations} ${stepWord})`,
        tooltip: `Stopped because the weighted error stopped getting smaller (cost-tolerance) after ${iterations} solver ${stepWord}.`,
      };
    case 'step-tolerance':
      return {
        text: `Converged (settled in ${iterations} ${stepWord})`,
        tooltip: `Stopped because the fitted values stopped moving (step-tolerance) after ${iterations} solver ${stepWord}.`,
      };
    case 'gradient-tolerance':
      return {
        text: `Converged (settled in ${iterations} ${stepWord})`,
        tooltip: `Stopped because the slope of the error reached zero (gradient-tolerance) after ${iterations} solver ${stepWord}.`,
      };
    case 'max-iterations':
      return {
        text: `Stopped at limit (${iterations} ${stepWord})`,
        tooltip: `Reached the maximum number of solver steps (max-iterations) before fully settling. Check your inputs or tolerances.`,
      };
    default:
      return {
        text: `Stopped (${stopReason}, ${iterations} ${stepWord})`,
        tooltip: `Solver stopped with status "${stopReason}" after ${iterations} ${stepWord}.`,
      };
  }
}

/** Render a status bar (plain string, structured tooltip items, or error list) safely with DOM nodes. */
function setStatus(statusEl, isError, messageOrItems) {
  statusEl.textContent = '';
  statusEl.classList.toggle('is-error', isError);

  if (typeof messageOrItems === 'string') {
    statusEl.textContent = messageOrItems;
    return;
  }

  const list = Array.isArray(messageOrItems) ? messageOrItems : [];
  if (!isError && list.length > 0 && typeof list[0]?.text === 'string') {
    list.forEach((item, index) => {
      if (index > 0) {
        const sep = el('span', 'tri-status-sep', '·');
        sep.setAttribute('aria-hidden', 'true');
        statusEl.appendChild(sep);
      }
      const classes = ['tri-status-item'];
      if (item.strong) classes.push('is-strong');
      if (item.tooltip) {
        classes.push('demo-tooltip');
        if (index === list.length - 1) classes.push('demo-tooltip--end');
      }
      const span = el('span', classes.join(' '), item.text);
      if (item.tooltip) {
        span.dataset.tooltip = item.tooltip;
        span.tabIndex = 0;
        span.setAttribute('aria-label', `${item.text}. ${item.tooltip}`);
      }
      statusEl.appendChild(span);
    });
    return;
  }

  if (list.length === 1) {
    statusEl.textContent = list[0].message ?? String(list[0]);
    return;
  }
  const ul = el('ul', 'demo-error-list');
  for (const err of list) {
    ul.appendChild(el('li', '', err.message ?? String(err)));
  }
  statusEl.appendChild(ul);
}

/** Populate a `<tbody>` element from headerless cell arrays. */
function renderTableRows(tbody, rows) {
  tbody.textContent = '';
  for (const row of rows) {
    const tr = document.createElement('tr');
    if (row.highlight) tr.classList.add('is-outlier-row');
    for (const cell of row.cells) {
      const td = el('td', cell.className ?? '', cell.text);
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
}

/** Parse a numeric input strictly so blank fields show a clear hint instead of coercing to 0. */
function readStrictInputNumber(inputEl) {
  const raw = inputEl.value.trim();
  if (raw === '') return NaN;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : NaN;
}

// ---------------------------------------------------------------------------
// DOM mounters for each tab
// ---------------------------------------------------------------------------

/** Upgrade Tab 1 (Right Triangle) with L2/L1/Huber toggle and dynamic `renderTrianglePlot` SVG. */
function mountTriangleUpgrade() {
  const statusEl = document.getElementById('tri-status');
  const figureEl = document.getElementById('tri-figure');
  const lossHost = document.getElementById('tri-loss-host');
  if (!statusEl) return;

  let activeLoss = 'l2';

  const triInputs = {
    aVal: document.getElementById('tri-a-val'),
    aTol: document.getElementById('tri-a-tol'),
    bVal: document.getElementById('tri-b-val'),
    bTol: document.getElementById('tri-b-tol'),
    cVal: document.getElementById('tri-c-val'),
    cTol: document.getElementById('tri-c-tol'),
  };

  const triOutputs = {
    aAdj: document.getElementById('tri-a-adj'),
    aRes: document.getElementById('tri-a-res'),
    bAdj: document.getElementById('tri-b-adj'),
    bRes: document.getElementById('tri-b-res'),
    cAdj: document.getElementById('tri-c-adj'),
    cRes: document.getElementById('tri-c-res'),
  };

  function updateSideRow(adjEl, resEl, adjusted, residual, tolerance) {
    if (adjEl) {
      adjEl.textContent = formatNum(adjusted, 3);
      adjEl.classList.toggle('tri-locked', tolerance === 0);
    }
    if (resEl) {
      resEl.textContent = formatResidual(residual, 4);
      resEl.classList.toggle('nonzero', Math.abs(residual) >= 1e-5);
    }
  }

  function clearOutputs() {
    for (const node of [triOutputs.aAdj, triOutputs.bAdj, triOutputs.cAdj]) {
      if (node) {
        node.textContent = '—';
        node.classList.remove('tri-locked');
      }
    }
    for (const node of [triOutputs.aRes, triOutputs.bRes, triOutputs.cRes]) {
      if (node) {
        node.textContent = '—';
        node.classList.remove('nonzero');
      }
    }
  }

  const triPanel = document.getElementById('calc-panel-triangle');
  let latestTriInputs = TRIANGLE_DEFAULT;
  const showCode = createShowCodeWidget(() =>
    buildTriangleSnippet(latestTriInputs, { loss: activeLoss }),
  );
  if (triPanel) {
    triPanel.appendChild(showCode.element);
  }

  function render() {
    const aVal = readStrictInputNumber(triInputs.aVal);
    const aTol = readStrictInputNumber(triInputs.aTol);
    const bVal = readStrictInputNumber(triInputs.bVal);
    const bTol = readStrictInputNumber(triInputs.bTol);
    const cVal = readStrictInputNumber(triInputs.cVal);
    const cTol = readStrictInputNumber(triInputs.cTol);

    latestTriInputs = {
      a: { value: aVal, tolerance: aTol },
      b: { value: bVal, tolerance: bTol },
      c: { value: cVal, tolerance: cTol },
    };

    const outcome = runTriangleDemo(latestTriInputs, { loss: activeLoss });
    showCode.refresh();

    if (!outcome.ok) {
      setStatus(statusEl, true, outcome.errors);
      clearOutputs();
      return;
    }

    updateSideRow(triOutputs.aAdj, triOutputs.aRes, outcome.result.values.a, outcome.result.residuals.a, aTol);
    updateSideRow(triOutputs.bAdj, triOutputs.bRes, outcome.result.values.b, outcome.result.residuals.b, bTol);
    updateSideRow(triOutputs.cAdj, triOutputs.cRes, outcome.result.values.c, outcome.result.residuals.c, cTol);

    if (figureEl && outcome.svg) {
      mountSvg(figureEl, outcome.svg);
    }

    setStatus(statusEl, false, outcome.summaryItems ?? outcome.summary);
  }

  if (lossHost) {
    lossHost.textContent = '';
    lossHost.appendChild(
      createLossToggle(activeLoss, (nextLoss) => {
        activeLoss = nextLoss;
        render();
      }),
    );
  }

  for (const input of Object.values(triInputs)) {
    input?.addEventListener('input', render);
  }

  const resetBtn = document.getElementById('tri-reset');
  resetBtn?.addEventListener('click', () => {
    if (triInputs.aVal) triInputs.aVal.value = String(TRIANGLE_DEFAULT.a.value);
    if (triInputs.aTol) triInputs.aTol.value = String(TRIANGLE_DEFAULT.a.tolerance);
    if (triInputs.bVal) triInputs.bVal.value = String(TRIANGLE_DEFAULT.b.value);
    if (triInputs.bTol) triInputs.bTol.value = String(TRIANGLE_DEFAULT.b.tolerance);
    if (triInputs.cVal) triInputs.cVal.value = String(TRIANGLE_DEFAULT.c.value);
    if (triInputs.cTol) triInputs.cTol.value = String(TRIANGLE_DEFAULT.c.tolerance);
    render();
  });

  render();
}

/** Build and wire the Fenceline / Polygon Fit tab panel. */
function mountPolygonPanel(panel) {
  panel.textContent = '';
  let activeLoss = 'l1';
  let lastTsv = '';

  const header = el('div', 'playground-panel-header');
  const titleWrap = document.createElement('div');
  titleWrap.appendChild(el('h3', '', 'Fenceline / polygon best-fit'));
  titleWrap.appendChild(
    el(
      'p',
      '',
      'Paste measured and title/target coordinates from Excel or CSV. Switch between L2, L1, and Huber to see how a single knocked-over fence post pulls L2 off course.',
    ),
  );
  const copyBtn = el('button', 'copy-btn', 'Copy results for Excel (TSV)');
  copyBtn.type = 'button';
  copyBtn.addEventListener('click', () => copyTextWithFeedback(copyBtn, lastTsv));
  header.append(titleWrap, copyBtn);

  const presetBar = el('div', 'demo-presets');
  presetBar.appendChild(el('span', 'demo-presets-label', 'Example:'));
  const resetBtn = el('button', 'reset-btn', 'Reset 5-post fenceline');
  resetBtn.type = 'button';
  presetBar.appendChild(resetBtn);

  const controls = el('div', 'demo-toolbar');
  const lossToggle = createLossToggle(activeLoss, (nextLoss) => {
    activeLoss = nextLoss;
    render();
  });
  controls.append(lossToggle);

  const grid = el('div', 'demo-split-layout');
  const inputCol = el('div', 'demo-col');
  const textareaLabel = el('label', 'demo-field-label', 'Paired points (Label, Measured E, Measured N, Target E, Target N, optional Tolerance)');
  textareaLabel.htmlFor = 'poly-paste-input';
  const textarea = document.createElement('textarea');
  textarea.id = 'poly-paste-input';
  textarea.className = 'demo-textarea';
  textarea.rows = 8;
  textarea.spellcheck = false;
  textarea.value = POLYGON_PRESET_TEXT;
  const tabHint = el('p', 'demo-hint demo-tab-hint', TAB_KEY_HINT_TEXT);
  tabHint.id = 'poly-tab-hint';
  textarea.setAttribute('aria-describedby', tabHint.id);
  enableTabKeyInTextarea(textarea);
  inputCol.append(textareaLabel, textarea, tabHint);

  const plotWrap = el('div', 'demo-plot-box');
  grid.append(inputCol, plotWrap);

  const statusEl = el('div', 'tri-status');
  statusEl.setAttribute('aria-live', 'polite');

  const tableWrap = el('div', 'demo-table-wrap');
  const table = el('table', 'tri-table');
  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  for (const h of [
    { text: 'Label' },
    { text: 'Fitted E', cls: 'num' },
    { text: 'Fitted N', cls: 'num' },
    { text: 'Res E', cls: 'num' },
    { text: 'Res N', cls: 'num' },
    { text: 'Distance', cls: 'num' },
  ]) {
    headRow.appendChild(el('th', h.cls ?? '', h.text));
  }
  thead.appendChild(headRow);
  const tbody = document.createElement('tbody');
  table.append(thead, tbody);
  tableWrap.appendChild(table);

  const rigidFitHint = el(
    'p',
    'demo-hint',
    'Rigid fit shifts and rotates the shape as one solid piece without stretching edge lengths or changing corner angles.',
  );

  let latestRows = [];
  const showCode = createShowCodeWidget(() =>
    buildPolygonSnippet(latestRows, { loss: activeLoss }),
  );
  panel.append(header, presetBar, controls, rigidFitHint, grid, statusEl, tableWrap, showCode.element);

  function render() {
    const outcome = runPolygonFitDemo(textarea.value, { loss: activeLoss });
    if (!outcome.ok) {
      lastTsv = '';
      setStatus(statusEl, true, outcome.errors);
      tbody.textContent = '';
      return;
    }

    latestRows = outcome.rows;
    showCode.refresh();
    lastTsv = outcome.tsv;
    mountSvg(plotWrap, outcome.svg);
    setStatus(statusEl, false, outcome.summaryItems ?? outcome.summary);

    renderTableRows(
      tbody,
      outcome.rows.map((row) => ({
        highlight: row.outlier,
        cells: [
          { className: 'tri-side-label', text: row.outlier ? `${row.label} (outlier)` : row.label },
          { className: 'num', text: formatNum(row.fittedEast, 3) },
          { className: 'num', text: formatNum(row.fittedNorth, 3) },
          { className: 'num tri-residual nonzero', text: formatResidual(row.residualEast, 3) },
          { className: 'num tri-residual nonzero', text: formatResidual(row.residualNorth, 3) },
          { className: 'num', text: formatNum(row.residualDistance, 3) },
        ],
      })),
    );
  }

  textarea.addEventListener('input', render);
  resetBtn.addEventListener('click', () => {
    textarea.value = POLYGON_PRESET_TEXT;
    render();
  });

  render();
}

/** Build and wire the Line & Curve Fit tab panel. */
function mountCurvesPanel(panel) {
  panel.textContent = '';
  let lastTsv = '';

  const header = el('div', 'playground-panel-header');
  const titleWrap = document.createElement('div');
  titleWrap.appendChild(el('h3', '', 'Line & curve fit'));
  titleWrap.appendChild(
    el(
      'p',
      '',
      'Paste two or three columns (x, y, optional Tolerance) from Excel or CSV. Compare Linear L2, L1, and Huber on an outlier, or fit a degree 2–6 polynomial curve.',
    ),
  );
  const copyBtn = el('button', 'copy-btn', 'Copy results for Excel (TSV)');
  copyBtn.type = 'button';
  copyBtn.addEventListener('click', () => copyTextWithFeedback(copyBtn, lastTsv));
  header.append(titleWrap, copyBtn);

  const presetBar = el('div', 'demo-presets');
  presetBar.appendChild(el('span', 'demo-presets-label', 'Examples:'));
  const outlierBtn = el('button', 'reset-btn demo-preset-btn', 'Outlier line example');
  outlierBtn.type = 'button';
  outlierBtn.setAttribute('aria-pressed', 'true');
  const curvedBtn = el('button', 'reset-btn demo-preset-btn', 'Curved calibration example');
  curvedBtn.type = 'button';
  curvedBtn.setAttribute('aria-pressed', 'false');
  presetBar.append(outlierBtn, curvedBtn);

  const controls = el('div', 'demo-toolbar');
  const modelWrap = el('div', 'demo-inline-field');
  const modelLabel = el('label', 'demo-control-label', 'Model:');
  modelLabel.htmlFor = 'curve-model-select';
  const modelSelect = document.createElement('select');
  modelSelect.id = 'curve-model-select';
  modelSelect.className = 'demo-select';
  for (const opt of [
    { value: 'linear-l2', text: 'Linear L2 (Least Squares)' },
    { value: 'linear-l1', text: 'Linear L1 (Least Absolute Error)' },
    { value: 'linear-huber', text: 'Linear Huber' },
    { value: 'polynomial', text: 'Polynomial curve' },
  ]) {
    const o = el('option', '', opt.text);
    o.value = opt.value;
    modelSelect.appendChild(o);
  }
  modelSelect.value = 'linear-l1';
  modelWrap.append(modelLabel, modelSelect);

  const degreeWrap = el('div', 'demo-inline-field');
  const degreeLabel = el('label', 'demo-control-label', 'Degree:');
  degreeLabel.htmlFor = 'curve-degree-slider';
  const degreeSlider = document.createElement('input');
  degreeSlider.id = 'curve-degree-slider';
  degreeSlider.type = 'range';
  degreeSlider.min = '2';
  degreeSlider.max = '6';
  degreeSlider.step = '1';
  degreeSlider.value = '2';
  const degreeValue = el('span', 'demo-mono-badge', '2');
  degreeWrap.append(degreeLabel, degreeSlider, degreeValue);

  const polyLossWrap = el('div', 'demo-inline-field');
  const polyLossLabel = el('label', 'demo-control-label', 'Loss:');
  polyLossLabel.htmlFor = 'curve-loss-select';
  const polyLossSelect = document.createElement('select');
  polyLossSelect.id = 'curve-loss-select';
  polyLossSelect.className = 'demo-select';
  for (const opt of [
    { value: 'l2', text: 'L2' },
    { value: 'l1', text: 'L1' },
    { value: 'huber', text: 'Huber' },
  ]) {
    const o = el('option', '', opt.text);
    o.value = opt.value;
    polyLossSelect.appendChild(o);
  }
  polyLossSelect.value = 'l2';
  polyLossWrap.append(polyLossLabel, polyLossSelect);

  controls.append(modelWrap, degreeWrap, polyLossWrap);

  const degreeHint = el(
    'p',
    'demo-hint demo-degree-hint',
    'Degree is the highest power of x (2 = U-shape, 3 = S-curve, up to 6), needs at least degree + 1 distinct x points, and higher degrees can wiggle and overfit noisy data.',
  );

  const grid = el('div', 'demo-split-layout');
  const inputCol = el('div', 'demo-col');
  const textareaLabel = el('label', 'demo-field-label', 'Data rows (x, y, optional Tolerance)');
  textareaLabel.htmlFor = 'curve-paste-input';
  const textarea = document.createElement('textarea');
  textarea.id = 'curve-paste-input';
  textarea.className = 'demo-textarea';
  textarea.rows = 8;
  textarea.spellcheck = false;
  textarea.value = CURVE_PRESETS['outlier-line'].text;
  const tabHint = el('p', 'demo-hint demo-tab-hint', TAB_KEY_HINT_TEXT);
  tabHint.id = 'curve-tab-hint';
  textarea.setAttribute('aria-describedby', tabHint.id);
  enableTabKeyInTextarea(textarea);
  inputCol.append(textareaLabel, textarea, tabHint);

  const plotWrap = el('div', 'demo-plot-box');
  grid.append(inputCol, plotWrap);

  const statusEl = el('div', 'tri-status');
  statusEl.setAttribute('aria-live', 'polite');

  const equationHint = el(
    'p',
    'demo-hint',
    'Equations display highest-power-first (ax³ + bx² + cx + d), while the JS coefficients array returned by fitPolynomial() is ascending ([c0, c1, c2, ...]).',
  );

  const tableWrap = el('div', 'demo-table-wrap');
  const table = el('table', 'tri-table');
  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  for (const h of [
    { text: 'x', cls: 'num' },
    { text: 'Observed y', cls: 'num' },
    { text: 'Fitted y', cls: 'num' },
    { text: 'Residual', cls: 'num' },
  ]) {
    headRow.appendChild(el('th', h.cls, h.text));
  }
  thead.appendChild(headRow);
  const tbody = document.createElement('tbody');
  table.append(thead, tbody);
  tableWrap.appendChild(table);

  let latestCurveRows = [];
  let latestModel = 'linear-l1';
  let latestDegree = 2;
  let latestPolyLoss = 'l2';
  const showCode = createShowCodeWidget(() =>
    buildCurveSnippet(latestCurveRows, {
      model: latestModel,
      degree: latestDegree,
      loss: latestModel === 'polynomial' ? latestPolyLoss : undefined,
    }),
  );

  panel.append(header, presetBar, controls, degreeHint, grid, statusEl, equationHint, tableWrap, showCode.element);

  function render() {
    const model = modelSelect.value;
    const degree = Number(degreeSlider.value);
    const polyLoss = polyLossSelect.value;
    const isPoly = model === 'polynomial';
    latestModel = model;
    latestDegree = degree;
    latestPolyLoss = polyLoss;
    degreeWrap.hidden = !isPoly;
    polyLossWrap.hidden = !isPoly;
    degreeHint.hidden = !isPoly;
    degreeValue.textContent = String(degree);

    const outcome = runCurveFitDemo(
      textarea.value,
      isPoly ? { model, degree, loss: polyLoss } : { model, degree },
    );
    if (!outcome.ok) {
      lastTsv = '';
      setStatus(statusEl, true, outcome.errors);
      tbody.textContent = '';
      showCode.refresh();
      return;
    }

    latestCurveRows = outcome.rows;
    showCode.refresh();
    lastTsv = outcome.tsv;
    mountSvg(plotWrap, outcome.svg);
    setStatus(statusEl, false, outcome.summaryItems ?? outcome.summary);

    renderTableRows(
      tbody,
      outcome.rows.map((row) => ({
        highlight: row.outlier,
        cells: [
          { className: 'num', text: formatNum(row.x, 3) },
          { className: 'num', text: formatNum(row.y, 3) },
          { className: 'num', text: formatNum(row.fitted, 3) },
          {
            className: 'num tri-residual nonzero',
            text: row.outlier
              ? `${formatResidual(row.residual, 4)} (outlier)`
              : formatResidual(row.residual, 4),
          },
        ],
      })),
    );
  }

  modelSelect.addEventListener('change', render);
  degreeSlider.addEventListener('input', render);
  polyLossSelect.addEventListener('change', render);
  textarea.addEventListener('input', render);

  outlierBtn.addEventListener('click', () => {
    outlierBtn.setAttribute('aria-pressed', 'true');
    curvedBtn.setAttribute('aria-pressed', 'false');
    textarea.value = CURVE_PRESETS['outlier-line'].text;
    modelSelect.value = CURVE_PRESETS['outlier-line'].defaultModel;
    degreeSlider.value = String(CURVE_PRESETS['outlier-line'].defaultDegree);
    render();
  });

  curvedBtn.addEventListener('click', () => {
    outlierBtn.setAttribute('aria-pressed', 'false');
    curvedBtn.setAttribute('aria-pressed', 'true');
    textarea.value = CURVE_PRESETS['curved-calibration'].text;
    modelSelect.value = CURVE_PRESETS['curved-calibration'].defaultModel;
    degreeSlider.value = String(CURVE_PRESETS['curved-calibration'].defaultDegree);
    render();
  });

  render();
}

/** Build and wire the Safe Formula Presets tab panel (static JS functions only). */
function mountFormulaPresetsPanel(panel) {
  panel.textContent = '';
  let activePresetId = 'right-triangle';
  let activeLoss = 'l2';

  const header = el('div', 'playground-panel-header');
  const titleWrap = document.createElement('div');
  titleWrap.appendChild(el('h3', '', 'Formula examples (adjust())'));
  titleWrap.appendChild(
    el(
      'p',
      '',
      'Pick a built-in formula to see how adjust(inputs, formula) balances your measurements. No arbitrary code is ever executed in the browser.',
    ),
  );
  header.appendChild(titleWrap);

  const presetBar = el('div', 'demo-presets');
  presetBar.appendChild(el('span', 'demo-presets-label', 'Examples:'));
  const presetButtons = [];
  for (const preset of Object.values(FORMULA_PRESETS)) {
    const btn = el('button', 'reset-btn demo-preset-btn', preset.label);
    btn.type = 'button';
    btn.dataset.presetId = preset.id;
    btn.setAttribute('aria-pressed', String(preset.id === activePresetId));
    btn.addEventListener('click', () => {
      activePresetId = preset.id;
      for (const other of presetButtons) {
        other.setAttribute('aria-pressed', String(other === btn));
      }
      buildPresetRows();
      solve();
    });
    presetButtons.push(btn);
    presetBar.appendChild(btn);
  }

  const controls = el('div', 'demo-toolbar');
  const lossToggle = createLossToggle(activeLoss, (nextLoss) => {
    activeLoss = nextLoss;
    solve();
  });
  controls.append(lossToggle);

  const tableWrap = el('div', 'demo-table-wrap');
  const table = el('table', 'tri-table');
  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  for (const h of [
    { text: 'Measurement' },
    { text: 'Value' },
    { text: 'Tolerance' },
    { text: 'Adjusted', cls: 'num' },
    { text: 'Residual', cls: 'num' },
  ]) {
    headRow.appendChild(el('th', h.cls ?? '', h.text));
  }
  thead.appendChild(headRow);
  const tbody = document.createElement('tbody');
  table.append(thead, tbody);
  tableWrap.appendChild(table);

  const snippetDesc = el('p', 'demo-snippet-desc', '');
  const statusEl = el('div', 'tri-status');
  statusEl.setAttribute('aria-live', 'polite');

  let fieldRefs = [];
  const showCode = createShowCodeWidget(() => {
    const values = fieldRefs.map((ref) => readStrictInputNumber(ref.valInput));
    const tolerances = fieldRefs.map((ref) => readStrictInputNumber(ref.tolInput));
    return buildFormulaSnippet(activePresetId, values, tolerances, { loss: activeLoss });
  });

  panel.append(header, presetBar, controls, snippetDesc, tableWrap, statusEl, showCode.element);

  function buildPresetRows() {
    const preset = FORMULA_PRESETS[activePresetId];
    snippetDesc.textContent = preset.description;
    tbody.textContent = '';
    fieldRefs = [];

    for (const field of preset.fields) {
      const tr = document.createElement('tr');
      const nameTd = el('td', 'tri-side-label', field.label);

      const valTd = document.createElement('td');
      const valInput = document.createElement('input');
      valInput.type = 'number';
      valInput.step = '0.05';
      valInput.value = String(field.value);
      valInput.setAttribute('aria-label', `${field.label} value`);
      valTd.appendChild(valInput);

      const tolTd = document.createElement('td');
      const tolInput = document.createElement('input');
      tolInput.type = 'number';
      tolInput.step = '0.01';
      tolInput.min = '0';
      tolInput.value = String(field.tolerance);
      tolInput.setAttribute('aria-label', `${field.label} tolerance`);
      tolTd.appendChild(tolInput);

      const adjTd = el('td', 'num', '—');
      const resTd = el('td', 'num tri-residual', '—');

      valInput.addEventListener('input', solve);
      tolInput.addEventListener('input', solve);

      tr.append(nameTd, valTd, tolTd, adjTd, resTd);
      tbody.appendChild(tr);

      fieldRefs.push({ valInput, tolInput, adjTd, resTd });
    }
  }

  function solve() {
    const values = fieldRefs.map((ref) => readStrictInputNumber(ref.valInput));
    const tolerances = fieldRefs.map((ref) => readStrictInputNumber(ref.tolInput));
    showCode.refresh();

    const outcome = runFormulaPresetDemo(activePresetId, values, tolerances, { loss: activeLoss });
    if (!outcome.ok) {
      setStatus(statusEl, true, outcome.errors);
      for (const ref of fieldRefs) {
        ref.adjTd.textContent = '—';
        ref.resTd.textContent = '—';
        ref.adjTd.classList.remove('tri-locked');
        ref.resTd.classList.remove('nonzero');
      }
      return;
    }

    for (let i = 0; i < fieldRefs.length; i += 1) {
      const ref = fieldRefs[i];
      const adj = outcome.result.adjusted[i];
      const res = outcome.result.residuals[i];
      ref.adjTd.textContent = formatNum(adj, 3);
      ref.adjTd.classList.toggle('tri-locked', tolerances[i] === 0);
      ref.resTd.textContent = formatResidual(res, 4);
      ref.resTd.classList.toggle('nonzero', Math.abs(res) >= 1e-5);
    }

    setStatus(statusEl, false, outcome.summaryItems ?? outcome.summary);
  }

  buildPresetRows();
  solve();
}

/**
 * Mount/upgrade the Right Triangle, Fenceline Fit, Line & Curve Fit, and
 * Safe Formula Presets playground tabs inside `#playground`.
 *
 * @param {HTMLElement} [panelsContainer] - Optional root container holding the tabpanel elements
 */
export function mountShapesCurvesTabs(panelsContainer = document) {
  mountTriangleUpgrade();

  const polygonPanel = panelsContainer.querySelector('#calc-panel-polygon');
  if (polygonPanel) mountPolygonPanel(polygonPanel);

  const curvesPanel = panelsContainer.querySelector('#calc-panel-curves');
  if (curvesPanel) mountCurvesPanel(curvesPanel);

  const formulasPanel = panelsContainer.querySelector('#calc-panel-formulas');
  if (formulasPanel) mountFormulaPresetsPanel(formulasPanel);
}
