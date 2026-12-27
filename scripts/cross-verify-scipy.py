#!/usr/bin/env python3
"""
Independent cross-library verification script for `least-squares-plus`.

Compares `dist/index.js` (via Node.js) against independent gold-standard
implementations in Python:
  - NumPy (`numpy.polyfit`, normal equations, `numpy.median`, `numpy.linalg.svd`)
  - SciPy (`scipy.optimize.least_squares`, `scipy.optimize.linprog` HiGHS LP)

Usage:
  npm run build
  python3 scripts/cross-verify-scipy.py
  python3 scripts/cross-verify-scipy.py --json   # emit machine-readable JSON

Zero runtime dependencies are added to package.json; this script is a
standalone developer/CI verification tool.
"""

from __future__ import annotations

import json
import math
import os
import shutil
import subprocess
import sys
from typing import Any

import numpy as np
import scipy
from scipy.optimize import curve_fit, least_squares, linprog
from scipy.stats import chi2


NODE_SCRIPT = r"""
import {
  adjust,
  adjustNetwork,
  adjustRightTriangle,
  adjustTraverse,
  fitLinear,
  fitLinearL1,
  fitNonlinear,
  fitPolygon,
  fitPolynomial,
} from './dist/index.js';
import {
  computeConstrainedCovarianceQR,
  computeCovarianceQR,
} from './dist/core/linalg.js';
import {
  chiSquareCritical,
  chiSquarePValue,
  computeErrorEllipse2D,
  computeRedundancyAndWTest,
} from './dist/core/stats.js';

const input = JSON.parse(process.argv[1]);

const out = {
  // 1. Linear L2 (unweighted & weighted)
  linearUnweighted: fitLinear(input.linearUnweighted.data),
  linearWeighted: fitLinear(input.linearWeighted.data, {
    tolerances: input.linearWeighted.tolerances,
  }),
  linearWeightedPost: fitLinear(input.linearWeighted.data, {
    tolerances: input.linearWeighted.tolerances,
    covarianceScale: 'a-posteriori',
  }),

  // 2. Polynomial L2 (degrees 2, 3, 5)
  poly2: fitPolynomial(input.poly2.data, { degree: 2 }),
  poly2Post: fitPolynomial(input.poly2.data, { degree: 2, covarianceScale: 'a-posteriori' }),
  poly3: fitPolynomial(input.poly3.data, { degree: 3 }),
  poly5: fitPolynomial(input.poly5.data, { degree: 5 }),

  // 3. Linear & 1D L1
  l1Median: adjust(input.l1Median.inputs, ([m]) => input.l1Median.values.slice(1).map(() => m), { loss: 'l1' }),
  linearL1: fitLinearL1(input.linearL1.data),

  // 4. Huber (k = 1.345)
  linearHuber: fitLinear(input.linearHuber.data, {
    loss: { type: 'huber', k: 1.345 },
  }),

  // 5. Nonlinear curve (exponential decay: a * exp(-b * x) + c)
  nonlinear: fitNonlinear({
    x: input.nonlinear.x,
    y: input.nonlinear.y,
    initialParams: input.nonlinear.initialParams,
    model: (x, [a, b, c]) => a * Math.exp(-b * x) + c,
  }),
  nonlinearPost: fitNonlinear({
    x: input.nonlinear.x,
    y: input.nonlinear.y,
    initialParams: input.nonlinear.initialParams,
    model: (x, [a, b, c]) => a * Math.exp(-b * x) + c,
    covarianceScale: 'a-posteriori',
  }),

  // 6. Right triangle (locked hypotenuse & all free, a-priori & a-posteriori)
  triLocked: adjustRightTriangle(input.triLocked),
  triFree: adjustRightTriangle(input.triFree),
  triFreePost: adjustRightTriangle(input.triFree, { covarianceScale: 'a-posteriori', confidence: 0.99 }),
  triLockedPost: adjustRightTriangle(input.triLocked, { covarianceScale: 'a-posteriori', confidence: 0.95 }),

  // 7. Closed traverse (absolute, proportional, lockBearings) & multi-loop network
  traverseAbs: adjustTraverse(input.traverse.legs, { startPoint: input.traverse.startPoint }),
  traverseAbsPost: adjustTraverse(input.traverse.legs, {
    startPoint: input.traverse.startPoint,
    covarianceScale: 'a-posteriori',
    confidence: 0.99,
  }),
  traverseProp: adjustTraverse(input.traverse.legs, {
    startPoint: input.traverse.startPoint,
    distanceScaling: 'proportional',
  }),
  traverseLockBearings: adjustTraverse(input.traverse.legs, {
    startPoint: input.traverse.startPoint,
    lockBearings: true,
  }),
  network: adjustNetwork(input.network),
  networkPost: adjustNetwork(input.network, { covarianceScale: 'a-posteriori', confidence: 0.99 }),

  // 8. Rigid polygon best-fit (L2 & Huber)
  polygonL2: fitPolygon(input.polygonL2),
  polygonL2Post: fitPolygon(input.polygonL2, { covarianceScale: 'a-posteriori' }),
  polygonHuber: fitPolygon(input.polygonHuber, { loss: { type: 'huber', k: 1.345 } }),

  // 9. v1.1 Core Stats & Linear Algebra primitives
  chiSquarePValues: input.stats.chiSquarePValueCases.map(([stat, df]) => chiSquarePValue(stat, df)),
  chiSquareCriticals: input.stats.chiSquareCriticalCases.map(([df, p]) => chiSquareCritical(df, p)),
  covarianceQR: computeCovarianceQR(input.stats.Jw),
  constrainedCovarianceQR: computeConstrainedCovarianceQR(
    input.stats.constrainedJw,
    input.stats.constraintC,
  ),
  errorEllipses: input.stats.ellipses.map((e) =>
    computeErrorEllipse2D(e.varE, e.varN, e.covEN, e.confidence),
  ),
  redundancyWTest: computeRedundancyAndWTest(
    input.stats.Jw,
    input.stats.residualsFree,
    input.stats.tolerancesFree,
    computeCovarianceQR(input.stats.Jw),
  ),
};

// Strip functions before JSON serialization
function clean(val) {
  if (Array.isArray(val)) return val.map(clean);
  if (val && typeof val === 'object') {
    const obj = {};
    for (const [k, v] of Object.entries(val)) {
      if (typeof v !== 'function') obj[k] = clean(v);
    }
    return obj;
  }
  return val;
}

console.log(JSON.stringify(clean(out)));
"""


def find_node() -> str:
    node = shutil.which("node")
    if node:
        return node
    fallback = "/home/spark/.local/node22/bin/node"
    if os.path.exists(fallback):
        return fallback
    raise RuntimeError("node executable not found on PATH")


def wrap_angle_deg(delta: float) -> float:
    """Wrap angle difference to (-180, 180]."""
    return (delta + 180.0) % 360.0 - 180.0


def bearing_and_distance(p_from: np.ndarray, p_to: np.ndarray) -> tuple[float, float]:
    de = p_to[0] - p_from[0]
    dn = p_to[1] - p_from[1]
    dist = math.hypot(de, dn)
    bearing = math.degrees(math.atan2(de, dn)) % 360.0
    return bearing, dist


def kabsch_2d_cw(measured: np.ndarray, target: np.ndarray) -> tuple[float, float, float]:
    """Exact 2D Kabsch / Procrustes SVD rigid transform (clockwise rotation from North)."""
    cm = measured.mean(axis=0)
    ct = target.mean(axis=0)
    pm = measured - cm
    pt = target - ct
    # Maximize trace(R^T H) where R @ pm.T aligns to pt.T (standard 2x2 SVD)
    H = pm.T @ pt
    U, _, Vt = np.linalg.svd(H)
    R_std = Vt.T @ U.T
    if np.linalg.det(R_std) < 0:
        Vt[-1, :] *= -1.0
        R_std = Vt.T @ U.T
    # Our clockwise convention:
    #   e' =  e cos(theta) + n sin(theta) + se
    #   n' = -e sin(theta) + n cos(theta) + sn
    # So R_std = [[cos, sin], [-sin, cos]]
    theta_rad = math.atan2(R_std[0, 1], R_std[0, 0])
    theta_deg = math.degrees(theta_rad)
    shift = ct - (R_std @ cm)
    return float(shift[0]), float(shift[1]), float(theta_deg)


def build_test_inputs() -> dict[str, Any]:
    return {
        "linearUnweighted": {
            "data": {
                "x": [1.0, 2.0, 3.0, 4.0, 5.0, 6.0],
                "y": [2.1, 4.05, 5.9, 8.15, 9.8, 12.2],
            }
        },
        "linearWeighted": {
            "data": {
                "x": [0.0, 1.0, 2.0, 3.0, 4.0, 5.0],
                "y": [1.02, 2.95, 5.1, 6.9, 9.5, 11.01],
            },
            "tolerances": [0.05, 0.1, 0.2, 0.1, 0.8, 0.05],
        },
        "poly2": {
            "data": {
                "x": [-2.0, -1.0, 0.0, 1.0, 2.0, 3.0, 4.0],
                "y": [11.1, 5.9, 3.1, 2.0, 3.2, 5.8, 11.3],
            }
        },
        "poly3": {
            "data": {
                "x": [-2.0, -1.0, 0.0, 1.0, 2.0, 3.0, 4.0, 5.0],
                "y": [-3.2, 1.9, 2.1, 0.8, 1.2, 7.1, 21.3, 45.8],
            }
        },
        "poly5": {
            "data": {
                "x": [-2.0, -1.5, -1.0, -0.5, 0.0, 0.5, 1.0, 1.5, 2.0, 2.5],
                "y": [0.55, 0.21, 0.78, 0.92, 1.02, 1.15, 1.88, 3.10, 4.55, 6.12],
            }
        },
        "l1Median": {
            "values": [10.0, 10.2, 10.1, 9.9, 15.0],
            "inputs": [10.0, 10.2, 10.1, 9.9, 15.0],
        },
        "linearL1": {
            "data": {
                "x": [1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0],
                "y": [3.0, 5.0, 7.0, 9.0, 11.0, 13.0, 30.0],  # strong outlier at x=7
            }
        },
        "linearHuber": {
            "data": {
                "x": [1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 7.0],
                "y": [3.05, 4.95, 7.02, 8.98, 11.04, 12.96, 25.0],  # outlier at x=7
            }
        },
        "nonlinear": {
            "x": [0.0, 1.0, 2.0, 3.0, 4.0, 5.0, 6.0, 8.0],
            "y": [5.12, 3.81, 2.86, 2.25, 1.84, 1.52, 1.32, 1.10],
            "initialParams": [4.0, 0.3, 1.0],
        },
        "triLocked": {
            "a": {"value": 3.0, "tolerance": 0.1},
            "b": {"value": 4.1, "tolerance": 0.1},
            "c": {"value": 5.0, "tolerance": 0.0},
        },
        "triFree": {
            "a": {"value": 3.02, "tolerance": 0.1},
            "b": {"value": 4.08, "tolerance": 0.1},
            "c": {"value": 4.95, "tolerance": 0.05},
        },
        "traverse": {
            "startPoint": {"east": 100.0, "north": 200.0},
            "legs": [
                {"bearing": 90.02, "distance": 100.03, "bearingTolerance": 0.05, "distanceTolerance": 0.02},
                {"bearing": 180.04, "distance": 50.02, "bearingTolerance": 0.05, "distanceTolerance": 0.02},
                {"bearing": 269.97, "distance": 100.01, "bearingTolerance": 0.05, "distanceTolerance": 0.02},
                {"bearing": 359.95, "distance": 49.98, "bearingTolerance": 0.05, "distanceTolerance": 0.02},
            ],
        },
        "network": {
            "fixedPoints": {
                "A": {"east": 0.0, "north": 0.0},
            },
            "legs": [
                {"from": "A", "to": "B", "bearing": 90.01, "distance": 100.02, "bearingTolerance": 0.05, "distanceTolerance": 0.02},
                {"from": "B", "to": "C", "bearing": 0.02, "distance": 100.01, "bearingTolerance": 0.05, "distanceTolerance": 0.02},
                {"from": "C", "to": "D", "bearing": 269.98, "distance": 100.03, "bearingTolerance": 0.05, "distanceTolerance": 0.02},
                {"from": "D", "to": "A", "bearing": 179.99, "distance": 100.01, "bearingTolerance": 0.05, "distanceTolerance": 0.02},
                {"from": "A", "to": "C", "bearing": 45.01, "distance": 141.43, "bearingTolerance": 0.05, "distanceTolerance": 0.025},
                {"from": "B", "to": "E", "bearing": 90.02, "distance": 100.01, "bearingTolerance": 0.05, "distanceTolerance": 0.02},
                {"from": "E", "to": "F", "bearing": 359.99, "distance": 100.02, "bearingTolerance": 0.05, "distanceTolerance": 0.02},
                {"from": "F", "to": "C", "bearing": 270.01, "distance": 99.98, "bearingTolerance": 0.05, "distanceTolerance": 0.02},
            ],
        },
        "polygonL2": {
            "measured": [
                {"east": 0.0, "north": 0.0},
                {"east": 10.0, "north": 0.0},
                {"east": 10.0, "north": 5.0},
                {"east": 0.0, "north": 5.0},
            ],
            "target": [
                {"east": 100.12, "north": 200.05},
                {"east": 108.61, "north": 195.02},
                {"east": 111.15, "north": 199.31},
                {"east": 102.58, "north": 204.39},
            ],
        },
        "polygonHuber": {
            "measured": [
                {"east": 0.0, "north": 0.0, "tolerance": 0.2},
                {"east": 10.0, "north": 0.0, "tolerance": 0.2},
                {"east": 10.0, "north": 5.0, "tolerance": 0.2},
                {"east": 0.0, "north": 5.0, "tolerance": 0.2},
                {"east": 5.0, "north": 2.5, "tolerance": 0.2},
            ],
            "target": [
                {"east": 10.02, "north": 20.01},
                {"east": 20.01, "north": 19.99},
                {"east": 19.99, "north": 25.02},
                {"east": 10.01, "north": 25.01},
                {"east": 15.0, "north": 25.5},  # 3.0 unit outlier in north
            ],
        },
        "stats": {
            "chiSquarePValueCases": [
                [3.841458820694124, 1],
                [5.991464547107979, 2],
                [11.070497693516351, 5],
                [10.0, 10],
                [67.5048065495412, 50],
                [233.99426889232492, 200],
            ],
            "chiSquareCriticalCases": [
                [1, 0.90],
                [1, 0.95],
                [1, 0.99],
                [2, 0.95],
                [5, 0.95],
                [10, 0.001],
                [10, 0.95],
                [50, 0.95],
                [200, 0.95],
                [500, 0.999],
            ],
            "Jw": [
                [10.0, 0.0, 2.0],
                [0.0, 12.0, -3.0],
                [5.0, 4.0, 1.0],
                [-2.0, 8.0, 6.0],
                [3.0, -5.0, 4.0],
            ],
            "residualsFree": [0.02, -0.015, 0.03, -0.01, 0.025],
            "tolerancesFree": [0.1, 0.08, 0.12, 0.09, 0.11],
            "constrainedJw": [
                [10.0, 0.0, 0.0],
                [0.0, 10.0, 0.0],
                [0.0, 0.0, 5.0],
                [2.0, 3.0, 1.0],
            ],
            "constraintC": [
                [0.6, 0.8, 0.0],
                [1.0, -0.5, 2.0],
            ],
            "ellipses": [
                {"varE": 1.0, "varN": 4.0, "covEN": 0.0, "confidence": 0.95},
                {"varE": 4.0, "varN": 1.0, "covEN": 0.0, "confidence": 0.95},
                {"varE": 2.0, "varN": 2.0, "covEN": 1.0, "confidence": 0.95},
                {"varE": 2.0, "varN": 2.0, "covEN": -1.0, "confidence": 0.95},
                {"varE": 3.5, "varN": 1.2, "covEN": 0.85, "confidence": 0.99},
                {"varE": 4.0, "varN": 4.0, "covEN": 0.0, "confidence": 0.90},
            ],
        },
    }


def solve_traverse_scipy(
    legs: list[dict[str, Any]],
    start_point: dict[str, float],
    distance_scaling: str = "absolute",
    lock_bearings: bool = False,
) -> dict[str, Any]:
    """Solve a closed traverse via scipy.optimize.least_squares."""
    n = len(legs)
    # Initial guess via dead reckoning
    pts = [np.array([start_point["east"], start_point["north"]], dtype=float)]
    for leg in legs[:-1]:
        brg = math.radians(leg["bearing"])
        d = leg["distance"]
        pts.append(pts[-1] + np.array([d * math.sin(brg), d * math.cos(brg)]))
    p0 = np.concatenate(pts[1:])

    mean_d = sum(leg["distance"] for leg in legs) / n

    def residuals(p: np.ndarray) -> np.ndarray:
        coords = [np.array([start_point["east"], start_point["north"]], dtype=float)]
        for i in range(n - 1):
            coords.append(p[2 * i : 2 * i + 2])
        coords.append(coords[0])  # closed back to start

        res = []
        for i, leg in enumerate(legs):
            brg_pred, dist_pred = bearing_and_distance(coords[i], coords[i + 1])
            d_tol = leg["distanceTolerance"]
            if distance_scaling == "proportional":
                d_tol = d_tol * (leg["distance"] / mean_d)
            if lock_bearings:
                # Tight equality penalty equivalent to locked bearing
                res.append(wrap_angle_deg(brg_pred - leg["bearing"]) / 1e-8)
            else:
                res.append(wrap_angle_deg(brg_pred - leg["bearing"]) / leg["bearingTolerance"])
            res.append((dist_pred - leg["distance"]) / d_tol)
        return np.array(res, dtype=float)

    sol = least_squares(residuals, p0, method="trf", ftol=1e-14, xtol=1e-14, gtol=1e-14)
    coords = [np.array([start_point["east"], start_point["north"]], dtype=float)]
    for i in range(n - 1):
        coords.append(sol.x[2 * i : 2 * i + 2])
    coords.append(coords[0])
    cost = float(np.sum(
        [
            ((wrap_angle_deg(bearing_and_distance(coords[i], coords[i + 1])[0] - leg["bearing"]) / leg["bearingTolerance"]) ** 2 if not lock_bearings else 0.0)
            + ((bearing_and_distance(coords[i], coords[i + 1])[1] - leg["distance"]) / (leg["distanceTolerance"] * (leg["distance"] / mean_d) if distance_scaling == "proportional" else leg["distanceTolerance"])) ** 2
            for i, leg in enumerate(legs)
        ]
    ))
    return {"points": [c.tolist() for c in coords[:-1]], "cost": cost}


def solve_network_scipy(net: dict[str, Any]) -> dict[str, Any]:
    fixed = net["fixedPoints"]
    legs = net["legs"]
    free_names = sorted(
        {
            s
            for leg in legs
            for s in (leg["from"], leg["to"])
            if s not in fixed
        }
    )
    # Approximate coordinates for the sample 2-loop rectangle
    init_map = {
        "B": [100.0, 0.0],
        "C": [100.0, 100.0],
        "D": [0.0, 100.0],
        "E": [200.0, 0.0],
        "F": [200.0, 100.0],
    }
    p0 = np.concatenate([init_map[name] for name in free_names])

    def get_pt(name: str, p: np.ndarray) -> np.ndarray:
        if name in fixed:
            return np.array([fixed[name]["east"], fixed[name]["north"]], dtype=float)
        idx = free_names.index(name)
        return p[2 * idx : 2 * idx + 2]

    def residuals(p: np.ndarray) -> np.ndarray:
        res = []
        for leg in legs:
            pf = get_pt(leg["from"], p)
            pt = get_pt(leg["to"], p)
            brg_pred, dist_pred = bearing_and_distance(pf, pt)
            res.append(wrap_angle_deg(brg_pred - leg["bearing"]) / leg["bearingTolerance"])
            res.append((dist_pred - leg["distance"]) / leg["distanceTolerance"])
        return np.array(res, dtype=float)

    sol = least_squares(residuals, p0, method="lm", ftol=1e-14, xtol=1e-14, gtol=1e-14)
    pts = {k: [v["east"], v["north"]] for k, v in fixed.items()}
    for i, name in enumerate(free_names):
        pts[name] = sol.x[2 * i : 2 * i + 2].tolist()
    return {"points": pts, "cost": float(np.sum(sol.fun ** 2))}


def main() -> None:
    emit_json = "--json" in sys.argv
    inputs = build_test_inputs()
    node = find_node()
    proc = subprocess.run(
        [node, "--input-type=module", "-e", NODE_SCRIPT, json.dumps(inputs)],
        capture_output=True,
        text=True,
        check=True,
    )
    lsp = json.loads(proc.stdout)

    results: list[dict[str, Any]] = []
    ref_export: dict[str, Any] = {
        "versions": {
            "numpy": np.__version__,
            "scipy": scipy.__version__,
        },
        "cases": {},
    }

    # ---- 1a. Linear L2 (unweighted) ----
    x = np.array(inputs["linearUnweighted"]["data"]["x"])
    y = np.array(inputs["linearUnweighted"]["data"]["y"])
    slope_ref, intercept_ref = np.polyfit(x, y, deg=1)
    delta = max(
        abs(lsp["linearUnweighted"]["slope"] - slope_ref),
        abs(lsp["linearUnweighted"]["intercept"] - intercept_ref),
    )
    results.append({
        "domain": "Linear L2 (unweighted)",
        "reference": f"numpy.polyfit(deg=1) [NumPy {np.__version__}]",
        "max_delta": delta,
        "detail": f"slope={slope_ref:.12f}, intercept={intercept_ref:.12f}",
    })
    ref_export["cases"]["linearUnweighted"] = {
        "slope": float(slope_ref),
        "intercept": float(intercept_ref),
    }

    # ---- 1b. Linear L2 (weighted normal equations) ----
    x = np.array(inputs["linearWeighted"]["data"]["x"])
    y = np.array(inputs["linearWeighted"]["data"]["y"])
    tol = np.array(inputs["linearWeighted"]["tolerances"])
    X = np.column_stack([x, np.ones_like(x)])
    W = np.diag(1.0 / (tol ** 2))
    beta = np.linalg.solve(X.T @ W @ X, X.T @ W @ y)
    delta = max(
        abs(lsp["linearWeighted"]["slope"] - beta[0]),
        abs(lsp["linearWeighted"]["intercept"] - beta[1]),
    )
    results.append({
        "domain": "Linear L2 (weighted)",
        "reference": f"Normal equations (XᵀWX)⁻¹XᵀWy [NumPy {np.__version__}]",
        "max_delta": delta,
        "detail": f"slope={beta[0]:.12f}, intercept={beta[1]:.12f}",
    })
    ref_export["cases"]["linearWeighted"] = {
        "slope": float(beta[0]),
        "intercept": float(beta[1]),
    }

    # ---- 2. Polynomial L2 (degrees 2, 3, 5) ----
    for deg_key, deg in [("poly2", 2), ("poly3", 3), ("poly5", 5)]:
        px = np.array(inputs[deg_key]["data"]["x"])
        py = np.array(inputs[deg_key]["data"]["y"])
        # numpy.polyfit returns highest-degree first; LSP returns [c0, c1, ..., c_deg]
        coeffs_ref = np.polyfit(px, py, deg=deg)[::-1]
        coeffs_lsp = np.array(lsp[deg_key]["coefficients"])
        delta = float(np.max(np.abs(coeffs_lsp - coeffs_ref)))
        results.append({
            "domain": f"Polynomial L2 (deg {deg})",
            "reference": f"numpy.polyfit(deg={deg}) [NumPy {np.__version__}]",
            "max_delta": delta,
            "detail": f"max |c_lsp - c_ref| = {delta:.3e}",
        })
        ref_export["cases"][deg_key] = {"coefficients": coeffs_ref.tolist()}

    # ---- 3a. 1D L1 vs exact median ----
    vals = np.array(inputs["l1Median"]["values"])
    med_ref = float(np.median(vals))
    delta = abs(lsp["l1Median"]["adjusted"][0] - med_ref)
    results.append({
        "domain": "1D L1 (location)",
        "reference": f"numpy.median [NumPy {np.__version__}]",
        "max_delta": delta,
        "detail": f"median={med_ref:.12f}, lsp={lsp['l1Median']['adjusted'][0]:.12f}",
    })
    ref_export["cases"]["l1Median"] = {"median": med_ref}

    # ---- 3b. Linear L1 vs exact LP (HiGHS) ----
    lx = np.array(inputs["linearL1"]["data"]["x"])
    ly = np.array(inputs["linearL1"]["data"]["y"])
    n_pts = len(lx)
    # min sum(t_i) s.t. m*x_i + b - y_i <= t_i, -(m*x_i + b - y_i) <= t_i
    c_lp = np.concatenate([[0.0, 0.0], np.ones(n_pts)])
    A_ub = np.vstack([
        np.column_stack([lx, np.ones(n_pts), -np.eye(n_pts)]),
        np.column_stack([-lx, -np.ones(n_pts), -np.eye(n_pts)]),
    ])
    b_ub = np.concatenate([ly, -ly])
    bounds = [(None, None), (None, None)] + [(0.0, None)] * n_pts
    lp_sol = linprog(c_lp, A_ub=A_ub, b_ub=b_ub, bounds=bounds, method="highs")
    m_lp, b_lp = float(lp_sol.x[0]), float(lp_sol.x[1])
    delta = max(abs(lsp["linearL1"]["slope"] - m_lp), abs(lsp["linearL1"]["intercept"] - b_lp))
    results.append({
        "domain": "Linear L1 (outlier)",
        "reference": f"scipy.optimize.linprog (HiGHS) [SciPy {scipy.__version__}]",
        "max_delta": delta,
        "detail": f"slope={m_lp:.12f}, intercept={b_lp:.12f}, cost_ref={lp_sol.fun:.12f}",
    })
    ref_export["cases"]["linearL1"] = {
        "slope": m_lp,
        "intercept": b_lp,
        "cost": float(lp_sol.fun),
    }

    # ---- 4. Huber (k = 1.345) ----
    hx = np.array(inputs["linearHuber"]["data"]["x"])
    hy = np.array(inputs["linearHuber"]["data"]["y"])
    hub_sol = least_squares(
        lambda p: p[0] * hx + p[1] - hy,
        np.array([2.0, 1.0]),
        loss="huber",
        f_scale=1.345,
        ftol=1e-14,
        xtol=1e-14,
        gtol=1e-14,
    )
    delta = max(
        abs(lsp["linearHuber"]["slope"] - hub_sol.x[0]),
        abs(lsp["linearHuber"]["intercept"] - hub_sol.x[1]),
    )
    results.append({
        "domain": "Linear Huber (k=1.345)",
        "reference": f"scipy.optimize.least_squares(loss='huber') [SciPy {scipy.__version__}]",
        "max_delta": delta,
        "detail": f"slope={hub_sol.x[0]:.12f}, intercept={hub_sol.x[1]:.12f}, cost_diff={abs(lsp['linearHuber']['cost'] - 2*hub_sol.cost):.3e}",
    })
    ref_export["cases"]["linearHuber"] = {
        "slope": float(hub_sol.x[0]),
        "intercept": float(hub_sol.x[1]),
        "cost": float(2.0 * hub_sol.cost),
    }

    # ---- 5. Nonlinear curve (exponential decay) ----
    nx = np.array(inputs["nonlinear"]["x"])
    ny = np.array(inputs["nonlinear"]["y"])
    nl_sol = least_squares(
        lambda p: p[0] * np.exp(-p[1] * nx) + p[2] - ny,
        np.array(inputs["nonlinear"]["initialParams"]),
        method="lm",
        ftol=1e-14,
        xtol=1e-14,
        gtol=1e-14,
    )
    delta = float(np.max(np.abs(np.array(lsp["nonlinear"]["params"]) - nl_sol.x)))
    results.append({
        "domain": "Nonlinear (exp decay)",
        "reference": f"scipy.optimize.least_squares(method='lm') [SciPy {scipy.__version__}]",
        "max_delta": delta,
        "detail": f"params={nl_sol.x.round(8).tolist()}",
    })
    ref_export["cases"]["nonlinear"] = {
        "params": nl_sol.x.tolist(),
        "cost": float(2.0 * nl_sol.cost),
    }

    # ---- 6a. Right triangle (locked hypotenuse) ----
    tl = inputs["triLocked"]
    c_fixed = tl["c"]["value"]
    tri_l_sol = least_squares(
        lambda p: np.array([
            (p[0] - tl["a"]["value"]) / tl["a"]["tolerance"],
            (math.sqrt(c_fixed * c_fixed - p[0] * p[0]) - tl["b"]["value"]) / tl["b"]["tolerance"],
        ]),
        np.array([tl["a"]["value"]]),
        ftol=1e-14,
        xtol=1e-14,
        gtol=1e-14,
    )
    a_ref = float(tri_l_sol.x[0])
    b_ref = math.sqrt(c_fixed * c_fixed - a_ref * a_ref)
    delta = max(
        abs(lsp["triLocked"]["values"]["a"] - a_ref),
        abs(lsp["triLocked"]["values"]["b"] - b_ref),
        abs(lsp["triLocked"]["values"]["c"] - c_fixed),
    )
    results.append({
        "domain": "Right triangle (locked c)",
        "reference": f"scipy.optimize.least_squares [SciPy {scipy.__version__}]",
        "max_delta": delta,
        "detail": f"a={a_ref:.10f}, b={b_ref:.10f}, c={c_fixed:.10f}",
    })
    ref_export["cases"]["triLocked"] = {"a": a_ref, "b": b_ref, "c": c_fixed}

    # ---- 6b. Right triangle (all free) ----
    tf = inputs["triFree"]
    tri_f_sol = least_squares(
        lambda p: np.array([
            (p[0] - tf["a"]["value"]) / tf["a"]["tolerance"],
            (p[1] - tf["b"]["value"]) / tf["b"]["tolerance"],
            (math.hypot(p[0], p[1]) - tf["c"]["value"]) / tf["c"]["tolerance"],
        ]),
        np.array([tf["a"]["value"], tf["b"]["value"]]),
        ftol=1e-14,
        xtol=1e-14,
        gtol=1e-14,
    )
    af_ref, bf_ref = float(tri_f_sol.x[0]), float(tri_f_sol.x[1])
    cf_ref = math.hypot(af_ref, bf_ref)
    delta = max(
        abs(lsp["triFree"]["values"]["a"] - af_ref),
        abs(lsp["triFree"]["values"]["b"] - bf_ref),
        abs(lsp["triFree"]["values"]["c"] - cf_ref),
    )
    results.append({
        "domain": "Right triangle (all free)",
        "reference": f"scipy.optimize.least_squares [SciPy {scipy.__version__}]",
        "max_delta": delta,
        "detail": f"a={af_ref:.10f}, b={bf_ref:.10f}, c={cf_ref:.10f}",
    })
    ref_export["cases"]["triFree"] = {"a": af_ref, "b": bf_ref, "c": cf_ref}

    # ---- 7a. Closed traverse (absolute, proportional, lockBearings) ----
    for label, key, scaling, lock_b in [
        ("Traverse (absolute)", "traverseAbs", "absolute", False),
        ("Traverse (proportional)", "traverseProp", "proportional", False),
        ("Traverse (lockBearings)", "traverseLockBearings", "absolute", True),
    ]:
        t_ref = solve_traverse_scipy(
            inputs["traverse"]["legs"],
            inputs["traverse"]["startPoint"],
            distance_scaling=scaling,
            lock_bearings=lock_b,
        )
        pts_lsp = np.array([[p["east"], p["north"]] for p in lsp[key]["points"]])
        pts_ref = np.array(t_ref["points"])
        delta = float(np.max(np.abs(pts_lsp - pts_ref)))
        results.append({
            "domain": label,
            "reference": f"scipy.optimize.least_squares [SciPy {scipy.__version__}]",
            "max_delta": delta,
            "detail": f"max |pt_lsp - pt_ref| = {delta:.3e}, cost_ref={t_ref['cost']:.8f}",
        })
        ref_export["cases"][key] = t_ref

    # ---- 7b. Multi-loop network ----
    net_ref = solve_network_scipy(inputs["network"])
    deltas = []
    for name, ref_pt in net_ref["points"].items():
        lsp_pt = lsp["network"]["points"][name]
        deltas.append(abs(lsp_pt["east"] - ref_pt[0]))
        deltas.append(abs(lsp_pt["north"] - ref_pt[1]))
    delta = max(deltas)
    results.append({
        "domain": "Multi-loop network",
        "reference": f"scipy.optimize.least_squares [SciPy {scipy.__version__}]",
        "max_delta": delta,
        "detail": f"max |pt_lsp - pt_ref| = {delta:.3e}, cost_ref={net_ref['cost']:.8f}",
    })
    ref_export["cases"]["network"] = net_ref

    # ---- 8a. Rigid polygon best-fit (L2 vs Kabsch SVD) ----
    pm = np.array([[p["east"], p["north"]] for p in inputs["polygonL2"]["measured"]])
    pt = np.array([[p["east"], p["north"]] for p in inputs["polygonL2"]["target"]])
    se_ref, sn_ref, rot_ref = kabsch_2d_cw(pm, pt)
    delta = max(
        abs(lsp["polygonL2"]["shiftEast"] - se_ref),
        abs(lsp["polygonL2"]["shiftNorth"] - sn_ref),
        abs(wrap_angle_deg(lsp["polygonL2"]["rotationDeg"] - rot_ref)),
    )
    results.append({
        "domain": "Polygon fit L2 (rigid)",
        "reference": f"Kabsch / Procrustes SVD [NumPy {np.__version__}]",
        "max_delta": delta,
        "detail": f"shift=({se_ref:.8f}, {sn_ref:.8f}), rotDeg={rot_ref:.8f}",
    })
    ref_export["cases"]["polygonL2"] = {
        "shiftEast": se_ref,
        "shiftNorth": sn_ref,
        "rotationDeg": rot_ref,
    }

    # ---- 8b. Rigid polygon best-fit (Huber k=1.345 vs SciPy) ----
    hm = np.array([[p["east"], p["north"]] for p in inputs["polygonHuber"]["measured"]])
    ht = np.array([[p["east"], p["north"]] for p in inputs["polygonHuber"]["target"]])
    htol = np.array([p["tolerance"] for p in inputs["polygonHuber"]["measured"]])
    se0, sn0, rot0 = kabsch_2d_cw(hm, ht)

    def poly_res(p: np.ndarray) -> np.ndarray:
        se, sn, theta_rad = p
        c, s = math.cos(theta_rad), math.sin(theta_rad)
        out = []
        for i in range(len(hm)):
            fe = hm[i, 0] * c + hm[i, 1] * s + se
            fn = -hm[i, 0] * s + hm[i, 1] * c + sn
            out.append((fe - ht[i, 0]) / htol[i])
            out.append((fn - ht[i, 1]) / htol[i])
        return np.array(out, dtype=float)

    ph_sol = least_squares(
        poly_res,
        np.array([se0, sn0, math.radians(rot0)]),
        loss="huber",
        f_scale=1.345,
        ftol=1e-14,
        xtol=1e-14,
        gtol=1e-14,
    )
    se_h, sn_h, rot_h = float(ph_sol.x[0]), float(ph_sol.x[1]), float(math.degrees(ph_sol.x[2]))
    delta = max(
        abs(lsp["polygonHuber"]["shiftEast"] - se_h),
        abs(lsp["polygonHuber"]["shiftNorth"] - sn_h),
        abs(wrap_angle_deg(lsp["polygonHuber"]["rotationDeg"] - rot_h)),
    )
    results.append({
        "domain": "Polygon fit Huber (k=1.345)",
        "reference": f"scipy.optimize.least_squares(loss='huber') [SciPy {scipy.__version__}]",
        "max_delta": delta,
        "detail": f"shift=({se_h:.8f}, {sn_h:.8f}), rotDeg={rot_h:.8f}",
    })
    ref_export["cases"]["polygonHuber"] = {
        "shiftEast": se_h,
        "shiftNorth": sn_h,
        "rotationDeg": rot_h,
    }

    # ---- 9a. chiSquarePValue vs scipy.stats.chi2.sf ----
    p_cases = inputs["stats"]["chiSquarePValueCases"]
    p_refs = [float(chi2.sf(stat, df)) for stat, df in p_cases]
    p_deltas = [abs(a - b) for a, b in zip(lsp["chiSquarePValues"], p_refs)]
    delta = max(p_deltas)
    results.append({
        "domain": "chiSquarePValue",
        "reference": f"scipy.stats.chi2.sf [SciPy {scipy.__version__}]",
        "max_delta": delta,
        "detail": f"{len(p_cases)} cases (df 1..200), max_delta={delta:.3e}",
    })

    # ---- 9b. chiSquareCritical vs scipy.stats.chi2.ppf ----
    c_cases = inputs["stats"]["chiSquareCriticalCases"]
    c_refs = [float(chi2.ppf(prob, df)) for df, prob in c_cases]
    c_deltas = [abs(a - b) for a, b in zip(lsp["chiSquareCriticals"], c_refs)]
    delta = max(c_deltas)
    results.append({
        "domain": "chiSquareCritical",
        "reference": f"scipy.stats.chi2.ppf [SciPy {scipy.__version__}]",
        "max_delta": delta,
        "detail": f"{len(c_cases)} cases (df 1..500, p 0.001..0.999), max_delta={delta:.3e}",
    })

    # ---- 9c. computeCovarianceQR vs numpy.linalg.inv(Jw^T @ Jw) ----
    Jw = np.array(inputs["stats"]["Jw"], dtype=float)
    cov_ref = np.linalg.inv(Jw.T @ Jw)
    cov_lsp = np.array(lsp["covarianceQR"], dtype=float)
    delta = float(np.max(np.abs(cov_lsp - cov_ref)))
    results.append({
        "domain": "computeCovarianceQR",
        "reference": f"numpy.linalg.inv(JᵀJ) [NumPy {np.__version__}]",
        "max_delta": delta,
        "detail": f"shape={cov_ref.shape}, max |C_lsp - C_ref| = {delta:.3e}",
    })

    # ---- 9d. computeConstrainedCovarianceQR vs SVD null-space projection ----
    Jc = np.array(inputs["stats"]["constrainedJw"], dtype=float)
    Cc = np.array(inputs["stats"]["constraintC"], dtype=float)
    _, s_vals, vt = np.linalg.svd(Cc, full_matrices=True)
    rank_c = int(np.sum(s_vals > 1e-12 * np.max(s_vals)))
    Z_ref = vt[rank_c:].T
    Jz_ref = Jc @ Z_ref
    cov_c_ref = Z_ref @ np.linalg.inv(Jz_ref.T @ Jz_ref) @ Z_ref.T
    cov_c_lsp = np.array(lsp["constrainedCovarianceQR"], dtype=float)
    delta = float(np.max(np.abs(cov_c_lsp - cov_c_ref)))
    results.append({
        "domain": "computeConstrainedCovQR",
        "reference": f"SVD null-space Z(ZᵀJᵀJZ)⁻¹Zᵀ [NumPy {np.__version__}]",
        "max_delta": delta,
        "detail": f"shape={cov_c_ref.shape}, rankC={rank_c}, max_delta={delta:.3e}",
    })

    # ---- 9e. computeErrorEllipse2D vs numpy.linalg.eigh ----
    ellipse_deltas = []
    for e_in, e_lsp in zip(inputs["stats"]["ellipses"], lsp["errorEllipses"]):
        mat = np.array([
            [e_in["varE"], e_in["covEN"]],
            [e_in["covEN"], e_in["varN"]],
        ], dtype=float)
        evals, evecs = np.linalg.eigh(mat)
        evals = np.maximum(evals, 0.0)
        idx_major = int(np.argmax(evals))
        idx_minor = 1 - idx_major
        k_ref = math.sqrt(-2.0 * math.log(1.0 - e_in["confidence"]))
        maj_ref = k_ref * math.sqrt(float(evals[idx_major]))
        min_ref = k_ref * math.sqrt(float(evals[idx_minor]))
        ellipse_deltas.append(abs(e_lsp["semiMajor"] - maj_ref))
        ellipse_deltas.append(abs(e_lsp["semiMinor"] - min_ref))
        if abs(evals[idx_major] - evals[idx_minor]) > 1e-12 * (e_in["varE"] + e_in["varN"] + 1.0):
            vec = evecs[:, idx_major]
            deg_ref = math.degrees(math.atan2(vec[0], vec[1])) % 180.0
            deg_diff = abs(e_lsp["orientationDeg"] - deg_ref)
            deg_diff = min(deg_diff, 180.0 - deg_diff)
            ellipse_deltas.append(deg_diff)
        else:
            ellipse_deltas.append(abs(e_lsp["orientationDeg"] - 0.0))
    delta = max(ellipse_deltas)
    results.append({
        "domain": "computeErrorEllipse2D",
        "reference": f"numpy.linalg.eigh [NumPy {np.__version__}]",
        "max_delta": delta,
        "detail": f"{len(inputs['stats']['ellipses'])} ellipses, max_delta={delta:.3e}",
    })

    # ---- 9f. computeRedundancyAndWTest vs NumPy hat matrix ----
    res_free = np.array(inputs["stats"]["residualsFree"], dtype=float)
    tol_free = np.array(inputs["stats"]["tolerancesFree"], dtype=float)
    hat_diag = np.diag(Jw @ cov_ref @ Jw.T)
    red_deltas = []
    for i, item in enumerate(lsp["redundancyWTest"]):
        h_ref = float(hat_diag[i])
        r_ref = min(1.0, max(0.0, 1.0 - h_ref))
        w_ref = float(res_free[i] / (tol_free[i] * math.sqrt(r_ref))) if r_ref > 1e-12 else None
        red_deltas.append(abs(item["leverage"] - h_ref))
        red_deltas.append(abs(item["redundancyNumber"] - r_ref))
        if w_ref is not None:
            red_deltas.append(abs(item["wTest"] - w_ref))
    delta = max(red_deltas)
    results.append({
        "domain": "computeRedundancyAndWTest",
        "reference": f"NumPy hat matrix diag(JCJᵀ) [NumPy {np.__version__}]",
        "max_delta": delta,
        "detail": f"{len(res_free)} obs, max_delta={delta:.3e}",
    })

    # ---- 10. End-to-end adjustRightTriangle() stats (all-free, locked-c, a-posteriori) ----
    # 10a. All-free right triangle
    tf_in = inputs["triFree"]
    tf_lsp = lsp["triFree"]
    tf_post = lsp["triFreePost"]
    ta = float(tf_lsp["values"]["a"])
    tb = float(tf_lsp["values"]["b"])
    tc = float(tf_lsp["values"]["c"])
    t_tols = np.array([tf_in["a"]["tolerance"], tf_in["b"]["tolerance"], tf_in["c"]["tolerance"]], dtype=float)
    t_obs = np.array([tf_in["a"]["value"], tf_in["b"]["value"], tf_in["c"]["value"]], dtype=float)
    t_res = np.array([ta, tb, tc]) - t_obs
    J_raw_free = np.array([
        [1.0, 0.0],
        [0.0, 1.0],
        [ta / tc, tb / tc],
    ], dtype=float)
    J_w_free = J_raw_free / t_tols[:, None]
    cov_free_ref = np.linalg.inv(J_w_free.T @ J_w_free)
    se_free_ref = np.sqrt(np.diag(J_raw_free @ cov_free_ref @ J_raw_free.T))
    cost_free_ref = float(np.sum((t_res / t_tols) ** 2))
    df_free_ref = 1
    vf_free_ref = cost_free_ref / df_free_ref
    s0_free_ref = math.sqrt(vf_free_ref)
    hat_free = np.diag(J_w_free @ cov_free_ref @ J_w_free.T)
    red_free_ref = np.clip(1.0 - hat_free, 0.0, 1.0)
    w_free_ref = t_res / (t_tols * np.sqrt(red_free_ref))

    tf_deltas = [
        abs(tf_lsp["stats"]["varianceFactor"] - vf_free_ref),
        abs(tf_lsp["stats"]["sigma0"] - s0_free_ref),
        abs(tf_lsp["stats"]["chiSquare"]["pValue"] - float(chi2.sf(cost_free_ref, df_free_ref))),
        abs(tf_lsp["stats"]["chiSquare"]["lowerBound"] - float(chi2.ppf(0.025, df_free_ref))),
        abs(tf_lsp["stats"]["chiSquare"]["upperBound"] - float(chi2.ppf(0.975, df_free_ref))),
        abs(tf_lsp["stats"]["standardErrors"]["a"] - float(se_free_ref[0])),
        abs(tf_lsp["stats"]["standardErrors"]["b"] - float(se_free_ref[1])),
        abs(tf_lsp["stats"]["standardErrors"]["c"] - float(se_free_ref[2])),
        abs(tf_lsp["redundancyNumbers"]["a"] - float(red_free_ref[0])),
        abs(tf_lsp["redundancyNumbers"]["b"] - float(red_free_ref[1])),
        abs(tf_lsp["redundancyNumbers"]["c"] - float(red_free_ref[2])),
        abs(tf_lsp["wTests"]["a"] - float(w_free_ref[0])),
        abs(tf_lsp["wTests"]["b"] - float(w_free_ref[1])),
        abs(tf_lsp["wTests"]["c"] - float(w_free_ref[2])),
        abs(tf_post["stats"]["standardErrors"]["a"] - float(se_free_ref[0] * s0_free_ref)),
        abs(tf_post["stats"]["standardErrors"]["b"] - float(se_free_ref[1] * s0_free_ref)),
        abs(tf_post["stats"]["standardErrors"]["c"] - float(se_free_ref[2] * s0_free_ref)),
        abs(tf_post["stats"]["chiSquare"]["lowerBound"] - float(chi2.ppf(0.005, df_free_ref))),
        abs(tf_post["stats"]["chiSquare"]["upperBound"] - float(chi2.ppf(0.995, df_free_ref))),
    ]
    delta = max(tf_deltas)
    results.append({
        "domain": "triFreeStats (E2E)",
        "reference": f"NumPy/SciPy exact Gauss-Newton [NumPy {np.__version__}]",
        "max_delta": delta,
        "detail": f"vf/sigma0/chi2/SE/red/w/a-posteri, max_delta={delta:.3e}",
    })

    # 10b. Locked-hypotenuse right triangle (exact null-space constrained covariance)
    tl_in = inputs["triLocked"]
    tl_lsp = lsp["triLocked"]
    tl_post = lsp["triLockedPost"]
    la = float(tl_lsp["values"]["a"])
    lb = float(tl_lsp["values"]["b"])
    lc = float(tl_lsp["values"]["c"])
    lt_tols = np.array([tl_in["a"]["tolerance"], tl_in["b"]["tolerance"]], dtype=float)
    lt_obs = np.array([tl_in["a"]["value"], tl_in["b"]["value"]], dtype=float)
    lt_res = np.array([la, lb]) - lt_obs
    J_free_lk = np.diag(1.0 / lt_tols)
    C_lk = np.array([[la / lc, lb / lc]], dtype=float)
    _, _, vt_lk = np.linalg.svd(C_lk, full_matrices=True)
    Z_lk = vt_lk[1:].T
    Jz_lk = J_free_lk @ Z_lk
    cov_lk_ref = Z_lk @ np.linalg.inv(Jz_lk.T @ Jz_lk) @ Z_lk.T
    J_raw_lk = np.array([[1.0, 0.0], [0.0, 1.0], [la / lc, lb / lc]], dtype=float)
    se_lk_ref = np.sqrt(np.maximum(0.0, np.diag(J_raw_lk @ cov_lk_ref @ J_raw_lk.T)))
    cost_lk_ref = float(np.sum((lt_res / lt_tols) ** 2))
    vf_lk_ref = cost_lk_ref / 1.0
    s0_lk_ref = math.sqrt(vf_lk_ref)
    hat_lk = np.diag(J_free_lk @ cov_lk_ref @ J_free_lk.T)
    red_lk_ref = np.clip(1.0 - hat_lk, 0.0, 1.0)
    w_lk_ref = lt_res / (lt_tols * np.sqrt(red_lk_ref))

    tl_deltas = [
        abs(tl_lsp["stats"]["varianceFactor"] - vf_lk_ref),
        abs(tl_lsp["stats"]["sigma0"] - s0_lk_ref),
        abs(tl_lsp["stats"]["standardErrors"]["a"] - float(se_lk_ref[0])),
        abs(tl_lsp["stats"]["standardErrors"]["b"] - float(se_lk_ref[1])),
        abs(tl_lsp["stats"]["standardErrors"]["c"] - float(se_lk_ref[2])),
        abs(tl_lsp["redundancyNumbers"]["a"] - float(red_lk_ref[0])),
        abs(tl_lsp["redundancyNumbers"]["b"] - float(red_lk_ref[1])),
        abs(tl_lsp["wTests"]["a"] - float(w_lk_ref[0])),
        abs(tl_lsp["wTests"]["b"] - float(w_lk_ref[1])),
        abs(tl_post["stats"]["standardErrors"]["a"] - float(se_lk_ref[0] * s0_lk_ref)),
        abs(tl_post["stats"]["standardErrors"]["b"] - float(se_lk_ref[1] * s0_lk_ref)),
    ]
    assert tl_lsp["redundancyNumbers"]["c"] is None, "locked c redundancyNumber must be None"
    assert tl_lsp["wTests"]["c"] is None, "locked c wTest must be None"
    delta = max(tl_deltas)
    results.append({
        "domain": "triLockedStats (E2E)",
        "reference": f"SVD null-space Z(ZᵀJᵀJZ)⁻¹Zᵀ [NumPy {np.__version__}]",
        "max_delta": delta,
        "detail": f"vf/sigma0/SE/red/w/a-posteri, locked c=null, max_delta={delta:.3e}",
    })

    # ---- 11a. fitLinear stats vs scipy.optimize.curve_fit ----
    lx_w = np.array(inputs["linearWeighted"]["data"]["x"], dtype=float)
    ly_w = np.array(inputs["linearWeighted"]["data"]["y"], dtype=float)
    ltol_w = np.array(inputs["linearWeighted"]["tolerances"], dtype=float)
    lin_fn = lambda xv, m, b: m * xv + b
    _, pcov_lin_ap = curve_fit(lin_fn, lx_w, ly_w, sigma=ltol_w, absolute_sigma=True)
    _, pcov_lin_po = curve_fit(lin_fn, lx_w, ly_w, sigma=ltol_w, absolute_sigma=False)
    se_lin_ap = np.sqrt(np.diag(pcov_lin_ap))
    se_lin_po = np.sqrt(np.diag(pcov_lin_po))
    lin_ap_lsp = lsp["linearWeighted"]["stats"]
    lin_po_lsp = lsp["linearWeightedPost"]["stats"]
    delta = max(
        float(np.max(np.abs(np.array(lin_ap_lsp["covariance"]) - pcov_lin_ap))),
        float(np.max(np.abs(np.array(lin_po_lsp["covariance"]) - pcov_lin_po))),
        abs(lin_ap_lsp["standardErrors"]["slope"] - float(se_lin_ap[0])),
        abs(lin_ap_lsp["standardErrors"]["intercept"] - float(se_lin_ap[1])),
        abs(lin_po_lsp["standardErrors"]["slope"] - float(se_lin_po[0])),
        abs(lin_po_lsp["standardErrors"]["intercept"] - float(se_lin_po[1])),
    )
    results.append({
        "domain": "fitLinear stats (E2E)",
        "reference": f"scipy.optimize.curve_fit (abs_sigma T/F) [SciPy {scipy.__version__}]",
        "max_delta": delta,
        "detail": f"a-priori & a-posteriori cov/SE, max_delta={delta:.3e}",
    })

    # ---- 11b. fitPolynomial (deg 2) stats vs scipy.optimize.curve_fit ----
    px2 = np.array(inputs["poly2"]["data"]["x"], dtype=float)
    py2 = np.array(inputs["poly2"]["data"]["y"], dtype=float)
    poly2_fn = lambda xv, c0, c1, c2: c0 + c1 * xv + c2 * xv * xv
    _, pcov_p2_ap = curve_fit(poly2_fn, px2, py2, sigma=np.ones_like(px2), absolute_sigma=True)
    _, pcov_p2_po = curve_fit(poly2_fn, px2, py2, sigma=np.ones_like(px2), absolute_sigma=False)
    se_p2_ap = np.sqrt(np.diag(pcov_p2_ap))
    se_p2_po = np.sqrt(np.diag(pcov_p2_po))
    p2_ap_lsp = lsp["poly2"]["stats"]
    p2_po_lsp = lsp["poly2Post"]["stats"]
    delta = max(
        float(np.max(np.abs(np.array(p2_ap_lsp["covariance"]) - pcov_p2_ap))),
        float(np.max(np.abs(np.array(p2_po_lsp["covariance"]) - pcov_p2_po))),
        float(np.max(np.abs(np.array(p2_ap_lsp["standardErrors"]) - se_p2_ap))),
        float(np.max(np.abs(np.array(p2_po_lsp["standardErrors"]) - se_p2_po))),
    )
    results.append({
        "domain": "fitPolynomial stats (E2E)",
        "reference": f"scipy.optimize.curve_fit (abs_sigma T/F) [SciPy {scipy.__version__}]",
        "max_delta": delta,
        "detail": f"deg 2 a-priori & a-posteriori cov/SE, max_delta={delta:.3e}",
    })

    # ---- 11c. fitNonlinear stats vs scipy.optimize.curve_fit ----
    nx_s = np.array(inputs["nonlinear"]["x"], dtype=float)
    ny_s = np.array(inputs["nonlinear"]["y"], dtype=float)
    exp_fn = lambda xv, a, b, c: a * np.exp(-b * xv) + c
    _, pcov_nl_ap = curve_fit(
        exp_fn,
        nx_s,
        ny_s,
        p0=inputs["nonlinear"]["initialParams"],
        sigma=np.ones_like(nx_s),
        absolute_sigma=True,
    )
    _, pcov_nl_po = curve_fit(
        exp_fn,
        nx_s,
        ny_s,
        p0=inputs["nonlinear"]["initialParams"],
        sigma=np.ones_like(nx_s),
        absolute_sigma=False,
    )
    se_nl_ap = np.sqrt(np.diag(pcov_nl_ap))
    se_nl_po = np.sqrt(np.diag(pcov_nl_po))
    nl_ap_lsp = lsp["nonlinear"]["stats"]
    nl_po_lsp = lsp["nonlinearPost"]["stats"]
    delta = max(
        float(np.max(np.abs(np.array(nl_ap_lsp["covariance"]) - pcov_nl_ap))),
        float(np.max(np.abs(np.array(nl_po_lsp["covariance"]) - pcov_nl_po))),
        float(np.max(np.abs(np.array(nl_ap_lsp["standardErrors"]) - se_nl_ap))),
        float(np.max(np.abs(np.array(nl_po_lsp["standardErrors"]) - se_nl_po))),
    )
    results.append({
        "domain": "fitNonlinear stats (E2E)",
        "reference": f"scipy.optimize.curve_fit (abs_sigma T/F) [SciPy {scipy.__version__}]",
        "max_delta": delta,
        "detail": f"exp decay a-priori & a-posteriori cov/SE, max_delta={delta:.3e}",
    })

    # ---- 11d. fitPolygon L2 stats vs NumPy Jacobian covariance (deg units) ----
    pl_lsp = lsp["polygonL2"]
    pl_post = lsp["polygonL2Post"]
    theta_ref = math.radians(pl_lsp["rotationDeg"])
    cos_t, sin_t = math.cos(theta_ref), math.sin(theta_ref)
    J_poly_rows = []
    for p_m in inputs["polygonL2"]["measured"]:
        e_m, n_m = p_m["east"], p_m["north"]
        J_poly_rows.append([1.0, 0.0, -e_m * sin_t + n_m * cos_t])
        J_poly_rows.append([0.0, 1.0, -e_m * cos_t - n_m * sin_t])
    J_poly = np.array(J_poly_rows, dtype=float)
    cov_poly_rad = np.linalg.inv(J_poly.T @ J_poly)
    scale_deg = np.diag([1.0, 1.0, 180.0 / math.pi])
    cov_poly_deg = scale_deg @ cov_poly_rad @ scale_deg
    se_poly_deg = np.sqrt(np.diag(cov_poly_deg))
    vf_poly = float(pl_lsp["cost"]) / float(2 * len(inputs["polygonL2"]["measured"]) - 3)
    cov_poly_po = cov_poly_deg * vf_poly
    se_poly_po = np.sqrt(np.diag(cov_poly_po))
    delta = max(
        float(np.max(np.abs(np.array(pl_lsp["stats"]["covariance"]) - cov_poly_deg))),
        float(np.max(np.abs(np.array(pl_post["stats"]["covariance"]) - cov_poly_po))),
        abs(pl_lsp["stats"]["standardErrors"]["shiftEast"] - float(se_poly_deg[0])),
        abs(pl_lsp["stats"]["standardErrors"]["shiftNorth"] - float(se_poly_deg[1])),
        abs(pl_lsp["stats"]["standardErrors"]["rotationDeg"] - float(se_poly_deg[2])),
        abs(pl_post["stats"]["standardErrors"]["rotationDeg"] - float(se_poly_po[2])),
    )
    results.append({
        "domain": "fitPolygon stats (E2E)",
        "reference": f"NumPy Jacobian cov (deg units) [NumPy {np.__version__}]",
        "max_delta": delta,
        "detail": f"a-priori & a-posteriori cov/SE in deg, max_delta={delta:.3e}",
    })

    # ---- 12. End-to-end surveying v1.1 stats, errorEllipses & Baarda wTest ----
    def check_surveying_case(
        fixed_points: dict[str, dict[str, float]],
        legs: list[dict[str, Any]],
        free_names: list[str],
        lsp_result: dict[str, Any],
        is_traverse: bool,
        distance_scaling: str = "absolute",
        lock_bearings: bool = False,
        cov_scale: str = "a-priori",
        confidence: float = 0.95,
    ) -> float:
        rad_to_deg = 180.0 / math.pi
        n_params = 2 * len(free_names)
        free_idx = {name: i for i, name in enumerate(free_names)}

        if is_traverse:
            pts_map = {f"P{i + 1}": lsp_result["points"][i] for i in range(len(lsp_result["points"]))}
        else:
            pts_map = lsp_result["points"]

        dists = [leg["distance"] for leg in legs]
        mean_d = sum(dists) / len(dists)

        J_free_rows = []
        C_rows = []
        free_meta = []  # (leg_idx, kind, tol, res)

        for i, leg in enumerate(legs):
            pf = pts_map[leg["from"]]
            pt = pts_map[leg["to"]]
            de = pt["east"] - pf["east"]
            dn = pt["north"] - pf["north"]
            d2 = de * de + dn * dn
            d = math.sqrt(d2)

            # Bearing row
            b_row = np.zeros(n_params, dtype=float)
            d_b_e = rad_to_deg * (dn / d2)
            d_b_n = rad_to_deg * (-de / d2)
            if leg["from"] in free_idx:
                fi = free_idx[leg["from"]]
                b_row[2 * fi] = -d_b_e
                b_row[2 * fi + 1] = -d_b_n
            if leg["to"] in free_idx:
                ti = free_idx[leg["to"]]
                b_row[2 * ti] = d_b_e
                b_row[2 * ti + 1] = d_b_n

            if lock_bearings or leg.get("bearingTolerance", 0.01) == 0:
                C_rows.append(b_row)
                assert lsp_result["legs"][i]["bearingRedundancyNumber"] is None
                assert lsp_result["legs"][i]["bearingWTest"] is None
            else:
                b_tol = leg["bearingTolerance"]
                b_res = lsp_result["legs"][i]["bearing"]["residual"]
                J_free_rows.append(b_row / b_tol)
                free_meta.append((i, "bearing", b_tol, b_res))

            # Distance row
            d_row = np.zeros(n_params, dtype=float)
            d_d_e = de / d
            d_d_n = dn / d
            if leg["from"] in free_idx:
                fi = free_idx[leg["from"]]
                d_row[2 * fi] = -d_d_e
                d_row[2 * fi + 1] = -d_d_n
            if leg["to"] in free_idx:
                ti = free_idx[leg["to"]]
                d_row[2 * ti] = d_d_e
                d_row[2 * ti + 1] = d_d_n

            raw_d_tol = leg["distanceTolerance"]
            if raw_d_tol == 0:
                C_rows.append(d_row)
                assert lsp_result["legs"][i]["distanceRedundancyNumber"] is None
                assert lsp_result["legs"][i]["distanceWTest"] is None
            else:
                d_tol = raw_d_tol * (leg["distance"] / mean_d) if distance_scaling == "proportional" else raw_d_tol
                d_res = lsp_result["legs"][i]["distance"]["residual"]
                J_free_rows.append(d_row / d_tol)
                free_meta.append((i, "distance", d_tol, d_res))

        Jw_mat = np.array(J_free_rows, dtype=float)
        if C_rows:
            C_mat = np.array(C_rows, dtype=float)
            _, s_vals, vt = np.linalg.svd(C_mat, full_matrices=True)
            tol_rank = 1e-10 * max(1.0, float(s_vals[0]))
            rank_c = int(np.sum(s_vals > tol_rank))
            Z = vt[rank_c:].T
            Jz = Jw_mat @ Z
            cov_ap = Z @ np.linalg.inv(Jz.T @ Jz) @ Z.T
        else:
            rank_c = 0
            cov_ap = np.linalg.inv(Jw_mat.T @ Jw_mat)

        df_ref = Jw_mat.shape[0] - (n_params - rank_c)
        cost_ref = float(np.sum([(m[3] / m[2]) ** 2 for m in free_meta]))
        vf_ref = cost_ref / df_ref
        s0_ref = math.sqrt(vf_ref)
        cov_ref = cov_ap * vf_ref if cov_scale == "a-posteriori" else cov_ap
        alpha = 1.0 - confidence

        deltas: list[float] = [
            abs(lsp_result["stats"]["degreesOfFreedom"] - df_ref),
            abs(lsp_result["stats"]["varianceFactor"] - vf_ref),
            abs(lsp_result["stats"]["sigma0"] - s0_ref),
            abs(lsp_result["stats"]["chiSquare"]["pValue"] - float(chi2.sf(cost_ref, df_ref))),
            abs(lsp_result["stats"]["chiSquare"]["lowerBound"] - float(chi2.ppf(alpha / 2.0, df_ref))),
            abs(lsp_result["stats"]["chiSquare"]["upperBound"] - float(chi2.ppf(1.0 - alpha / 2.0, df_ref))),
            float(np.max(np.abs(np.array(lsp_result["stats"]["covariance"], dtype=float) - cov_ref))),
        ]

        # Per-leg redundancy & Baarda wTest (always from a-priori covariance)
        hat_diag = np.diag(Jw_mat @ cov_ap @ Jw_mat.T)
        for k, (leg_i, kind, tol_k, res_k) in enumerate(free_meta):
            r_ref = min(1.0, max(0.0, 1.0 - float(hat_diag[k])))
            w_ref = res_k / (tol_k * math.sqrt(r_ref)) if r_ref > 1e-12 else None
            r_key = f"{kind}RedundancyNumber"
            w_key = f"{kind}WTest"
            deltas.append(abs(lsp_result["legs"][leg_i][r_key] - r_ref))
            if w_ref is not None:
                deltas.append(abs(lsp_result["legs"][leg_i][w_key] - w_ref))

        # Per-station 2D error ellipses vs numpy.linalg.eigh (omitting Fixed Points)
        k_conf = math.sqrt(-2.0 * math.log(1.0 - confidence))
        if is_traverse:
            assert lsp_result["errorEllipses"][0] is None
            ellipse_map = {
                f"P{i + 1}": lsp_result["errorEllipses"][i]
                for i in range(len(lsp_result["errorEllipses"]))
                if lsp_result["errorEllipses"][i] is not None
            }
        else:
            for fp_name in fixed_points:
                assert fp_name not in lsp_result["errorEllipses"], f"Fixed Point {fp_name} leaked into errorEllipses"
            ellipse_map = lsp_result["errorEllipses"]

        assert set(ellipse_map.keys()) == set(free_names)
        for idx, name in enumerate(free_names):
            block = cov_ref[2 * idx : 2 * idx + 2, 2 * idx : 2 * idx + 2]
            evals, evecs = np.linalg.eigh(block)
            evals = np.maximum(0.0, evals)
            i_maj = int(np.argmax(evals))
            i_min = 1 - i_maj
            maj_ref = k_conf * math.sqrt(float(evals[i_maj]))
            min_ref = k_conf * math.sqrt(float(evals[i_min]))
            e_lsp = ellipse_map[name]
            deltas.append(abs(e_lsp["semiMajor"] - maj_ref))
            deltas.append(abs(e_lsp["semiMinor"] - min_ref))
            if abs(evals[i_maj] - evals[i_min]) > 1e-12 * (float(block[0, 0]) + float(block[1, 1]) + 1.0):
                vec = evecs[:, i_maj]
                deg_ref = math.degrees(math.atan2(vec[0], vec[1])) % 180.0
                deg_diff = abs(e_lsp["orientationDeg"] - deg_ref)
                deg_diff = min(deg_diff, 180.0 - deg_diff)
                deltas.append(deg_diff)

        return max(deltas)

    # Build traverse leg dicts with explicit from/to matching adjustTraverse()
    trav_raw_legs = inputs["traverse"]["legs"]
    trav_n = len(trav_raw_legs)
    trav_legs = [
        {**leg, "from": f"P{i + 1}", "to": f"P{(i + 1) % trav_n + 1}"}
        for i, leg in enumerate(trav_raw_legs)
    ]
    trav_free = [f"P{i + 1}" for i in range(1, trav_n)]
    trav_fixed = {"P1": inputs["traverse"]["startPoint"]}

    # Preserve adjustNetwork()'s insertion order for free stations
    net_in = inputs["network"]
    net_free: list[str] = []
    for leg in net_in["legs"]:
        for s in (leg["from"], leg["to"]):
            if s not in net_in["fixedPoints"] and s not in net_free:
                net_free.append(s)

    surveying_stats_cases = [
        ("traverseAbs stats/ellipses", trav_fixed, trav_legs, trav_free, lsp["traverseAbs"], True, "absolute", False, "a-priori", 0.95),
        ("traverseAbsPost (0.99)", trav_fixed, trav_legs, trav_free, lsp["traverseAbsPost"], True, "absolute", False, "a-posteriori", 0.99),
        ("traverseProp stats/ellipses", trav_fixed, trav_legs, trav_free, lsp["traverseProp"], True, "proportional", False, "a-priori", 0.95),
        ("traverseLockBearings stats", trav_fixed, trav_legs, trav_free, lsp["traverseLockBearings"], True, "absolute", True, "a-priori", 0.95),
        ("network stats/ellipses", net_in["fixedPoints"], net_in["legs"], net_free, lsp["network"], False, "absolute", False, "a-priori", 0.95),
        ("networkPost (0.99)", net_in["fixedPoints"], net_in["legs"], net_free, lsp["networkPost"], False, "absolute", False, "a-posteriori", 0.99),
    ]
    for label, fp, lgs, fn, lres, is_tr, dscale, lb, cscale, conf in surveying_stats_cases:
        d_max = check_surveying_case(fp, lgs, fn, lres, is_tr, dscale, lb, cscale, conf)
        results.append({
            "domain": label,
            "reference": f"numpy.linalg.eigh/inv & scipy.stats.chi2",
            "max_delta": d_max,
            "detail": f"scale={cscale}, conf={conf}, max_delta={d_max:.3e}",
        })

    if emit_json:
        print(json.dumps({"results": results, "ref": ref_export}, indent=2))
        return

    print(f"Cross-library verification: least-squares-plus vs NumPy {np.__version__} / SciPy {scipy.__version__}")
    print("-" * 108)
    print(f"{'Domain':<28} {'Reference':<50} {'Max Delta':>12}")
    print("-" * 108)
    for r in results:
        print(f"{r['domain']:<28} {r['reference']:<50} {r['max_delta']:>12.3e}")
    print("-" * 108)
    print("\nDetails:")
    for r in results:
        print(f"  - {r['domain']}: {r['detail']}")


if __name__ == "__main__":
    main()
