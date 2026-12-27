/**
 * Lightweight, zero-dependency interactive & static SVG visuals for Learn pages.
 *
 * Pure ES2022 browser module:
 * - Zero dynamic code execution, raw HTML string injection, or Node imports.
 * - Uses `createElement` + `textContent` + strict `DOMParser(..., 'image/svg+xml')`.
 * - Reuses `svg-plots.js` and the `'least-squares-plus'` library alias.
 */

import {
  adjustRightTriangle,
  adjustTraverse,
  dms,
  fitLinear,
  fitLinearL1,
  fitPolygon,
  fitPolynomial,
} from 'least-squares-plus';
import { renderPlanPlot, renderScatterPlot } from './svg-plots.js';

// Palette aligned with docs/playground/svg-plots.js — distinct hues with zero duplicate reds
const VISUAL_COLORS = {
  l2: '#2563eb', // cobalt blue
  huber: '#d97706', // amber
  l1: '#0f6b53', // forest teal
  outlier: '#dc2626', // bright red
  ref: '#64748b', // slate gray for reference lines/curves
  muted: '#526159', // unified muted label color matching svg-plots.js
  danger: '#b42318', // deep red matching svg-plots.js misclosure
};

const FONT_STACK =
  "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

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
      color: i === 4 && Math.abs(outlierY - 9.0) > 1.0 ? VISUAL_COLORS.outlier : undefined,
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
            dashArray: '5 3',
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
        legendExtras: [
          { kind: 'circle', color: VISUAL_COLORS.outlier, label: 'Outlier' },
        ],
        markers: [
          {
            x: 4,
            y: 9.0,
            radius: 6,
            fill: 'none',
            stroke: VISUAL_COLORS.muted,
            strokeWidth: 1.75,
            role: 'target-ring',
            label: 'true (4, 9.0)',
            labelOffsetX: -36,
            labelOffsetY: 18,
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
        curves: [
          {
            role: 'true-curve',
            label: 'True y = 1 + x²',
            color: VISUAL_COLORS.ref,
            strokeWidth: 1.5,
            dashArray: '5 4',
            opacity: 0.75,
            points: sampleCurve((x) => 1 + x * x, 0, 6, 80),
          },
        ],
        guides: [
          {
            axis: 'x',
            value: 0.5,
            stroke: VISUAL_COLORS.l2,
            strokeWidth: 1.25,
            dashArray: '3 3',
            role: 'guide-line',
          },
        ],
        markers: [
          {
            x: 0.5,
            y: trueMid,
            radius: 4.5,
            fill: '#ffffff',
            stroke: VISUAL_COLORS.l2,
            strokeWidth: 1.75,
            role: 'true-marker',
            label: 'x = 0.5',
            labelOffsetX: 7,
            labelOffsetY: -6,
          },
        ],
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

  // Show blue shift arrows on the 3 moving stations (B, C, D); the fixed point A_end → A
  // gap is already drawn cleanly as the dashed misclosure line.
  const shiftVectors = [
    { from: observedStations[1], to: stations[1], color: VISUAL_COLORS.l2, strokeWidth: 2 },
    { from: observedStations[2], to: stations[2], color: VISUAL_COLORS.l2, strokeWidth: 2 },
    { from: observedStations[3], to: stations[3], color: VISUAL_COLORS.l2, strokeWidth: 2 },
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
      shiftVectors,
      misclosure: {
        from: observedStations[4],
        to: start,
        label: `Misclosure ${result.misclosureBefore.distance.toFixed(4)} m`,
        labelOffsetX: 6,
        labelOffsetY: 20,
      },
    },
    {
      width: 640,
      height: 360,
      title: 'Closed traverse before adjustment (dashed) versus after adjustment (solid)',
      showGrid: true,
      showLabels: true,
      showLegend: true,
      showArrows: true,
      scaleBadge: `Shifts ×${magnify}`,
    },
  );
  mountSvg(plotEl, svg);

  addMetric(
    summaryEl,
    'Misclosure before:',
    `${result.misclosureBefore.distance.toFixed(4)} m (E ${result.misclosureBefore.east.toFixed(4)}, N ${result.misclosureBefore.north.toFixed(4)})`,
    VISUAL_COLORS.danger,
  );
  addMetric(
    summaryEl,
    'After:',
    `${result.misclosureAfter.distance.toExponential(2)} m (closed)`,
    VISUAL_COLORS.l1,
  );
  addMetric(summaryEl, 'Display note:', `Gap & shifts magnified ${magnify}× for clarity`, VISUAL_COLORS.l2);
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
      color: i === 2 ? VISUAL_COLORS.outlier : undefined,
      labelOffsetX: i === 2 ? 10 : i === 0 || i === 3 ? -10 : 10,
      labelOffsetY: i === 2 ? -12 : i === 0 || i === 1 ? 18 : -10,
      textAnchor: i === 0 || i === 3 ? 'end' : 'start',
    }));

    // Magnify the subtle shifts on the 3 good pegs (P1, P2, P4) by an exact factor
    // so both the plan arrows and badge are mathematically truthful.
    const shiftMagnify = 4;
    const shiftVectors = [0, 1, 3].map((i) => ({
      from: target[i],
      to: {
        east: target[i].east + (fit.fittedPoints[i].east - target[i].east) * shiftMagnify,
        north: target[i].north + (fit.fittedPoints[i].north - target[i].north) * shiftMagnify,
      },
      color: VISUAL_COLORS.l2,
      strokeWidth: 2,
    }));

    const svgStr = renderPlanPlot(
      {
        stations,
        polygon: {
          observed: target,
          adjusted: fit.fittedPoints,
        },
        shiftVectors,
        misclosure: {
          from: target[2],
          to: fit.fittedPoints[2],
          color: VISUAL_COLORS.huber,
          label: `P3 offset ${fit.residuals[2].distance.toFixed(2)} m`,
          labelOffsetX: 4,
          labelOffsetY: 22,
          textAnchor: 'middle',
        },
      },
      {
        width: 640,
        height: 320,
        title: `Rigid fenceline fit using ${currentLoss.toUpperCase()} loss`,
        showGrid: true,
        showLabels: true,
        showLegend: true,
        scaleBadge: `Peg shifts ×${shiftMagnify}`,
        legendItems: [
          { kind: 'dashed', color: VISUAL_COLORS.muted, label: 'Title plan' },
          { kind: 'line', color: VISUAL_COLORS.l1, label: 'Fitted pegs' },
          { kind: 'circle', color: VISUAL_COLORS.outlier, label: 'Bumped peg' },
          { kind: 'dashed', color: VISUAL_COLORS.huber, label: 'P3 offset' },
          { kind: 'arrow', color: VISUAL_COLORS.l2, label: `Shift ×${shiftMagnify}` },
        ],
      },
    );

    // Mount plan SVG and extend viewBox to include a uniform 0–2.00 m peg-offset bar strip
    // so toggling L2 vs L1 produces an unmistakable visual jump for every peg.
    mountSvg(plotEl, svgStr);
    const svgNode = plotEl.querySelector('svg');
    if (svgNode) {
      const stripTop = 326;
      const totalH = 428;
      svgNode.setAttribute('viewBox', `0 0 640 ${totalH}`);
      const strip = svgEl('g', { 'data-role': 'offset-strip' });
      strip.appendChild(
        svgEl('line', { x1: 24, y1: stripTop - 4, x2: 616, y2: stripTop - 4, stroke: '#e6ebe7', 'stroke-width': 1 }),
      );
      strip.appendChild(
        svgEl(
          'text',
          { x: 28, y: stripTop + 12, 'font-size': 10.5, 'font-weight': 600, fill: VISUAL_COLORS.muted },
          'Peg offset comparison (0 – 2.00 m uniform bar scale):',
        ),
      );
      const maxOffset = 2.0;
      const barLeft = 104;
      const barMaxW = 446;
      const activeColor = currentLoss === 'l1' ? VISUAL_COLORS.l1 : VISUAL_COLORS.l2;
      fit.residuals.forEach((res, idx) => {
        const y = stripTop + 26 + idx * 18;
        const name = idx === 2 ? 'P3 (bumped)' : `P${idx + 1}`;
        const rawW = (Math.min(res.distance, maxOffset) / maxOffset) * barMaxW;
        const barW = Math.max(res.distance > 0.002 ? 2 : 0, rawW);
        const barColor = idx === 2 ? VISUAL_COLORS.outlier : activeColor;
        strip.appendChild(
          svgEl(
            'text',
            { x: barLeft - 8, y: y + 9, 'text-anchor': 'end', 'font-size': 10.5, 'font-weight': idx === 2 ? 700 : 600, fill: idx === 2 ? VISUAL_COLORS.outlier : '#18201c' },
            name,
          ),
        );
        strip.appendChild(
          svgEl('rect', { x: barLeft, y, width: barMaxW, height: 11, rx: 3, fill: '#f1f5f3' }),
        );
        strip.appendChild(
          svgEl('rect', {
            'data-role': 'offset-bar',
            x: barLeft,
            y,
            width: barW.toFixed(2),
            height: 11,
            rx: 3,
            fill: barColor,
          }),
        );
        strip.appendChild(
          svgEl(
            'text',
            { x: barLeft + barMaxW + 8, y: y + 9, 'font-size': 10.5, 'font-weight': 600, fill: barColor },
            `${res.distance.toFixed(3)} m`,
          ),
        );
      });
      svgNode.appendChild(strip);
    }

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
    addMetric(summaryEl, 'Good pegs max off:', `${goodResid.toFixed(3)} m`, color);
    addMetric(summaryEl, 'Bumped P3 off:', `${fit.residuals[2].distance.toFixed(3)} m`, VISUAL_COLORS.outlier);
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
// 5. math-bell-curve.html — Interactive bell curve & squared penalty slider
// ---------------------------------------------------------------------------

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Create an SVG element with attributes and optional text content. */
function svgEl(tag, attrs = {}, text) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  if (text !== undefined) {
    node.textContent = text;
  }
  return node;
}

/** Build a clean SVG root aligned with svg-plots.js card border, radius, and font stack. */
function createSvgRoot(width, height, titleText) {
  const svg = svgEl('svg', {
    xmlns: SVG_NS,
    viewBox: `0 0 ${width} ${height}`,
    role: 'img',
    'aria-label': titleText,
    class: 'docs-visual-svg',
    style: `width:100%;height:auto;display:block;font-family:${FONT_STACK};background:#ffffff;border:1px solid #d8dfda;border-radius:10px`,
  });
  svg.appendChild(svgEl('title', {}, titleText));
  return svg;
}

/** Build a pure SVG triangle arrowhead polygon pointing from (x1,y1) toward (x2,y2). */
function appendArrowHead(parent, x1, y1, x2, y2, size, color, role) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (!Number.isFinite(len) || len < 1e-6) return;
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;
  const bx = x2 - ux * size;
  const by = y2 - uy * size;
  const hw = size * 0.55;
  const attrs = {
    points: `${x2.toFixed(2)},${y2.toFixed(2)} ${(bx + px * hw).toFixed(2)},${(by + py * hw).toFixed(2)} ${(bx - px * hw).toFixed(2)},${(by - py * hw).toFixed(2)}`,
    fill: color,
  };
  if (role) attrs['data-role'] = role;
  parent.appendChild(svgEl('polygon', attrs));
}

function mountBellCurveWeights(container) {
  const { plotEl, controlsEl, summaryEl } = setupFigureShell(container);

  const label = el('label', 'docs-figure-slider-label');
  const labelText = el('span', '', 'Tolerance (wiggle room): ');
  const valueReadout = el('strong', '', '0.15 m');
  label.append(labelText, valueReadout);

  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = '0.05';
  slider.max = '0.50';
  slider.step = '0.05';
  slider.value = '0.15';
  slider.setAttribute('aria-label', 'Measurement tolerance in metres');

  const resetBtn = el('button', 'docs-figure-btn', 'Reset (0.15 m)');
  resetBtn.type = 'button';

  controlsEl.append(label, slider, resetBtn);

  const sampleR = 0.2;

  function render() {
    const tol = Number(slider.value);
    valueReadout.textContent = `${tol.toFixed(2)} m`;

    const penalty = (sampleR / tol) * (sampleR / tol);
    const width = 640;
    const height = 314;
    const svg = createSvgRoot(
      width,
      height,
      `Bell curve and squared penalty for tolerance ${tol.toFixed(2)} metres`,
    );

    // Compact shared legend above panels
    const legend = svgEl('g', { 'aria-label': 'Legend', 'font-size': 11, fill: VISUAL_COLORS.muted });
    legend.appendChild(svgEl('line', { x1: 120, y1: 18, x2: 142, y2: 18, stroke: VISUAL_COLORS.l1, 'stroke-width': 2.5 }));
    legend.appendChild(svgEl('text', { x: 147, y: 22, 'font-weight': 600, fill: '#18201c' }, 'Active tol'));
    legend.appendChild(svgEl('line', { x1: 230, y1: 18, x2: 252, y2: 18, stroke: VISUAL_COLORS.ref, 'stroke-width': 1.75, 'stroke-dasharray': '4 3' }));
    legend.appendChild(svgEl('text', { x: 257, y: 22 }, 'Ref 0.25 m'));
    legend.appendChild(svgEl('circle', { cx: 348, cy: 18, r: 4.5, fill: VISUAL_COLORS.outlier }));
    legend.appendChild(svgEl('text', { x: 358, y: 22, fill: VISUAL_COLORS.outlier, 'font-weight': 600 }, 'Sample r = +0.20 m'));
    svg.appendChild(legend);

    // Panel geometry: left = bell curve, right = squared penalty
    const panels = [
      { x0: 48, x1: 298, y0: 56, y1: 256, title: 'Bell Curve (likely scatter)', yCaption: 'density' },
      { x0: 368, x1: 616, y0: 56, y1: 256, title: 'Squared Penalty (r / tolerance)²', yCaption: 'penalty' },
    ];

    const rMin = -0.6;
    const rMax = 0.6;
    const mapX = (panel, r) => panel.x0 + ((r - rMin) / (rMax - rMin)) * (panel.x1 - panel.x0);

    for (const p of panels) {
      svg.appendChild(
        svgEl('rect', {
          x: p.x0,
          y: p.y0,
          width: p.x1 - p.x0,
          height: p.y1 - p.y0,
          fill: '#f8faf9',
          stroke: '#d8e0dc',
          'stroke-width': 1,
          rx: 4,
        }),
      );
      svg.appendChild(
        svgEl(
          'text',
          {
            x: (p.x0 + p.x1) / 2,
            y: 44,
            'text-anchor': 'middle',
            'font-size': 12.5,
            'font-weight': 600,
            fill: '#18201c',
          },
          p.title,
        ),
      );
      // Rotated Y-axis caption
      const yCapX = p.x0 - 30;
      const yCapY = (p.y0 + p.y1) / 2;
      svg.appendChild(
        svgEl(
          'text',
          {
            x: yCapX,
            y: yCapY,
            'text-anchor': 'middle',
            'font-size': 10.5,
            fill: VISUAL_COLORS.muted,
            transform: `rotate(-90 ${yCapX} ${yCapY})`,
          },
          p.yCaption,
        ),
      );
      // Zero center line
      const cx = mapX(p, 0);
      svg.appendChild(
        svgEl('line', {
          x1: cx,
          y1: p.y0,
          x2: cx,
          y2: p.y1,
          stroke: '#cbd5d0',
          'stroke-dasharray': '3 3',
        }),
      );
      // X-axis tick labels
      for (const tick of [-0.5, 0, 0.5]) {
        const tx = mapX(p, tick);
        svg.appendChild(
          svgEl(
            'text',
            { x: tx, y: p.y1 + 16, 'text-anchor': 'middle', 'font-size': 10, fill: VISUAL_COLORS.muted },
            tick === 0 ? '0' : `${tick > 0 ? '+' : ''}${tick.toFixed(1)}`,
          ),
        );
      }
      svg.appendChild(
        svgEl(
          'text',
          {
            x: (p.x0 + p.x1) / 2,
            y: p.y1 + 34,
            'text-anchor': 'middle',
            'font-size': 11,
            fill: VISUAL_COLORS.muted,
          },
          'Residual (m)',
        ),
      );
    }

    // Left panel: reference bell curve (tol = 0.25) + active bell curve
    const left = panels[0];
    const peakRef = 1 / (0.25 * Math.sqrt(2 * Math.PI));
    const peakCur = 1 / (tol * Math.sqrt(2 * Math.PI));
    const yScaleBell = (left.y1 - left.y0 - 16) / Math.max(peakCur, peakRef, 1);

    const buildBellPath = (sigma) => {
      const pts = [];
      const steps = 100;
      for (let i = 0; i <= steps; i += 1) {
        const r = rMin + ((rMax - rMin) * i) / steps;
        const density = (1 / (sigma * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * (r / sigma) ** 2);
        const px = mapX(left, r);
        const py = left.y1 - density * yScaleBell;
        pts.push(`${i === 0 ? 'M' : 'L'}${px.toFixed(2)},${py.toFixed(2)}`);
      }
      return pts.join(' ');
    };

    svg.appendChild(
      svgEl('path', {
        d: buildBellPath(0.25),
        fill: 'none',
        stroke: VISUAL_COLORS.ref,
        'stroke-width': 1.5,
        'stroke-dasharray': '4 3',
      }),
    );

    const bellPathD = buildBellPath(tol);
    const bellFillD = `${bellPathD} L${mapX(left, rMax).toFixed(2)},${left.y1} L${mapX(left, rMin).toFixed(2)},${left.y1} Z`;
    svg.appendChild(svgEl('path', { d: bellFillD, fill: VISUAL_COLORS.l1, 'fill-opacity': 0.14 }));
    svg.appendChild(
      svgEl('path', { d: bellPathD, fill: 'none', stroke: VISUAL_COLORS.l1, 'stroke-width': 2.5 }),
    );

    // Marker at sample residual r = +0.20 m on bell curve
    const sampleXLeft = mapX(left, sampleR);
    const sampleDensity = (1 / (tol * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * (sampleR / tol) ** 2);
    const sampleYLeft = left.y1 - sampleDensity * yScaleBell;
    svg.appendChild(
      svgEl('line', {
        x1: sampleXLeft,
        y1: left.y0 + 10,
        x2: sampleXLeft,
        y2: left.y1,
        stroke: VISUAL_COLORS.outlier,
        'stroke-width': 1.5,
        'stroke-dasharray': '4 3',
      }),
    );
    svg.appendChild(svgEl('circle', { cx: sampleXLeft, cy: sampleYLeft, r: 4.5, fill: VISUAL_COLORS.outlier }));
    svg.appendChild(
      svgEl(
        'text',
        { x: sampleXLeft + 6, y: left.y0 + 22, 'font-size': 10, fill: VISUAL_COLORS.outlier, 'font-weight': 600 },
        '+0.20 m',
      ),
    );

    // Right panel: squared penalty (r / tol)^2 capped visually at maxCap = 16
    const right = panels[1];
    const maxCap = 16;
    const mapYPen = (val) => right.y1 - (Math.min(val, maxCap) / maxCap) * (right.y1 - right.y0 - 12);

    // Faint horizontal gridlines on right panel
    for (const g of [4, 8, 12, 16]) {
      const gy = mapYPen(g);
      svg.appendChild(
        svgEl('line', {
          x1: right.x0,
          y1: gy,
          x2: right.x1,
          y2: gy,
          stroke: '#e5ebe8',
          'stroke-width': 1,
        }),
      );
      svg.appendChild(
        svgEl(
          'text',
          { x: right.x0 - 6, y: gy + 3, 'text-anchor': 'end', 'font-size': 10, fill: VISUAL_COLORS.muted },
          String(g),
        ),
      );
    }

    const buildPenPath = (sigma) => {
      const pts = [];
      const steps = 100;
      for (let i = 0; i <= steps; i += 1) {
        const r = rMin + ((rMax - rMin) * i) / steps;
        const val = (r / sigma) ** 2;
        const px = mapX(right, r);
        const py = mapYPen(val);
        pts.push(`${i === 0 ? 'M' : 'L'}${px.toFixed(2)},${py.toFixed(2)}`);
      }
      return pts.join(' ');
    };

    svg.appendChild(
      svgEl('path', {
        d: buildPenPath(0.25),
        fill: 'none',
        stroke: VISUAL_COLORS.ref,
        'stroke-width': 1.5,
        'stroke-dasharray': '4 3',
      }),
    );
    svg.appendChild(
      svgEl('path', {
        d: buildPenPath(tol),
        fill: 'none',
        stroke: VISUAL_COLORS.l2,
        'stroke-width': 2.5,
      }),
    );

    const sampleXRight = mapX(right, sampleR);
    const sampleYRight = mapYPen(penalty);
    svg.appendChild(
      svgEl('line', {
        x1: sampleXRight,
        y1: sampleYRight,
        x2: sampleXRight,
        y2: right.y1,
        stroke: VISUAL_COLORS.outlier,
        'stroke-width': 1.5,
        'stroke-dasharray': '4 3',
      }),
    );
    svg.appendChild(svgEl('circle', { cx: sampleXRight, cy: sampleYRight, r: 5, fill: VISUAL_COLORS.outlier }));
    const flipLeft = sampleXRight > right.x1 - 96 || penalty > maxCap;
    svg.appendChild(
      svgEl(
        'text',
        {
          'data-role': 'penalty-callout',
          x: flipLeft ? sampleXRight - 8 : sampleXRight + 8,
          y: Math.max(right.y0 + 18, sampleYRight + 4),
          'text-anchor': flipLeft ? 'end' : 'start',
          'font-size': 10,
          fill: VISUAL_COLORS.outlier,
          'font-weight': 600,
        },
        penalty > maxCap ? `${penalty.toFixed(1)} (capped)` : penalty.toFixed(2),
      ),
    );

    plotEl.replaceChildren(svg);

    const feel =
      tol <= 0.1
        ? 'Tight tolerance — steep wall fights movement'
        : tol <= 0.25
          ? 'Balanced tolerance — moderate pull'
          : 'Loose tolerance — gentle bowl lets it flex';

    summaryEl.replaceChildren();
    addMetric(summaryEl, 'Tolerance:', `${tol.toFixed(2)} m`, VISUAL_COLORS.l1);
    addMetric(summaryEl, 'Penalty at +0.20 m:', penalty.toFixed(2), VISUAL_COLORS.outlier);
    addMetric(summaryEl, 'Effect:', feel);
  }

  slider.addEventListener('input', render);
  resetBtn.addEventListener('click', () => {
    slider.value = '0.15';
    render();
  });

  render();
}

// ---------------------------------------------------------------------------
// 6. math-matrices.html — Interactive 1D nudging zig-zag vs 2D grid jump
// ---------------------------------------------------------------------------

function mountZigzagVsMatrix(container) {
  const { plotEl, controlsEl, summaryEl } = setupFigureShell(container);

  const toggleLabel = el('span', 'docs-figure-toggle-label', 'Method:');
  const btnZigzag = el('button', 'docs-figure-btn is-active', '1D nudging');
  btnZigzag.type = 'button';
  btnZigzag.dataset.mode = 'zigzag';
  btnZigzag.setAttribute('aria-pressed', 'true');

  const btnMatrix = el('button', 'docs-figure-btn', '2D grid jump');
  btnMatrix.type = 'button';
  btnMatrix.dataset.mode = 'matrix';
  btnMatrix.setAttribute('aria-pressed', 'false');

  const stepLabel = el('label', 'docs-figure-slider-label');
  const stepText = el('span', '', 'Step: ');
  const stepReadout = el('strong', '', '6');
  stepLabel.append(stepText, stepReadout);

  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = '1';
  slider.max = '12';
  slider.step = '1';
  slider.value = '6';
  slider.setAttribute('aria-label', 'Optimization step number');

  controlsEl.append(toggleLabel, btnZigzag, btnMatrix, stepLabel, slider);

  // Tilted elliptical valley: f(u, v) = (u^2) + 12 * (v^2) rotated 32 degrees
  // so coupled parameters force 1D gradient nudging to zig-zag across canyon walls.
  const angle = (32 * Math.PI) / 180;
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const start = { x: 2.35, y: 0.95 };

  // Precompute real steepest-descent steps with step size α = 0.075
  const zigzagPts = [start];
  let cx = start.x;
  let cy = start.y;
  const alpha = 0.075;
  for (let i = 0; i < 12; i += 1) {
    const u = cx * cosA + cy * sinA;
    const v = -cx * sinA + cy * cosA;
    const du = 2 * u;
    const dv = 24 * v;
    const gx = du * cosA - dv * sinA;
    const gy = du * sinA + dv * cosA;
    cx -= alpha * gx;
    cy -= alpha * gy;
    zigzagPts.push({ x: cx, y: cy });
  }

  let mode = 'zigzag';

  function render() {
    const step = Number(slider.value);
    stepReadout.textContent = String(step);
    slider.disabled = mode === 'matrix';

    btnZigzag.classList.toggle('is-active', mode === 'zigzag');
    btnZigzag.setAttribute('aria-pressed', String(mode === 'zigzag'));
    btnMatrix.classList.toggle('is-active', mode === 'matrix');
    btnMatrix.setAttribute('aria-pressed', String(mode === 'matrix'));

    const width = 640;
    const height = 300;
    const padX = 56;
    const padY = 40;
    const plotW = width - padX * 2;
    const plotH = height - padY * 2;
    const xMin = -3.0;
    const xMax = 3.0;
    const yMin = -1.9;
    const yMax = 1.9;
    const mapX = (x) => padX + ((x - xMin) / (xMax - xMin)) * plotW;
    const mapY = (y) => padY + ((yMax - y) / (yMax - yMin)) * plotH;

    const svg = createSvgRoot(
      width,
      height,
      mode === 'matrix'
        ? '2D grid jump going straight to the valley floor'
        : `1D nudging zig-zagging down a tilted valley at step ${step}`,
    );

    svg.appendChild(
      svgEl('rect', {
        x: padX,
        y: padY,
        width: plotW,
        height: plotH,
        fill: '#f8faf9',
        stroke: '#d8e0dc',
        rx: 4,
      }),
    );

    svg.appendChild(
      svgEl(
        'text',
        {
          x: width / 2,
          y: 24,
          'text-anchor': 'middle',
          'font-size': 13,
          'font-weight': 600,
          fill: '#18201c',
        },
        mode === 'matrix'
          ? '2D Grid Jump (Matrix / QR): straight to the bottom'
          : '1D Array Nudging (Gradient Descent): zig-zags across the canyon',
      ),
    );

    // Draw rotated contour ellipses: u^2 + 12 * v^2 = c
    const levels = [0.4, 1.4, 3.2, 6.0, 10.0, 15.0];
    const centerX = mapX(0);
    const centerY = mapY(0);
    for (const c of levels) {
      const pts = [];
      const steps = 90;
      for (let i = 0; i <= steps; i += 1) {
        const theta = (2 * Math.PI * i) / steps;
        const u = Math.sqrt(c) * Math.cos(theta);
        const v = Math.sqrt(c / 12) * Math.sin(theta);
        const wx = u * cosA - v * sinA;
        const wy = u * sinA + v * cosA;
        pts.push(`${i === 0 ? 'M' : 'L'}${mapX(wx).toFixed(2)},${mapY(wy).toFixed(2)}`);
      }
      pts.push('Z');
      svg.appendChild(
        svgEl('path', {
          d: pts.join(' '),
          fill: 'none',
          stroke: '#b9c9c2',
          'stroke-width': 1.2,
        }),
      );
    }
    svg.appendChild(
      svgEl(
        'text',
        {
          x: padX + 10,
          y: padY + 18,
          'font-size': 10,
          'font-style': 'italic',
          fill: VISUAL_COLORS.muted,
        },
        'equal-error contours',
      ),
    );

    // Target minimum marker
    svg.appendChild(svgEl('circle', { cx: centerX, cy: centerY, r: 5.5, fill: '#0f6b53' }));
    svg.appendChild(
      svgEl(
        'text',
        { x: centerX - 10, y: centerY + 18, 'text-anchor': 'end', 'font-size': 10, fill: '#0f6b53', 'font-weight': 600 },
        'Best answer (0, 0)',
      ),
    );

    // Axis labels
    svg.appendChild(
      svgEl('text', { x: width / 2, y: height - 10, 'text-anchor': 'middle', 'font-size': 11, fill: VISUAL_COLORS.muted }, 'Unknown A (e.g. slope or Easting)'),
    );
    svg.appendChild(
      svgEl(
        'text',
        {
          x: 18,
          y: height / 2,
          'text-anchor': 'middle',
          'font-size': 11,
          fill: VISUAL_COLORS.muted,
          transform: `rotate(-90 18 ${height / 2})`,
        },
        'Unknown B (e.g. intercept or Northing)',
      ),
    );

    let dist = 0;
    if (mode === 'zigzag') {
      const visible = zigzagPts.slice(0, step + 1);
      const pathD = visible
        .map((p, i) => `${i === 0 ? 'M' : 'L'}${mapX(p.x).toFixed(2)},${mapY(p.y).toFixed(2)}`)
        .join(' ');
      svg.appendChild(
        svgEl('path', {
          d: pathD,
          fill: 'none',
          stroke: VISUAL_COLORS.outlier,
          'stroke-width': 2.5,
          'stroke-linejoin': 'round',
        }),
      );
      visible.forEach((p, idx) => {
        const px = mapX(p.x);
        const py = mapY(p.y);
        svg.appendChild(
          svgEl('circle', {
            cx: px,
            cy: py,
            r: idx === 0 || idx === visible.length - 1 ? 4.5 : 3,
            fill: idx === 0 ? '#18201c' : VISUAL_COLORS.outlier,
          }),
        );
        // Number the first 3 zig-zag steps cleanly
        if (idx >= 1 && idx <= 3) {
          const offsetY = idx % 2 === 1 ? -9 : 14;
          const offsetX = idx === 1 ? 10 : -8;
          svg.appendChild(
            svgEl(
              'text',
              {
                'data-role': 'step-label',
                x: px + offsetX,
                y: py + offsetY,
                'text-anchor': 'middle',
                'font-size': 10,
                'font-weight': 700,
                fill: VISUAL_COLORS.outlier,
                stroke: '#f8faf9',
                'stroke-width': 2.5,
                'paint-order': 'stroke',
              },
              String(idx),
            ),
          );
        }
      });
      const last = visible[visible.length - 1];
      dist = Math.hypot(last.x, last.y);
    } else {
      // Single coordinated matrix jump with arrowhead
      const sx = mapX(start.x);
      const sy = mapY(start.y);
      const dx = centerX - sx;
      const dy = centerY - sy;
      const len = Math.hypot(dx, dy);
      const stopX = len > 10 ? centerX - (dx / len) * 6 : centerX;
      const stopY = len > 10 ? centerY - (dy / len) * 6 : centerY;
      svg.appendChild(
        svgEl('line', {
          x1: sx,
          y1: sy,
          x2: stopX,
          y2: stopY,
          stroke: VISUAL_COLORS.l1,
          'stroke-width': 3,
        }),
      );
      appendArrowHead(svg, sx, sy, stopX, stopY, 10, VISUAL_COLORS.l1, 'jump-arrow');
      svg.appendChild(
        svgEl('circle', { cx: sx, cy: sy, r: 4.5, fill: '#18201c' }),
      );
      dist = 0;
    }

    svg.appendChild(
      svgEl(
        'text',
        { x: mapX(start.x) - 4, y: mapY(start.y) - 10, 'text-anchor': 'middle', 'font-size': 10, fill: '#18201c', 'font-weight': 600 },
        'Start',
      ),
    );

    plotEl.replaceChildren(svg);

    summaryEl.replaceChildren();
    if (mode === 'zigzag') {
      addMetric(summaryEl, 'Mode:', '1D nudging', VISUAL_COLORS.outlier);
      addMetric(summaryEl, 'Steps:', `${step} / 12`);
      addMetric(summaryEl, 'Distance from bottom:', dist.toFixed(2));
    } else {
      addMetric(summaryEl, 'Mode:', '2D grid jump', VISUAL_COLORS.l1);
      addMetric(summaryEl, 'Steps:', '1 coordinated jump');
      addMetric(summaryEl, 'Distance from bottom:', '0.00');
    }
  }

  btnZigzag.addEventListener('click', () => {
    mode = 'zigzag';
    render();
  });
  btnMatrix.addEventListener('click', () => {
    mode = 'matrix';
    render();
  });
  slider.addEventListener('input', render);

  render();
}

// ---------------------------------------------------------------------------
// 7. math-curves.html (Ticket 34) — Interactive Taylor straight-line zoom
// ---------------------------------------------------------------------------

function mountTaylorZoom(container) {
  const { plotEl, controlsEl, summaryEl } = setupFigureShell(container);

  const spans = [1.6, 1.2, 0.85, 0.6, 0.4, 0.25, 0.15, 0.09, 0.05, 0.025];

  const label = el('label', 'docs-figure-slider-label');
  const labelText = el('span', '', 'Zoom level: ');
  const valueReadout = el('strong', '', '2×');
  label.append(labelText, valueReadout);

  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = '1';
  slider.max = String(spans.length);
  slider.step = '1';
  slider.value = '2';
  slider.setAttribute('aria-label', 'Zoom level around x equals 1');

  const resetBtn = el('button', 'docs-figure-btn', 'Reset (2×)');
  resetBtn.type = 'button';

  controlsEl.append(label, slider, resetBtn);

  function render() {
    const zoomIdx = Number(slider.value) - 1;
    const span = spans[Math.max(0, Math.min(spans.length - 1, zoomIdx))];
    valueReadout.textContent = `${zoomIdx + 1}×`;

    const x0 = 1.0;
    const y0 = 1.0; // curve y = x^2 at x=1
    const slope = 2.0; // tangent y = 2x - 1
    const xMin = x0 - span;
    const xMax = x0 + span;

    const yEdgeLow = Math.min(xMin * xMin, slope * xMin - 1);
    const yEdgeHigh = Math.max(xMax * xMax, slope * xMax - 1);
    const yPad = Math.max((yEdgeHigh - yEdgeLow) * 0.15, 0.005);
    const yMin = yEdgeLow - yPad;
    const yMax = yEdgeHigh + yPad;

    const width = 640;
    const height = 312;
    const padX = 64;
    const padTop = 58;
    const padBottom = 44;
    const plotW = width - padX * 2;
    const plotH = height - padTop - padBottom;
    const mapX = (x) => padX + ((x - xMin) / (xMax - xMin)) * plotW;
    const mapY = (y) => padTop + ((yMax - y) / (yMax - yMin)) * plotH;

    const svg = createSvgRoot(
      width,
      height,
      `Zoom level ${zoomIdx + 1} comparing parabola y equals x squared with straight tangent line at x equals 1`,
    );

    svg.appendChild(
      svgEl(
        'text',
        {
          x: width / 2,
          y: 22,
          'text-anchor': 'middle',
          'font-size': 13,
          'font-weight': 600,
          fill: '#18201c',
        },
        `True curve (y = x²) vs straight tangent line near x = 1.0 (window ±${span.toFixed(3)})`,
      ),
    );

    // Compact top legend
    const legend = svgEl('g', { 'aria-label': 'Legend', 'font-size': 11, fill: VISUAL_COLORS.muted });
    legend.appendChild(svgEl('line', { x1: 158, y1: 42, x2: 180, y2: 42, stroke: VISUAL_COLORS.l1, 'stroke-width': 2.5 }));
    legend.appendChild(svgEl('text', { x: 185, y: 46, 'font-weight': 600, fill: '#18201c' }, 'y = x²'));
    legend.appendChild(svgEl('line', { x1: 248, y1: 42, x2: 270, y2: 42, stroke: VISUAL_COLORS.l2, 'stroke-width': 2.2, 'stroke-dasharray': '6 4' }));
    legend.appendChild(svgEl('text', { x: 275, y: 46, 'font-weight': 600, fill: '#18201c' }, 'tangent y = 2x - 1'));
    legend.appendChild(svgEl('line', { x1: 416, y1: 37, x2: 416, y2: 47, stroke: VISUAL_COLORS.huber, 'stroke-width': 3.5 }));
    legend.appendChild(svgEl('text', { x: 424, y: 46, 'font-weight': 600, fill: VISUAL_COLORS.huber }, 'gap'));
    svg.appendChild(legend);

    svg.appendChild(
      svgEl('rect', {
        x: padX,
        y: padTop,
        width: plotW,
        height: plotH,
        fill: '#f8faf9',
        stroke: '#d8e0dc',
        rx: 4,
      }),
    );

    // Faint crosshairs through (1, 1)
    svg.appendChild(
      svgEl('line', {
        'data-role': 'crosshair',
        x1: mapX(x0),
        y1: padTop,
        x2: mapX(x0),
        y2: padTop + plotH,
        stroke: '#cbd5d0',
        'stroke-width': 1,
        'stroke-dasharray': '3 3',
      }),
    );
    svg.appendChild(
      svgEl('line', {
        'data-role': 'crosshair',
        x1: padX,
        y1: mapY(y0),
        x2: padX + plotW,
        y2: mapY(y0),
        stroke: '#cbd5d0',
        'stroke-width': 1,
        'stroke-dasharray': '3 3',
      }),
    );

    // Axis edge labels
    for (const tx of [xMin, x0, xMax]) {
      svg.appendChild(
        svgEl(
          'text',
          { x: mapX(tx), y: padTop + plotH + 17, 'text-anchor': 'middle', 'font-size': 10, fill: VISUAL_COLORS.muted },
          tx.toFixed(3),
        ),
      );
    }
    for (const ty of [yMin, y0, yMax]) {
      svg.appendChild(
        svgEl(
          'text',
          { x: padX - 8, y: mapY(ty) + 3, 'text-anchor': 'end', 'font-size': 10, fill: VISUAL_COLORS.muted },
          ty.toFixed(3),
        ),
      );
    }
    // Minimal x / y axis captions
    svg.appendChild(
      svgEl('text', { x: width / 2, y: height - 10, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 600, fill: VISUAL_COLORS.muted }, 'x'),
    );
    svg.appendChild(
      svgEl(
        'text',
        { x: 16, y: padTop + plotH / 2, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 600, fill: VISUAL_COLORS.muted, transform: `rotate(-90 16 ${padTop + plotH / 2})` },
        'y',
      ),
    );

    // Curve y = x^2
    const curvePts = [];
    const steps = 100;
    for (let i = 0; i <= steps; i += 1) {
      const x = xMin + ((xMax - xMin) * i) / steps;
      const y = x * x;
      curvePts.push(`${i === 0 ? 'M' : 'L'}${mapX(x).toFixed(2)},${mapY(y).toFixed(2)}`);
    }
    svg.appendChild(
      svgEl('path', {
        d: curvePts.join(' '),
        fill: 'none',
        stroke: VISUAL_COLORS.l1,
        'stroke-width': 2.5,
      }),
    );

    // Straight tangent line y = 2x - 1
    svg.appendChild(
      svgEl('line', {
        x1: mapX(xMin),
        y1: mapY(slope * xMin - 1),
        x2: mapX(xMax),
        y2: mapY(slope * xMax - 1),
        stroke: VISUAL_COLORS.l2,
        'stroke-width': 2.2,
        'stroke-dasharray': '6 4',
      }),
    );

    // Highlight gap slightly inset from the right border
    const curveEdgeY = xMax * xMax;
    const lineEdgeY = slope * xMax - 1;
    const maxGap = Math.abs(curveEdgeY - lineEdgeY);
    const gapX = mapX(xMax) - 8;
    svg.appendChild(
      svgEl('line', {
        'data-role': 'gap-bar',
        x1: gapX,
        y1: mapY(lineEdgeY),
        x2: gapX,
        y2: mapY(curveEdgeY),
        stroke: VISUAL_COLORS.huber,
        'stroke-width': 3.5,
      }),
    );

    // Center point (1, 1)
    svg.appendChild(svgEl('circle', { cx: mapX(x0), cy: mapY(y0), r: 5, fill: '#18201c' }));
    svg.appendChild(
      svgEl(
        'text',
        { x: mapX(x0) + 8, y: mapY(y0) + 16, 'font-size': 10, fill: '#18201c', 'font-weight': 600 },
        '(1, 1)',
      ),
    );

    plotEl.replaceChildren(svg);

    const status =
      maxGap > 0.5
        ? 'Big bend visible'
        : maxGap > 0.05
          ? 'Getting straighter'
          : 'Nearly identical up close';

    summaryEl.replaceChildren();
    addMetric(summaryEl, 'Window:', `±${span.toFixed(3)}`);
    addMetric(summaryEl, 'Max gap:', maxGap.toFixed(5), VISUAL_COLORS.huber);
    addMetric(summaryEl, 'Zoom feel:', status);
  }

  slider.addEventListener('input', render);
  resetBtn.addEventListener('click', () => {
    slider.value = '2';
    render();
  });

  render();
}

// ---------------------------------------------------------------------------
// 8. learn-core.html (Ticket 36) — Interactive right-triangle tolerance & residuals
// ---------------------------------------------------------------------------

function mountTriangleTolerance(container) {
  const { plotEl, controlsEl, summaryEl } = setupFigureShell(container);

  const labelA = el('label', 'docs-figure-slider-label');
  const readoutA = el('strong', '', '0.10 m');
  labelA.append(el('span', '', 'Side a tolerance: '), readoutA);
  const sliderA = document.createElement('input');
  sliderA.type = 'range';
  sliderA.min = '0.01';
  sliderA.max = '0.20';
  sliderA.step = '0.01';
  sliderA.value = '0.10';
  sliderA.setAttribute('aria-label', 'Side a tolerance in metres');

  const labelB = el('label', 'docs-figure-slider-label');
  const readoutB = el('strong', '', '0.10 m');
  labelB.append(el('span', '', 'Side b tolerance: '), readoutB);
  const sliderB = document.createElement('input');
  sliderB.type = 'range';
  sliderB.min = '0.01';
  sliderB.max = '0.20';
  sliderB.step = '0.01';
  sliderB.value = '0.10';
  sliderB.setAttribute('aria-label', 'Side b tolerance in metres');

  const lockLabel = el('label', 'docs-figure-slider-label');
  const lockCheck = document.createElement('input');
  lockCheck.type = 'checkbox';
  lockCheck.checked = false;
  lockCheck.setAttribute('aria-label', 'Lock diagonal c tolerance to 0');
  lockLabel.append(lockCheck, el('span', '', ' Lock diagonal c (tol = 0)'));

  controlsEl.append(labelA, sliderA, labelB, sliderB, lockLabel);

  const obs = { a: 3.0, b: 4.1, c: 5.0 };

  function render() {
    const tolA = Number(sliderA.value);
    const tolB = Number(sliderB.value);
    const lockedC = lockCheck.checked;
    const tolC = lockedC ? 0 : 0.1;

    readoutA.textContent = `${tolA.toFixed(2)} m`;
    readoutB.textContent = `${tolB.toFixed(2)} m`;

    const res = adjustRightTriangle({
      a: { value: obs.a, tolerance: tolA },
      b: { value: obs.b, tolerance: tolB },
      c: { value: obs.c, tolerance: tolC },
    });

    const width = 640;
    const height = 310;
    const svg = createSvgRoot(
      width,
      height,
      'Right triangle tolerance adjustment and signed residual shifts',
    );

    // Compact shared top legend (3 unique colors: slate, teal, cobalt)
    const legend = svgEl('g', { 'aria-label': 'Legend', 'font-size': 11, fill: VISUAL_COLORS.muted });
    legend.appendChild(svgEl('line', { x1: 140, y1: 20, x2: 162, y2: 20, stroke: VISUAL_COLORS.ref, 'stroke-width': 2, 'stroke-dasharray': '5 3' }));
    legend.appendChild(svgEl('text', { x: 168, y: 24, 'font-weight': 600, fill: '#18201c' }, 'Measured (3.0 / 4.1 / 5.0)'));
    legend.appendChild(svgEl('line', { x1: 332, y1: 20, x2: 354, y2: 20, stroke: VISUAL_COLORS.l1, 'stroke-width': 2.5 }));
    legend.appendChild(svgEl('text', { x: 360, y: 24, 'font-weight': 600, fill: '#18201c' }, 'Adjusted'));
    legend.appendChild(svgEl('rect', { x: 424, y: 15, width: 14, height: 10, rx: 2, fill: VISUAL_COLORS.l2 }));
    legend.appendChild(svgEl('text', { x: 444, y: 24, 'font-weight': 600, fill: '#18201c' }, 'Residual shift'));
    svg.appendChild(legend);

    // Left panel: proportional right triangle (base a, vertical b, hypotenuse c)
    svg.appendChild(
      svgEl('rect', { x: 24, y: 42, width: 274, height: 246, rx: 6, fill: '#f8faf9', stroke: '#d8e0dc' }),
    );
    svg.appendChild(
      svgEl('text', { x: 161, y: 60, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 600, fill: '#18201c' }, 'Right Triangle'),
    );

    const triScale = 36;
    const ox = 98;
    const oy = 248;

    const obsPts = `${ox},${oy} ${(ox + obs.a * triScale).toFixed(2)},${oy} ${ox},${(oy - obs.b * triScale).toFixed(2)}`;
    svg.appendChild(
      svgEl('polygon', {
        points: obsPts,
        fill: 'none',
        stroke: VISUAL_COLORS.ref,
        'stroke-width': 1.75,
        'stroke-dasharray': '5 3',
      }),
    );

    const adjAx = ox + res.values.a * triScale;
    const adjBy = oy - res.values.b * triScale;
    const adjPts = `${ox},${oy} ${adjAx.toFixed(2)},${oy} ${ox},${adjBy.toFixed(2)}`;
    svg.appendChild(
      svgEl('polygon', {
        points: adjPts,
        fill: '#e3f2ed',
        'fill-opacity': 0.45,
        stroke: VISUAL_COLORS.l1,
        'stroke-width': 2.5,
        'stroke-linejoin': 'round',
      }),
    );

    // Right-angle square marker
    svg.appendChild(
      svgEl('polyline', {
        points: `${ox},${oy - 12} ${ox + 12},${oy - 12} ${ox + 12},${oy}`,
        fill: 'none',
        stroke: VISUAL_COLORS.l1,
        'stroke-width': 1.5,
      }),
    );

    // Side labels (measured → adjusted)
    svg.appendChild(
      svgEl('text', { x: (ox + adjAx) / 2, y: oy + 19, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 600, fill: '#18201c' }, `a = ${res.values.a.toFixed(3)} m`),
    );
    svg.appendChild(
      svgEl('text', { x: ox - 10, y: (oy + adjBy) / 2, 'text-anchor': 'end', 'font-size': 11, 'font-weight': 600, fill: '#18201c' }, `b =`),
    );
    svg.appendChild(
      svgEl('text', { x: ox - 10, y: (oy + adjBy) / 2 + 13, 'text-anchor': 'end', 'font-size': 11, 'font-weight': 600, fill: '#18201c' }, `${res.values.b.toFixed(3)} m`),
    );
    svg.appendChild(
      svgEl('text', { x: (ox + adjAx) / 2 + 16, y: (oy + adjBy) / 2 - 6, 'text-anchor': 'start', 'font-size': 11, 'font-weight': 600, fill: VISUAL_COLORS.l1 }, `c = ${res.values.c.toFixed(3)} m`),
    );
    if (lockedC) {
      svg.appendChild(
        svgEl('text', { x: (ox + adjAx) / 2 + 16, y: (oy + adjBy) / 2 + 8, 'text-anchor': 'start', 'font-size': 10, 'font-weight': 600, fill: VISUAL_COLORS.muted }, '(locked)'),
      );
    }

    // Right panel: uniform Residual shift bar chart (-0.10 m to +0.10 m)
    const rx0 = 318;
    const rw = 298;
    const ry0 = 42;
    const rh = 246;
    svg.appendChild(
      svgEl('rect', { x: rx0, y: ry0, width: rw, height: rh, rx: 6, fill: '#f8faf9', stroke: '#d8e0dc' }),
    );
    svg.appendChild(
      svgEl('text', { x: rx0 + rw / 2, y: 60, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 600, fill: '#18201c' }, 'Residual Shift (−0.10 m to +0.10 m)'),
    );

    const plotLeft = rx0 + 52;
    const plotRight = rx0 + rw - 18;
    const plotMid = (plotLeft + plotRight) / 2;
    const halfSpan = (plotRight - plotLeft) / 2;
    const maxShift = 0.1;

    for (const tick of [-0.1, -0.05, 0, 0.05, 0.1]) {
      const tx = plotMid + (tick / maxShift) * halfSpan;
      svg.appendChild(
        svgEl('line', {
          x1: tx,
          y1: 86,
          x2: tx,
          y2: 248,
          stroke: tick === 0 ? '#64748b' : '#dfe7e2',
          'stroke-width': tick === 0 ? 1.5 : 1,
          'stroke-dasharray': tick === 0 ? '' : '3 3',
        }),
      );
      svg.appendChild(
        svgEl('text', { x: tx, y: 266, 'text-anchor': 'middle', 'font-size': 9.5, fill: VISUAL_COLORS.muted }, tick === 0 ? '0' : `${tick > 0 ? '+' : ''}${tick.toFixed(2)}`),
      );
    }

    const rows = [
      { key: 'a', label: 'Side a', val: res.residuals.a, tol: tolA },
      { key: 'b', label: 'Side b', val: res.residuals.b, tol: tolB },
      { key: 'c', label: 'Side c', val: res.residuals.c, tol: tolC },
    ];

    rows.forEach((row, idx) => {
      const y = 112 + idx * 50;
      const clamped = Math.max(-maxShift, Math.min(maxShift, row.val));
      const barW = (Math.abs(clamped) / maxShift) * halfSpan;
      const barX = clamped >= 0 ? plotMid : plotMid - barW;
      const isLocked = row.tol === 0;
      const fill = isLocked ? VISUAL_COLORS.ref : VISUAL_COLORS.l2;

      svg.appendChild(
        svgEl('text', { x: plotLeft - 8, y: y + 11, 'text-anchor': 'end', 'font-size': 11, 'font-weight': 600, fill: '#18201c' }, row.label),
      );
      svg.appendChild(
        svgEl('rect', {
          'data-role': 'residual-bar',
          x: barX.toFixed(2),
          y,
          width: Math.max(barW, Math.abs(row.val) > 1e-6 ? 2 : 0).toFixed(2),
          height: 16,
          rx: 3,
          fill,
        }),
      );

      const sign = row.val > 0.00005 ? '+' : '';
      const mm = (row.val * 1000).toFixed(1);
      const valText = isLocked ? '0.000 m (locked)' : `${sign}${row.val.toFixed(3)} m (${sign}${mm} mm)`;
      svg.appendChild(
        svgEl('text', { x: plotMid, y: y - 5, 'text-anchor': 'middle', 'font-size': 10, 'font-weight': 600, fill }, valText),
      );
    });

    svg.appendChild(
      svgEl('text', { x: plotMid, y: 280, 'text-anchor': 'middle', 'font-size': 10, fill: VISUAL_COLORS.muted }, 'adjusted − measured (metres)'),
    );

    plotEl.replaceChildren(svg);

    summaryEl.replaceChildren();
    addMetric(summaryEl, 'a:', `${res.values.a.toFixed(3)} m (${res.residuals.a >= 0 ? '+' : ''}${(res.residuals.a * 1000).toFixed(1)} mm)`, VISUAL_COLORS.l1);
    addMetric(summaryEl, 'b:', `${res.values.b.toFixed(3)} m (${res.residuals.b >= 0 ? '+' : ''}${(res.residuals.b * 1000).toFixed(1)} mm)`, VISUAL_COLORS.l1);
    addMetric(summaryEl, 'c:', `${res.values.c.toFixed(3)} m (${lockedC ? 'locked' : `${res.residuals.c >= 0 ? '+' : ''}${(res.residuals.c * 1000).toFixed(1)} mm`})`, lockedC ? VISUAL_COLORS.ref : VISUAL_COLORS.l2);
  }

  sliderA.addEventListener('input', render);
  sliderB.addEventListener('input', render);
  lockCheck.addEventListener('change', render);
  render();
}

// ---------------------------------------------------------------------------
// 9. learn-surveying.html (Ticket 36) — Static traverse vs network comparison
// ---------------------------------------------------------------------------

function mountTraverseVsNetwork(container) {
  const { plotEl, controlsEl, summaryEl } = setupFigureShell(container);
  controlsEl.remove();

  const width = 640;
  const height = 300;
  const svg = createSvgRoot(
    width,
    height,
    'Side-by-side plan comparing a single 4-leg Traverse loop with a cross-tied Network',
  );

  // Compact top legend (4 unique colors: teal, slate, cobalt, amber)
  const legend = svgEl('g', { 'aria-label': 'Legend', 'font-size': 11, fill: VISUAL_COLORS.muted });
  legend.appendChild(svgEl('polygon', { points: '78,15 72,25 84,25', fill: VISUAL_COLORS.l1 }));
  legend.appendChild(svgEl('text', { x: 90, y: 24, 'font-weight': 600, fill: '#18201c' }, 'Fixed Point A'));
  legend.appendChild(svgEl('line', { x1: 184, y1: 20, x2: 206, y2: 20, stroke: VISUAL_COLORS.ref, 'stroke-width': 2.25 }));
  legend.appendChild(svgEl('text', { x: 212, y: 24 }, 'Perimeter leg'));
  legend.appendChild(svgEl('line', { x1: 302, y1: 20, x2: 324, y2: 20, stroke: VISUAL_COLORS.l2, 'stroke-width': 2.75 }));
  legend.appendChild(svgEl('text', { x: 330, y: 24, 'font-weight': 600, fill: VISUAL_COLORS.l2 }, 'Cross-tie A–C'));
  legend.appendChild(svgEl('circle', { cx: 432, cy: 20, r: 5.5, fill: 'none', stroke: VISUAL_COLORS.huber, 'stroke-width': 2 }));
  legend.appendChild(svgEl('text', { x: 443, y: 24, 'font-weight': 600, fill: VISUAL_COLORS.huber }, '3-leg junction'));
  svg.appendChild(legend);

  const panels = [
    {
      x: 24,
      w: 282,
      title: 'Single Loop (adjustTraverse)',
      subtitle: 'max 2 legs per station',
      caption: 'A–B–C–D–A perimeter only',
      hasTie: false,
    },
    {
      x: 334,
      w: 282,
      title: 'Cross-tied Block (adjustNetwork)',
      subtitle: '3 legs meet at A and C',
      caption: 'Diagonal cross-tie creates two linked loops',
      hasTie: true,
    },
  ];

  for (const p of panels) {
    svg.appendChild(svgEl('rect', { x: p.x, y: 42, width: p.w, height: 238, rx: 6, fill: '#f8faf9', stroke: '#d8e0dc' }));
    svg.appendChild(svgEl('text', { x: p.x + p.w / 2, y: 63, 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 600, fill: '#18201c' }, p.title));
    svg.appendChild(svgEl('text', { x: p.x + p.w / 2, y: 79, 'text-anchor': 'middle', 'font-size': 10.5, fill: VISUAL_COLORS.muted }, p.subtitle));

    const bx = p.x + 71;
    const by = 104;
    const bw = 140;
    const bh = 122;
    const pts = {
      A: { x: bx, y: by + bh, deg: p.hasTie ? 3 : 2, lx: -16, ly: 18 },
      B: { x: bx + bw, y: by + bh, deg: 2, lx: 14, ly: 18 },
      C: { x: bx + bw, y: by, deg: p.hasTie ? 3 : 2, lx: 14, ly: -10 },
      D: { x: bx, y: by, deg: 2, lx: -16, ly: -10 },
    };

    // Perimeter legs
    const edges = [['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'A']];
    for (const [u, v] of edges) {
      svg.appendChild(svgEl('line', {
        x1: pts[u].x,
        y1: pts[u].y,
        x2: pts[v].x,
        y2: pts[v].y,
        stroke: VISUAL_COLORS.ref,
        'stroke-width': 2.25,
      }));
    }

    // Highlighted diagonal cross-tie A-C in network panel
    if (p.hasTie) {
      svg.appendChild(svgEl('line', {
        'data-role': 'cross-tie',
        x1: pts.A.x,
        y1: pts.A.y,
        x2: pts.C.x,
        y2: pts.C.y,
        stroke: VISUAL_COLORS.l2,
        'stroke-width': 3,
      }));
      svg.appendChild(svgEl('text', {
        x: (pts.A.x + pts.C.x) / 2 - 6,
        y: (pts.A.y + pts.C.y) / 2 - 8,
        'text-anchor': 'middle',
        'font-size': 10,
        'font-weight': 700,
        fill: VISUAL_COLORS.l2,
        transform: `rotate(-41 ${(pts.A.x + pts.C.x) / 2 - 6} ${(pts.A.y + pts.C.y) / 2 - 8})`,
      }, 'A–C tie'));
    }

    // Stations and degree badges
    for (const [id, st] of Object.entries(pts)) {
      if (st.deg === 3) {
        svg.appendChild(svgEl('circle', { cx: st.x, cy: st.y, r: 12, fill: 'none', stroke: VISUAL_COLORS.huber, 'stroke-width': 2.25 }));
      }
      if (id === 'A') {
        svg.appendChild(svgEl('polygon', {
          points: `${st.x},${st.y - 7} ${st.x - 7},${st.y + 6} ${st.x + 7},${st.y + 6}`,
          fill: VISUAL_COLORS.l1,
          stroke: '#ffffff',
          'stroke-width': 1.5,
        }));
      } else {
        svg.appendChild(svgEl('circle', {
          cx: st.x,
          cy: st.y,
          r: 5,
          fill: '#18201c',
          stroke: '#ffffff',
          'stroke-width': 1.5,
        }));
      }
      svg.appendChild(svgEl('text', {
        x: st.x + st.lx,
        y: st.y + st.ly,
        'text-anchor': 'middle',
        'font-size': 11,
        'font-weight': 600,
        fill: st.deg === 3 ? VISUAL_COLORS.huber : '#18201c',
      }, `${id} (${st.deg})`));
    }

    svg.appendChild(svgEl('text', { x: p.x + p.w / 2, y: 266, 'text-anchor': 'middle', 'font-size': 10.5, fill: VISUAL_COLORS.muted }, p.caption));
  }

  plotEl.replaceChildren(svg);
  addMetric(summaryEl, 'Traverse:', '4 legs, max 2 legs per station', VISUAL_COLORS.ref);
  addMetric(summaryEl, 'Network:', '5 legs, 3 legs at A & C', VISUAL_COLORS.l2);
  addMetric(summaryEl, 'Extra check:', 'A–C cross-tie braces the block', VISUAL_COLORS.huber);
}

// ---------------------------------------------------------------------------
// 10. learn-surveying.html (Ticket 36) — Interactive distanceScaling comparison
// ---------------------------------------------------------------------------

function mountDistanceScaling(container) {
  const { plotEl, controlsEl, summaryEl } = setupFigureShell(container);

  const toggleLabel = el('span', 'docs-figure-toggle-label', 'distanceScaling:');
  const btnAbs = el('button', 'docs-figure-btn is-active', 'absolute (default)');
  btnAbs.type = 'button';
  btnAbs.dataset.scaling = 'absolute';
  btnAbs.setAttribute('aria-pressed', 'true');

  const btnProp = el('button', 'docs-figure-btn', 'proportional');
  btnProp.type = 'button';
  btnProp.dataset.scaling = 'proportional';
  btnProp.setAttribute('aria-pressed', 'false');

  controlsEl.append(toggleLabel, btnAbs, btnProp);

  const openLegs = [
    { bearing: 90, distance: 20, bearingTolerance: 0.01, distanceTolerance: 0.02 },
    { bearing: 90, distance: 500, bearingTolerance: 0.01, distanceTolerance: 0.02 },
  ];

  let mode = 'absolute';

  function render() {
    btnAbs.classList.toggle('is-active', mode === 'absolute');
    btnAbs.setAttribute('aria-pressed', String(mode === 'absolute'));
    btnProp.classList.toggle('is-active', mode === 'proportional');
    btnProp.setAttribute('aria-pressed', String(mode === 'proportional'));

    const result = adjustTraverse(openLegs, {
      startPoint: { east: 0, north: 0 },
      endPoint: { east: 520.2, north: 0 },
      distanceScaling: mode,
    });
    const resShortMm = result.legs[0].distance.residual * 1000;
    const resLongMm = result.legs[1].distance.residual * 1000;

    const width = 640;
    const height = 300;
    const svg = createSvgRoot(
      width,
      height,
      `Comparison of ${mode} distanceScaling on a 20 m short leg and 500 m long leg`,
    );

    // Compact top legend (3 unique colors: amber, cobalt, teal)
    const legend = svgEl('g', { 'aria-label': 'Legend', 'font-size': 11, fill: VISUAL_COLORS.muted });
    legend.appendChild(svgEl('rect', { x: 108, y: 15, width: 14, height: 10, rx: 2, fill: VISUAL_COLORS.huber }));
    legend.appendChild(svgEl('text', { x: 128, y: 24, 'font-weight': 600, fill: '#18201c' }, 'Short leg (20 m)'));
    legend.appendChild(svgEl('rect', { x: 246, y: 15, width: 14, height: 10, rx: 2, fill: VISUAL_COLORS.l2 }));
    legend.appendChild(svgEl('text', { x: 266, y: 24, 'font-weight': 600, fill: '#18201c' }, 'Long leg (500 m)'));
    legend.appendChild(svgEl('polygon', { points: '390,15 384,25 396,25', fill: VISUAL_COLORS.l1 }));
    legend.appendChild(svgEl('text', { x: 402, y: 24, 'font-weight': 600, fill: '#18201c' }, 'Fixed end (520.20 m)'));
    svg.appendChild(legend);

    // Top panel: proportional schematic of 20 m + 500 m line
    svg.appendChild(svgEl('rect', { x: 24, y: 42, width: 592, height: 96, rx: 6, fill: '#f8faf9', stroke: '#d8e0dc' }));
    svg.appendChild(svgEl('text', { x: 40, y: 60, 'font-size': 11, 'font-weight': 600, fill: '#18201c' }, 'Proportional length schematic (total misclosure +0.20 m / +200 mm)'));

    const lineX0 = 56;
    const lineW = 500;
    const lineY = 92;
    const shortEndX = lineX0 + (20 / 520) * lineW;
    const rawEndX = lineX0 + lineW;
    const fixedEndX = rawEndX + 24;

    svg.appendChild(svgEl('line', { x1: lineX0, y1: lineY, x2: shortEndX, y2: lineY, stroke: VISUAL_COLORS.huber, 'stroke-width': 7, 'stroke-linecap': 'butt' }));
    svg.appendChild(svgEl('line', { x1: shortEndX, y1: lineY, x2: rawEndX, y2: lineY, stroke: VISUAL_COLORS.l2, 'stroke-width': 7, 'stroke-linecap': 'butt' }));
    svg.appendChild(svgEl('line', { x1: rawEndX, y1: lineY, x2: fixedEndX, y2: lineY, stroke: VISUAL_COLORS.ref, 'stroke-width': 2, 'stroke-dasharray': '4 3' }));

    svg.appendChild(svgEl('circle', { cx: lineX0, cy: lineY, r: 4.5, fill: '#18201c' }));
    svg.appendChild(svgEl('circle', { cx: shortEndX, cy: lineY, r: 3.5, fill: '#18201c' }));
    svg.appendChild(svgEl('polygon', { points: `${fixedEndX},${lineY - 8} ${fixedEndX - 7},${lineY + 6} ${fixedEndX + 7},${lineY + 6}`, fill: VISUAL_COLORS.l1, stroke: '#ffffff', 'stroke-width': 1.25 }));

    svg.appendChild(svgEl('text', { x: lineX0, y: lineY + 22, 'text-anchor': 'middle', 'font-size': 10, fill: VISUAL_COLORS.muted }, '0 m'));
    svg.appendChild(svgEl('text', { x: shortEndX + 10, y: lineY - 12, 'text-anchor': 'middle', 'font-size': 10, 'font-weight': 600, fill: VISUAL_COLORS.huber }, '20 m'));
    svg.appendChild(svgEl('text', { x: (shortEndX + rawEndX) / 2, y: lineY + 22, 'text-anchor': 'middle', 'font-size': 10, 'font-weight': 600, fill: VISUAL_COLORS.l2 }, '500 m leg'));
    svg.appendChild(svgEl('text', { x: fixedEndX - 6, y: lineY + 22, 'text-anchor': 'middle', 'font-size': 10, 'font-weight': 600, fill: VISUAL_COLORS.l1 }, '520.20 m'));
    svg.appendChild(svgEl('text', { x: fixedEndX - 12, y: lineY - 12, 'text-anchor': 'middle', 'font-size': 9.5, fill: VISUAL_COLORS.muted }, '+200 mm gap'));

    // Bottom panel: uniform 0 - 200 mm correction bar panel
    svg.appendChild(svgEl('rect', { x: 24, y: 152, width: 592, height: 130, rx: 6, fill: '#f8faf9', stroke: '#d8e0dc' }));
    svg.appendChild(svgEl('text', { x: 40, y: 173, 'font-size': 11.5, 'font-weight': 600, fill: '#18201c' }, `Distance Residual share — '${mode}' (0 – 200 mm uniform bar scale)`));

    const barLeft = 108;
    const barMaxW = 360;
    const maxMm = 200;

    for (const tick of [0, 50, 100, 150, 200]) {
      const tx = barLeft + (tick / maxMm) * barMaxW;
      svg.appendChild(svgEl('line', { x1: tx, y1: 186, x2: tx, y2: 254, stroke: '#dfe7e2', 'stroke-width': 1, 'stroke-dasharray': tick === 0 ? '' : '3 3' }));
      svg.appendChild(svgEl('text', { x: tx, y: 268, 'text-anchor': 'middle', 'font-size': 9.5, fill: VISUAL_COLORS.muted }, `${tick} mm`));
    }

    const bars = [
      { label: '20 m leg', mm: resShortMm, color: VISUAL_COLORS.huber, y: 194 },
      { label: '500 m leg', mm: resLongMm, color: VISUAL_COLORS.l2, y: 228 },
    ];

    for (const b of bars) {
      const bw = Math.max(b.mm > 0.05 ? 3 : 0, (Math.min(b.mm, maxMm) / maxMm) * barMaxW);
      svg.appendChild(svgEl('text', { x: barLeft - 10, y: b.y + 13, 'text-anchor': 'end', 'font-size': 11, 'font-weight': 600, fill: '#18201c' }, b.label));
      svg.appendChild(svgEl('rect', { x: barLeft, y: b.y, width: barMaxW, height: 18, rx: 3, fill: '#e9efeb' }));
      svg.appendChild(svgEl('rect', {
        'data-role': 'correction-bar',
        x: barLeft,
        y: b.y,
        width: bw.toFixed(2),
        height: 18,
        rx: 3,
        fill: b.color,
      }));
      svg.appendChild(svgEl('text', { x: barLeft + barMaxW + 12, y: b.y + 13, 'font-size': 10.5, 'font-weight': 600, fill: b.color }, `+${b.mm.toFixed(1)} mm (+${(b.mm / 1000).toFixed(4)} m)`));
    }

    plotEl.replaceChildren(svg);

    summaryEl.replaceChildren();
    addMetric(summaryEl, 'Mode:', mode);
    addMetric(summaryEl, '20 m leg:', `+${resShortMm.toFixed(1)} mm`, VISUAL_COLORS.huber);
    addMetric(summaryEl, '500 m leg:', `+${resLongMm.toFixed(1)} mm`, VISUAL_COLORS.l2);
    addMetric(summaryEl, 'Total gap:', '+200.0 mm', VISUAL_COLORS.l1);
  }

  btnAbs.addEventListener('click', () => {
    mode = 'absolute';
    render();
  });
  btnProp.addEventListener('click', () => {
    mode = 'proportional';
    render();
  });

  render();
}

// ---------------------------------------------------------------------------
// 11. math-solving-linear.html (Ticket 36) — Static 16-slot digit precision bar
// ---------------------------------------------------------------------------

function mountQrPrecisionDigits(container) {
  const { plotEl, controlsEl, summaryEl } = setupFigureShell(container);
  controlsEl.remove();

  const width = 640;
  const height = 270;
  const svg = createSvgRoot(
    width,
    height,
    '16-digit precision comparison between Householder QR and Normal Equations for a 10 to the 6 weight gap',
  );

  // Compact top legend (2 unique colors: amber, teal)
  const legend = svgEl('g', { 'aria-label': 'Legend', 'font-size': 11, fill: VISUAL_COLORS.muted });
  legend.appendChild(svgEl('rect', { x: 146, y: 15, width: 14, height: 10, rx: 2, fill: VISUAL_COLORS.huber }));
  legend.appendChild(svgEl('text', { x: 166, y: 24, 'font-weight': 600, fill: '#18201c' }, 'Digits used by weight gap'));
  legend.appendChild(svgEl('rect', { x: 340, y: 15, width: 14, height: 10, rx: 2, fill: VISUAL_COLORS.l1 }));
  legend.appendChild(svgEl('text', { x: 360, y: 24, 'font-weight': 600, fill: '#18201c' }, 'Spare precision digits'));
  svg.appendChild(legend);

  svg.appendChild(
    svgEl('text', { x: width / 2, y: 48, 'text-anchor': 'middle', 'font-size': 11.5, fill: VISUAL_COLORS.muted }, '64-bit computer numbers (~16 decimal digits total) with a 10⁶ weight gap'),
  );

  const slotStartX = 166;
  const slotW = 24;
  const slotGap = 4;
  const totalSlots = 16;

  const rows = [
    {
      name: 'Householder QR',
      sub: 'Keeps original 10⁶ ratio',
      used: 6,
      note: '6 used · 10 spare digits safe',
      y: 80,
    },
    {
      name: 'Normal Equations',
      sub: 'Squares ratio to (10⁶)² = 10¹²',
      used: 12,
      note: '12 used · only 4 spare digits left',
      y: 164,
    },
  ];

  for (const row of rows) {
    svg.appendChild(svgEl('text', { x: slotStartX - 14, y: row.y + 14, 'text-anchor': 'end', 'font-size': 12.5, 'font-weight': 700, fill: '#18201c' }, row.name));
    svg.appendChild(svgEl('text', { x: slotStartX - 14, y: row.y + 30, 'text-anchor': 'end', 'font-size': 10, fill: VISUAL_COLORS.muted }, row.sub));

    for (let i = 0; i < totalSlots; i += 1) {
      const isUsed = i < row.used;
      svg.appendChild(
        svgEl('rect', {
          'data-role': 'digit-slot',
          x: slotStartX + i * (slotW + slotGap),
          y: row.y,
          width: slotW,
          height: 30,
          rx: 4,
          fill: isUsed ? VISUAL_COLORS.huber : VISUAL_COLORS.l1,
          'fill-opacity': isUsed ? 0.92 : 0.88,
        }),
      );
      svg.appendChild(
        svgEl(
          'text',
          {
            x: slotStartX + i * (slotW + slotGap) + slotW / 2,
            y: row.y + 19,
            'text-anchor': 'middle',
            'font-size': 9.5,
            'font-weight': 600,
            fill: '#ffffff',
          },
          String(i + 1),
        ),
      );
    }

    const endX = slotStartX + totalSlots * (slotW + slotGap) - slotGap;
    svg.appendChild(
      svgEl('text', { x: endX, y: row.y + 46, 'text-anchor': 'end', 'font-size': 10.5, 'font-weight': 600, fill: '#18201c' }, row.note),
    );
  }

  svg.appendChild(
    svgEl('text', { x: slotStartX + (totalSlots * (slotW + slotGap)) / 2, y: 248, 'text-anchor': 'middle', 'font-size': 10.5, fill: VISUAL_COLORS.muted }, 'Decimal digits of precision (slots 1 – 16)'),
  );

  plotEl.replaceChildren(svg);
  addMetric(summaryEl, 'Householder QR:', '6 used, 10 spare digits', VISUAL_COLORS.l1);
  addMetric(summaryEl, 'Normal Equations:', '12 used, 4 spare digits', VISUAL_COLORS.huber);
}

// ---------------------------------------------------------------------------
// 12. math-iterations.html (Ticket 36) — Interactive LM damping leash
// ---------------------------------------------------------------------------

function mountLmDampingLeash(container) {
  const { plotEl, controlsEl, summaryEl } = setupFigureShell(container);

  const lambdas = [0.001, 0.005, 0.02, 0.1, 0.3, 1, 3, 10, 30, 100];

  const label = el('label', 'docs-figure-slider-label');
  const readout = el('strong', '', '0.100');
  label.append(el('span', '', 'Damping λ: '), readout);

  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = '0';
  slider.max = String(lambdas.length - 1);
  slider.step = '1';
  slider.value = '3'; // default λ = 0.1 (accepted downhill step)
  slider.setAttribute('aria-label', 'Levenberg-Marquardt damping lambda index');

  const resetBtn = el('button', 'docs-figure-btn', 'Reset (0.1)');
  resetBtn.type = 'button';

  controlsEl.append(label, slider, resetBtn);

  // Real curved Rosenbrock-style valley: r1 = 1 - x, r2 = sqrt(10) * (y - x^2)
  const s = Math.sqrt(10);
  const start = { x: -0.6, y: 0.7 };
  const evalCost = (x, y) => {
    const r1 = 1 - x;
    const r2 = s * (y - x * x);
    return r1 * r1 + r2 * r2;
  };
  const startCost = evalCost(start.x, start.y);

  function computeLmStep(lam) {
    const r1 = 1 - start.x;
    const r2 = s * (start.y - start.x * start.x);
    const j00 = -1;
    const j01 = 0;
    const j10 = -2 * s * start.x;
    const j11 = s;
    const d00 = j00 * j00 + j10 * j10;
    const d11 = j01 * j01 + j11 * j11;
    const a00 = d00 + lam * d00;
    const a01 = j00 * j01 + j10 * j11;
    const a11 = d11 + lam * d11;
    const b0 = -(j00 * r1 + j10 * r2);
    const b1 = -(j01 * r1 + j11 * r2);
    const det = a00 * a11 - a01 * a01;
    const dx = (a11 * b0 - a01 * b1) / det;
    const dy = (a00 * b1 - a01 * b0) / det;
    const nx = start.x + dx;
    const ny = start.y + dy;
    const nextCost = evalCost(nx, ny);
    return { x: nx, y: ny, cost: nextCost, stepLen: Math.hypot(dx, dy), accepted: nextCost < startCost };
  }

  function render() {
    const idx = Math.max(0, Math.min(lambdas.length - 1, Number(slider.value)));
    const lam = lambdas[idx];
    readout.textContent = lam < 1 ? lam.toFixed(3) : String(lam);

    const step = computeLmStep(lam);
    const stepColor = step.accepted ? VISUAL_COLORS.l1 : VISUAL_COLORS.outlier;

    const width = 640;
    const height = 312;
    const padX = 56;
    const padTop = 52;
    const padBottom = 38;
    const plotW = width - padX * 2;
    const plotH = height - padTop - padBottom;
    const xMin = -1.35;
    const xMax = 1.45;
    const yMin = -1.8;
    const yMax = 1.5;
    const mapX = (x) => padX + ((x - xMin) / (xMax - xMin)) * plotW;
    const mapY = (y) => padTop + ((yMax - y) / (yMax - yMin)) * plotH;

    const svg = createSvgRoot(
      width,
      height,
      `Curved valley contour plot showing Levenberg-Marquardt candidate step for lambda ${lam}`,
    );

    // Compact top legend (3 unique colors: slate, charcoal, active step color)
    const legend = svgEl('g', { 'aria-label': 'Legend', 'font-size': 11, fill: VISUAL_COLORS.muted });
    legend.appendChild(svgEl('line', { x1: 120, y1: 22, x2: 142, y2: 22, stroke: '#94a3b8', 'stroke-width': 1.75 }));
    legend.appendChild(svgEl('text', { x: 148, y: 26 }, 'Valley contours'));
    legend.appendChild(svgEl('circle', { cx: 260, cy: 22, r: 4.5, fill: '#18201c' }));
    legend.appendChild(svgEl('text', { x: 270, y: 26, 'font-weight': 600, fill: '#18201c' }, 'Start'));
    legend.appendChild(svgEl('line', { x1: 322, y1: 22, x2: 344, y2: 22, stroke: stepColor, 'stroke-width': 2.75 }));
    legend.appendChild(svgEl('text', { x: 350, y: 26, 'font-weight': 600, fill: stepColor }, 'Candidate step'));
    svg.appendChild(legend);

    // Plot background
    svg.appendChild(svgEl('rect', { x: padX, y: padTop, width: plotW, height: plotH, rx: 4, fill: '#f8faf9', stroke: '#d8e0dc' }));

    // Draw true level-set contours for cost(x,y) = c along the curved valley
    const levels = [0.6, 2.0, 5.0, 12.0];
    for (const c of levels) {
      const upper = [];
      const lower = [];
      const steps = 120;
      for (let i = 0; i <= steps; i += 1) {
        const x = xMin + ((xMax - xMin) * i) / steps;
        const rem = c - (1 - x) * (1 - x);
        if (rem >= 0) {
          const offset = Math.sqrt(rem / 10);
          const yu = x * x + offset;
          const yl = x * x - offset;
          if (yu >= yMin && yu <= yMax) upper.push([mapX(x), mapY(yu)]);
          if (yl >= yMin && yl <= yMax) lower.push([mapX(x), mapY(yl)]);
        }
      }
      if (upper.length > 1) {
        svg.appendChild(svgEl('path', {
          d: upper.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' '),
          fill: 'none',
          stroke: '#b9c9c2',
          'stroke-width': 1.25,
        }));
      }
      if (lower.length > 1) {
        svg.appendChild(svgEl('path', {
          d: lower.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' '),
          fill: 'none',
          stroke: '#b9c9c2',
          'stroke-width': 1.25,
        }));
      }
    }

    // Target minimum marker (1, 1)
    svg.appendChild(svgEl('circle', { cx: mapX(1), cy: mapY(1), r: 5, fill: 'none', stroke: VISUAL_COLORS.l2, 'stroke-width': 2 }));
    svg.appendChild(svgEl('text', { x: mapX(1) + 8, y: mapY(1) + 4, 'font-size': 10, 'font-weight': 600, fill: VISUAL_COLORS.l2 }, 'Target (1, 1)'));

    // Step vector & landing dot
    const sx = mapX(start.x);
    const sy = mapY(start.y);
    const ex = mapX(Math.max(xMin, Math.min(xMax, step.x)));
    const ey = mapY(Math.max(yMin, Math.min(yMax, step.y)));

    svg.appendChild(svgEl('line', {
      'data-role': 'candidate-vector',
      x1: sx,
      y1: sy,
      x2: ex,
      y2: ey,
      stroke: stepColor,
      'stroke-width': 2.75,
    }));
    appendArrowHead(svg, sx, sy, ex, ey, 9, stepColor, 'candidate-arrow');
    svg.appendChild(svgEl('circle', { cx: sx, cy: sy, r: 5, fill: '#18201c', stroke: '#ffffff', 'stroke-width': 1.5 }));
    svg.appendChild(svgEl('text', { x: sx - 10, y: sy - 8, 'text-anchor': 'end', 'font-size': 10, 'font-weight': 600, fill: '#18201c' }, `Start (${startCost.toFixed(2)})`));
    svg.appendChild(svgEl('circle', { 'data-role': 'landing-dot', cx: ex, cy: ey, r: 4.5, fill: stepColor, stroke: '#ffffff', 'stroke-width': 1.25 }));

    // Status badge in top-right of plot
    const badgeText = step.accepted ? 'Accepted ↓' : 'Overshoot ↑';
    const badgeFill = step.accepted ? '#e3f2ed' : '#fef2f2';
    const badgeBorder = step.accepted ? '#a7d7c5' : '#fecaca';
    svg.appendChild(svgEl('rect', { x: padX + plotW - 106, y: padTop + 10, width: 96, height: 24, rx: 12, fill: badgeFill, stroke: badgeBorder }));
    svg.appendChild(svgEl('text', {
      'data-role': 'step-badge',
      x: padX + plotW - 58,
      y: padTop + 26,
      'text-anchor': 'middle',
      'font-size': 11,
      'font-weight': 700,
      fill: stepColor,
    }, badgeText));

    // Axis labels
    svg.appendChild(svgEl('text', { x: width / 2, y: height - 10, 'text-anchor': 'middle', 'font-size': 11, fill: VISUAL_COLORS.muted }, 'Unknown x'));
    svg.appendChild(svgEl('text', { x: 18, y: padTop + plotH / 2, 'text-anchor': 'middle', 'font-size': 11, fill: VISUAL_COLORS.muted, transform: `rotate(-90 18 ${padTop + plotH / 2})` }, 'Unknown y'));

    plotEl.replaceChildren(svg);

    summaryEl.replaceChildren();
    addMetric(summaryEl, 'λ:', lam < 1 ? lam.toFixed(3) : String(lam));
    addMetric(summaryEl, 'Start cost:', startCost.toFixed(2));
    addMetric(summaryEl, 'Candidate cost:', step.cost.toFixed(2), stepColor);
    addMetric(summaryEl, 'Status:', badgeText, stepColor);
  }

  slider.addEventListener('input', render);
  resetBtn.addEventListener('click', () => {
    slider.value = '3';
    render();
  });

  render();
}

// ---------------------------------------------------------------------------
// 13. math-robust-diagnostics.html (Ticket 36) — Static IRLS penalty & weights
// ---------------------------------------------------------------------------

function mountIrlsWeights(container) {
  const { plotEl, controlsEl, summaryEl } = setupFigureShell(container);
  controlsEl.remove();

  const width = 640;
  const height = 316;
  const svg = createSvgRoot(
    width,
    height,
    'Two-panel chart comparing residual penalty and IRLS weight across u from 0 to 10 for L2, Huber, and L1',
  );

  // Compact shared top legend (exact 3 colors: L2 cobalt, Huber amber dashed, L1 teal solid)
  const legend = svgEl('g', { 'aria-label': 'Legend', 'font-size': 11, fill: VISUAL_COLORS.muted });
  legend.appendChild(svgEl('line', { x1: 146, y1: 20, x2: 170, y2: 20, stroke: VISUAL_COLORS.l2, 'stroke-width': 2.5, 'stroke-dasharray': '6 4' }));
  legend.appendChild(svgEl('text', { x: 176, y: 24, 'font-weight': 600, fill: '#18201c' }, 'L2'));
  legend.appendChild(svgEl('line', { x1: 224, y1: 20, x2: 248, y2: 20, stroke: VISUAL_COLORS.huber, 'stroke-width': 2.5, 'stroke-dasharray': '5 3' }));
  legend.appendChild(svgEl('text', { x: 254, y: 24, 'font-weight': 600, fill: '#18201c' }, 'Huber (k = 1.345)'));
  legend.appendChild(svgEl('line', { x1: 386, y1: 20, x2: 410, y2: 20, stroke: VISUAL_COLORS.l1, 'stroke-width': 2.5 }));
  legend.appendChild(svgEl('text', { x: 416, y: 24, 'font-weight': 600, fill: '#18201c' }, 'L1'));
  svg.appendChild(legend);

  const k = 1.345;
  const uMax = 10;

  const panels = [
    { x0: 50, x1: 298, y0: 58, y1: 252, title: 'Residual penalty ρ(u)', yMax: 100, yTicks: [0, 25, 50, 75, 100] },
    { x0: 368, x1: 616, y0: 58, y1: 252, title: 'IRLS weight w(u)', yMax: 1.0, yTicks: [0, 0.25, 0.5, 0.75, 1.0] },
  ];

  const mapX = (p, u) => p.x0 + (u / uMax) * (p.x1 - p.x0);
  const mapY = (p, v) => p.y1 - (Math.max(0, Math.min(p.yMax, v)) / p.yMax) * (p.y1 - p.y0);

  for (const p of panels) {
    svg.appendChild(svgEl('rect', { x: p.x0, y: p.y0, width: p.x1 - p.x0, height: p.y1 - p.y0, rx: 4, fill: '#f8faf9', stroke: '#d8e0dc' }));
    svg.appendChild(svgEl('text', { x: (p.x0 + p.x1) / 2, y: 45, 'text-anchor': 'middle', 'font-size': 12.5, 'font-weight': 600, fill: '#18201c' }, p.title));

    for (const yt of p.yTicks) {
      const gy = mapY(p, yt);
      svg.appendChild(svgEl('line', { x1: p.x0, y1: gy, x2: p.x1, y2: gy, stroke: '#e5ebe8', 'stroke-width': 1 }));
      svg.appendChild(svgEl('text', { x: p.x0 - 6, y: gy + 3, 'text-anchor': 'end', 'font-size': 9.5, fill: VISUAL_COLORS.muted }, p.yMax === 1 ? yt.toFixed(2) : String(yt)));
    }
    for (const xt of [0, 2, 4, 6, 8, 10]) {
      const gx = mapX(p, xt);
      svg.appendChild(svgEl('text', { x: gx, y: p.y1 + 16, 'text-anchor': 'middle', 'font-size': 9.5, fill: VISUAL_COLORS.muted }, String(xt)));
    }
    svg.appendChild(svgEl('text', { x: (p.x0 + p.x1) / 2, y: p.y1 + 34, 'text-anchor': 'middle', 'font-size': 10.5, fill: VISUAL_COLORS.muted }, 'u = |Residual / Tolerance|'));
  }

  function addCurve(panel, fn, stroke, dashArray) {
    const pts = [];
    const steps = 100;
    for (let i = 0; i <= steps; i += 1) {
      const u = (uMax * i) / steps;
      pts.push(`${i === 0 ? 'M' : 'L'}${mapX(panel, u).toFixed(2)},${mapY(panel, fn(u)).toFixed(2)}`);
    }
    const attrs = { d: pts.join(' '), fill: 'none', stroke, 'stroke-width': 2.5 };
    if (dashArray) attrs['stroke-dasharray'] = dashArray;
    svg.appendChild(svgEl('path', attrs));
  }

  // Left panel curves: Residual penalty
  const left = panels[0];
  addCurve(left, (u) => u * u, VISUAL_COLORS.l2, '6 4');
  addCurve(left, (u) => (u <= k ? u * u : 2 * k * u - k * k), VISUAL_COLORS.huber, '5 3');
  addCurve(left, (u) => u, VISUAL_COLORS.l1, '');

  // Right panel curves: IRLS weights (clipped cleanly at 1.0)
  const right = panels[1];
  addCurve(right, () => 1.0, VISUAL_COLORS.l2, '6 4');
  addCurve(right, (u) => (u <= k ? 1.0 : k / u), VISUAL_COLORS.huber, '5 3');
  addCurve(right, (u) => (u <= 1.0 ? 1.0 : 1.0 / u), VISUAL_COLORS.l1, '');

  // Callout at u = 10 on right panel
  const callX = mapX(right, 10);
  svg.appendChild(svgEl('circle', { cx: callX, cy: mapY(right, 1.0), r: 4, fill: VISUAL_COLORS.l2 }));
  svg.appendChild(svgEl('text', { x: callX - 8, y: mapY(right, 1.0) + 15, 'text-anchor': 'end', 'font-size': 10, 'font-weight': 700, fill: VISUAL_COLORS.l2 }, 'u = 10: L2 = 1.0'));

  svg.appendChild(svgEl('circle', { cx: callX, cy: mapY(right, k / 10), r: 4, fill: VISUAL_COLORS.huber }));
  svg.appendChild(svgEl('text', { x: callX - 8, y: mapY(right, k / 10) - 8, 'text-anchor': 'end', 'font-size': 10, 'font-weight': 700, fill: VISUAL_COLORS.huber }, 'Huber = 0.13'));

  svg.appendChild(svgEl('circle', { cx: callX, cy: mapY(right, 0.1), r: 4, fill: VISUAL_COLORS.l1 }));
  svg.appendChild(svgEl('text', { x: callX - 8, y: mapY(right, 0.1) + 14, 'text-anchor': 'end', 'font-size': 10, 'font-weight': 700, fill: VISUAL_COLORS.l1 }, 'L1 = 0.10'));

  plotEl.replaceChildren(svg);
  addMetric(summaryEl, 'At u = 10:');
  addMetric(summaryEl, 'L2:', '1.0', VISUAL_COLORS.l2);
  addMetric(summaryEl, 'Huber:', '0.13', VISUAL_COLORS.huber);
  addMetric(summaryEl, 'L1:', '0.10', VISUAL_COLORS.l1);
}

// ---------------------------------------------------------------------------
// Public entry point & auto-mount
// ---------------------------------------------------------------------------

const VISUAL_MOUNTERS = {
  'loss-slider': mountLossSlider,
  'degree-slider': mountDegreeSlider,
  'traverse-closure': mountTraverseClosure,
  'rigid-fenceline': mountRigidFenceline,
  'bell-curve-weights': mountBellCurveWeights,
  'zigzag-vs-matrix': mountZigzagVsMatrix,
  'taylor-zoom': mountTaylorZoom,
  'triangle-tolerance': mountTriangleTolerance,
  'traverse-vs-network': mountTraverseVsNetwork,
  'distance-scaling': mountDistanceScaling,
  'qr-precision-digits': mountQrPrecisionDigits,
  'lm-damping-leash': mountLmDampingLeash,
  'irls-weights': mountIrlsWeights,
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
