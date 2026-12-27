/**
 * Lightweight, zero-dependency interactive & static SVG visuals for Learn pages.
 *
 * Pure ES2022 browser module:
 * - Zero dynamic code execution, raw HTML string injection, or Node imports.
 * - Uses `createElement` + `textContent` + strict `DOMParser(..., 'image/svg+xml')`.
 * - Reuses `svg-plots.js` and the `'least-squares-plus'` library alias.
 */

import {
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
