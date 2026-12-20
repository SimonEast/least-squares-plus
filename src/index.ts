/**
 * Public entry point for `least-squares-plus`.
 *
 * Pure ES2022 TypeScript with zero runtime dependencies and zero Node-only
 * imports, running identically in Node.js and modern browsers.
 */

export const VERSION = '1.0.0';

export { adjust } from './adjust.js';
export type { AdjustInput, AdjustInputEntry, AdjustResult } from './adjust.js';

export { dms, toDms } from './dms.js';

export { adjustNetwork, adjustTraverse } from './surveying.js';
export type {
  DistanceScaling,
  MeasurementAdjustment,
  Misclosure,
  NetworkInput,
  NetworkLegInput,
  NetworkLegResult,
  NetworkOptions,
  NetworkResult,
  Point2D,
  TraverseLegInput,
  TraverseLegResult,
  TraverseOptions,
  TraverseResult,
} from './surveying.js';

export type {
  CoreDiagnostics,
  LossFunction,
  SolverOptions,
  StopReason,
} from './core/solver.js';
