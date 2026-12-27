/**
 * 2D planar Easting/Northing surveying adjustments aligned with
 * Geoscience Australia's DynAdjust parametric station-coordinate model.
 *
 * Uses exact analytic Jacobians for bearing and horizontal distance
 * measurements, angle-wrapped bearing residuals across 0° / 360°,
 * automatic BFS dead-reckoning for unknown station starting coordinates,
 * and Ticket 03's zero-dependency Levenberg-Marquardt / IRLS solver.
 *
 * Residual sign convention (`GLOSSARY.md`): `residual = adjusted - observed`.
 */

import {
  computeReportedCost,
  computeStandardizedResidual,
  normalizeOptions,
  solveLeastSquares,
} from './core/solver.js';
import type { CoreDiagnostics, SolverOptions } from './core/solver.js';
import {
  computeChiSquareTest,
  computeErrorEllipse2D,
  type AdjustmentStats,
  type ErrorEllipse2D,
} from './core/stats.js';

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const DEFAULT_BEARING_TOLERANCE_DEG = 0.01;
const DEFAULT_DISTANCE_TOLERANCE = 0.01;
const MIN_LEG_LENGTH = 1e-12;

/** 2D planar Station coordinate in Easting/Northing order. */
export interface Point2D {
  east: number;
  north: number;
}

/** How distance Tolerances scale across Legs of different lengths. */
export type DistanceScaling = 'absolute' | 'proportional';

/** Observed, adjusted, and Residual values for a single Measurement. */
export interface MeasurementAdjustment {
  observed: number;
  adjusted: number;
  /** Correction added to the Measurement (`adjusted - observed`). */
  residual: number;
  /** Unitless correction using the solver's effective Tolerance (`residual / effectiveTolerance`, or `0` when locked). */
  standardizedResidual: number;
}

/** A single measured Leg in a surveying Network. */
export interface NetworkLegInput {
  /** Name of the starting Station. */
  from: string;
  /** Name of the ending Station. */
  to: string;
  /** Observed Bearing in decimal degrees clockwise from North (`0` to `360`). Use `dms()` for `D.MMSS`. */
  bearing?: number;
  /** Observed horizontal distance (must be positive). */
  distance?: number;
  /** Expected wiggle room on Bearing in degrees (default: `0.01`). Use `0` to lock. */
  bearingTolerance?: number;
  /** Expected wiggle room on distance in the same units as distance (default: `0.01`). Use `0` to lock. */
  distanceTolerance?: number;
}

/** Input definition for `adjustNetwork()`. */
export interface NetworkInput {
  /** Known Fixed Points held exact during the adjustment. */
  fixedPoints: Record<string, Point2D>;
  /** Optional starting `(east, north)` guesses for free Stations. Missing Stations are auto-computed via BFS. */
  initialPoints?: Record<string, Point2D>;
  /** Measured Legs linking Stations. */
  legs: NetworkLegInput[];
}

/** Optional settings for `adjustNetwork()`. */
export interface NetworkOptions extends SolverOptions {
  /** Shorthand to lock all Bearings so only distances adjust (default: `false`). */
  lockBearings?: boolean;
  /**
   * `'absolute'` (default): each Leg uses its `distanceTolerance` as given.
   * `'proportional'`: scales distance Tolerance with Leg length using mean Leg length as reference.
   */
  distanceScaling?: DistanceScaling;
}

/** Adjusted result for one Leg in a surveying Network. */
export interface NetworkLegResult {
  from: string;
  to: string;
  bearing?: MeasurementAdjustment;
  distance?: MeasurementAdjustment;
  /** Local redundancy number for the Bearing Measurement (`null` when absent, locked, or non-L2). */
  bearingRedundancyNumber?: number | null;
  /** Baarda data-snooping `wTest` for the Bearing Measurement (`null` when absent, locked, zero redundancy, or non-L2). */
  bearingWTest?: number | null;
  /** Local redundancy number for the distance Measurement (`null` when absent, locked, or non-L2). */
  distanceRedundancyNumber?: number | null;
  /** Baarda data-snooping `wTest` for the distance Measurement (`null` when absent, locked, zero redundancy, or non-L2). */
  distanceWTest?: number | null;
}

/** Result returned by `adjustNetwork()`. */
export interface NetworkResult extends CoreDiagnostics {
  /** Adjusted `(east, north)` coordinates for every Station (Fixed Points unchanged). */
  points: Record<string, Point2D>;
  /** Adjusted Bearing and/or distance Measurements and Residuals per Leg. */
  legs: NetworkLegResult[];
  /**
   * Additive v1.1 statistical diagnostics.
   * `standardErrors` is keyed by adjusted Station name only (omitting Fixed Points).
   */
  stats?: AdjustmentStats<Record<string, { x: number; y: number }>>;
  /**
   * Additive v1.1 2D confidence error ellipses keyed by adjusted Station name only
   * (strictly omitting Fixed Points). Omitted under non-L2 losses or when covariance is unavailable.
   */
  errorEllipses?: Record<string, ErrorEllipse2D>;
}

/** A single ordered Leg in a Traverse. */
export interface TraverseLegInput {
  /** Observed Bearing in decimal degrees clockwise from North (use `dms()` for `D.MMSS`). */
  bearing: number;
  /** Observed horizontal distance (must be positive). */
  distance: number;
  /** Expected wiggle room on Bearing in degrees (default: `0.01`). Use `0` to lock. */
  bearingTolerance?: number;
  /** Expected wiggle room on distance in the same units as distance (default: `0.01`). Use `0` to lock. */
  distanceTolerance?: number;
}

/** Optional settings for `adjustTraverse()`. */
export interface TraverseOptions extends NetworkOptions {
  /** Starting Fixed Point coordinates (default: `{ east: 0, north: 0 }`). */
  startPoint?: Point2D;
  /** Optional ending Fixed Point for an open Traverse. When omitted, closes back onto `startPoint`. */
  endPoint?: Point2D;
}

/** Unadjusted or adjusted Misclosure vector for a Traverse. */
export interface Misclosure {
  east: number;
  north: number;
  distance: number;
}

/** Adjusted result for one Leg in a Traverse. */
export interface TraverseLegResult {
  bearing: MeasurementAdjustment;
  distance: MeasurementAdjustment;
  /** Local redundancy number for the Bearing Measurement (`null` when locked or non-L2). */
  bearingRedundancyNumber?: number | null;
  /** Baarda data-snooping `wTest` for the Bearing Measurement (`null` when locked, zero redundancy, or non-L2). */
  bearingWTest?: number | null;
  /** Local redundancy number for the distance Measurement (`null` when locked or non-L2). */
  distanceRedundancyNumber?: number | null;
  /** Baarda data-snooping `wTest` for the distance Measurement (`null` when locked, zero redundancy, or non-L2). */
  distanceWTest?: number | null;
}

/** Result returned by `adjustTraverse()`. */
export interface TraverseResult extends CoreDiagnostics {
  /** Adjusted Bearing and distance Measurements and Residuals for each Leg. */
  legs: TraverseLegResult[];
  /** Adjusted Station coordinates in Traverse order. */
  points: Point2D[];
  /** Gap between raw dead-reckoned end point and target Fixed Point before adjustment. */
  misclosureBefore: Misclosure;
  /** Remaining gap after adjustment (machine-precision zero for consistent station coordinates). */
  misclosureAfter: Misclosure;
  /**
   * Additive v1.1 statistical diagnostics.
   * `standardErrors` is keyed by adjusted Station name only (omitting Fixed Points).
   */
  stats?: AdjustmentStats<Record<string, { x: number; y: number }>>;
  /**
   * Additive v1.1 2D confidence error ellipses aligned 1-to-1 with `points`.
   * Fixed Points (`points[0]`, and `points[N]` on open traverses) are `null`.
   * Omitted under non-L2 losses or when covariance is unavailable.
   */
  errorEllipses?: Array<ErrorEllipse2D | null>;
}

// =============================================================================
// Angle & Geometry Helpers
// =============================================================================

/** Wrap any angle into `[0, 360)`. */
function normalizeBearing(degrees: number): number {
  const wrapped = ((degrees % 360) + 360) % 360;
  return wrapped === 360 ? 0 : wrapped;
}

/**
 * Wrap a bearing difference into `[-180, 180)` so crossings across `0° / 360°`
 * produce the shortest signed residual (e.g. `359.9 - 0.1` → `-0.2`).
 */
function wrapBearingDiff(differenceDegrees: number): number {
  return ((differenceDegrees % 360) + 540) % 360 - 180;
}

/** Compute Bearing in decimal degrees clockwise from North for `(dEast, dNorth)`. */
function bearingFromDelta(dEast: number, dNorth: number): number {
  return normalizeBearing(Math.atan2(dEast, dNorth) * RAD_TO_DEG);
}

/** Validate that a value is a finite `{ east, north }` point. */
function assertPoint2D(value: unknown, label: string): Point2D {
  if (typeof value !== 'object' || value === null) {
    throw new Error(`${label} must be an object with finite { east, north } numbers.`);
  }
  const candidate = value as Record<string, unknown>;
  if (typeof candidate['east'] !== 'number' || !Number.isFinite(candidate['east'])) {
    throw new Error(`${label}.east must be a finite number, got ${String(candidate['east'])}.`);
  }
  if (typeof candidate['north'] !== 'number' || !Number.isFinite(candidate['north'])) {
    throw new Error(`${label}.north must be a finite number, got ${String(candidate['north'])}.`);
  }
  return { east: candidate['east'], north: candidate['north'] };
}

/** Compute horizontal coordinate delta from observed Bearing and distance. */
function legDelta(bearingDeg: number, distance: number): Point2D {
  const rad = bearingDeg * DEG_TO_RAD;
  return {
    east: distance * Math.sin(rad),
    north: distance * Math.cos(rad),
  };
}

// =============================================================================
// Validation & Starting Coordinates
// =============================================================================

interface ValidatedLeg {
  index: number;
  from: string;
  to: string;
  bearing?: number;
  distance?: number;
  bearingTolerance: number;
  distanceTolerance: number;
}

function validateAndNormalizeNetwork(
  input: NetworkInput,
  options: NetworkOptions,
): {
  fixedPoints: Record<string, Point2D>;
  initialPoints: Record<string, Point2D>;
  legs: ValidatedLeg[];
  stationNames: string[];
  freeStationNames: string[];
  distanceScaling: DistanceScaling;
  lockBearings: boolean;
} {
  if (typeof input !== 'object' || input === null) {
    throw new Error('Network input must be a plain object with fixedPoints and legs.');
  }
  if (typeof input.fixedPoints !== 'object' || input.fixedPoints === null || Array.isArray(input.fixedPoints)) {
    throw new Error('fixedPoints must be an object mapping Station names to { east, north } coordinates.');
  }

  const fixedEntries = Object.entries(input.fixedPoints);
  if (fixedEntries.length === 0) {
    throw new Error('At least one Fixed Point is required in fixedPoints to anchor the Network.');
  }

  const fixedPoints: Record<string, Point2D> = {};
  for (const [name, coord] of fixedEntries) {
    if (!name.trim()) {
      throw new Error('Fixed Point names cannot be empty.');
    }
    fixedPoints[name] = assertPoint2D(coord, `fixedPoints["${name}"]`);
  }

  const initialPoints: Record<string, Point2D> = {};
  if (input.initialPoints !== undefined) {
    if (typeof input.initialPoints !== 'object' || input.initialPoints === null || Array.isArray(input.initialPoints)) {
      throw new Error('initialPoints must be an object mapping Station names to { east, north } coordinates.');
    }
    for (const [name, coord] of Object.entries(input.initialPoints)) {
      initialPoints[name] = assertPoint2D(coord, `initialPoints["${name}"]`);
    }
  }

  if (!Array.isArray(input.legs) || input.legs.length === 0) {
    throw new Error('legs must be a non-empty array of measured Legs.');
  }

  const distanceScaling = options.distanceScaling ?? 'absolute';
  if (distanceScaling !== 'absolute' && distanceScaling !== 'proportional') {
    throw new Error(
      `Invalid distanceScaling "${String(distanceScaling)}". Expected 'absolute' or 'proportional'.`,
    );
  }
  const lockBearings = options.lockBearings ?? false;
  if (typeof lockBearings !== 'boolean') {
    throw new Error(`lockBearings must be a boolean, got ${String(lockBearings)}.`);
  }

  const stationSet = new Set<string>(Object.keys(fixedPoints));
  const legs: ValidatedLeg[] = [];
  let hasAnyBearing = false;

  for (let i = 0; i < input.legs.length; i += 1) {
    const raw = input.legs[i];
    if (typeof raw !== 'object' || raw === null) {
      throw new Error(`Leg at index ${i} must be an object with { from, to, bearing?, distance? }.`);
    }
    if (typeof raw.from !== 'string' || !raw.from.trim()) {
      throw new Error(`Leg at index ${i} must have a non-empty "from" Station name.`);
    }
    if (typeof raw.to !== 'string' || !raw.to.trim()) {
      throw new Error(`Leg at index ${i} must have a non-empty "to" Station name.`);
    }
    if (raw.from === raw.to) {
      throw new Error(
        `Leg at index ${i} starts and ends at the same Station ("${raw.from}"), which is a zero-length Leg.`,
      );
    }

    const hasBearing = raw.bearing !== undefined;
    const hasDistance = raw.distance !== undefined;
    if (!hasBearing && !hasDistance) {
      throw new Error(
        `Leg at index ${i} (${raw.from} -> ${raw.to}) must include a bearing, a distance, or both.`,
      );
    }

    if (hasBearing) {
      if (typeof raw.bearing !== 'number' || !Number.isFinite(raw.bearing)) {
        throw new Error(
          `Leg at index ${i} (${raw.from} -> ${raw.to}) bearing must be a finite number, got ${String(raw.bearing)}.`,
        );
      }
      hasAnyBearing = true;
    }

    if (hasDistance) {
      if (typeof raw.distance !== 'number' || !Number.isFinite(raw.distance) || raw.distance <= 0) {
        throw new Error(
          `Leg at index ${i} (${raw.from} -> ${raw.to}) distance must be a positive finite number, got ${String(raw.distance)}.`,
        );
      }
    }

    const rawBearingTol = raw.bearingTolerance ?? DEFAULT_BEARING_TOLERANCE_DEG;
    if (typeof rawBearingTol !== 'number' || !Number.isFinite(rawBearingTol) || rawBearingTol < 0) {
      throw new Error(
        `Leg at index ${i} (${raw.from} -> ${raw.to}) bearingTolerance must be a non-negative finite number (use 0 to lock), got ${String(rawBearingTol)}.`,
      );
    }

    const rawDistanceTol = raw.distanceTolerance ?? DEFAULT_DISTANCE_TOLERANCE;
    if (typeof rawDistanceTol !== 'number' || !Number.isFinite(rawDistanceTol) || rawDistanceTol < 0) {
      throw new Error(
        `Leg at index ${i} (${raw.from} -> ${raw.to}) distanceTolerance must be a non-negative finite number (use 0 to lock), got ${String(rawDistanceTol)}.`,
      );
    }

    stationSet.add(raw.from);
    stationSet.add(raw.to);

    const validatedLeg: ValidatedLeg = {
      index: i,
      from: raw.from,
      to: raw.to,
      bearingTolerance: lockBearings ? 0 : rawBearingTol,
      distanceTolerance: rawDistanceTol,
    };
    if (hasBearing) {
      validatedLeg.bearing = normalizeBearing(raw.bearing!);
    }
    if (hasDistance) {
      validatedLeg.distance = raw.distance!;
    }
    legs.push(validatedLeg);
  }

  const stationNames = Array.from(stationSet);
  const freeStationNames = stationNames.filter((name) => !(name in fixedPoints));

  // Check connectivity from Fixed Points across the full undirected Leg graph
  // so disconnected components are caught with a clear message.
  const adjacency = new Map<string, string[]>();
  for (const name of stationNames) {
    adjacency.set(name, []);
  }
  for (const leg of legs) {
    adjacency.get(leg.from)!.push(leg.to);
    adjacency.get(leg.to)!.push(leg.from);
  }

  const reachable = new Set<string>(Object.keys(fixedPoints));
  const connQueue = Array.from(reachable);
  while (connQueue.length > 0) {
    const current = connQueue.shift()!;
    for (const neighbor of adjacency.get(current)!) {
      if (!reachable.has(neighbor)) {
        reachable.add(neighbor);
        connQueue.push(neighbor);
      }
    }
  }
  const disconnected = stationNames.filter((name) => !reachable.has(name));
  if (disconnected.length > 0) {
    throw new Error(
      `Disconnected Station(s) with no path to any Fixed Point: ${disconnected.join(', ')}.`,
    );
  }

  // Flag rotational under-constraint for distance-only Networks with only 1 Fixed Point.
  if (freeStationNames.length > 0 && fixedEntries.length < 2 && !hasAnyBearing) {
    throw new Error(
      'A distance-only Network with only one Fixed Point can rotate freely around that point. Add a second Fixed Point or at least one Bearing Measurement.',
    );
  }

  return {
    fixedPoints,
    initialPoints,
    legs,
    stationNames,
    freeStationNames,
    distanceScaling,
    lockBearings,
  };
}

/**
 * Automatically compute starting `(east, north)` guesses for free Stations via
 * BFS dead-reckoning from Fixed Points (and any user-supplied `initialPoints`).
 */
function computeInitialCoordinates(
  fixedPoints: Record<string, Point2D>,
  initialPoints: Record<string, Point2D>,
  legs: ValidatedLeg[],
  stationNames: string[],
): Record<string, Point2D> {
  const coords: Record<string, Point2D> = {};

  // Fixed Points always start at their exact coordinates
  for (const [name, point] of Object.entries(fixedPoints)) {
    coords[name] = { east: point.east, north: point.north };
  }
  // User-supplied starting guesses seed free Stations before BFS runs
  for (const [name, point] of Object.entries(initialPoints)) {
    if (!(name in fixedPoints)) {
      coords[name] = { east: point.east, north: point.north };
    }
  }

  // Build adjacency list using Legs that carry both Bearing and distance
  const deadReckonEdges = new Map<string, Array<{ target: string; dEast: number; dNorth: number }>>();
  for (const name of stationNames) {
    deadReckonEdges.set(name, []);
  }
  for (const leg of legs) {
    if (leg.bearing === undefined || leg.distance === undefined) {
      continue;
    }
    const delta = legDelta(leg.bearing, leg.distance);
    deadReckonEdges.get(leg.from)!.push({
      target: leg.to,
      dEast: delta.east,
      dNorth: delta.north,
    });
    deadReckonEdges.get(leg.to)!.push({
      target: leg.from,
      dEast: -delta.east,
      dNorth: -delta.north,
    });
  }

  const queue = Object.keys(coords);
  while (queue.length > 0) {
    const current = queue.shift()!;
    const currentPt = coords[current]!;
    for (const edge of deadReckonEdges.get(current)!) {
      if (!(edge.target in coords)) {
        coords[edge.target] = {
          east: currentPt.east + edge.dEast,
          north: currentPt.north + edge.dNorth,
        };
        queue.push(edge.target);
      }
    }
  }

  const unresolved = stationNames.filter((name) => !(name in coords));
  if (unresolved.length > 0) {
    throw new Error(
      `Could not automatically compute starting coordinates for Station(s): ${unresolved.join(', ')}. Provide initialPoints for them or connect them with Bearing + distance Legs.`,
    );
  }

  return coords;
}

// =============================================================================
// Public API: adjustNetwork & adjustTraverse
// =============================================================================

interface MeasurementDescriptor {
  kind: 'bearing' | 'distance';
  legIndex: number;
  from: string;
  to: string;
  observed: number;
  tolerance: number;
}

/**
 * Adjust a 2D planar Easting/Northing surveying Network (including multi-loop
 * blocks with cross-ties) using weighted least squares (`'l2'`), least absolute
 * error (`'l1'`), or Huber loss.
 *
 * Examples:
 * ```ts
 * const result = adjustNetwork({
 *   fixedPoints: { A: { east: 0, north: 0 } },
 *   legs: [
 *     { from: 'A', to: 'B', bearing: 0, distance: 100 },
 *     { from: 'B', to: 'C', bearing: 90, distance: 100 },
 *     { from: 'C', to: 'A', bearing: 225, distance: 141.45 },
 *   ],
 * });
 * ```
 */
export function adjustNetwork(
  input: NetworkInput,
  options: NetworkOptions = {},
): NetworkResult {
  // Step 1: Validate inputs and build Station index
  const {
    fixedPoints,
    initialPoints,
    legs,
    stationNames,
    freeStationNames,
    distanceScaling,
  } = validateAndNormalizeNetwork(input, options);

  // Step 2: Compute starting (east, north) coordinates via BFS dead-reckoning
  const initialCoords = computeInitialCoordinates(fixedPoints, initialPoints, legs, stationNames);

  // Step 3: Compute reference length for proportional distance scaling
  let meanDistance = 1;
  if (distanceScaling === 'proportional') {
    let totalDistance = 0;
    let distanceCount = 0;
    for (const leg of legs) {
      if (leg.distance !== undefined) {
        totalDistance += leg.distance;
        distanceCount += 1;
      }
    }
    if (distanceCount > 0) {
      meanDistance = totalDistance / distanceCount;
    }
  }

  // Step 4: Flatten all Bearing and distance Measurements into parallel solver arrays
  const descriptors: MeasurementDescriptor[] = [];
  const measurements: number[] = [];
  const tolerances: number[] = [];

  for (const leg of legs) {
    if (leg.bearing !== undefined) {
      descriptors.push({
        kind: 'bearing',
        legIndex: leg.index,
        from: leg.from,
        to: leg.to,
        observed: leg.bearing,
        tolerance: leg.bearingTolerance,
      });
      measurements.push(leg.bearing);
      tolerances.push(leg.bearingTolerance);
    }
    if (leg.distance !== undefined) {
      const effectiveTol =
        leg.distanceTolerance === 0
          ? 0
          : distanceScaling === 'proportional'
            ? leg.distanceTolerance * (leg.distance / meanDistance)
            : leg.distanceTolerance;

      descriptors.push({
        kind: 'distance',
        legIndex: leg.index,
        from: leg.from,
        to: leg.to,
        observed: leg.distance,
        tolerance: effectiveTol,
      });
      measurements.push(leg.distance);
      tolerances.push(effectiveTol);
    }
  }

  const freeIndex = new Map<string, number>();
  freeStationNames.forEach((name, idx) => {
    freeIndex.set(name, idx);
  });

  /** Resolve a Station's coordinates from the parameter vector (or Fixed Point table). */
  const getCoords = (name: string, params: number[]): Point2D => {
    const idx = freeIndex.get(name);
    if (idx === undefined) {
      return fixedPoints[name]!;
    }
    return {
      east: params[2 * idx]!,
      north: params[2 * idx + 1]!,
    };
  };

  const predict = (params: number[]): number[] => {
    const out = new Array<number>(descriptors.length);
    for (let i = 0; i < descriptors.length; i += 1) {
      const desc = descriptors[i]!;
      const pFrom = getCoords(desc.from, params);
      const pTo = getCoords(desc.to, params);
      const dEast = pTo.east - pFrom.east;
      const dNorth = pTo.north - pFrom.north;
      const dist = Math.hypot(dEast, dNorth);
      if (dist <= MIN_LEG_LENGTH) {
        throw new Error(
          `Stations "${desc.from}" and "${desc.to}" collapsed to the same location (zero-length Leg).`,
        );
      }
      out[i] = desc.kind === 'distance' ? dist : bearingFromDelta(dEast, dNorth);
    }
    return out;
  };

  const residualFn = (predicted: number[], observed: number[]): number[] => {
    const residuals = new Array<number>(descriptors.length);
    for (let i = 0; i < descriptors.length; i += 1) {
      const diff = predicted[i]! - observed[i]!;
      residuals[i] = descriptors[i]!.kind === 'bearing' ? wrapBearingDiff(diff) : diff;
    }
    return residuals;
  };

  const numParams = freeStationNames.length * 2;
  const jacobian = (params: number[]): number[][] => {
    const rows: number[][] = new Array(descriptors.length);
    for (let i = 0; i < descriptors.length; i += 1) {
      const desc = descriptors[i]!;
      const row = new Array<number>(numParams).fill(0);
      const pFrom = getCoords(desc.from, params);
      const pTo = getCoords(desc.to, params);
      const dEast = pTo.east - pFrom.east;
      const dNorth = pTo.north - pFrom.north;
      const distSq = dEast * dEast + dNorth * dNorth;
      const dist = Math.sqrt(distSq);
      if (dist <= MIN_LEG_LENGTH) {
        throw new Error(
          `Stations "${desc.from}" and "${desc.to}" collapsed to the same location (zero-length Leg).`,
        );
      }

      // Exact analytic derivatives with respect to `to` (negated for `from`):
      // - Distance: ∂d/∂E_B = ΔE/d, ∂d/∂N_B = ΔN/d
      // - Bearing (deg CW from North): ∂θ/∂E_B = (180/π)(ΔN/d²), ∂θ/∂N_B = (180/π)(-ΔE/d²)
      const dToEast =
        desc.kind === 'distance' ? dEast / dist : RAD_TO_DEG * (dNorth / distSq);
      const dToNorth =
        desc.kind === 'distance' ? dNorth / dist : RAD_TO_DEG * (-dEast / distSq);

      const fromIdx = freeIndex.get(desc.from);
      if (fromIdx !== undefined) {
        row[2 * fromIdx] = -dToEast;
        row[2 * fromIdx + 1] = -dToNorth;
      }
      const toIdx = freeIndex.get(desc.to);
      if (toIdx !== undefined) {
        row[2 * toIdx] = dToEast;
        row[2 * toIdx + 1] = dToNorth;
      }
      rows[i] = row;
    }
    return rows;
  };

  // Step 5: Handle degenerate case where every Station is a Fixed Point
  let finalParams: number[] = [];
  let predicted: number[];
  let residuals: number[];
  let cost: number;
  let converged: boolean;
  let stopReason: NetworkResult['stopReason'];
  let iterations: number;
  let stats: NetworkResult['stats'];
  let errorEllipses: NetworkResult['errorEllipses'];
  let redundancyNumbers: Array<number | null> = new Array<number | null>(descriptors.length).fill(null);
  let wTests: Array<number | null> = new Array<number | null>(descriptors.length).fill(null);

  if (freeStationNames.length === 0) {
    // Validate solver options (including loss, Huber k, covarianceScale, confidence)
    // even when no iterations run
    const normalized = normalizeOptions(options);
    predicted = predict([]);
    residuals = residualFn(predicted, measurements);
    const isLocked = tolerances.map((tol) => tol === 0);
    cost = computeReportedCost(
      residuals,
      tolerances,
      isLocked,
      normalized.lossType,
      normalized.huberK,
    );
    converged = true;
    stopReason = 'gradient-tolerance';
    iterations = 0;

    const freeCount = isLocked.filter((locked) => !locked).length;
    stats = { degreesOfFreedom: freeCount };

    if (normalized.lossType === 'l2') {
      if (freeCount > 0) {
        const varianceFactor = cost / freeCount;
        stats.varianceFactor = varianceFactor;
        stats.sigma0 = Math.sqrt(varianceFactor);
        stats.chiSquare = computeChiSquareTest(cost, freeCount, normalized.confidence);
      }
      // With zero unknown parameters, leverage h_i = 0 so every free observation has r_i = 1
      for (let i = 0; i < descriptors.length; i += 1) {
        if (!isLocked[i]) {
          redundancyNumbers[i] = 1;
          wTests[i] = tolerances[i]! > 0 ? residuals[i]! / tolerances[i]! : null;
        }
      }
    }
  } else {
    const initialParams = new Array<number>(numParams);
    freeStationNames.forEach((name, idx) => {
      const pt = initialCoords[name]!;
      initialParams[2 * idx] = pt.east;
      initialParams[2 * idx + 1] = pt.north;
    });

    const solverOptions: SolverOptions = {};
    if (options.loss !== undefined) solverOptions.loss = options.loss;
    if (options.maxIterations !== undefined) solverOptions.maxIterations = options.maxIterations;
    if (options.costTolerance !== undefined) solverOptions.costTolerance = options.costTolerance;
    if (options.stepTolerance !== undefined) solverOptions.stepTolerance = options.stepTolerance;
    if (options.gradientTolerance !== undefined) solverOptions.gradientTolerance = options.gradientTolerance;
    if (options.initialDamping !== undefined) solverOptions.initialDamping = options.initialDamping;
    if (options.covarianceScale !== undefined) solverOptions.covarianceScale = options.covarianceScale;
    if (options.confidence !== undefined) solverOptions.confidence = options.confidence;

    const solved = solveLeastSquares({
      initialParams,
      measurements,
      tolerances,
      predict,
      jacobian,
      residualFn,
      options: solverOptions,
    });

    finalParams = solved.params;
    predicted = solved.predicted;
    residuals = solved.residuals;
    cost = solved.cost;
    converged = solved.converged;
    stopReason = solved.stopReason;
    iterations = solved.iterations;
    if (solved.redundancyNumbers) {
      redundancyNumbers = solved.redundancyNumbers;
    }
    if (solved.wTests) {
      wTests = solved.wTests;
    }

    if (solved.stats) {
      const confidence = options.confidence ?? 0.95;
      const keyedStats: AdjustmentStats<Record<string, { x: number; y: number }>> = {
        degreesOfFreedom: solved.stats.degreesOfFreedom,
        ...(solved.stats.covarianceScale !== undefined
          ? { covarianceScale: solved.stats.covarianceScale }
          : {}),
        ...(solved.stats.varianceFactor !== undefined
          ? { varianceFactor: solved.stats.varianceFactor }
          : {}),
        ...(solved.stats.sigma0 !== undefined ? { sigma0: solved.stats.sigma0 } : {}),
        ...(solved.stats.chiSquare !== undefined ? { chiSquare: solved.stats.chiSquare } : {}),
        ...(solved.stats.covariance !== undefined ? { covariance: solved.stats.covariance } : {}),
      };

      // Map standard errors and 2D error ellipses for adjusted free Stations only
      // (strictly omitting Fixed Points).
      if (solved.stats.standardErrors !== undefined) {
        const standardErrors: Record<string, { x: number; y: number }> = {};
        freeStationNames.forEach((name, idx) => {
          standardErrors[name] = {
            x: solved.stats!.standardErrors![2 * idx]!,
            y: solved.stats!.standardErrors![2 * idx + 1]!,
          };
        });
        keyedStats.standardErrors = standardErrors;
      }

      if (solved.stats.covariance !== undefined) {
        const cov = solved.stats.covariance;
        const ellipses: Record<string, ErrorEllipse2D> = {};
        freeStationNames.forEach((name, idx) => {
          const eIdx = 2 * idx;
          const nIdx = 2 * idx + 1;
          const varE = Math.max(0, cov[eIdx]![eIdx]!);
          const varN = Math.max(0, cov[nIdx]![nIdx]!);
          const covEN = cov[eIdx]![nIdx]!;
          ellipses[name] = computeErrorEllipse2D(varE, varN, covEN, confidence);
        });
        errorEllipses = ellipses;
      }

      stats = keyedStats;
    }
  }

  // Step 6: Assemble friendly result objects
  const points: Record<string, Point2D> = {};
  for (const name of stationNames) {
    points[name] = getCoords(name, finalParams);
  }

  const legResults: NetworkLegResult[] = legs.map((leg) => ({
    from: leg.from,
    to: leg.to,
    bearingRedundancyNumber: null,
    bearingWTest: null,
    distanceRedundancyNumber: null,
    distanceWTest: null,
  }));

  for (let i = 0; i < descriptors.length; i += 1) {
    const desc = descriptors[i]!;
    const targetLeg = legResults[desc.legIndex]!;
    const adjustment: MeasurementAdjustment = {
      observed: desc.observed,
      adjusted: predicted[i]!,
      residual: residuals[i]!,
      standardizedResidual: computeStandardizedResidual(residuals[i]!, desc.tolerance),
    };
    if (desc.kind === 'bearing') {
      targetLeg.bearing = adjustment;
      targetLeg.bearingRedundancyNumber = redundancyNumbers[i] ?? null;
      targetLeg.bearingWTest = wTests[i] ?? null;
    } else {
      targetLeg.distance = adjustment;
      targetLeg.distanceRedundancyNumber = redundancyNumbers[i] ?? null;
      targetLeg.distanceWTest = wTests[i] ?? null;
    }
  }

  return {
    points,
    legs: legResults,
    cost,
    converged,
    stopReason,
    iterations,
    ...(stats !== undefined ? { stats } : {}),
    ...(errorEllipses !== undefined ? { errorEllipses } : {}),
  };
}

/**
 * Compute raw or adjusted Traverse Misclosure against the target Fixed Point.
 */
function computeMisclosure(
  start: Point2D,
  target: Point2D,
  legs: ReadonlyArray<{ bearing: number; distance: number }>,
): Misclosure {
  let east = start.east;
  let north = start.north;
  for (const leg of legs) {
    const delta = legDelta(leg.bearing, leg.distance);
    east += delta.east;
    north += delta.north;
  }
  const dEast = east - target.east;
  const dNorth = north - target.north;
  return {
    east: dEast,
    north: dNorth,
    distance: Math.hypot(dEast, dNorth),
  };
}

/**
 * Adjust a single closed or open surveying Traverse using `adjustNetwork()`.
 *
 * By default, closes back onto `startPoint` (default `{ east: 0, north: 0 }`)
 * with auto-named Stations `P1..Pn`. Pass `endPoint` to adjust an open Traverse
 * between two known Fixed Points.
 *
 * Examples:
 * ```ts
 * const result = adjustTraverse([
 *   { bearing: 0, distance: 100.02 },
 *   { bearing: 90, distance: 100.02 },
 *   { bearing: 180, distance: 100.02 },
 *   { bearing: 270, distance: 100.02 },
 * ]);
 * ```
 */
export function adjustTraverse(
  legs: TraverseLegInput[],
  options: TraverseOptions = {},
): TraverseResult {
  if (!Array.isArray(legs) || legs.length === 0) {
    throw new Error('adjustTraverse() requires a non-empty array of Traverse Legs.');
  }

  const startPoint = options.startPoint
    ? assertPoint2D(options.startPoint, 'startPoint')
    : { east: 0, north: 0 };
  const isOpen = options.endPoint !== undefined;
  const endPoint = isOpen ? assertPoint2D(options.endPoint, 'endPoint') : startPoint;

  if (!isOpen && legs.length < 2) {
    throw new Error('A closed Traverse requires at least 2 Legs.');
  }

  // Validate that every Traverse Leg carries both a finite bearing and positive distance
  // before computing `misclosureBefore`.
  const normalizedLegs: NetworkLegInput[] = [];
  const stationCount = isOpen ? legs.length + 1 : legs.length;
  const stationName = (index: number): string => `P${index + 1}`;

  for (let i = 0; i < legs.length; i += 1) {
    const leg = legs[i];
    if (typeof leg !== 'object' || leg === null) {
      throw new Error(`Traverse Leg at index ${i} must be an object with { bearing, distance }.`);
    }
    if (typeof leg.bearing !== 'number' || !Number.isFinite(leg.bearing)) {
      throw new Error(
        `Traverse Leg at index ${i} bearing must be a finite number, got ${String(leg.bearing)}.`,
      );
    }
    if (typeof leg.distance !== 'number' || !Number.isFinite(leg.distance) || leg.distance <= 0) {
      throw new Error(
        `Traverse Leg at index ${i} distance must be a positive finite number, got ${String(leg.distance)}.`,
      );
    }

    const from = stationName(i);
    const to = isOpen ? stationName(i + 1) : stationName((i + 1) % legs.length);
    const netLeg: NetworkLegInput = {
      from,
      to,
      bearing: leg.bearing,
      distance: leg.distance,
    };
    if (leg.bearingTolerance !== undefined) netLeg.bearingTolerance = leg.bearingTolerance;
    if (leg.distanceTolerance !== undefined) netLeg.distanceTolerance = leg.distanceTolerance;
    normalizedLegs.push(netLeg);
  }

  const fixedPoints: Record<string, Point2D> = {
    [stationName(0)]: startPoint,
  };
  if (isOpen) {
    fixedPoints[stationName(legs.length)] = endPoint;
  }

  const networkOptions: NetworkOptions = {};
  if (options.lockBearings !== undefined) networkOptions.lockBearings = options.lockBearings;
  if (options.distanceScaling !== undefined) networkOptions.distanceScaling = options.distanceScaling;
  if (options.loss !== undefined) networkOptions.loss = options.loss;
  if (options.maxIterations !== undefined) networkOptions.maxIterations = options.maxIterations;
  if (options.costTolerance !== undefined) networkOptions.costTolerance = options.costTolerance;
  if (options.stepTolerance !== undefined) networkOptions.stepTolerance = options.stepTolerance;
  if (options.gradientTolerance !== undefined) networkOptions.gradientTolerance = options.gradientTolerance;
  if (options.initialDamping !== undefined) networkOptions.initialDamping = options.initialDamping;
  if (options.covarianceScale !== undefined) networkOptions.covarianceScale = options.covarianceScale;
  if (options.confidence !== undefined) networkOptions.confidence = options.confidence;

  const networkResult = adjustNetwork({ fixedPoints, legs: normalizedLegs }, networkOptions);

  const misclosureBefore = computeMisclosure(startPoint, endPoint, legs);
  const adjustedLegResults: TraverseLegResult[] = networkResult.legs.map((leg) => ({
    bearing: leg.bearing!,
    distance: leg.distance!,
    bearingRedundancyNumber: leg.bearingRedundancyNumber ?? null,
    bearingWTest: leg.bearingWTest ?? null,
    distanceRedundancyNumber: leg.distanceRedundancyNumber ?? null,
    distanceWTest: leg.distanceWTest ?? null,
  }));
  const misclosureAfter = computeMisclosure(
    startPoint,
    endPoint,
    adjustedLegResults.map((leg) => ({
      bearing: leg.bearing.adjusted,
      distance: leg.distance.adjusted,
    })),
  );

  const points: Point2D[] = [];
  for (let i = 0; i < stationCount; i += 1) {
    points.push(networkResult.points[stationName(i)]!);
  }

  let errorEllipses: Array<ErrorEllipse2D | null> | undefined;
  if (networkResult.errorEllipses !== undefined) {
    errorEllipses = [];
    for (let i = 0; i < stationCount; i += 1) {
      const name = stationName(i);
      errorEllipses.push(name in fixedPoints ? null : (networkResult.errorEllipses[name] ?? null));
    }
  }

  return {
    legs: adjustedLegResults,
    points,
    misclosureBefore,
    misclosureAfter,
    cost: networkResult.cost,
    converged: networkResult.converged,
    stopReason: networkResult.stopReason,
    iterations: networkResult.iterations,
    ...(networkResult.stats !== undefined ? { stats: networkResult.stats } : {}),
    ...(errorEllipses !== undefined ? { errorEllipses } : {}),
  };
}
