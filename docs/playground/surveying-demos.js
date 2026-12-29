/**
 * Pure controllers and browser UI mounts for the interactive Traverse and
 * Multi-Loop Network calculators on the showcase site.
 *
 * Pure ES2022 browser module with zero external dependencies, zero Node APIs,
 * no dynamic code evaluation, and safe DOM creation.
 */

import { adjustNetwork, adjustTraverse, toDms } from 'least-squares-plus';
import { renderPlanPlot } from './svg-plots.js';
import {
  TAB_KEY_HINT_TEXT,
  enableTabKeyInTextarea,
  formatTsv,
  parseTablePaste,
} from './table-paste.js';
import {
  buildNetworkSnippet,
  buildTraverseSnippet,
  createShowCodeWidget,
} from './code-snippet.js';

const DEG_TO_RAD = Math.PI / 180;
const DEFAULT_BEARING_TOLERANCE = 0.01;
const DEFAULT_DISTANCE_TOLERANCE = 0.01;
const DEFAULT_MAX_ITERATIONS = 250;
const DEFAULT_HUBER_K = 1.345;

/** Shared inline explanation for D.MMSS bearing notation in Traverse and Network panels. */
export const D_MMSS_HINT_TEXT =
  'D.MMSS packs degrees, minutes, and seconds into one number (for example, 45.3015 = 45° 30′ 15″) — converted with dms() on the way in and toDms() on the way out.';

// ---------------------------------------------------------------------------
// Built-in Sample Presets
// ---------------------------------------------------------------------------

/** Sample presets for the Traverse calculator. */
export const TRAVERSE_PRESETS = [
  {
    id: 'closed-square',
    label: 'Closed 4-leg square',
    description: 'Symmetric closure around a 100 m square with small field noise.',
    dmsMode: true,
    startPoint: { east: 1000, north: 2000 },
    endPoint: null,
    legsText: [
      'Bearing\tDistance\tBearingTol\tDistanceTol',
      '0.0030\t100.04\t0.01\t0.01',
      '89.5915\t100.03\t0.01\t0.01',
      '180.0045\t99.97\t0.01\t0.01',
      '269.5850\t99.92\t0.01\t0.01',
    ].join('\n'),
  },
  {
    id: 'open-two-fixed',
    label: 'Open between 2 Fixed Points',
    description: 'Three-leg traverse running from A (1000, 2000) to B (1200, 2100).',
    dmsMode: true,
    startPoint: { east: 1000, north: 2000 },
    endPoint: { east: 1200, north: 2100 },
    legsText: [
      'Bearing\tDistance\tBearingTol\tDistanceTol',
      '89.5830\t100.06\t0.01\t0.01',
      '0.0120\t100.05\t0.01\t0.01',
      '90.0040\t99.94\t0.01\t0.01',
    ].join('\n'),
  },
];

/** Sample presets for the Multi-Loop Network calculator. */
export const NETWORK_PRESETS = [
  {
    id: 'block-blunder',
    label: '4-sided block + 2 cross-ties (0.50 m blunder)',
    description:
      'Flip L2 → L1 or Huber to watch robust loss isolate the +0.50 m blunder on diagonal A–C instead of smearing it across good legs.',
    dmsMode: true,
    fixedText: [
      'Station\tEast\tNorth',
      'A\t1000\t1000',
      'B\t1100\t1000',
    ].join('\n'),
    legsText: [
      'From\tTo\tBearing\tDistance\tBearingTol\tDistanceTol',
      'A\tB\t90.0000\t100.00\t0.01\t0.01',
      'B\tC\t0.0000\t100.01\t0.01\t0.01',
      'C\tD\t270.0000\t99.99\t0.01\t0.01',
      'D\tA\t180.0000\t100.01\t0.01\t0.01',
      'A\tC\t45.0000\t141.921\t0.01\t0.01',
      'B\tD\t315.0000\t141.421\t0.01\t0.01',
    ].join('\n'),
  },
];

// ---------------------------------------------------------------------------
// Angle, number & formatting helpers
// ---------------------------------------------------------------------------

/** Wrap any angle into `[0, 360)`. */
function normalizeBearing(degrees) {
  const wrapped = ((degrees % 360) + 360) % 360;
  return wrapped === 360 ? 0 : wrapped;
}

/** Wrap a bearing difference into `[-180, 180)` so 0°/360° crossings never show ±360°. */
function wrapBearingDiff(differenceDegrees) {
  return (((differenceDegrees % 360) + 540) % 360) - 180;
}

/** Format a bearing value for numeric TSV export in either D.MMSS or decimal degrees. */
function formatBearing(decimalDegrees, dmsMode) {
  const normalized = normalizeBearing(decimalDegrees);
  if (dmsMode) {
    const packed = toDms(normalized, 2);
    // Avoid showing 360.0000 after rounding near 359.5999...
    const safePacked = packed >= 360 ? 0 : packed;
    return safePacked.toFixed(4);
  }
  return normalized.toFixed(5);
}

/** Format a signed bearing residual for numeric TSV export, always wrapped into `[-180, 180)`. */
function formatBearingResidual(residualDegrees, dmsMode) {
  const wrapped = wrapBearingDiff(residualDegrees);
  if (Math.abs(wrapped) < 1e-7) {
    return dmsMode ? '0.0000' : '0.00000';
  }
  if (dmsMode) {
    const packed = toDms(wrapped, 2);
    return `${packed > 0 ? '+' : ''}${packed.toFixed(4)}`;
  }
  return `${wrapped > 0 ? '+' : ''}${wrapped.toFixed(5)}`;
}

/** Format seconds cleanly as 2-digit whole seconds or 1-decimal seconds (trimming trailing `.0`). */
function formatDmsSeconds(seconds) {
  const rounded = Math.round(seconds * 10) / 10;
  const whole = Math.floor(rounded);
  const frac = Math.round((rounded - whole) * 10);
  const wholeStr = String(whole).padStart(2, '0');
  return frac === 0 ? wholeStr : `${wholeStr}.${frac}`;
}

/** Format a bearing for table display as `D° MM’ SS”` (DMS mode) or decimal degrees. */
function formatBearingDisplay(decimalDegrees, dmsMode) {
  const normalized = normalizeBearing(decimalDegrees);
  if (!dmsMode) {
    return normalized.toFixed(5);
  }
  // Round total seconds to 0.1" so carries ripple cleanly into minutes/degrees.
  let totalTenths = Math.round(normalized * 36000);
  if (totalTenths >= 360 * 36000) {
    totalTenths = 0;
  }
  const totalSec = totalTenths / 10;
  const deg = Math.floor(totalSec / 3600);
  const rem = totalSec - deg * 3600;
  const min = Math.floor(rem / 60);
  const sec = rem - min * 60;
  return `${deg}° ${String(min).padStart(2, '0')}’ ${formatDmsSeconds(sec)}”`;
}

/** Format a signed bearing residual for table display as `±D° MM’ SS”` (DMS) or decimal degrees. */
function formatBearingResidualDisplay(residualDegrees, dmsMode) {
  const wrapped = wrapBearingDiff(residualDegrees);
  if (!dmsMode) {
    if (Math.abs(wrapped) < 1e-7) return '0.00000';
    return `${wrapped > 0 ? '+' : ''}${wrapped.toFixed(5)}`;
  }
  const absDeg = Math.abs(wrapped);
  const totalTenths = Math.round(absDeg * 36000);
  if (totalTenths === 0) {
    return '0° 00’ 00”';
  }
  const totalSec = totalTenths / 10;
  const deg = Math.floor(totalSec / 3600);
  const rem = totalSec - deg * 3600;
  const min = Math.floor(rem / 60);
  const sec = rem - min * 60;
  const sign = wrapped < 0 ? '-' : '+';
  return `${sign}${deg}° ${String(min).padStart(2, '0')}’ ${formatDmsSeconds(sec)}”`;
}

/** Format a signed distance residual without `-0.0000` noise. */
function formatSigned(value, decimals = 4) {
  if (!Number.isFinite(value) || Math.abs(value) < 10 ** -(decimals + 1)) {
    return (0).toFixed(decimals);
  }
  return `${value > 0 ? '+' : ''}${value.toFixed(decimals)}`;
}

/** Format a finite number cleanly with fixed decimals. */
function formatFixed(value, decimals = 3) {
  if (!Number.isFinite(value)) {
    return '—';
  }
  const clean = Math.abs(value) < 10 ** -(decimals + 1) ? 0 : value;
  return clean.toFixed(decimals);
}

/** Normalize UI loss selector strings/objects into a solver `loss` option. */
function normalizeLoss(loss) {
  if (loss === 'l1') return 'l1';
  if (loss === 'huber') return { type: 'huber', k: DEFAULT_HUBER_K };
  if (loss && typeof loss === 'object' && loss.type === 'huber') {
    const k = Number.isFinite(loss.k) && loss.k > 0 ? loss.k : DEFAULT_HUBER_K;
    return { type: 'huber', k };
  }
  return 'l2';
}

/** Parse a non-negative tolerance input safely, falling back to `fallback` if omitted. */
function safeTolerance(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? num : fallback;
}

/** Compute raw dead-reckoning station path for a Traverse so SVG can overlay observed vs adjusted. */
function buildObservedTraversePath(legs, startPoint) {
  const stations = [{ id: 'P1', east: startPoint.east, north: startPoint.north, fixed: true }];
  const observedLegs = [];
  let east = startPoint.east;
  let north = startPoint.north;

  for (let i = 0; i < legs.length; i += 1) {
    const leg = legs[i];
    const rad = leg.bearing * DEG_TO_RAD;
    east += leg.distance * Math.sin(rad);
    north += leg.distance * Math.cos(rad);
    const fromId = `P${i + 1}`;
    const toId = `P${i + 2}`;
    stations.push({ id: toId, east, north, fixed: false });
    observedLegs.push({ from: fromId, to: toId });
  }

  return { observedStations: stations, observedLegs };
}

/**
 * Compute a clean human-friendly magnification factor so the largest error ellipse
 * semi-major axis spans roughly 14% of the plan's largest extent without overflowing.
 */
function computeEllipseMagnify(stations, ellipses) {
  if (!Array.isArray(ellipses) || ellipses.length === 0) return null;
  let maxSemiMajor = 0;
  for (const e of ellipses) {
    if (e && Number.isFinite(e.semiMajor) && e.semiMajor > maxSemiMajor) {
      maxSemiMajor = e.semiMajor;
    }
  }
  if (maxSemiMajor <= 0) return null;

  let minE = Infinity;
  let maxE = -Infinity;
  let minN = Infinity;
  let maxN = -Infinity;
  for (const s of stations) {
    if (s.east < minE) minE = s.east;
    if (s.east > maxE) maxE = s.east;
    if (s.north < minN) minN = s.north;
    if (s.north > maxN) maxN = s.north;
  }
  const span = Math.max(maxE - minE, maxN - minN, 1);
  const raw = (span * 0.14) / maxSemiMajor;
  if (!Number.isFinite(raw) || raw <= 1) return 1;

  // Snap to a tidy 1-2-5 × 10^k multiple so the badge reads cleanly (e.g. ×500, ×1000).
  const pow10 = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / pow10;
  const mult = norm < 1.5 ? 1 : norm < 3.5 ? 2 : norm < 7.5 ? 5 : 10;
  return Math.max(1, mult * pow10);
}

/** Build a compact summary object for sigma0 and chiSquare metric cards when present. */
function buildStatsSummary(result) {
  const stats = result?.stats;
  if (!stats || !Number.isFinite(stats.sigma0) || !stats.chiSquare) {
    return null;
  }
  const chi = stats.chiSquare;
  const pct = Number.isFinite(chi.confidence) ? Math.round(chi.confidence * 100) : 95;
  return {
    sigma0: stats.sigma0,
    df: chi.degreesOfFreedom,
    pValue: chi.pValue,
    passes: Boolean(chi.passes),
    chiSquareLabel: `${chi.passes ? 'Passes' : 'Outside'} ${pct}% χ²`,
  };
}

/** Copy text to clipboard with a temporary visual status update on the button. */
async function copyTextWithFeedback(text, buttonEl) {
  if (!text) return;
  const originalLabel = buttonEl.textContent;
  try {
    await navigator.clipboard.writeText(text);
    buttonEl.textContent = 'Copied TSV';
    buttonEl.classList.add('is-copied');
  } catch {
    buttonEl.textContent = 'Copy blocked';
  }
  window.setTimeout(() => {
    buttonEl.textContent = originalLabel;
    buttonEl.classList.remove('is-copied');
  }, 1600);
}

// ---------------------------------------------------------------------------
// Pure Controllers (Unit-Tested in Vitest)
// ---------------------------------------------------------------------------

/**
 * Parse pasted traverse legs, run `adjustTraverse()`, and build SVG + TSV outputs.
 *
 * Never throws on malformed input or solver errors — returns `{ ok: false, errors }`.
 *
 * @param {string} rawLegsText - Tab-, comma-, or whitespace-separated leg rows
 * @param {Object} [options={}] - Solver and display options
 * @returns {{ ok: boolean, result?: Object, svg?: string, tsv?: string, tableRows?: Array<Object>, misclosureBefore?: Object, misclosureAfter?: Object, dmsMode?: boolean, errors?: Array<string> }}
 */
export function runTraverseDemo(rawLegsText, options = {}) {
  const dmsMode = options.dmsMode ?? true;
  const defaultBearingTolerance = safeTolerance(
    options.defaultBearingTolerance,
    DEFAULT_BEARING_TOLERANCE,
  );
  const defaultDistanceTolerance = safeTolerance(
    options.defaultDistanceTolerance,
    DEFAULT_DISTANCE_TOLERANCE,
  );
  const startPoint =
    options.startPoint &&
    Number.isFinite(options.startPoint.east) &&
    Number.isFinite(options.startPoint.north)
      ? { east: options.startPoint.east, north: options.startPoint.north }
      : { east: 0, north: 0 };
  const endPoint =
    options.endPoint &&
    Number.isFinite(options.endPoint.east) &&
    Number.isFinite(options.endPoint.north)
      ? { east: options.endPoint.east, north: options.endPoint.north }
      : undefined;

  // Step 1: Parse pasted legs using shared resilient spreadsheet parser.
  const parsed = parseTablePaste(rawLegsText, {
    dmsMode,
    columns: [
      { key: 'bearing', label: 'Bearing', type: 'bearing', required: true, dmsMode },
      { key: 'distance', label: 'Distance', type: 'number', required: true, min: 1e-6 },
      {
        key: 'bearingTolerance',
        label: 'Bearing Tolerance',
        type: 'number',
        required: false,
        min: 0,
        defaultValue: defaultBearingTolerance,
      },
      {
        key: 'distanceTolerance',
        label: 'Distance Tolerance',
        type: 'number',
        required: false,
        min: 0,
        defaultValue: defaultDistanceTolerance,
      },
    ],
  });

  if (parsed.errors.length > 0) {
    return { ok: false, errors: parsed.errors.map((err) => err.message) };
  }
  if (parsed.rows.length === 0) {
    return { ok: false, errors: ['Paste at least one Leg row (Bearing, Distance).'] };
  }

  // Step 2: Run adjustTraverse() inside try/catch so bad geometry never crashes the UI.
  let result;
  try {
    result = adjustTraverse(parsed.rows, {
      startPoint,
      endPoint,
      loss: normalizeLoss(options.loss),
      lockBearings: Boolean(options.lockBearings),
      distanceScaling: options.distanceScaling === 'proportional' ? 'proportional' : 'absolute',
      maxIterations: Number.isFinite(options.maxIterations)
        ? options.maxIterations
        : DEFAULT_MAX_ITERATIONS,
    });
  } catch (err) {
    return {
      ok: false,
      errors: [err instanceof Error ? err.message : 'Unable to adjust Traverse.'],
    };
  }

  // Step 3: Build adjusted & observed geometry for the 2D North-up SVG plan.
  const isClosed = endPoint === undefined;
  const { observedStations, observedLegs } = buildObservedTraversePath(parsed.rows, startPoint);
  const adjustedStations = result.points.map((pt, index) => ({
    id: `P${index + 1}`,
    east: pt.east,
    north: pt.north,
    fixed: index === 0 || (!isClosed && index === result.points.length - 1),
  }));
  const adjustedLegs = result.legs.map((_leg, index) => {
    const nextIndex = isClosed ? (index + 1) % adjustedStations.length : index + 1;
    return {
      from: adjustedStations[index].id,
      to: adjustedStations[nextIndex].id,
    };
  });

  const rawEnd = observedStations[observedStations.length - 1];
  const targetPoint = isClosed ? startPoint : endPoint;
  const misclosure =
    result.misclosureBefore.distance > 1e-6
      ? {
          from: { east: rawEnd.east, north: rawEnd.north },
          to: { east: targetPoint.east, north: targetPoint.north },
          label: `Gap ${result.misclosureBefore.distance.toFixed(3)} m`,
        }
      : undefined;

  const showErrorEllipses = options.showErrorEllipses ?? true;
  const rawEllipses = [];
  if (showErrorEllipses && Array.isArray(result.errorEllipses)) {
    for (let i = 0; i < result.errorEllipses.length; i += 1) {
      const ell = result.errorEllipses[i];
      const st = adjustedStations[i];
      if (!ell || !st) continue;
      rawEllipses.push({
        stationId: st.id,
        east: st.east,
        north: st.north,
        semiMajor: ell.semiMajor,
        semiMinor: ell.semiMinor,
        orientationDeg: ell.orientationDeg,
        confidence: ell.confidence,
      });
    }
  }
  const ellipseMagnify = computeEllipseMagnify(adjustedStations, rawEllipses);
  const statsSummary = buildStatsSummary(result);

  const svg = renderPlanPlot(
    {
      stations: adjustedStations,
      observedStations,
      observedLegs,
      adjustedLegs,
      misclosure,
      errorEllipses: rawEllipses,
    },
    {
      title: isClosed ? 'Closed traverse plan view' : 'Open traverse plan view',
      ellipseMagnify: ellipseMagnify ?? 1,
    },
  );

  // Step 4: Format adjusted legs & residuals table rows (human DMS) + numeric Excel-ready TSV.
  const tableRows = result.legs.map((leg, index) => {
    const fromLabel = `P${index + 1}`;
    const toLabel = isClosed && index === result.legs.length - 1 ? 'P1' : `P${index + 2}`;
    const wrappedResidualDeg = wrapBearingDiff(leg.bearing.residual);
    return {
      leg: `${fromLabel} → ${toLabel}`,
      bearingObserved: formatBearingDisplay(leg.bearing.observed, dmsMode),
      bearingAdjusted: formatBearingDisplay(leg.bearing.adjusted, dmsMode),
      bearingResidual: formatBearingResidualDisplay(wrappedResidualDeg, dmsMode),
      bearingObservedTsv: formatBearing(leg.bearing.observed, dmsMode),
      bearingAdjustedTsv: formatBearing(leg.bearing.adjusted, dmsMode),
      bearingResidualTsv: formatBearingResidual(wrappedResidualDeg, dmsMode),
      bearingResidualDeg: wrappedResidualDeg,
      distanceObserved: formatFixed(leg.distance.observed, 3),
      distanceAdjusted: formatFixed(leg.distance.adjusted, 3),
      distanceResidual: formatSigned(leg.distance.residual, 4),
    };
  });

  const bearingUnit = dmsMode ? 'D.MMSS' : 'deg';
  const tsvHeaders = [
    'Leg',
    `Bearing Obs (${bearingUnit})`,
    `Bearing Adj (${bearingUnit})`,
    `Bearing Residual (${bearingUnit})`,
    'Distance Obs (m)',
    'Distance Adj (m)',
    'Distance Residual (m)',
  ];
  const tsv = formatTsv(
    tsvHeaders,
    tableRows.map((row) => [
      row.leg,
      row.bearingObservedTsv,
      row.bearingAdjustedTsv,
      row.bearingResidualTsv,
      row.distanceObserved,
      row.distanceAdjusted,
      row.distanceResidual,
    ]),
  );

  return {
    ok: true,
    result,
    inputLegs: parsed.rows,
    svg,
    tsv,
    tableRows,
    misclosureBefore: result.misclosureBefore,
    misclosureAfter: result.misclosureAfter,
    ellipseMagnify,
    statsSummary,
    dmsMode,
  };
}

/**
 * Parse pasted Fixed Points and Network Legs, run `adjustNetwork()`, and build SVG + TSV outputs.
 *
 * Never throws on malformed input, disconnected stations, or solver errors.
 *
 * @param {string} rawFixedText - Tab-, comma-, or whitespace-separated Fixed Points (`Station, East, North`)
 * @param {string} rawLegsText - Tab-, comma-, or whitespace-separated Legs (`From, To, Bearing?, Distance?, BearingTol?, DistanceTol?`)
 * @param {Object} [options={}] - Solver and display options
 * @returns {{ ok: boolean, result?: Object, svg?: string, tsv?: string, stationsTsv?: string, stationRows?: Array<Object>, legRows?: Array<Object>, maxResidualLegIndex?: number, dmsMode?: boolean, errors?: Array<string> }}
 */
export function runNetworkDemo(rawFixedText, rawLegsText, options = {}) {
  const dmsMode = options.dmsMode ?? true;
  const defaultBearingTolerance = safeTolerance(
    options.defaultBearingTolerance,
    DEFAULT_BEARING_TOLERANCE,
  );
  const defaultDistanceTolerance = safeTolerance(
    options.defaultDistanceTolerance,
    DEFAULT_DISTANCE_TOLERANCE,
  );

  // Step 1: Parse Fixed Points table.
  const parsedFixed = parseTablePaste(rawFixedText, {
    columns: [
      { key: 'station', label: 'Station', type: 'string', required: true },
      { key: 'east', label: 'East', type: 'number', required: true },
      { key: 'north', label: 'North', type: 'number', required: true },
    ],
  });

  if (parsedFixed.errors.length > 0) {
    return {
      ok: false,
      errors: parsedFixed.errors.map((err) => `Fixed Points — ${err.message}`),
    };
  }
  if (parsedFixed.rows.length === 0) {
    return {
      ok: false,
      errors: ['Paste at least one Fixed Point (Station, East, North).'],
    };
  }

  const fixedPoints = {};
  for (const row of parsedFixed.rows) {
    fixedPoints[row.station] = { east: row.east, north: row.north };
  }

  // Step 2: Parse Network Legs table (bearing or distance may be omitted individually).
  const parsedLegs = parseTablePaste(rawLegsText, {
    dmsMode,
    columns: [
      { key: 'from', label: 'From', type: 'string', required: true },
      { key: 'to', label: 'To', type: 'string', required: true },
      { key: 'bearing', label: 'Bearing', type: 'bearing', required: false, dmsMode },
      { key: 'distance', label: 'Distance', type: 'number', required: false, min: 1e-6 },
      {
        key: 'bearingTolerance',
        label: 'Bearing Tolerance',
        type: 'number',
        required: false,
        min: 0,
        defaultValue: defaultBearingTolerance,
      },
      {
        key: 'distanceTolerance',
        label: 'Distance Tolerance',
        type: 'number',
        required: false,
        min: 0,
        defaultValue: defaultDistanceTolerance,
      },
    ],
  });

  if (parsedLegs.errors.length > 0) {
    return {
      ok: false,
      errors: parsedLegs.errors.map((err) => `Legs — ${err.message}`),
    };
  }
  if (parsedLegs.rows.length === 0) {
    return { ok: false, errors: ['Paste at least one Leg row (From, To, Bearing, Distance).'] };
  }

  const legValidationErrors = [];
  for (let i = 0; i < parsedLegs.rows.length; i += 1) {
    const leg = parsedLegs.rows[i];
    if (leg.bearing === undefined && leg.distance === undefined) {
      legValidationErrors.push(
        `Legs — Row ${i + 1} (${leg.from} → ${leg.to}): provide a Bearing, a Distance, or both.`,
      );
    }
  }
  if (legValidationErrors.length > 0) {
    return { ok: false, errors: legValidationErrors };
  }

  // Step 3: Run adjustNetwork() inside try/catch so disconnected stations or zero-tol conflicts show cleanly.
  let result;
  try {
    result = adjustNetwork(
      { fixedPoints, legs: parsedLegs.rows },
      {
        loss: normalizeLoss(options.loss),
        lockBearings: Boolean(options.lockBearings),
        distanceScaling: options.distanceScaling === 'proportional' ? 'proportional' : 'absolute',
        maxIterations: Number.isFinite(options.maxIterations)
          ? options.maxIterations
          : DEFAULT_MAX_ITERATIONS,
      },
    );
  } catch (err) {
    return {
      ok: false,
      errors: [err instanceof Error ? err.message : 'Unable to adjust Network.'],
    };
  }

  // Step 4: Find the leg with the largest weighted residual so the plan highlights likely blunders.
  let maxResidualLegIndex = -1;
  let maxScore = 0;
  for (let i = 0; i < result.legs.length; i += 1) {
    const leg = result.legs[i];
    const inputLeg = parsedLegs.rows[i];
    const distTol =
      inputLeg.distanceTolerance && inputLeg.distanceTolerance > 0
        ? inputLeg.distanceTolerance
        : DEFAULT_DISTANCE_TOLERANCE;
    const brgTol =
      inputLeg.bearingTolerance && inputLeg.bearingTolerance > 0
        ? inputLeg.bearingTolerance
        : DEFAULT_BEARING_TOLERANCE;
    const distScore = leg.distance ? Math.abs(leg.distance.residual) / distTol : 0;
    const brgScore = leg.bearing ? Math.abs(wrapBearingDiff(leg.bearing.residual)) / brgTol : 0;
    const score = Math.max(distScore, brgScore);
    if (score > maxScore) {
      maxScore = score;
      maxResidualLegIndex = i;
    }
  }
  const highlightBlunder = maxScore >= 3;

  // Step 5: Render 2D North-up SVG plan of adjusted Stations and Legs.
  const stations = Object.entries(result.points).map(([id, pt]) => ({
    id,
    east: pt.east,
    north: pt.north,
    fixed: Object.hasOwn(fixedPoints, id),
  }));
  const adjustedLegs = result.legs.map((leg, index) => ({
    from: leg.from,
    to: leg.to,
    blunder: highlightBlunder && index === maxResidualLegIndex,
  }));

  const showErrorEllipses = options.showErrorEllipses ?? true;
  const rawEllipses = [];
  if (showErrorEllipses && result.errorEllipses && typeof result.errorEllipses === 'object') {
    for (const s of stations) {
      const ell = result.errorEllipses[s.id];
      if (!ell) continue;
      rawEllipses.push({
        stationId: s.id,
        east: s.east,
        north: s.north,
        semiMajor: ell.semiMajor,
        semiMinor: ell.semiMinor,
        orientationDeg: ell.orientationDeg,
        confidence: ell.confidence,
      });
    }
  }
  const ellipseMagnify = computeEllipseMagnify(stations, rawEllipses);
  const statsSummary = buildStatsSummary(result);

  const svg = renderPlanPlot(
    { stations, adjustedLegs, errorEllipses: rawEllipses },
    {
      title: 'Multi-loop network plan view',
      ellipseMagnify: ellipseMagnify ?? 1,
    },
  );

  // Step 6: Build table rows & Excel-ready TSV strings for Legs and Stations.
  const stationRows = stations.map((s) => ({
    station: s.id,
    type: s.fixed ? 'Fixed' : 'Free',
    east: formatFixed(s.east, 4),
    north: formatFixed(s.north, 4),
  }));

  const stationsTsv = formatTsv(
    ['Station', 'Type', 'East (m)', 'North (m)'],
    stationRows.map((row) => [row.station, row.type, row.east, row.north]),
  );

  const legRows = result.legs.map((leg, index) => {
    const hasBearing = leg.bearing !== undefined;
    const hasDistance = leg.distance !== undefined;
    const wrappedBrgRes = hasBearing ? wrapBearingDiff(leg.bearing.residual) : 0;
    return {
      leg: `${leg.from} → ${leg.to}`,
      bearingObserved: hasBearing ? formatBearingDisplay(leg.bearing.observed, dmsMode) : '—',
      bearingAdjusted: hasBearing ? formatBearingDisplay(leg.bearing.adjusted, dmsMode) : '—',
      bearingResidual: hasBearing ? formatBearingResidualDisplay(wrappedBrgRes, dmsMode) : '—',
      bearingObservedTsv: hasBearing ? formatBearing(leg.bearing.observed, dmsMode) : '—',
      bearingAdjustedTsv: hasBearing ? formatBearing(leg.bearing.adjusted, dmsMode) : '—',
      bearingResidualTsv: hasBearing ? formatBearingResidual(wrappedBrgRes, dmsMode) : '—',
      bearingResidualDeg: wrappedBrgRes,
      distanceObserved: hasDistance ? formatFixed(leg.distance.observed, 3) : '—',
      distanceAdjusted: hasDistance ? formatFixed(leg.distance.adjusted, 3) : '—',
      distanceResidual: hasDistance ? formatSigned(leg.distance.residual, 4) : '—',
      isBlunder: highlightBlunder && index === maxResidualLegIndex,
    };
  });

  const bearingUnit = dmsMode ? 'D.MMSS' : 'deg';
  const tsv = formatTsv(
    [
      'Leg',
      `Bearing Obs (${bearingUnit})`,
      `Bearing Adj (${bearingUnit})`,
      `Bearing Residual (${bearingUnit})`,
      'Distance Obs (m)',
      'Distance Adj (m)',
      'Distance Residual (m)',
    ],
    legRows.map((row) => [
      row.leg,
      row.bearingObservedTsv,
      row.bearingAdjustedTsv,
      row.bearingResidualTsv,
      row.distanceObserved,
      row.distanceAdjusted,
      row.distanceResidual,
    ]),
  );

  return {
    ok: true,
    result,
    fixedPoints,
    inputLegs: parsedLegs.rows,
    svg,
    tsv,
    stationsTsv,
    stationRows,
    legRows,
    maxResidualLegIndex,
    ellipseMagnify,
    statsSummary,
    dmsMode,
  };
}

// ---------------------------------------------------------------------------
// Safe DOM Builders (Zero innerHTML)
// ---------------------------------------------------------------------------

/** Create an element with optional class name and text content. */
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Parse and safely insert an SVG markup string without using innerHTML. */
function mountSvg(container, svgString) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgString, 'image/svg+xml');
  const svgEl = doc.documentElement;
  if (!doc.querySelector('parsererror') && svgEl && svgEl.nodeName.toLowerCase() === 'svg') {
    container.replaceChildren(document.importNode(svgEl, true));
  } else {
    container.replaceChildren(el('p', 'demo-empty', 'Unable to render plan view.'));
  }
}

/** Render a plain error banner without wiping the user's pasted text. */
function renderErrorBanner(errorEl, errors) {
  if (!errors || errors.length === 0) {
    errorEl.hidden = true;
    errorEl.replaceChildren();
    return;
  }
  errorEl.hidden = false;
  const heading = el('strong', null, errors.length === 1 ? 'Check your input:' : 'Check these input issues:');
  const list = el('ul', 'demo-error-list');
  for (const msg of errors) {
    list.appendChild(el('li', null, msg));
  }
  errorEl.replaceChildren(heading, list);
}

/** Build a compact labeled metric card for Misclosure or convergence summaries. */
function metricCard(label, value, highlight = false, tooltip = '', alignEnd = false) {
  const card = el('div', `demo-metric${highlight ? ' is-accent' : ''}`);
  const labelEl = el('div', 'demo-metric-label');
  if (tooltip) {
    const tip = el('span', `demo-tooltip${alignEnd ? ' demo-tooltip--end' : ''}`, label);
    tip.dataset.tooltip = tooltip;
    tip.tabIndex = 0;
    tip.setAttribute('aria-label', `${label}. ${tooltip}`);
    labelEl.appendChild(tip);
  } else {
    labelEl.textContent = label;
  }
  card.appendChild(labelEl);
  card.appendChild(el('div', 'demo-metric-value', value));
  return card;
}

/** Build a labeled `<select>` control for the calculator toolbar. */
function buildSelectControl(id, labelText, optionsList, onChange) {
  const wrap = el('label', 'demo-control');
  wrap.htmlFor = id;
  wrap.appendChild(el('span', 'demo-control-label', labelText));
  const select = document.createElement('select');
  select.id = id;
  for (const opt of optionsList) {
    const optionEl = document.createElement('option');
    optionEl.value = opt.value;
    optionEl.textContent = opt.label;
    select.appendChild(optionEl);
  }
  select.addEventListener('change', onChange);
  wrap.appendChild(select);
  return { wrap, select };
}

/** Build a labeled numeric `<input>` control for default tolerances. */
function buildNumberControl(id, labelText, initialValue, step, onChange) {
  const wrap = el('label', 'demo-control');
  wrap.htmlFor = id;
  wrap.appendChild(el('span', 'demo-control-label', labelText));
  const input = document.createElement('input');
  input.id = id;
  input.type = 'number';
  input.min = '0';
  input.step = String(step);
  input.value = String(initialValue);
  input.addEventListener('input', onChange);
  wrap.appendChild(input);
  return { wrap, input };
}

/** Build a checkbox control (e.g. `lockBearings`). */
function buildCheckboxControl(id, labelText, onChange) {
  const wrap = el('label', 'demo-control demo-checkbox');
  wrap.htmlFor = id;
  const input = document.createElement('input');
  input.id = id;
  input.type = 'checkbox';
  input.addEventListener('change', onChange);
  wrap.appendChild(input);
  wrap.appendChild(el('span', null, labelText));
  return { wrap, input };
}

/** Build an adjusted Legs & Residuals HTML table using textContent only. */
function buildLegsTable(rows, dmsMode) {
  const unit = dmsMode ? 'DMS' : '°';
  const table = el('table', 'demo-table');
  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  const headers = [
    ['Leg', false],
    [`Brg Obs (${unit})`, true],
    [`Brg Adj (${unit})`, true],
    [`Brg Res (${unit})`, true],
    ['Dist Obs (m)', true],
    ['Dist Adj (m)', true],
    ['Dist Res (m)', true],
  ];
  for (const [label, isNum] of headers) {
    headRow.appendChild(el('th', isNum ? 'num' : null, label));
  }
  thead.appendChild(headRow);
  table.appendChild(thead);

  const tbody = document.createElement('tbody');
  for (const row of rows) {
    const tr = el('tr', row.isBlunder ? 'is-blunder-row' : null);
    tr.appendChild(el('td', 'mono', row.leg));
    tr.appendChild(el('td', 'num mono', row.bearingObserved));
    tr.appendChild(el('td', 'num mono', row.bearingAdjusted));
    tr.appendChild(el('td', 'num mono', row.bearingResidual));
    tr.appendChild(el('td', 'num mono', row.distanceObserved));
    tr.appendChild(el('td', 'num mono', row.distanceAdjusted));
    tr.appendChild(el('td', `num mono${row.isBlunder ? ' is-blunder' : ''}`, row.distanceResidual));
    tbody.appendChild(tr);
  }
  table.appendChild(tbody);
  return table;
}

/** Build an adjusted Station coordinates HTML table (Network tab). */
function buildStationsTable(rows) {
  const table = el('table', 'demo-table');
  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  headRow.appendChild(el('th', null, 'Station'));
  headRow.appendChild(el('th', null, 'Type'));
  headRow.appendChild(el('th', 'num', 'East (m)'));
  headRow.appendChild(el('th', 'num', 'North (m)'));
  thead.appendChild(headRow);
  table.appendChild(thead);

  const tbody = document.createElement('tbody');
  for (const row of rows) {
    const tr = document.createElement('tr');
    tr.appendChild(el('td', 'mono', row.station));
    tr.appendChild(el('td', row.type === 'Fixed' ? 'is-fixed-badge' : null, row.type));
    tr.appendChild(el('td', 'num mono', row.east));
    tr.appendChild(el('td', 'num mono', row.north));
    tbody.appendChild(tr);
  }
  table.appendChild(tbody);
  return table;
}

// ---------------------------------------------------------------------------
// Interactive Tab Mounts
// ---------------------------------------------------------------------------

/** Build the full Traverse calculator panel. */
function buildTraversePanel() {
  const panel = el('div', 'playground-panel');
  panel.id = 'calc-panel-traverse';
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', 'calc-tab-traverse');
  panel.hidden = true;

  let activePreset = TRAVERSE_PRESETS[0];
  let latestTsv = '';

  const header = el('div', 'playground-panel-header');
  const headingWrap = el('div');
  headingWrap.appendChild(el('h3', null, 'Traverse calculator'));
  headingWrap.appendChild(
    el(
      'p',
      null,
      'Paste legs straight from Excel (Bearing, Distance, optional tolerances). Set a tolerance to 0 to lock that measurement. 0.01° over 100 m ≈ 0.0175 m sideways movement.',
    ),
  );
  header.appendChild(headingWrap);

  const copyBtn = el('button', 'copy-btn', 'Copy results for Excel (TSV)');
  copyBtn.type = 'button';
  copyBtn.addEventListener('click', () => copyTextWithFeedback(latestTsv, copyBtn));
  header.appendChild(copyBtn);
  panel.appendChild(header);

  // Preset buttons
  const presetBar = el('div', 'demo-presets');
  presetBar.appendChild(el('span', 'demo-presets-label', 'Examples:'));
  const travPresetBtns = [];
  for (const preset of TRAVERSE_PRESETS) {
    const btn = el('button', 'reset-btn demo-preset-btn', preset.label);
    btn.type = 'button';
    btn.setAttribute('aria-pressed', String(preset.id === activePreset.id));
    btn.addEventListener('click', () => {
      activePreset = preset;
      for (const other of travPresetBtns) {
        other.setAttribute('aria-pressed', String(other === btn));
      }
      legsTextarea.value = preset.legsText;
      dmsSelect.value = preset.dmsMode ? 'dms' : 'deg';
      update();
    });
    travPresetBtns.push(btn);
    presetBar.appendChild(btn);
  }
  panel.appendChild(presetBar);

  // Controls toolbar
  const controls = el('div', 'demo-controls');
  const { wrap: dmsWrap, select: dmsSelect } = buildSelectControl(
    'trav-dms',
    'Bearings',
    [
      { value: 'dms', label: 'D.MMSS (e.g. 45.3015)' },
      { value: 'deg', label: 'Decimal degrees' },
    ],
    () => update(),
  );
  const { wrap: lossWrap, select: lossSelect } = buildSelectControl(
    'trav-loss',
    'Method',
    [
      { value: 'l2', label: 'L2 (Least Squares)' },
      { value: 'l1', label: 'L1 (Least Absolute)' },
      { value: 'huber', label: 'Huber (blended)' },
    ],
    () => update(),
  );
  const { wrap: scaleWrap, select: scaleSelect } = buildSelectControl(
    'trav-scaling',
    'Distance scaling',
    [
      { value: 'absolute', label: 'Absolute' },
      { value: 'proportional', label: 'Proportional' },
    ],
    () => update(),
  );
  const { wrap: brgTolWrap, input: brgTolInput } = buildNumberControl(
    'trav-brg-tol',
    'Default bearing tol (°)',
    DEFAULT_BEARING_TOLERANCE,
    0.005,
    () => update(),
  );
  const { wrap: distTolWrap, input: distTolInput } = buildNumberControl(
    'trav-dist-tol',
    'Default distance tol (m)',
    DEFAULT_DISTANCE_TOLERANCE,
    0.005,
    () => update(),
  );
  const { wrap: lockWrap, input: lockInput } = buildCheckboxControl(
    'trav-lock-brg',
    'lockBearings',
    () => update(),
  );
  const { wrap: ellipseWrap, input: ellipseInput } = buildCheckboxControl(
    'trav-show-ellipses',
    'Show 95% error ellipses',
    () => update(),
  );
  ellipseInput.checked = true;
  controls.append(dmsWrap, lossWrap, scaleWrap, brgTolWrap, distTolWrap, lockWrap, ellipseWrap);
  panel.appendChild(controls);

  const dmsHint = el('p', 'demo-hint demo-dms-hint', D_MMSS_HINT_TEXT);
  panel.appendChild(dmsHint);

  // Input + SVG split grid
  const split = el('div', 'demo-split');
  const inputCol = el('div', 'demo-input-col');
  const legsLabel = el('label', 'demo-textarea-label', 'Legs (Bearing, Distance, BearingTol, DistanceTol)');
  legsLabel.htmlFor = 'trav-legs-input';
  const legsTextarea = el('textarea', 'demo-textarea');
  legsTextarea.id = 'trav-legs-input';
  legsTextarea.rows = 8;
  legsTextarea.spellcheck = false;
  legsTextarea.value = activePreset.legsText;
  const tabHint = el('p', 'demo-hint demo-tab-hint', TAB_KEY_HINT_TEXT);
  tabHint.id = 'trav-tab-hint';
  legsTextarea.setAttribute('aria-describedby', tabHint.id);
  enableTabKeyInTextarea(legsTextarea);
  legsTextarea.addEventListener('input', () => update());
  inputCol.append(legsLabel, legsTextarea, tabHint);

  const errorBanner = el('div', 'demo-error');
  errorBanner.hidden = true;
  errorBanner.setAttribute('role', 'alert');
  inputCol.appendChild(errorBanner);

  const plotCol = el('div', 'demo-plot-col');
  const svgSlot = el('div', 'demo-svg-slot');
  plotCol.appendChild(svgSlot);
  split.append(inputCol, plotCol);
  panel.appendChild(split);

  // Misclosure metrics strip
  const metricsRow = el('div', 'demo-metrics');
  panel.appendChild(metricsRow);

  const misclosureHint = el(
    'p',
    'demo-hint',
    'Misclosure is how far the raw loop misses its target point before adjustment, in Easting, Northing, and straight-line distance.',
  );
  panel.appendChild(misclosureHint);

  // Results table container
  const tableWrap = el('div', 'table-wrap demo-table-wrap');
  panel.appendChild(tableWrap);

  let latestLegs = [];
  let latestOptions = {};
  const showCode = createShowCodeWidget(() => buildTraverseSnippet(latestLegs, latestOptions));
  panel.appendChild(showCode.element);

  function update() {
    const dmsMode = dmsSelect.value === 'dms';
    dmsHint.hidden = !dmsMode;
    const options = {
      dmsMode,
      loss: lossSelect.value,
      lockBearings: lockInput.checked,
      distanceScaling: scaleSelect.value,
      defaultBearingTolerance: brgTolInput.value,
      defaultDistanceTolerance: distTolInput.value,
      startPoint: activePreset.startPoint,
      endPoint: activePreset.endPoint ?? undefined,
      showErrorEllipses: ellipseInput.checked,
    };
    const out = runTraverseDemo(legsTextarea.value, options);

    if (!out.ok) {
      renderErrorBanner(errorBanner, out.errors);
      latestTsv = '';
      copyBtn.disabled = true;
      return;
    }

    latestLegs = out.inputLegs;
    latestOptions = {
      ...options,
      formatDms: (deg) => formatBearing(deg, true),
    };
    showCode.refresh();

    renderErrorBanner(errorBanner, []);
    latestTsv = out.tsv;
    copyBtn.disabled = false;
    mountSvg(svgSlot, out.svg);

    const travMetrics = [
      metricCard('Before East', `${formatFixed(out.misclosureBefore.east, 4)} m`),
      metricCard('Before North', `${formatFixed(out.misclosureBefore.north, 4)} m`),
      metricCard('Before Misclosure', `${formatFixed(out.misclosureBefore.distance, 4)} m`),
      metricCard('After Misclosure', `${formatFixed(out.misclosureAfter.distance, 4)} m`, true),
      metricCard('Converged', out.result.converged ? 'Yes' : 'No'),
      metricCard('Iterations', String(out.result.iterations)),
    ];
    if (out.statsSummary) {
      const s = out.statsSummary;
      travMetrics.push(
        metricCard(
          'σ₀ (ref. std. err.)',
          formatFixed(s.sigma0, 3),
          false,
          'Reference standard error (sigma-nought). Values near 1.0 mean residuals match your stated Tolerances.',
        ),
        metricCard(
          `χ² (df=${s.df}, p=${formatFixed(s.pValue, 3)})`,
          s.chiSquareLabel,
          s.passes,
          'Chi-square goodness-of-fit test checking whether overall residuals match your stated Tolerances.',
          true,
        ),
      );
    }
    metricsRow.replaceChildren(...travMetrics);

    tableWrap.replaceChildren(buildLegsTable(out.tableRows, out.dmsMode));
  }

  update();
  return panel;
}

/** Build the full Multi-Loop Network calculator panel. */
function buildNetworkPanel() {
  const panel = el('div', 'playground-panel');
  panel.id = 'calc-panel-network';
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', 'calc-tab-network');
  panel.hidden = true;

  const activePreset = NETWORK_PRESETS[0];
  let latestTsv = '';

  const header = el('div', 'playground-panel-header');
  const headingWrap = el('div');
  headingWrap.appendChild(el('h3', null, 'Multi-loop network calculator'));
  headingWrap.appendChild(
    el(
      'p',
      null,
      'The following example is a 4-sided block + 2 cross-ties with a +0.50 m blunder on diagonal A–C. Flip Method from L2 → L1 or Huber to watch it isolate the bad leg.',
    ),
  );
  header.appendChild(headingWrap);

  const copyBtn = el('button', 'copy-btn', 'Copy results for Excel (TSV)');
  copyBtn.type = 'button';
  copyBtn.addEventListener('click', () => copyTextWithFeedback(latestTsv, copyBtn));
  header.appendChild(copyBtn);
  panel.appendChild(header);

  // Example reset bar (consistent across all tabs)
  const presetBar = el('div', 'demo-presets');
  presetBar.appendChild(el('span', 'demo-presets-label', 'Example:'));
  const resetBtn = el('button', 'reset-btn', 'Reset 4-sided block');
  resetBtn.type = 'button';
  presetBar.appendChild(resetBtn);
  panel.appendChild(presetBar);

  // Controls toolbar
  const controls = el('div', 'demo-controls');
  const { wrap: dmsWrap, select: dmsSelect } = buildSelectControl(
    'net-dms',
    'Bearings',
    [
      { value: 'dms', label: 'D.MMSS (e.g. 45.3015)' },
      { value: 'deg', label: 'Decimal degrees' },
    ],
    () => update(),
  );
  const { wrap: lossWrap, select: lossSelect } = buildSelectControl(
    'net-loss',
    'Method',
    [
      { value: 'l2', label: 'L2 (Least Squares)' },
      { value: 'l1', label: 'L1 (Least Absolute)' },
      { value: 'huber', label: 'Huber (blended)' },
    ],
    () => update(),
  );
  const { wrap: scaleWrap, select: scaleSelect } = buildSelectControl(
    'net-scaling',
    'Distance scaling',
    [
      { value: 'absolute', label: 'Absolute' },
      { value: 'proportional', label: 'Proportional' },
    ],
    () => update(),
  );
  const { wrap: brgTolWrap, input: brgTolInput } = buildNumberControl(
    'net-brg-tol',
    'Default bearing tol (°)',
    DEFAULT_BEARING_TOLERANCE,
    0.005,
    () => update(),
  );
  const { wrap: distTolWrap, input: distTolInput } = buildNumberControl(
    'net-dist-tol',
    'Default distance tol (m)',
    DEFAULT_DISTANCE_TOLERANCE,
    0.005,
    () => update(),
  );
  const { wrap: lockWrap, input: lockInput } = buildCheckboxControl(
    'net-lock-brg',
    'lockBearings',
    () => update(),
  );
  const { wrap: ellipseWrap, input: ellipseInput } = buildCheckboxControl(
    'net-show-ellipses',
    'Show 95% error ellipses',
    () => update(),
  );
  ellipseInput.checked = true;
  resetBtn.addEventListener('click', () => {
    fixedTextarea.value = activePreset.fixedText;
    legsTextarea.value = activePreset.legsText;
    dmsSelect.value = activePreset.dmsMode ? 'dms' : 'deg';
    lossSelect.value = 'l2';
    scaleSelect.value = 'absolute';
    lockInput.checked = false;
    ellipseInput.checked = true;
    brgTolInput.value = String(DEFAULT_BEARING_TOLERANCE);
    distTolInput.value = String(DEFAULT_DISTANCE_TOLERANCE);
    update();
  });
  controls.append(dmsWrap, lossWrap, scaleWrap, brgTolWrap, distTolWrap, lockWrap, ellipseWrap);
  panel.appendChild(controls);

  const dmsHint = el('p', 'demo-hint demo-dms-hint', D_MMSS_HINT_TEXT);
  panel.appendChild(dmsHint);

  // Split: two paste boxes on left, SVG plan on right
  const split = el('div', 'demo-split');
  const inputCol = el('div', 'demo-input-col');

  const tabHint = el('p', 'demo-hint demo-tab-hint', TAB_KEY_HINT_TEXT);
  tabHint.id = 'net-tab-hint';

  const fixedLabel = el('label', 'demo-textarea-label', 'Fixed Points (Station, East, North)');
  fixedLabel.htmlFor = 'net-fixed-input';
  const fixedTextarea = el('textarea', 'demo-textarea');
  fixedTextarea.id = 'net-fixed-input';
  fixedTextarea.rows = 4;
  fixedTextarea.spellcheck = false;
  fixedTextarea.value = activePreset.fixedText;
  fixedTextarea.setAttribute('aria-describedby', tabHint.id);
  enableTabKeyInTextarea(fixedTextarea);
  fixedTextarea.addEventListener('input', () => update());

  const legsLabel = el(
    'label',
    'demo-textarea-label',
    'Legs (From, To, Bearing, Distance, BearingTol, DistanceTol)',
  );
  legsLabel.htmlFor = 'net-legs-input';
  const legsTextarea = el('textarea', 'demo-textarea');
  legsTextarea.id = 'net-legs-input';
  legsTextarea.rows = 8;
  legsTextarea.spellcheck = false;
  legsTextarea.value = activePreset.legsText;
  legsTextarea.setAttribute('aria-describedby', tabHint.id);
  enableTabKeyInTextarea(legsTextarea);
  legsTextarea.addEventListener('input', () => update());

  const errorBanner = el('div', 'demo-error');
  errorBanner.hidden = true;
  errorBanner.setAttribute('role', 'alert');
  inputCol.append(fixedLabel, fixedTextarea, legsLabel, legsTextarea, tabHint, errorBanner);

  const plotCol = el('div', 'demo-plot-col');
  const svgSlot = el('div', 'demo-svg-slot');
  plotCol.appendChild(svgSlot);
  split.append(inputCol, plotCol);
  panel.appendChild(split);

  // Summary strip
  const metricsRow = el('div', 'demo-metrics');
  panel.appendChild(metricsRow);

  // Station coordinates & Legs tables
  const stationsHeading = el('h4', 'demo-subheading', 'Adjusted station coordinates');
  const stationsTableWrap = el('div', 'table-wrap demo-table-wrap');
  const legsHeading = el('h4', 'demo-subheading', 'Adjusted legs & residuals');
  const legsTableWrap = el('div', 'table-wrap demo-table-wrap');
  panel.append(stationsHeading, stationsTableWrap, legsHeading, legsTableWrap);

  let latestFixedPoints = {};
  let latestLegs = [];
  let latestOptions = {};
  const showCode = createShowCodeWidget(() =>
    buildNetworkSnippet(latestFixedPoints, latestLegs, latestOptions),
  );
  panel.appendChild(showCode.element);

  function update() {
    const dmsMode = dmsSelect.value === 'dms';
    dmsHint.hidden = !dmsMode;
    const options = {
      dmsMode,
      loss: lossSelect.value,
      lockBearings: lockInput.checked,
      distanceScaling: scaleSelect.value,
      defaultBearingTolerance: brgTolInput.value,
      defaultDistanceTolerance: distTolInput.value,
      maxIterations: DEFAULT_MAX_ITERATIONS,
      showErrorEllipses: ellipseInput.checked,
    };
    const out = runNetworkDemo(fixedTextarea.value, legsTextarea.value, options);

    if (!out.ok) {
      renderErrorBanner(errorBanner, out.errors);
      latestTsv = '';
      copyBtn.disabled = true;
      return;
    }

    latestFixedPoints = out.fixedPoints;
    latestLegs = out.inputLegs;
    latestOptions = {
      ...options,
      formatDms: (deg) => formatBearing(deg, true),
    };
    showCode.refresh();

    renderErrorBanner(errorBanner, []);
    latestTsv = out.tsv;
    copyBtn.disabled = false;
    mountSvg(svgSlot, out.svg);

    const worstLeg = out.maxResidualLegIndex >= 0 ? out.legRows[out.maxResidualLegIndex] : null;
    const netMetrics = [
      metricCard('Method', lossSelect.value.toUpperCase(), true),
      metricCard('Stations', String(out.stationRows.length)),
      metricCard('Legs', String(out.legRows.length)),
      metricCard('Converged', out.result.converged ? 'Yes' : 'No'),
      metricCard('Iterations', String(out.result.iterations)),
      metricCard('Largest dist res', worstLeg ? `${worstLeg.leg} (${worstLeg.distanceResidual} m)` : '—'),
    ];
    if (out.statsSummary) {
      const s = out.statsSummary;
      netMetrics.push(
        metricCard(
          'σ₀ (ref. std. err.)',
          formatFixed(s.sigma0, 3),
          false,
          'Reference standard error (sigma-nought). Values near 1.0 mean residuals match your stated Tolerances.',
        ),
        metricCard(
          `χ² (df=${s.df}, p=${formatFixed(s.pValue, 3)})`,
          s.chiSquareLabel,
          s.passes,
          'Chi-square goodness-of-fit test checking whether overall residuals match your stated Tolerances.',
          true,
        ),
      );
    }
    metricsRow.replaceChildren(...netMetrics);

    stationsTableWrap.replaceChildren(buildStationsTable(out.stationRows));
    legsTableWrap.replaceChildren(buildLegsTable(out.legRows, out.dmsMode));
  }

  update();
  return panel;
}

/**
 * Mount the interactive Traverse and Network tabpanels into the playground card.
 *
 * @param {HTMLElement} panelsContainer - `.playground-card` element hosting tabpanels
 */
export function mountSurveyingTabs(panelsContainer) {
  if (!panelsContainer) return;
  if (!panelsContainer.querySelector('#calc-panel-traverse')) {
    panelsContainer.appendChild(buildTraversePanel());
  }
  if (!panelsContainer.querySelector('#calc-panel-network')) {
    panelsContainer.appendChild(buildNetworkPanel());
  }
}
