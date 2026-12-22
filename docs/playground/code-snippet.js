/**
 * Zero-dependency shared collapsible "Show code" widget and live ES module
 * snippet generators for the showcase site playground calculators.
 *
 * Uses safe DOM creation only (`document.createElement` + `textContent`).
 * Never uses `innerHTML`, `eval`, or Node APIs.
 */

const HUBER_DEFAULT_K = 1.345;
const SNIPPET_INSTALL_HEADER = '// Run: npm install least-squares-plus  (save as adjust.mjs)';

/** Format a loss mode selector value as valid JS literal syntax. */
export function formatLossJs(loss) {
  if (loss && typeof loss === 'object' && loss.type === 'huber') {
    const k = Number.isFinite(loss.k) ? loss.k : HUBER_DEFAULT_K;
    return `{ type: 'huber', k: ${k} }`;
  }
  if (loss === 'huber') {
    return `{ type: 'huber', k: ${HUBER_DEFAULT_K} }`;
  }
  if (loss === 'l1') {
    return "'l1'";
  }
  return "'l2'";
}

/** Format a finite number cleanly for generated JS code. */
function fmtNum(value) {
  if (!Number.isFinite(value)) return '0';
  return String(Number(value));
}

/** Escape a JS string literal using single quotes. */
function quoteStr(value) {
  const escaped = String(value).replaceAll('\\', '\\\\').replaceAll("'", "\\'");
  return `'${escaped}'`;
}

/**
 * Create a collapsible "Show code" widget that renders a dark `<pre><code>`
 * panel with a **Copy code** button.
 *
 * Collapsed by default (`hidden`). Calls `getSnippet()` when opened and
 * whenever `refresh()` is invoked while open.
 *
 * @param {() => string} getSnippet - Callback returning current JS snippet string
 * @returns {{ element: HTMLElement, refresh: () => void }}
 */
export function createShowCodeWidget(getSnippet) {
  const root = document.createElement('div');
  root.className = 'show-code-widget';

  const bar = document.createElement('div');
  bar.className = 'show-code-bar';

  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = 'show-code-toggle';
  toggleBtn.setAttribute('aria-expanded', 'false');
  toggleBtn.textContent = 'Show code';
  bar.appendChild(toggleBtn);

  const panel = document.createElement('div');
  panel.className = 'show-code-panel';
  panel.hidden = true;

  const panelHeader = document.createElement('div');
  panelHeader.className = 'show-code-header';

  const langLabel = document.createElement('span');
  langLabel.className = 'show-code-lang';
  langLabel.textContent = 'JavaScript (ES module)';

  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'copy-btn show-code-copy';
  copyBtn.textContent = 'Copy code';

  panelHeader.append(langLabel, copyBtn);

  const pre = document.createElement('pre');
  pre.className = 'code-block show-code-pre';
  const code = document.createElement('code');
  pre.appendChild(code);

  panel.append(panelHeader, pre);
  root.append(bar, panel);

  function updateSnippet() {
    const next = typeof getSnippet === 'function' ? getSnippet() : '';
    code.textContent = next ?? '';
  }

  toggleBtn.addEventListener('click', () => {
    const willOpen = panel.hidden;
    panel.hidden = !willOpen;
    toggleBtn.setAttribute('aria-expanded', String(willOpen));
    toggleBtn.textContent = willOpen ? 'Hide code' : 'Show code';
    if (willOpen) {
      updateSnippet();
    }
  });

  copyBtn.addEventListener('click', async () => {
    const text = code.textContent ?? '';
    if (!text) return;
    const original = copyBtn.textContent;
    try {
      await navigator.clipboard.writeText(text);
      copyBtn.textContent = 'Copied';
      copyBtn.classList.add('is-copied');
    } catch {
      copyBtn.textContent = 'Copy failed';
    }
    window.setTimeout(() => {
      copyBtn.textContent = original;
      copyBtn.classList.remove('is-copied');
    }, 1500);
  });

  return {
    element: root,
    refresh() {
      if (!panel.hidden) {
        updateSnippet();
      }
    },
  };
}

// ---------------------------------------------------------------------------
// Pure JS snippet generators (copy-paste ready ES modules)
// ---------------------------------------------------------------------------

/** Build an ES module snippet for the Right Triangle calculator. */
export function buildTriangleSnippet(inputs, options = {}) {
  const lossJs = formatLossJs(options.loss);
  return [
    SNIPPET_INSTALL_HEADER,
    "import { adjustRightTriangle } from 'least-squares-plus';",
    '',
    'const result = adjustRightTriangle(',
    '  {',
    `    a: { value: ${fmtNum(inputs.a.value)}, tolerance: ${fmtNum(inputs.a.tolerance)} },`,
    `    b: { value: ${fmtNum(inputs.b.value)}, tolerance: ${fmtNum(inputs.b.tolerance)} },`,
    `    c: { value: ${fmtNum(inputs.c.value)}, tolerance: ${fmtNum(inputs.c.tolerance)} },`,
    '  },',
    `  { loss: ${lossJs} },`,
    ');',
    '',
    'console.log(result.values, result.residuals);',
  ].join('\n');
}

/** Build an ES module snippet for the Fenceline / Polygon Fit calculator. */
export function buildPolygonSnippet(rows, options = {}) {
  const lossJs = formatLossJs(options.loss);
  const measuredLines = rows.map(
    (r) =>
      `  { east: ${fmtNum(r.measuredEast)}, north: ${fmtNum(r.measuredNorth)}, tolerance: ${fmtNum(r.tolerance ?? 1)} },`,
  );
  const targetLines = rows.map(
    (r) => `  { east: ${fmtNum(r.targetEast)}, north: ${fmtNum(r.targetNorth)} },`,
  );
  return [
    SNIPPET_INSTALL_HEADER,
    "import { fitPolygon } from 'least-squares-plus';",
    '',
    'const measured = [',
    ...measuredLines,
    '];',
    '',
    'const target = [',
    ...targetLines,
    '];',
    '',
    `const result = fitPolygon({ measured, target }, { loss: ${lossJs} });`,
    'console.log(result.shiftEast, result.shiftNorth, result.rotationDeg);',
  ].join('\n');
}

/** Build an ES module snippet for the Line & Curve Fit calculator. */
export function buildCurveSnippet(rows, options = {}) {
  const model = options.model ?? 'linear-l2';
  const degree = Number.isInteger(options.degree) ? options.degree : 2;
  const xArr = rows.map((r) => fmtNum(r.x)).join(', ');
  const yArr = rows.map((r) => fmtNum(r.y)).join(', ');
  const tolArr = rows.map((r) => fmtNum(r.tolerance ?? 1)).join(', ');

  if (model === 'linear-l1') {
    return [
      SNIPPET_INSTALL_HEADER,
      "import { fitLinearL1 } from 'least-squares-plus';",
      '',
      'const result = fitLinearL1(',
      `  { x: [${xArr}], y: [${yArr}] },`,
      `  { tolerances: [${tolArr}] },`,
      ');',
      '',
      'console.log({ slope: result.slope, intercept: result.intercept, rSquared: result.rSquared });',
    ].join('\n');
  }

  if (model === 'linear-huber') {
    return [
      SNIPPET_INSTALL_HEADER,
      "import { fitLinear } from 'least-squares-plus';",
      '',
      'const result = fitLinear(',
      `  { x: [${xArr}], y: [${yArr}] },`,
      `  { tolerances: [${tolArr}], loss: ${formatLossJs('huber')} },`,
      ');',
      '',
      'console.log({ slope: result.slope, intercept: result.intercept, rSquared: result.rSquared });',
    ].join('\n');
  }

  if (model === 'polynomial') {
    const lossJs = formatLossJs(options.loss);
    return [
      SNIPPET_INSTALL_HEADER,
      "import { fitPolynomial } from 'least-squares-plus';",
      '',
      'const result = fitPolynomial(',
      `  { x: [${xArr}], y: [${yArr}] },`,
      `  { degree: ${degree}, tolerances: [${tolArr}], loss: ${lossJs} },`,
      ');',
      '',
      '// coefficients are in ascending power order: [c0, c1, c2, ...]',
      'console.log(result.coefficients, result.rSquared);',
    ].join('\n');
  }

  return [
    SNIPPET_INSTALL_HEADER,
    "import { fitLinear } from 'least-squares-plus';",
    '',
    'const result = fitLinear(',
    `  { x: [${xArr}], y: [${yArr}] },`,
    `  { tolerances: [${tolArr}], loss: 'l2' },`,
    ');',
    '',
    'console.log({ slope: result.slope, intercept: result.intercept, rSquared: result.rSquared });',
  ].join('\n');
}

/** Build an ES module snippet for the Formula Examples (`adjust()`) calculator. */
export function buildFormulaSnippet(presetId, values, tolerances, options = {}) {
  const lossJs = formatLossJs(options.loss);
  const entryLines = values.map(
    (val, i) => `    { value: ${fmtNum(val)}, tolerance: ${fmtNum(tolerances[i] ?? 0)} },`,
  );

  let formulaExpr = '([a, b]) => Math.sqrt(a * a + b * b)';
  if (presetId === 'rectangle') {
    formulaExpr = '([w, h]) => [2 * (w + h), w * h]';
  } else if (presetId === 'elevation-loop') {
    formulaExpr = '([dh1, dh2, dh3]) => dh1 + dh2 + dh3';
  }

  return [
    SNIPPET_INSTALL_HEADER,
    "import { adjust } from 'least-squares-plus';",
    '',
    'const result = adjust(',
    '  [',
    ...entryLines,
    '  ],',
    `  ${formulaExpr},`,
    `  { loss: ${lossJs} },`,
    ');',
    '',
    'console.log(result.adjusted, result.residuals);',
  ].join('\n');
}

/**
 * Format a bearing value for generated Traverse/Network JS snippets.
 * Uses `dms(...)` when `dmsMode` is true and a formatter is provided.
 */
function formatSnippetBearing(bearingDeg, dmsMode, formatDms) {
  if (dmsMode && typeof formatDms === 'function') {
    return `dms(${formatDms(bearingDeg)})`;
  }
  return fmtNum(Number(bearingDeg.toFixed(5)));
}

/** Build an ES module snippet for the Traverse calculator. */
export function buildTraverseSnippet(legs, options = {}) {
  const dmsMode = Boolean(options.dmsMode);
  const imports = dmsMode ? 'adjustTraverse, dms' : 'adjustTraverse';
  const start = options.startPoint ?? { east: 0, north: 0 };
  const legLines = legs.map((leg) => {
    const brg = formatSnippetBearing(leg.bearing, dmsMode, options.formatDms);
    return (
      `  { bearing: ${brg}, distance: ${fmtNum(leg.distance)}, ` +
      `bearingTolerance: ${fmtNum(leg.bearingTolerance)}, distanceTolerance: ${fmtNum(leg.distanceTolerance)} },`
    );
  });

  const optLines = [
    `  startPoint: { east: ${fmtNum(start.east)}, north: ${fmtNum(start.north)} },`,
  ];
  if (options.endPoint) {
    optLines.push(
      `  endPoint: { east: ${fmtNum(options.endPoint.east)}, north: ${fmtNum(options.endPoint.north)} },`,
    );
  }
  optLines.push(`  loss: ${formatLossJs(options.loss)},`);
  optLines.push(`  lockBearings: ${Boolean(options.lockBearings)},`);
  const scaling = options.distanceScaling === 'proportional' ? 'proportional' : 'absolute';
  optLines.push(`  distanceScaling: '${scaling}',`);

  return [
    SNIPPET_INSTALL_HEADER,
    `import { ${imports} } from 'least-squares-plus';`,
    '',
    'const legs = [',
    ...legLines,
    '];',
    '',
    'const result = adjustTraverse(legs, {',
    ...optLines,
    '});',
    '',
    'console.log(result.misclosureAfter, result.legs);',
  ].join('\n');
}

/** Build an ES module snippet for the Multi-Loop Network calculator. */
export function buildNetworkSnippet(fixedPoints, legs, options = {}) {
  const dmsMode = Boolean(options.dmsMode);
  const imports = dmsMode ? 'adjustNetwork, dms' : 'adjustNetwork';
  const fixedLines = Object.entries(fixedPoints).map(
    ([name, pt]) => `  ${quoteStr(name)}: { east: ${fmtNum(pt.east)}, north: ${fmtNum(pt.north)} },`,
  );
  const legLines = legs.map((leg) => {
    const parts = [`from: ${quoteStr(leg.from)}`, `to: ${quoteStr(leg.to)}`];
    if (leg.bearing !== undefined) {
      parts.push(`bearing: ${formatSnippetBearing(leg.bearing, dmsMode, options.formatDms)}`);
    }
    if (leg.distance !== undefined) {
      parts.push(`distance: ${fmtNum(leg.distance)}`);
    }
    parts.push(`bearingTolerance: ${fmtNum(leg.bearingTolerance)}`);
    parts.push(`distanceTolerance: ${fmtNum(leg.distanceTolerance)}`);
    return `  { ${parts.join(', ')} },`;
  });

  const scaling = options.distanceScaling === 'proportional' ? 'proportional' : 'absolute';
  return [
    SNIPPET_INSTALL_HEADER,
    `import { ${imports} } from 'least-squares-plus';`,
    '',
    'const fixedPoints = {',
    ...fixedLines,
    '};',
    '',
    'const legs = [',
    ...legLines,
    '];',
    '',
    'const result = adjustNetwork(',
    '  { fixedPoints, legs },',
    '  {',
    `    loss: ${formatLossJs(options.loss)},`,
    `    lockBearings: ${Boolean(options.lockBearings)},`,
    `    distanceScaling: '${scaling}',`,
    '  },',
    ');',
    '',
    'console.log(result.points, result.legs);',
  ].join('\n');
}
