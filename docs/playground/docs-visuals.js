/**
 * Lightweight, zero-dependency interactive & static SVG visuals for Learn pages.
 *
 * Pure ES2022 browser module:
 * - Zero dynamic code execution, raw HTML string injection, or Node imports.
 * - Uses `createElement` + `textContent` + strict `DOMParser(..., 'image/svg+xml')`.
 * - Reuses `svg-plots.js` and the real browser bundle `docs/lib/index.js`.
 */

import {
  adjustTraverse,
  dms,
  fitLinear,
  fitLinearL1,
  fitPolygon,
  fitPolynomial,
} from '../lib/index.js';
import { renderPlanPlot, renderScatterPlot } from './svg-plots.js';

// Palette aligned with docs/styles.css and docs/playground/svg-plots.js
const VISUAL_COLORS = {
  l2: '#b42318',
  huber: '#b54708',
  l1: '#0f6b53',
};

// ---------------------------------------------------------------------------
// Safe DOM helpers
// ---------------------------------------------------------------------------

/** Parse an SVG string strictly as XML 1.0 and mount it via DOMParser. */
function mountSvg(container, svgString) {
  const parsed = new DOMParser().parseFromString(svgString, 'image/svg+xml');
  const root = parsed.documentElement;
  if (!root || parsed.querySelector('parsererror')) {
    const fallback = document.createElement('p');
    fallback.className = 'docs-figure-error';
    fallback.textContent = 'Unable to render SVG diagram.';
    container.replaceChildren(fallback);
    return;
  }
  container.replaceChildren(document.importNode(root, true));
}

/** Create an element with optional class name and text content. */
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) {
    node.className = className;
  }
  if (text !== undefined) {
    node.textContent = text;
  }
  return node;
}

/** Sample a `predict(x)` function evenly across `[xMin, xMax]`. */
function sampleCurve(predict, xMin, xMax, steps = 80) {
  const pts = [];
  for (let i = 0; i <= steps; i += 1) {
    const x = xMin + ((xMax - xMin) * i) / steps;
    const y = predict(x);
    if (Number.isFinite(y)) {
      pts.push({ x, y });
    }
  }
  return pts;
}

/** Build the standard inner layout (controls?, plot, summary) for a `.docs-figure`. */
function setupFigureShell(container) {
  const plotEl = el('div', 'docs-figure-plot');
  const controlsEl = el('div', 'docs-figure-controls');
  const summaryEl = el('div', 'docs-figure-summary');
  container.replaceChildren(plotEl, controlsEl, summaryEl);
  return { plotEl, controlsEl, summaryEl };
}

/** Append a labeled metric pill into a figure summary bar. */
function addMetric(parent, label, value, accentColor) {
  const item = el('span', 'docs-figure-metric');
  if (accentColor) {
    const swatch = el('span', 'docs-figure-swatch');
    swatch.style.backgroundColor = accentColor;
    item.appendChild(swatch);
  }
  const strong = el('strong', '', label);
  item.appendChild(strong);
  item.appendChild(document.createTextNode(` ${value}`));
  parent.appendChild(item);
}

// ---------------------------------------------------------------------------
// 1. learn-loss.html — Interactive L2 vs Huber vs L1 outlier slider
// ---------------------------------------------------------------------------

function mountLossSlider(container) {
  const { plotEl, controlsEl, summaryEl } = setupFigureShell(container);

  const label = el('label', 'docs-figure-slider-label');
  const labelText = el('span', '', 'Outlier reading at x = 4: ');
  const valueReadout = el('strong', '', '19.0');
  label.append(labelText, valueReadout);

  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = '9';
  slider.max = '25';
  slider.step = '0.5';
  slider.value = '19';
  slider.setAttribute('aria-label', 'Outlier y value at x equals 4');

  const resetBtn = el('button', 'docs-figure-btn', 'Reset (19.0)');
  resetBtn.type = 'button';

  controlsEl.append(label, slider, resetBtn);

  const xs = [0, 1, 2, 3, 4, 5];
  const baseYs = [1.0, 3.1, 4.9, 7.0, 19.0, 11.1];

  function render() {
    const outlierY = Number(slider.value);
    valueReadout.textContent = outlierY.toFixed(1);

    const ys = baseYs.slice();
    ys[4] = outlierY;

    const l2 = fitLinear({ x: xs, y: ys }, { loss: 'l2' });
    const huber = fitLinear({ x: xs, y: ys }, { loss: { type: 'huber', k: 1.345 } });
    const l1 = fitLinearL1({ x: xs, y: ys });

    const points = xs.map((x, i) => ({
      x,
      y: ys[i],
      outlier: i === 4 && Math.abs(outlierY - 9.0) > 1.0,
    }));

    const svg = renderScatterPlot(
      {
        points,
        curves: [
          {
            role: 'curve-l2',
            label: 'L2',
            color: VISUAL_COLORS.l2,
            strokeWidth: 2.25,
            dashArray: '6 4',
            points: sampleCurve(l2.predict, 0, 5, 24),
          },
          {
            role: 'curve-huber',
            label: 'Huber',
            color: VISUAL_COLORS.huber,
            strokeWidth: 2.25,
            points: sampleCurve(huber.predict, 0, 5, 24),
          },
          {
            role: 'curve-l1',
            label: 'L1',
            color: VISUAL_COLORS.l1,
            strokeWidth: 2.5,
            points: sampleCurve(l1.predict, 0, 5, 24),
          },
        ],
      },
      {
        width: 640,
        height: 320,
        title: 'Comparison of L2, Huber, and L1 fitted lines with an adjustable outlier',
        xLabel: 'x',
        yLabel: 'y',
        yDomain: [0, 27],
        showResiduals: false,
      },
    );
    mountSvg(plotEl, svg);

    summaryEl.replaceChildren();
    addMetric(summaryEl, 'L2 slope:', l2.slope.toFixed(3), VISUAL_COLORS.l2);
    addMetric(summaryEl, 'Huber slope:', huber.slope.toFixed(3), VISUAL_COLORS.huber);
    addMetric(summaryEl, 'L1 slope:', l1.slope.toFixed(3), VISUAL_COLORS.l1);
    addMetric(summaryEl, 'True slope:', '2.000');
  }

  slider.addEventListener('input', render);
  resetBtn.addEventListener('click', () => {
    slider.value = '19';
    render();
  });

  render();
}

// ---------------------------------------------------------------------------
// 2. learn-curves.html — Interactive polynomial degree slider (1 to 6)
// ---------------------------------------------------------------------------

function mountDegreeSlider(container) {
  const { plotEl, controlsEl, summaryEl } = setupFigureShell(container);

  const label = el('label', 'docs-figure-slider-label');
  const labelText = el('span', '', 'Polynomial degree: ');
  const valueReadout = el('strong', '', '2');
  label.append(labelText, valueReadout);

  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = '1';
  slider.max = '6';
  slider.step = '1';
  slider.value = '2';
  slider.setAttribute('aria-label', 'Polynomial degree');

  controlsEl.append(label, slider);

  // Seven slightly noisy readings around y = 1 + x^2 so degrees 1–6 are all valid.
  const xs = [0, 1, 2, 3, 4, 5, 6];
  const ys = [1.1, 1.8, 5.2, 9.7, 17.2, 25.8, 37.3];

  function render() {
    const degree = Number(slider.value);
    valueReadout.textContent = String(degree);

    const fit = fitPolynomial({ x: xs, y: ys }, { degree });
    const curvePts = sampleCurve(fit.predict, 0, 6, 120);
    const midCheck = fit.predict(0.5);
    const trueMid = 1.25;

    const svg = renderScatterPlot(
      {
        points: xs.map((x, i) => ({ x, y: ys[i] })),
        curve: curvePts,
      },
      {
        width: 640,
        height: 320,
        title: `Polynomial curve fit of degree ${degree}`,
        xLabel: 'x',
        yLabel: 'y',
        showResiduals: true,
        yDomain: [-4, 42],
      },
    );
    mountSvg(plotEl, svg);

    const hint =
      degree === 1
        ? 'Too simple (misses the bend)'
        : degree === 2
          ? 'Smooth match to the underlying parabola'
          : degree <= 4
            ? 'Starting to chase small noise'
            : 'Overfitting — hits dots, wiggles between them';

    summaryEl.replaceChildren();
    addMetric(summaryEl, `degree ${degree}`, `· rSquared = ${fit.rSquared.toFixed(3)}`);
    addMetric(summaryEl, 'At x = 0.5:', `${midCheck.toFixed(2)} (true ${trueMid.toFixed(2)})`);
    addMetric(summaryEl, 'Note:', hint);
  }

  slider.addEventListener('input', render);
  render();
}

// ---------------------------------------------------------------------------
// 3. learn-surveying.html — Traverse closure before vs after SVG
// ---------------------------------------------------------------------------

function mountTraverseClosure(container) {
  const { plotEl, controlsEl, summaryEl } = setupFigureShell(container);
  controlsEl.remove();

  // Same 4-leg traverse as the worked example on learn-surveying.html
  const legs = [
    { bearing: dms(90.0), distance: 100.0, bearingTolerance: 0.01, distanceTolerance: 0.02 },
    { bearing: dms(180.0), distance: 80.05, bearingTolerance: 0.01, distanceTolerance: 0.02 },
    { bearing: dms(270.0), distance: 99.96, bearingTolerance: 0.01, distanceTolerance: 0.02 },
    { bearing: dms(0.013), distance: 80.0, bearingTolerance: 0.01, distanceTolerance: 0.02 },
  ];

  const start = { east: 0, north: 0 };
  const result = adjustTraverse(legs, { startPoint: start });

  // Dead-reckon the raw unadjusted path end-to-end
  const rawPts = [start];
  let curE = start.east;
  let curN = start.north;
  for (let i = 0; i < legs.length; i += 1) {
    const rad = (legs[i].bearing * Math.PI) / 180;
    curE += legs[i].distance * Math.sin(rad);
    curN += legs[i].distance * Math.cos(rad);
    rawPts.push({ east: curE, north: curN });
  }

  // Magnify the tiny 0.09 m discrepancy relative to the adjusted stations so the
  // dashed raw loop and misclosure gap are clearly visible on screen.
  const magnify = 180;
  const stationIds = ['A', 'B', 'C', 'D'];
  const stations = stationIds.map((id, i) => ({
    id,
    east: result.points[i].east,
    north: result.points[i].north,
    fixed: i === 0,
  }));

  const observedStations = [
    { id: 'A_raw', east: start.east, north: start.north },
    {
      id: 'B_raw',
      east: result.points[1].east + (rawPts[1].east - result.points[1].east) * magnify,
      north: result.points[1].north + (rawPts[1].north - result.points[1].north) * magnify,
    },
    {
      id: 'C_raw',
      east: result.points[2].east + (rawPts[2].east - result.points[2].east) * magnify,
      north: result.points[2].north + (rawPts[2].north - result.points[2].north) * magnify,
    },
    {
      id: 'D_raw',
      east: result.points[3].east + (rawPts[3].east - result.points[3].east) * magnify,
      north: result.points[3].north + (rawPts[3].north - result.points[3].north) * magnify,
    },
    {
      id: 'A_end',
      east: start.east + (rawPts[4].east - start.east) * magnify,
      north: start.north + (rawPts[4].north - start.north) * magnify,
    },
  ];

  const svg = renderPlanPlot(
    {
      stations,
      observedStations,
      observedLegs: [
        { from: 'A_raw', to: 'B_raw' },
        { from: 'B_raw', to: 'C_raw' },
        { from: 'C_raw', to: 'D_raw' },
        { from: 'D_raw', to: 'A_end' },
      ],
      adjustedLegs: [
        { from: 'A', to: 'B' },
        { from: 'B', to: 'C' },
        { from: 'C', to: 'D' },
        { from: 'D', to: 'A' },
      ],
      misclosure: {
        from: observedStations[4],
        to: start,
        label: `Misclosure ${result.misclosureBefore.distance.toFixed(4)} m`,
      },
    },
    {
      width: 640,
      height: 360,
      title: 'Closed traverse before adjustment (dashed) versus after adjustment (solid)',
      showGrid: true,
      showLabels: true,
      showLegend: true,
    },
  );
  mountSvg(plotEl, svg);

  addMetric(
    summaryEl,
    'Misclosure before:',
    `${result.misclosureBefore.distance.toFixed(4)} m (E ${result.misclosureBefore.east.toFixed(4)}, N ${result.misclosureBefore.north.toFixed(4)})`,
    VISUAL_COLORS.l2,
  );
  addMetric(
    summaryEl,
    'After:',
    `${result.misclosureAfter.distance.toExponential(2)} m (closed)`,
    VISUAL_COLORS.l1,
  );
  addMetric(summaryEl, 'Display note:', `Gap magnified ${magnify}× for clarity`);
}

// ---------------------------------------------------------------------------
// 4. learn-shapes.html — Rigid fenceline fit with bumped peg + L2/L1 toggle
// ---------------------------------------------------------------------------

function mountRigidFenceline(container) {
  const { plotEl, controlsEl, summaryEl } = setupFigureShell(container);

  const toggleLabel = el('span', 'docs-figure-toggle-label', 'Loss mode:');
  const btnL2 = el('button', 'docs-figure-btn is-active', 'L2 (Least Squares)');
  btnL2.type = 'button';
  btnL2.dataset.loss = 'l2';
  btnL2.setAttribute('aria-pressed', 'true');

  const btnL1 = el('button', 'docs-figure-btn', 'L1 (Least Absolute Error)');
  btnL1.type = 'button';
  btnL1.dataset.loss = 'l1';
  btnL1.setAttribute('aria-pressed', 'false');

  controlsEl.append(toggleLabel, btnL2, btnL1);

  // Title plan: 20 m x 10 m rectangle
  const target = [
    { east: 0, north: 0 },
    { east: 20, north: 0 },
    { east: 20, north: 10 },
    { east: 0, north: 10 },
  ];

  // Field pegs rotated 15° clockwise, shifted (+100, +50), with Peg 3 bumped 2.0 m east
  // in the target frame so readers can immediately see L2 tilt vs L1 lock onto good pegs.
  const rad = (15 * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const bumpEast = 2.0;
  const measured = target.map((p, i) => {
    const dx = p.east - 100;
    const dy = p.north - 50;
    const east = dx * c - dy * s;
    const north = dx * s + dy * c;
    if (i === 2) {
      return {
        east: east + bumpEast * c,
        north: north + bumpEast * s,
        tolerance: 0.05,
      };
    }
    return { east, north, tolerance: 0.05 };
  });

  let currentLoss = 'l2';

  function render() {
    const fit = fitPolygon({ measured, target }, { loss: currentLoss });

    btnL2.classList.toggle('is-active', currentLoss === 'l2');
    btnL2.setAttribute('aria-pressed', String(currentLoss === 'l2'));
    btnL1.classList.toggle('is-active', currentLoss === 'l1');
    btnL1.setAttribute('aria-pressed', String(currentLoss === 'l1'));

    // Overlay the title plan corners (dashed) against the rigidly fitted pegs (solid)
    const stations = fit.fittedPoints.map((pt, i) => ({
      id: i === 2 ? 'P3 (bumped)' : `P${i + 1}`,
      east: pt.east,
      north: pt.north,
      outlier: i === 2,
    }));

    const svg = renderPlanPlot(
      {
        stations,
        polygon: {
          observed: target,
          adjusted: fit.fittedPoints,
        },
        misclosure: {
          from: target[2],
          to: fit.fittedPoints[2],
          label: `P3 offset ${fit.residuals[2].distance.toFixed(2)} m`,
        },
      },
      {
        width: 640,
        height: 340,
        title: `Rigid fenceline fit using ${currentLoss.toUpperCase()} loss`,
        showGrid: true,
        showLabels: true,
        showLegend: false,
      },
    );
    mountSvg(plotEl, svg);

    const goodResid = Math.max(
      fit.residuals[0].distance,
      fit.residuals[1].distance,
      fit.residuals[3].distance,
    );
    const label = currentLoss === 'l1' ? 'L1' : 'L2';
    const color = currentLoss === 'l1' ? VISUAL_COLORS.l1 : VISUAL_COLORS.l2;

    summaryEl.replaceChildren();
    addMetric(summaryEl, `${label} fit:`, `rotation ${fit.rotationDeg.toFixed(2)}°`, color);
    addMetric(summaryEl, 'Shift:', `(${fit.shiftEast.toFixed(2)}, ${fit.shiftNorth.toFixed(2)})`);
    addMetric(summaryEl, 'Good pegs max off:', `${goodResid.toFixed(3)} m`);
    addMetric(summaryEl, 'Bumped P3 off:', `${fit.residuals[2].distance.toFixed(3)} m`, VISUAL_COLORS.l2);
  }

  btnL2.addEventListener('click', () => {
    currentLoss = 'l2';
    render();
  });
  btnL1.addEventListener('click', () => {
    currentLoss = 'l1';
    render();
  });

  render();
}

// ---------------------------------------------------------------------------
// Public entry point & auto-mount
// ---------------------------------------------------------------------------

const VISUAL_MOUNTERS = {
  'loss-slider': mountLossSlider,
  'degree-slider': mountDegreeSlider,
  'traverse-closure': mountTraverseClosure,
  'rigid-fenceline': mountRigidFenceline,
};

/**
 * Find and mount all `.docs-figure[data-visual]` widgets within `root`.
 * Safe to call repeatedly; skips containers already initialized.
 */
export function mountDocsVisuals(root = document) {
  const containers = root.querySelectorAll('.docs-figure[data-visual]');
  for (const container of containers) {
    if (container.dataset.visualMounted === 'true') {
      continue;
    }
    const kind = container.dataset.visual;
    const mounter = VISUAL_MOUNTERS[kind];
    if (!mounter) {
      continue;
    }
    mounter(container);
    container.dataset.visualMounted = 'true';
  }
}

if (typeof document !== 'undefined' && typeof window !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => mountDocsVisuals(document), { once: true });
  } else {
    mountDocsVisuals(document);
  }
}
