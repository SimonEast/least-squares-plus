/**
 * Lightweight, dependency-free SVG plot builders for surveying and curve-fitting demos.
 *
 * Pure ES2022 browser module returning accessible `<svg viewBox="...">` markup strings.
 * All dynamic text and attributes are strictly XML-escaped, and all coordinates are
 * guarded against NaN/Infinity and zero-span bounding boxes.
 */

// Shared visual palette aligned with docs/styles.css design tokens.
const COLORS = {
  surface: '#ffffff',
  border: '#d8dfda',
  grid: '#e6ebe7',
  axis: '#8fa096',
  text: '#18201c',
  muted: '#526159',
  accent: '#0f6b53',
  accentSoft: '#e3f2ed',
  danger: '#b42318',
  ellipse: '#7c3aed',
  ellipseSoft: '#f5f3ff',
  ellipseBorder: '#ddd6fe',
};

const FONT_FAMILY =
  "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
const MONO_FONT_FAMILY = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

// ---------------------------------------------------------------------------
// Internal SVG & math helpers
// ---------------------------------------------------------------------------

/** Escape all 5 XML special characters before inserting any string into SVG markup. */
function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Build the escaped inline style string shared by wrapSvg() and renderEmptySvg(). */
function rootSvgStyle({ frameless = false } = {}) {
  const frame = frameless
    ? 'background:transparent;border:none;border-radius:0'
    : `background:${COLORS.surface};border:1px solid ${COLORS.border};border-radius:10px`;
  return escapeXml(`width:100%;height:auto;display:block;font-family:${FONT_FAMILY};${frame}`);
}

/** Format a finite SVG coordinate number cleanly with bounded precision. */
function fmt(num, decimals = 2) {
  if (!Number.isFinite(num)) {
    return '0';
  }
  const rounded = Number(num.toFixed(decimals));
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

/** Format a numeric tick label compactly without trailing zeros. */
function formatTick(num) {
  if (!Number.isFinite(num)) {
    return '0';
  }
  const abs = Math.abs(num);
  if (abs === 0) {
    return '0';
  }
  if (abs >= 1000 || abs < 0.01) {
    return num.toPrecision(3);
  }
  return Number(num.toFixed(2)).toString();
}

/** Build a valid empty-state SVG with zero NaN/Infinity when inputs are missing or degenerate. */
function renderEmptySvg(width, height, title, message, { frameless = false } = {}) {
  const safeW = Number.isFinite(width) && width > 0 ? width : 480;
  const safeH = Number.isFinite(height) && height > 0 ? height : 280;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${fmt(safeW)} ${fmt(safeH)}" role="img" aria-label="${escapeXml(title)}" style="${rootSvgStyle({ frameless })}">`,
    `<title>${escapeXml(title)}</title>`,
    `<text x="${fmt(safeW / 2)}" y="${fmt(safeH / 2)}" text-anchor="middle" dominant-baseline="middle" fill="${COLORS.muted}" font-size="14">${escapeXml(message)}</text>`,
    '</svg>',
  ].join('');
}

/** Wrap body elements in a standard responsive, accessible SVG root element. */
function wrapSvg(width, height, title, bodyParts, { frameless = false } = {}) {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${fmt(width)} ${fmt(height)}" role="img" aria-label="${escapeXml(title)}" style="${rootSvgStyle({ frameless })}">`,
    `<title>${escapeXml(title)}</title>`,
    ...bodyParts,
    '</svg>',
  ].join('');
}

/** Return evenly spaced numeric bounds, expanding safely when min === max. */
function safeBounds(values) {
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < values.length; i += 1) {
    const v = values[i];
    if (Number.isFinite(v)) {
      if (v < min) min = v;
      if (v > max) max = v;
    }
  }
  if (!Number.isFinite(min) || !Number.isFinite(max)) {
    return null;
  }
  if (min === max) {
    // Expand zero-span bounds symmetrically so division by span never yields NaN/Infinity.
    return { min: min - 1, max: max + 1, span: 2 };
  }
  return { min, max, span: max - min };
}

/** Build a clean SVG triangle marker centered at (cx, cy) for Fixed Points. */
function renderFixedMarker(cx, cy, size, stationId) {
  const half = size;
  const topY = cy - size;
  const bottomY = cy + size * 0.8;
  const points = `${fmt(cx)},${fmt(topY)} ${fmt(cx - half)},${fmt(bottomY)} ${fmt(cx + half)},${fmt(bottomY)}`;
  return `<polygon data-station-id="${escapeXml(stationId)}" data-role="fixed-point" data-x="${fmt(cx)}" data-y="${fmt(cy)}" points="${points}" fill="${COLORS.accent}" stroke="${COLORS.surface}" stroke-width="1.5" />`;
}

/** Build a clean SVG circle marker centered at (cx, cy) for free Stations. */
function renderStationMarker(cx, cy, radius, stationId, color = COLORS.text) {
  return `<circle data-station-id="${escapeXml(stationId)}" data-role="station" data-x="${fmt(cx)}" data-y="${fmt(cy)}" cx="${fmt(cx)}" cy="${fmt(cy)}" r="${fmt(radius)}" fill="${color}" stroke="${COLORS.surface}" stroke-width="1.5" />`;
}

/** Build a pure triangle arrowhead pointing from (x1, y1) toward (x2, y2) placed at (tipX, tipY). */
function renderArrowHead(x1, y1, x2, y2, tipX, tipY, size, color, role) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (!Number.isFinite(len) || len < 1e-6) {
    return '';
  }
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;
  const baseX = tipX - ux * size;
  const baseY = tipY - uy * size;
  const halfW = size * 0.55;
  const points = [
    `${fmt(tipX)},${fmt(tipY)}`,
    `${fmt(baseX + px * halfW)},${fmt(baseY + py * halfW)}`,
    `${fmt(baseX - px * halfW)},${fmt(baseY - py * halfW)}`,
  ].join(' ');
  const roleAttr = role ? ` data-role="${escapeXml(role)}"` : '';
  return `<polygon${roleAttr} points="${points}" fill="${escapeXml(color)}" />`;
}

/**
 * Linearly interpolate `y` on a curve polyline sorted by `x`.
 * Returns `null` if `x` is outside the curve's domain.
 */
function interpolateCurveY(curve, x) {
  if (!Array.isArray(curve) || curve.length < 2) {
    return null;
  }
  const sorted = curve
    .filter((pt) => Number.isFinite(pt?.x) && Number.isFinite(pt?.y))
    .sort((a, b) => a.x - b.x);
  if (sorted.length < 2) {
    return null;
  }
  if (x < sorted[0].x || x > sorted[sorted.length - 1].x) {
    return null;
  }

  for (let i = 0; i < sorted.length - 1; i += 1) {
    const p0 = sorted[i];
    const p1 = sorted[i + 1];
    if (x >= p0.x && x <= p1.x) {
      const dx = p1.x - p0.x;
      if (dx === 0) {
        return (p0.y + p1.y) / 2;
      }
      const t = (x - p0.x) / dx;
      return p0.y + t * (p1.y - p0.y);
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Render an equal-aspect, North-up 2D plan view SVG for traverses, networks, or polygons.
 *
 * Easting increases to the right (+X) and Northing increases upward (-SVG Y).
 *
 * Options:
 * - `width` (number): SVG viewBox width (default: `640`)
 * - `height` (number): SVG viewBox height (default: `420`)
 * - `padding` (number): Outer whitespace around plot area (default: `48`)
 * - `title` (string): Accessible SVG title (default: `'Plan view'`)
 * - `showGrid` (boolean): Draw light background grid (default: `true`)
 * - `showLabels` (boolean): Draw escaped station labels (default: `true`)
 * - `showLegend` (boolean): Draw bottom legend bar (default: `true`)
 * - `emptyMessage` (string): Text shown when no valid finite coordinates exist
 *
 * @param {Object} data - `{ stations, observedStations?, observedLegs?, adjustedLegs?, misclosure?, polygon? }`
 * @param {Object} [options={}] - Rendering options
 * @returns {string} Self-contained SVG markup string
 */
export function renderPlanPlot(data, options = {}) {
  const opts = {
    width: 640,
    height: 420,
    padding: 48,
    title: 'Plan view',
    showGrid: true,
    showLabels: true,
    showLegend: true,
    showArrows: false,
    legendItems: null,
    scaleBadge: null,
    ellipseMagnify: 1,
    emptyMessage: 'No valid station coordinates to plot.',
    ...options,
  };

  // Step 1: Filter valid finite coordinates from stations, observedStations, misclosure, shiftVectors, errorEllipses, and polygon.
  const stations = (Array.isArray(data?.stations) ? data.stations : []).filter(
    (s) => s && Number.isFinite(s.east) && Number.isFinite(s.north),
  );
  const observedStations = (Array.isArray(data?.observedStations) ? data.observedStations : []).filter(
    (s) => s && Number.isFinite(s.east) && Number.isFinite(s.north),
  );
  const polyObserved = (Array.isArray(data?.polygon?.observed) ? data.polygon.observed : []).filter(
    (p) => p && Number.isFinite(p.east) && Number.isFinite(p.north),
  );
  const polyAdjusted = (Array.isArray(data?.polygon?.adjusted) ? data.polygon.adjusted : []).filter(
    (p) => p && Number.isFinite(p.east) && Number.isFinite(p.north),
  );
  const shiftVectors = (Array.isArray(data?.shiftVectors) ? data.shiftVectors : []).filter(
    (v) =>
      v?.from &&
      v?.to &&
      Number.isFinite(v.from.east) &&
      Number.isFinite(v.from.north) &&
      Number.isFinite(v.to.east) &&
      Number.isFinite(v.to.north),
  );
  const ellipseMagnify =
    Number.isFinite(opts.ellipseMagnify) && opts.ellipseMagnify > 0 ? opts.ellipseMagnify : 1;
  const errorEllipses = (Array.isArray(data?.errorEllipses) ? data.errorEllipses : []).filter(
    (e) =>
      e &&
      Number.isFinite(e.east) &&
      Number.isFinite(e.north) &&
      Number.isFinite(e.semiMajor) &&
      e.semiMajor > 0 &&
      Number.isFinite(e.semiMinor) &&
      e.semiMinor >= 0 &&
      Number.isFinite(e.orientationDeg),
  );

  const allEasts = [
    ...stations.map((s) => s.east),
    ...observedStations.map((s) => s.east),
    ...polyObserved.map((p) => p.east),
    ...polyAdjusted.map((p) => p.east),
    ...shiftVectors.flatMap((v) => [v.from.east, v.to.east]),
  ];
  const allNorths = [
    ...stations.map((s) => s.north),
    ...observedStations.map((s) => s.north),
    ...polyObserved.map((p) => p.north),
    ...polyAdjusted.map((p) => p.north),
    ...shiftVectors.flatMap((v) => [v.from.north, v.to.north]),
  ];

  const misclosure = data?.misclosure;
  const hasMisclosure =
    misclosure?.from &&
    misclosure?.to &&
    Number.isFinite(misclosure.from.east) &&
    Number.isFinite(misclosure.from.north) &&
    Number.isFinite(misclosure.to.east) &&
    Number.isFinite(misclosure.to.north);
  if (hasMisclosure) {
    allEasts.push(misclosure.from.east, misclosure.to.east);
    allNorths.push(misclosure.from.north, misclosure.to.north);
  }

  const eastBounds = safeBounds(allEasts);
  const northBounds = safeBounds(allNorths);
  if (!eastBounds || !northBounds) {
    return renderEmptySvg(opts.width, opts.height, opts.title, opts.emptyMessage);
  }

  // Step 2: Compute equal-aspect North-up projection.
  const legendSpace = opts.showLegend ? 28 : 0;
  const plotLeft = opts.padding;
  const plotTop = opts.padding;
  const plotWidth = Math.max(10, opts.width - opts.padding * 2);
  const plotHeight = Math.max(10, opts.height - opts.padding * 2 - legendSpace);

  const scale = Math.min(plotWidth / eastBounds.span, plotHeight / northBounds.span);
  const usedWidth = eastBounds.span * scale;
  const usedHeight = northBounds.span * scale;
  const offsetX = plotLeft + (plotWidth - usedWidth) / 2;
  const offsetY = plotTop + (plotHeight - usedHeight) / 2;

  const projectX = (east) => offsetX + (east - eastBounds.min) * scale;
  // Surveying North grows upward, while SVG Y grows downward.
  const projectY = (north) => offsetY + usedHeight - (north - northBounds.min) * scale;

  const parts = [];

  // Step 3: Draw subtle background grid and North indicator arrow.
  if (opts.showGrid) {
    const gridSteps = 4;
    for (let i = 0; i <= gridSteps; i += 1) {
      const gx = plotLeft + (plotWidth * i) / gridSteps;
      const gy = plotTop + (plotHeight * i) / gridSteps;
      parts.push(
        `<line x1="${fmt(gx)}" y1="${fmt(plotTop)}" x2="${fmt(gx)}" y2="${fmt(plotTop + plotHeight)}" stroke="${COLORS.grid}" stroke-width="1" />`,
      );
      parts.push(
        `<line x1="${fmt(plotLeft)}" y1="${fmt(gy)}" x2="${fmt(plotLeft + plotWidth)}" y2="${fmt(gy)}" stroke="${COLORS.grid}" stroke-width="1" />`,
      );
    }
  }

  // North arrow in top-right margin
  const northX = opts.width - 24;
  const northY = 26;
  parts.push(
    `<g aria-label="North arrow"><line x1="${fmt(northX)}" y1="${fmt(northY + 14)}" x2="${fmt(northX)}" y2="${fmt(northY - 2)}" stroke="${COLORS.muted}" stroke-width="1.5" /><polygon points="${fmt(northX)},${fmt(northY - 7)} ${fmt(northX - 4)},${fmt(northY)} ${fmt(northX + 4)},${fmt(northY)}" fill="${COLORS.muted}" /><text x="${fmt(northX)}" y="${fmt(northY + 26)}" text-anchor="middle" font-size="10" font-weight="600" fill="${COLORS.muted}">N</text></g>`,
  );

  // Build quick lookup maps by station ID.
  const stationById = new Map(stations.map((s) => [String(s.id), s]));
  const observedById = new Map(observedStations.map((s) => [String(s.id), s]));

  // Step 4: Draw polygon overlays (if provided).
  if (polyObserved.length >= 2) {
    const pts = polyObserved.map((p) => `${fmt(projectX(p.east))},${fmt(projectY(p.north))}`).join(' ');
    parts.push(
      `<polygon points="${pts}" fill="none" stroke="${COLORS.muted}" stroke-width="1.75" stroke-dasharray="6 4" />`,
    );
  }
  if (polyAdjusted.length >= 2) {
    const pts = polyAdjusted.map((p) => `${fmt(projectX(p.east))},${fmt(projectY(p.north))}`).join(' ');
    parts.push(
      `<polygon points="${pts}" fill="${COLORS.accentSoft}" fill-opacity="0.35" stroke="${COLORS.accent}" stroke-width="2.25" />`,
    );
  }

  // Step 5: Draw observed (dashed) and adjusted (solid) legs.
  const observedLegs = Array.isArray(data?.observedLegs) ? data.observedLegs : [];
  for (let i = 0; i < observedLegs.length; i += 1) {
    const leg = observedLegs[i];
    const from = observedById.get(String(leg.from)) ?? stationById.get(String(leg.from));
    const to = observedById.get(String(leg.to)) ?? stationById.get(String(leg.to));
    if (!from || !to) continue;
    const stroke = leg.blunder ? COLORS.danger : COLORS.muted;
    parts.push(
      `<line data-role="observed-leg" x1="${fmt(projectX(from.east))}" y1="${fmt(projectY(from.north))}" x2="${fmt(projectX(to.east))}" y2="${fmt(projectY(to.north))}" stroke="${stroke}" stroke-width="1.75" stroke-dasharray="6 4" />`,
    );
  }

  const adjustedLegs = Array.isArray(data?.adjustedLegs) ? data.adjustedLegs : [];
  for (let i = 0; i < adjustedLegs.length; i += 1) {
    const leg = adjustedLegs[i];
    const from = stationById.get(String(leg.from));
    const to = stationById.get(String(leg.to));
    if (!from || !to) continue;
    const x1 = projectX(from.east);
    const y1 = projectY(from.north);
    const x2 = projectX(to.east);
    const y2 = projectY(to.north);
    const stroke = leg.blunder ? COLORS.danger : COLORS.accent;
    parts.push(
      `<line data-role="adjusted-leg" x1="${fmt(x1)}" y1="${fmt(y1)}" x2="${fmt(x2)}" y2="${fmt(y2)}" stroke="${stroke}" stroke-width="2.25" />`,
    );
    if (opts.showArrows || leg.arrow) {
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      parts.push(renderArrowHead(x1, y1, x2, y2, mx, my, 8, stroke, 'leg-arrow'));
    }
  }

  // Step 5b: Optional magnified displacement/shift vectors with arrowheads.
  for (let i = 0; i < shiftVectors.length; i += 1) {
    const v = shiftVectors[i];
    const x1 = projectX(v.from.east);
    const y1 = projectY(v.from.north);
    const x2 = projectX(v.to.east);
    const y2 = projectY(v.to.north);
    if (Math.hypot(x2 - x1, y2 - y1) < 1) continue;
    const stroke = v.color || '#2563eb';
    const sw = Number.isFinite(v.strokeWidth) ? v.strokeWidth : 2;
    parts.push(
      `<line data-role="shift-vector" x1="${fmt(x1)}" y1="${fmt(y1)}" x2="${fmt(x2)}" y2="${fmt(y2)}" stroke="${escapeXml(stroke)}" stroke-width="${fmt(sw)}" />`,
    );
    parts.push(renderArrowHead(x1, y1, x2, y2, x2, y2, 7.5, stroke, 'shift-arrow'));
  }

  // Step 6: Draw optional misclosure gap vector.
  if (hasMisclosure) {
    const x1 = projectX(misclosure.from.east);
    const y1 = projectY(misclosure.from.north);
    const x2 = projectX(misclosure.to.east);
    const y2 = projectY(misclosure.to.north);
    const misColor = escapeXml(misclosure.color || COLORS.danger);
    parts.push(
      `<line data-role="misclosure" x1="${fmt(x1)}" y1="${fmt(y1)}" x2="${fmt(x2)}" y2="${fmt(y2)}" stroke="${misColor}" stroke-width="2" stroke-dasharray="4 3" />`,
    );
    if (misclosure.label) {
      const lx = (x1 + x2) / 2 + (Number.isFinite(misclosure.labelOffsetX) ? misclosure.labelOffsetX : 0);
      const ly = (y1 + y2) / 2 + (Number.isFinite(misclosure.labelOffsetY) ? misclosure.labelOffsetY : 16);
      const anchor = misclosure.textAnchor || 'middle';
      parts.push(
        `<text data-role="misclosure-label" x="${fmt(lx)}" y="${fmt(ly)}" text-anchor="${escapeXml(anchor)}" font-size="11" font-weight="600" fill="${misColor}" stroke="${COLORS.surface}" stroke-width="3" paint-order="stroke">${escapeXml(misclosure.label)}</text>`,
      );
    }
  }

  // Step 6b: Draw optional magnified 2D error ellipses (purple, distinct from red blunder/misclosure).
  for (let i = 0; i < errorEllipses.length; i += 1) {
    const e = errorEllipses[i];
    const cx = projectX(e.east);
    const cy = projectY(e.north);
    const rx = Math.max(0.5, e.semiMinor * scale * ellipseMagnify);
    const ry = Math.max(0.5, e.semiMajor * scale * ellipseMagnify);
    const deg = e.orientationDeg;
    const idAttr = e.stationId ? ` data-station-id="${escapeXml(e.stationId)}"` : '';
    // Surveying orientationDeg is clockwise from North (-SVG Y), so placing semiMajor on ry
    // and applying SVG rotate(orientationDeg cx cy) rotates it clockwise from North accurately.
    parts.push(
      `<ellipse data-role="error-ellipse"${idAttr} cx="${fmt(cx)}" cy="${fmt(cy)}" rx="${fmt(rx)}" ry="${fmt(ry)}" transform="rotate(${fmt(deg)} ${fmt(cx)} ${fmt(cy)})" fill="${COLORS.ellipse}" fill-opacity="0.14" stroke="${COLORS.ellipse}" stroke-width="1.5" />`,
    );
  }

  // Step 7: Draw station markers and escaped labels.
  for (let i = 0; i < stations.length; i += 1) {
    const station = stations[i];
    const sx = projectX(station.east);
    const sy = projectY(station.north);
    if (station.fixed) {
      parts.push(renderFixedMarker(sx, sy, 7, station.id));
    } else if (station.outlier) {
      parts.push(renderStationMarker(sx, sy, 6.5, station.id, station.color || COLORS.danger));
    } else {
      parts.push(renderStationMarker(sx, sy, 5, station.id, station.color || COLORS.text));
    }
    if (opts.showLabels) {
      const dx = Number.isFinite(station.labelOffsetX) ? station.labelOffsetX : 10;
      const dy = Number.isFinite(station.labelOffsetY) ? station.labelOffsetY : -8;
      const anchor = station.textAnchor || 'start';
      parts.push(
        `<text x="${fmt(sx + dx)}" y="${fmt(sy + dy)}" text-anchor="${escapeXml(anchor)}" font-size="12" font-weight="600" fill="${COLORS.text}" stroke="${COLORS.surface}" stroke-width="3" paint-order="stroke">${escapeXml(station.id)}</text>`,
      );
    }
  }

  // Step 7b: Optional scale magnification badge in top-left corner.
  let badgeTopY = 12;
  if (opts.scaleBadge) {
    const badgeW = Math.max(88, opts.scaleBadge.length * 6.8 + 16);
    parts.push(
      `<g data-role="scale-badge">` +
        `<rect x="14" y="${badgeTopY}" width="${fmt(badgeW)}" height="22" rx="11" fill="#eff6ff" stroke="#bfdbfe" stroke-width="1" />` +
        `<text x="${fmt(14 + badgeW / 2)}" y="${badgeTopY + 15}" text-anchor="middle" font-size="10.5" font-weight="600" fill="#1d4ed8">${escapeXml(opts.scaleBadge)}</text>` +
        `</g>`,
    );
    badgeTopY += 28;
  }

  // Step 7c: Optional 95% error ellipse magnification badge.
  if (errorEllipses.length > 0) {
    const confPct =
      Number.isFinite(errorEllipses[0].confidence) && errorEllipses[0].confidence > 0
        ? Math.round(errorEllipses[0].confidence * 100)
        : 95;
    const label = `${confPct}% ellipses ×${formatTick(ellipseMagnify)}`;
    const badgeW = Math.max(108, label.length * 6.8 + 16);
    parts.push(
      `<g data-role="ellipse-badge">` +
        `<rect x="14" y="${badgeTopY}" width="${fmt(badgeW)}" height="22" rx="11" fill="${COLORS.ellipseSoft}" stroke="${COLORS.ellipseBorder}" stroke-width="1" />` +
        `<text x="${fmt(14 + badgeW / 2)}" y="${badgeTopY + 15}" text-anchor="middle" font-size="10.5" font-weight="600" fill="${COLORS.ellipse}">${escapeXml(label)}</text>` +
        `</g>`,
    );
  }

  // Step 8: Optional legend.
  if (opts.showLegend) {
    const ly = opts.height - 14;
    if (Array.isArray(opts.legendItems) && opts.legendItems.length > 0) {
      let lx = Math.max(16, plotLeft - 24);
      const legendParts = [];
      for (const item of opts.legendItems) {
        const color = escapeXml(item.color || COLORS.muted);
        if (item.kind === 'triangle') {
          legendParts.push(
            `<polygon points="${fmt(lx + 5)},${fmt(ly - 5)} ${fmt(lx)},${fmt(ly + 4)} ${fmt(lx + 10)},${fmt(ly + 4)}" fill="${color}" />`,
          );
          lx += 16;
        } else if (item.kind === 'circle') {
          legendParts.push(
            `<circle cx="${fmt(lx + 5)}" cy="${fmt(ly)}" r="4.5" fill="${color}" />`,
          );
          lx += 16;
        } else if (item.kind === 'ellipse') {
          legendParts.push(
            `<ellipse cx="${fmt(lx + 7)}" cy="${fmt(ly)}" rx="6.5" ry="4" fill="${color}" fill-opacity="0.14" stroke="${color}" stroke-width="1.5" />`,
          );
          lx += 19;
        } else if (item.kind === 'dashed') {
          legendParts.push(
            `<line x1="${fmt(lx)}" y1="${fmt(ly)}" x2="${fmt(lx + 20)}" y2="${fmt(ly)}" stroke="${color}" stroke-width="1.9" stroke-dasharray="5 3" />`,
          );
          lx += 26;
        } else if (item.kind === 'arrow') {
          legendParts.push(
            `<line x1="${fmt(lx)}" y1="${fmt(ly)}" x2="${fmt(lx + 16)}" y2="${fmt(ly)}" stroke="${color}" stroke-width="2" />` +
              renderArrowHead(lx, ly, lx + 20, ly, lx + 20, ly, 6, item.color || '#2563eb', null),
          );
          lx += 26;
        } else {
          legendParts.push(
            `<line x1="${fmt(lx)}" y1="${fmt(ly)}" x2="${fmt(lx + 20)}" y2="${fmt(ly)}" stroke="${color}" stroke-width="2.25" />`,
          );
          lx += 26;
        }
        legendParts.push(
          `<text x="${fmt(lx)}" y="${fmt(ly + 4)}">${escapeXml(item.label)}</text>`,
        );
        lx += item.label.length * 6.2 + 16;
      }
      parts.push(`<g aria-label="Legend" font-size="11" fill="${COLORS.muted}">${legendParts.join('')}</g>`);
    } else {
      const startX = Math.max(18, plotLeft - 16);
      const legendParts = [
        `<polygon points="${fmt(startX)},${fmt(ly - 5)} ${fmt(startX - 5)},${fmt(ly + 4)} ${fmt(startX + 5)},${fmt(ly + 4)}" fill="${COLORS.accent}" />`,
        `<text x="${fmt(startX + 10)}" y="${fmt(ly + 4)}">Fixed Point</text>`,
        `<circle cx="${fmt(startX + 86)}" cy="${fmt(ly)}" r="4" fill="${COLORS.text}" />`,
        `<text x="${fmt(startX + 95)}" y="${fmt(ly + 4)}">Station</text>`,
        `<line x1="${fmt(startX + 146)}" y1="${fmt(ly)}" x2="${fmt(startX + 166)}" y2="${fmt(ly)}" stroke="${COLORS.muted}" stroke-width="1.75" stroke-dasharray="5 3" />`,
        `<text x="${fmt(startX + 172)}" y="${fmt(ly + 4)}">Observed</text>`,
        `<line x1="${fmt(startX + 232)}" y1="${fmt(ly)}" x2="${fmt(startX + 252)}" y2="${fmt(ly)}" stroke="${COLORS.accent}" stroke-width="2.25" />`,
        `<text x="${fmt(startX + 258)}" y="${fmt(ly + 4)}">Adjusted</text>`,
      ];
      let nextX = startX + 318;
      if (hasMisclosure) {
        legendParts.push(
          `<line x1="${fmt(nextX)}" y1="${fmt(ly)}" x2="${fmt(nextX + 20)}" y2="${fmt(ly)}" stroke="${COLORS.danger}" stroke-width="2" stroke-dasharray="4 3" />`,
          `<text x="${fmt(nextX + 26)}" y="${fmt(ly + 4)}">Misclosure</text>`,
        );
        nextX += 94;
      }
      if (errorEllipses.length > 0) {
        legendParts.push(
          `<ellipse cx="${fmt(nextX + 7)}" cy="${fmt(ly)}" rx="6.5" ry="4" fill="${COLORS.ellipse}" fill-opacity="0.14" stroke="${COLORS.ellipse}" stroke-width="1.5" />`,
          `<text x="${fmt(nextX + 19)}" y="${fmt(ly + 4)}">95% ellipse</text>`,
        );
        nextX += 92;
      }
      if (shiftVectors.length > 0) {
        legendParts.push(
          `<line x1="${fmt(nextX)}" y1="${fmt(ly)}" x2="${fmt(nextX + 16)}" y2="${fmt(ly)}" stroke="#2563eb" stroke-width="2" />`,
          renderArrowHead(nextX, ly, nextX + 20, ly, nextX + 20, ly, 6, '#2563eb', null),
          `<text x="${fmt(nextX + 26)}" y="${fmt(ly + 4)}">Shift vector</text>`,
        );
      }
      parts.push(`<g aria-label="Legend" font-size="11" fill="${COLORS.muted}">${legendParts.join('')}</g>`);
    }
  }

  return wrapSvg(opts.width, opts.height, opts.title, parts);
}

/**
 * Render an auto-scaled `(x, y)` scatter plot with fitted curve polyline and residual drop-lines.
 *
 * Options:
 * - `width` (number): SVG viewBox width (default: `640`)
 * - `height` (number): SVG viewBox height (default: `380`)
 * - `padding` (number): Outer margin (default: `52`)
 * - `title` (string): Accessible SVG title (default: `'Scatter plot and fitted curve'`)
 * - `xLabel` (string): X-axis caption (default: `'x'`)
 * - `yLabel` (string): Y-axis caption (default: `'y'`)
 * - `showGrid` (boolean): Draw light background grid (default: `true`)
 * - `showResiduals` (boolean): Draw vertical residual drop-lines to the fitted curve (default: `true`)
 * - `emptyMessage` (string): Text shown when no valid points exist
 *
 * @param {Object} data - `{ points: Array<{ x, y, label?, outlier? }>, curve?: Array<{ x, y }> }`
 * @param {Object} [options={}] - Rendering options
 * @returns {string} Self-contained SVG markup string
 */
export function renderScatterPlot(data, options = {}) {
  const opts = {
    width: 640,
    height: 380,
    padding: 52,
    title: 'Scatter plot and fitted curve',
    xLabel: 'x',
    yLabel: 'y',
    showGrid: true,
    showResiduals: true,
    yDomain: null,
    emptyMessage: 'No valid (x, y) points to plot.',
    ...options,
  };

  const points = (Array.isArray(data?.points) ? data.points : []).filter(
    (p) => p && Number.isFinite(p.x) && Number.isFinite(p.y),
  );
  const curve = (Array.isArray(data?.curve) ? data.curve : []).filter(
    (p) => p && Number.isFinite(p.x) && Number.isFinite(p.y),
  );
  const extraCurves = (Array.isArray(data?.curves) ? data.curves : [])
    .map((entry) => ({
      ...entry,
      points: (Array.isArray(entry?.points) ? entry.points : []).filter(
        (p) => p && Number.isFinite(p.x) && Number.isFinite(p.y),
      ),
    }))
    .filter((entry) => entry.points.length >= 2);
  const hasCurveLegend = extraCurves.some((entry) => entry.label);

  const allCurvePts = [...curve, ...extraCurves.flatMap((entry) => entry.points)];
  const xBounds = safeBounds([...points.map((p) => p.x), ...allCurvePts.map((p) => p.x)]);
  const yBounds = safeBounds([...points.map((p) => p.y), ...allCurvePts.map((p) => p.y)]);
  if (!xBounds || !yBounds) {
    return renderEmptySvg(opts.width, opts.height, opts.title, opts.emptyMessage);
  }

  // Add modest breathing room around data bounds unless a fixed yDomain is provided.
  const xPad = xBounds.span * 0.08;
  const yPad = yBounds.span * 0.1;
  const xMin = xBounds.min - xPad;
  const xMax = xBounds.max + xPad;
  const hasFixedY =
    Array.isArray(opts.yDomain) &&
    opts.yDomain.length === 2 &&
    Number.isFinite(opts.yDomain[0]) &&
    Number.isFinite(opts.yDomain[1]) &&
    opts.yDomain[1] > opts.yDomain[0];
  const yMin = hasFixedY ? opts.yDomain[0] : yBounds.min - yPad;
  const yMax = hasFixedY ? opts.yDomain[1] : yBounds.max + yPad;

  const plotLeft = opts.padding;
  const plotTop = hasCurveLegend ? 36 : 28;
  const plotWidth = Math.max(10, opts.width - opts.padding - 24);
  const plotHeight = Math.max(10, opts.height - plotTop - opts.padding);

  const projectX = (x) => plotLeft + ((x - xMin) / (xMax - xMin)) * plotWidth;
  // Mathematical Y grows upward, while SVG Y grows downward.
  const projectY = (y) => plotTop + plotHeight - ((y - yMin) / (yMax - yMin)) * plotHeight;

  const parts = [];
  const tickCount = 4;

  // Step 1: Draw gridlines and tick labels.
  for (let i = 0; i <= tickCount; i += 1) {
    const frac = i / tickCount;
    const xVal = xMin + (xMax - xMin) * frac;
    const yVal = yMin + (yMax - yMin) * frac;
    const sx = projectX(xVal);
    const sy = projectY(yVal);

    if (opts.showGrid) {
      parts.push(
        `<line x1="${fmt(sx)}" y1="${fmt(plotTop)}" x2="${fmt(sx)}" y2="${fmt(plotTop + plotHeight)}" stroke="${COLORS.grid}" stroke-width="1" />`,
      );
      parts.push(
        `<line x1="${fmt(plotLeft)}" y1="${fmt(sy)}" x2="${fmt(plotLeft + plotWidth)}" y2="${fmt(sy)}" stroke="${COLORS.grid}" stroke-width="1" />`,
      );
    }

    parts.push(
      `<text x="${fmt(sx)}" y="${fmt(plotTop + plotHeight + 18)}" text-anchor="middle" font-size="11" fill="${COLORS.muted}">${escapeXml(formatTick(xVal))}</text>`,
    );
    parts.push(
      `<text x="${fmt(plotLeft - 8)}" y="${fmt(sy + 4)}" text-anchor="end" font-size="11" fill="${COLORS.muted}">${escapeXml(formatTick(yVal))}</text>`,
    );
  }

  // Step 2: Draw axes and axis titles.
  parts.push(
    `<line x1="${fmt(plotLeft)}" y1="${fmt(plotTop + plotHeight)}" x2="${fmt(plotLeft + plotWidth)}" y2="${fmt(plotTop + plotHeight)}" stroke="${COLORS.axis}" stroke-width="1.25" />`,
  );
  parts.push(
    `<line x1="${fmt(plotLeft)}" y1="${fmt(plotTop)}" x2="${fmt(plotLeft)}" y2="${fmt(plotTop + plotHeight)}" stroke="${COLORS.axis}" stroke-width="1.25" />`,
  );
  parts.push(
    `<text x="${fmt(plotLeft + plotWidth / 2)}" y="${fmt(opts.height - 10)}" text-anchor="middle" font-size="12" font-weight="600" fill="${COLORS.text}">${escapeXml(opts.xLabel)}</text>`,
  );
  parts.push(
    `<text x="16" y="${fmt(plotTop + plotHeight / 2)}" text-anchor="middle" font-size="12" font-weight="600" fill="${COLORS.text}" transform="rotate(-90 16 ${fmt(plotTop + plotHeight / 2)})">${escapeXml(opts.yLabel)}</text>`,
  );

  // Step 2b: Optional vertical/horizontal dashed guide lines behind curves & points.
  const guides = Array.isArray(data?.guides) ? data.guides : [];
  for (let i = 0; i < guides.length; i += 1) {
    const g = guides[i];
    if (!g || !Number.isFinite(g.value)) continue;
    const stroke = escapeXml(g.stroke || '#94a3b8');
    const sw = Number.isFinite(g.strokeWidth) ? g.strokeWidth : 1.25;
    const dashAttr = g.dashArray === '' ? '' : ` stroke-dasharray="${escapeXml(g.dashArray || '4 4')}"`;
    const roleAttr = ` data-role="${escapeXml(g.role || 'guide-line')}"`;
    if (g.axis === 'y') {
      const sy = projectY(g.value);
      parts.push(
        `<line${roleAttr} x1="${fmt(plotLeft)}" y1="${fmt(sy)}" x2="${fmt(plotLeft + plotWidth)}" y2="${fmt(sy)}" stroke="${stroke}" stroke-width="${fmt(sw)}"${dashAttr} />`,
      );
    } else {
      const sx = projectX(g.value);
      parts.push(
        `<line${roleAttr} x1="${fmt(sx)}" y1="${fmt(plotTop)}" x2="${fmt(sx)}" y2="${fmt(plotTop + plotHeight)}" stroke="${stroke}" stroke-width="${fmt(sw)}"${dashAttr} />`,
      );
    }
  }

  // Step 3: Draw vertical residual drop-lines behind points and curve.
  if (opts.showResiduals && curve.length >= 2) {
    for (let i = 0; i < points.length; i += 1) {
      const pt = points[i];
      const fitY = interpolateCurveY(curve, pt.x);
      if (fitY === null) continue;
      const sx = projectX(pt.x);
      parts.push(
        `<line data-role="residual" x1="${fmt(sx)}" y1="${fmt(projectY(pt.y))}" x2="${fmt(sx)}" y2="${fmt(projectY(fitY))}" stroke="${COLORS.danger}" stroke-width="1.25" stroke-dasharray="3 3" opacity="0.75" />`,
      );
    }
  }

  // Step 4: Draw fitted curve polyline(s).
  for (let i = 0; i < extraCurves.length; i += 1) {
    const entry = extraCurves[i];
    const stroke = entry.color || COLORS.accent;
    const width = Number.isFinite(entry.strokeWidth) ? entry.strokeWidth : 2.25;
    const dashAttr = entry.dashArray ? ` stroke-dasharray="${escapeXml(entry.dashArray)}"` : '';
    const opAttr = Number.isFinite(entry.opacity) ? ` opacity="${fmt(entry.opacity)}"` : '';
    const roleAttr = entry.role ? ` data-role="${escapeXml(entry.role)}"` : '';
    const polyPoints = entry.points
      .map((p) => `${fmt(projectX(p.x))},${fmt(projectY(p.y))}`)
      .join(' ');
    parts.push(
      `<polyline${roleAttr} fill="none" stroke="${escapeXml(stroke)}" stroke-width="${fmt(width)}"${dashAttr}${opAttr} points="${polyPoints}" />`,
    );
  }
  if (curve.length >= 2) {
    const polyPoints = curve.map((p) => `${fmt(projectX(p.x))},${fmt(projectY(p.y))}`).join(' ');
    parts.push(
      `<polyline fill="none" stroke="${COLORS.accent}" stroke-width="2.25" points="${polyPoints}" />`,
    );
  }
  if (hasCurveLegend) {
    let lx = plotLeft;
    const ly = 16;
    const legendParts = [];
    for (let i = 0; i < extraCurves.length; i += 1) {
      const entry = extraCurves[i];
      if (!entry.label) continue;
      const stroke = entry.color || COLORS.accent;
      const dashAttr = entry.dashArray ? ` stroke-dasharray="${escapeXml(entry.dashArray)}"` : '';
      legendParts.push(
        `<line x1="${fmt(lx)}" y1="${fmt(ly)}" x2="${fmt(lx + 22)}" y2="${fmt(ly)}" stroke="${escapeXml(stroke)}" stroke-width="2.5"${dashAttr} />`,
      );
      legendParts.push(
        `<text x="${fmt(lx + 27)}" y="${fmt(ly + 4)}" font-size="11.5" font-weight="600" fill="${COLORS.text}">${escapeXml(entry.label)}</text>`,
      );
      lx += 48 + entry.label.length * 7;
    }
    const outlierLegend = Array.isArray(data?.legendExtras) ? data.legendExtras : [];
    for (const extra of outlierLegend) {
      if (!extra?.label) continue;
      const color = escapeXml(extra.color || COLORS.danger);
      if (extra.kind === 'ring') {
        legendParts.push(
          `<circle cx="${fmt(lx + 6)}" cy="${fmt(ly)}" r="5" fill="none" stroke="${color}" stroke-width="1.75" />`,
        );
      } else {
        legendParts.push(
          `<circle cx="${fmt(lx + 6)}" cy="${fmt(ly)}" r="4.5" fill="${color}" />`,
        );
      }
      legendParts.push(
        `<text x="${fmt(lx + 16)}" y="${fmt(ly + 4)}" font-size="11.5" font-weight="600" fill="${COLORS.text}">${escapeXml(extra.label)}</text>`,
      );
      lx += 36 + extra.label.length * 6.8;
    }
    parts.push(`<g aria-label="Legend">${legendParts.join('')}</g>`);
  }

  // Step 4b: Optional reference/target markers (e.g. hollow ring at true point).
  const markers = Array.isArray(data?.markers) ? data.markers : [];
  for (let i = 0; i < markers.length; i += 1) {
    const m = markers[i];
    if (!m || !Number.isFinite(m.x) || !Number.isFinite(m.y)) continue;
    const mx = projectX(m.x);
    const my = projectY(m.y);
    const r = Number.isFinite(m.radius) ? m.radius : 5.5;
    const fill = escapeXml(m.fill ?? 'none');
    const stroke = escapeXml(m.stroke || COLORS.muted);
    const sw = Number.isFinite(m.strokeWidth) ? m.strokeWidth : 1.75;
    const roleAttr = m.role ? ` data-role="${escapeXml(m.role)}"` : '';
    parts.push(
      `<circle${roleAttr} cx="${fmt(mx)}" cy="${fmt(my)}" r="${fmt(r)}" fill="${fill}" stroke="${stroke}" stroke-width="${fmt(sw)}" />`,
    );
    if (m.label) {
      const dx = Number.isFinite(m.labelOffsetX) ? m.labelOffsetX : 8;
      const dy = Number.isFinite(m.labelOffsetY) ? m.labelOffsetY : 4;
      parts.push(
        `<text x="${fmt(mx + dx)}" y="${fmt(my + dy)}" font-size="10.5" fill="${COLORS.muted}" stroke="${COLORS.surface}" stroke-width="2.5" paint-order="stroke">${escapeXml(m.label)}</text>`,
      );
    }
  }

  // Step 5: Draw observed scatter points (outliers highlighted in bright/danger red).
  for (let i = 0; i < points.length; i += 1) {
    const pt = points[i];
    const fill = pt.color ? escapeXml(pt.color) : pt.outlier ? COLORS.danger : COLORS.text;
    const radius = pt.outlier ? 5.5 : 4;
    const roleAttr = pt.outlier ? ' data-role="outlier-point"' : '';
    parts.push(
      `<circle${roleAttr} cx="${fmt(projectX(pt.x))}" cy="${fmt(projectY(pt.y))}" r="${fmt(radius)}" fill="${fill}" stroke="${COLORS.surface}" stroke-width="1.5" />`,
    );
  }

  return wrapSvg(opts.width, opts.height, opts.title, parts);
}

/**
 * Render a proportional right-triangle diagram showing observed (dashed) vs adjusted (solid) sides.
 *
 * The right angle sits at the bottom-left corner with side `a` along the horizontal base,
 * side `b` along the vertical rise, and side `c` along the hypotenuse.
 *
 * Options:
 * - `width` (number): SVG viewBox width (default: `480`)
 * - `height` (number): SVG viewBox height (default: `320`)
 * - `padding` (number): Outer margin (default: `48`)
 * - `leftPadding` (number): Optional override for left margin (defaults to generous room for `b` label)
 * - `topPadding` (number): Optional override for top margin
 * - `rightPadding` (number): Optional override for right margin
 * - `bottomPadding` (number): Optional override for bottom margin
 * - `frameless` (boolean): Omit outer white card background/border when `true` (default: `false`)
 * - `decimals` (number): Decimal places for numeric side labels (default: `2`)
 * - `title` (string): Accessible SVG title (default: `'Right triangle adjustment'`)
 * - `labels` (Object): Side label prefixes `{ a, b, c }` (default: `{ a: 'a', b: 'b', c: 'c' }`)
 * - `unit` (string): Optional unit suffix appended to numeric side values (default: `''`)
 * - `emptyMessage` (string): Text shown when sides are zero, negative, or non-finite
 *
 * @param {Object} data - `{ observed?: { a, b, c? }, adjusted: { a, b, c? } }`
 * @param {Object} [options={}] - Rendering options
 * @returns {string} Self-contained SVG markup string
 */
export function renderTrianglePlot(data, options = {}) {
  const opts = {
    width: 480,
    height: 320,
    padding: 48,
    leftPadding: undefined,
    topPadding: undefined,
    rightPadding: undefined,
    bottomPadding: undefined,
    frameless: false,
    decimals: 2,
    title: 'Right triangle adjustment',
    labels: { a: 'a', b: 'b', c: 'c' },
    unit: '',
    emptyMessage: 'Enter positive side lengths to draw the triangle.',
    ...options,
  };

  const adj = data?.adjusted;
  if (!adj || !Number.isFinite(adj.a) || !Number.isFinite(adj.b) || adj.a <= 0 || adj.b <= 0) {
    return renderEmptySvg(opts.width, opts.height, opts.title, opts.emptyMessage, {
      frameless: opts.frameless,
    });
  }
  const adjC = Number.isFinite(adj.c) && adj.c > 0 ? adj.c : Math.hypot(adj.a, adj.b);

  const obs = data?.observed;
  const hasObserved =
    obs && Number.isFinite(obs.a) && Number.isFinite(obs.b) && obs.a > 0 && obs.b > 0;

  const maxA = hasObserved ? Math.max(adj.a, obs.a) : adj.a;
  const maxB = hasObserved ? Math.max(adj.b, obs.b) : adj.b;

  const padTop = Number.isFinite(opts.topPadding)
    ? opts.topPadding
    : opts.frameless
      ? 18
      : opts.padding;
  const padBottom = Number.isFinite(opts.bottomPadding)
    ? opts.bottomPadding
    : opts.frameless
      ? 32
      : opts.padding;
  const padRight = Number.isFinite(opts.rightPadding)
    ? opts.rightPadding
    : opts.frameless
      ? 24
      : opts.padding;
  const padLeft = Number.isFinite(opts.leftPadding)
    ? opts.leftPadding
    : Math.max(opts.padding, opts.frameless ? 88 : 84);

  const drawWidth = Math.max(10, opts.width - padLeft - padRight);
  const drawHeight = Math.max(10, opts.height - padTop - padBottom);
  const scale = Math.min(drawWidth / maxA, drawHeight / maxB);

  const originX = padLeft + (drawWidth - maxA * scale) / 2;
  const originY = opts.height - padBottom - (drawHeight - maxB * scale) / 2;

  const adjEndX = originX + adj.a * scale;
  const adjTopY = originY - adj.b * scale;
  const parts = [];

  // Observed triangle outline (dashed, behind adjusted triangle).
  if (hasObserved) {
    const obsEndX = originX + obs.a * scale;
    const obsTopY = originY - obs.b * scale;
    parts.push(
      `<polygon points="${fmt(originX)},${fmt(originY)} ${fmt(obsEndX)},${fmt(originY)} ${fmt(originX)},${fmt(obsTopY)}" fill="none" stroke="${COLORS.muted}" stroke-width="1.75" stroke-dasharray="6 4" />`,
    );
  }

  // Adjusted right triangle (solid fill + outline).
  parts.push(
    `<polygon points="${fmt(originX)},${fmt(originY)} ${fmt(adjEndX)},${fmt(originY)} ${fmt(originX)},${fmt(adjTopY)}" fill="${COLORS.accentSoft}" fill-opacity="0.5" stroke="${COLORS.accent}" stroke-width="2.5" />`,
  );

  // Right-angle square marker at the bottom-left 90° corner.
  const sq = Math.min(16, adj.a * scale * 0.2, adj.b * scale * 0.2);
  parts.push(
    `<path data-role="right-angle" d="M ${fmt(originX + sq)} ${fmt(originY)} L ${fmt(originX + sq)} ${fmt(originY - sq)} L ${fmt(originX)} ${fmt(originY - sq)}" fill="none" stroke="${COLORS.accent}" stroke-width="1.75" />`,
  );

  const decimals = Number.isInteger(opts.decimals) && opts.decimals >= 0 ? opts.decimals : 2;
  const unitSuffix = opts.unit ? ` ${opts.unit}` : '';
  const lbl = { a: 'a', b: 'b', c: 'c', ...opts.labels };

  // Side a label (bottom base)
  parts.push(
    `<text x="${fmt((originX + adjEndX) / 2)}" y="${fmt(originY + 20)}" text-anchor="middle" font-family="${MONO_FONT_FAMILY}" font-size="13" font-weight="600" fill="${COLORS.text}">${escapeXml(`${lbl.a} = ${adj.a.toFixed(decimals)}${unitSuffix}`)}</text>`,
  );
  // Side b label (left vertical)
  parts.push(
    `<text x="${fmt(originX - 10)}" y="${fmt((originY + adjTopY) / 2)}" text-anchor="end" dominant-baseline="middle" font-family="${MONO_FONT_FAMILY}" font-size="13" font-weight="600" fill="${COLORS.text}">${escapeXml(`${lbl.b} = ${adj.b.toFixed(decimals)}${unitSuffix}`)}</text>`,
  );
  // Side c label (hypotenuse midpoint, nudged slightly up-right)
  parts.push(
    `<text x="${fmt((originX + adjEndX) / 2 + 10)}" y="${fmt((originY + adjTopY) / 2 - 10)}" text-anchor="start" font-family="${MONO_FONT_FAMILY}" font-size="13" font-weight="700" fill="${COLORS.accent}">${escapeXml(`${lbl.c} = ${adjC.toFixed(decimals)}${unitSuffix}`)}</text>`,
  );

  return wrapSvg(opts.width, opts.height, opts.title, parts, { frameless: opts.frameless });
}
