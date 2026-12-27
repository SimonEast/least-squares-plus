// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, test } from 'vitest';
import { mountDocsVisuals } from '../docs/playground/docs-visuals.js';

const REPO_ROOT = resolve(import.meta.dirname, '..');

/** Parse an SVG element's serialized markup as strict XML 1.0 and assert zero parser errors. */
function assertStrictSvg(container: Element): SVGSVGElement {
  const svg = container.querySelector('svg');
  expect(svg).not.toBeNull();

  const serialized = new XMLSerializer().serializeToString(svg!);
  expect(serialized).not.toMatch(/\b(?:NaN|Infinity)\b/);

  const parsed = new DOMParser().parseFromString(serialized, 'image/svg+xml');
  expect(parsed.querySelector('parsererror')).toBeNull();
  expect(parsed.documentElement.tagName.toLowerCase()).toBe('svg');
  return svg!;
}

/** Create a clean figure container with the given `data-visual` key and mount visuals. */
function mountSingleVisual(kind: string): HTMLDivElement {
  const el = document.createElement('div');
  el.className = 'docs-figure';
  el.setAttribute('data-visual', kind);
  document.body.appendChild(el);
  mountDocsVisuals(document);
  return el;
}

describe('docs interactive SVG visuals (docs-visuals.js)', () => {
  beforeEach(() => {
    document.body.replaceChildren();
  });

  test.each([
    ['loss-slider'],
    ['degree-slider'],
    ['traverse-closure'],
    ['rigid-fenceline'],
    ['bell-curve-weights'],
    ['zigzag-vs-matrix'],
    ['taylor-zoom'],
    ['triangle-tolerance'],
    ['traverse-vs-network'],
    ['distance-scaling'],
    ['qr-precision-digits'],
    ['lm-damping-leash'],
    ['irls-weights'],
  ])('mounts %s with valid strict XML 1.0 SVG and zero NaN/Infinity', (kind) => {
    const figure = mountSingleVisual(kind);
    const svg = assertStrictSvg(figure);
    expect(svg.getAttribute('viewBox')).toBeTruthy();
    expect(svg.getAttribute('role')).toBe('img');
    expect(figure.querySelector('.docs-figure-summary')).not.toBeNull();
  });

  test('bell-curve-weights updates curve width and squared penalty as tolerance changes', () => {
    const figure = mountSingleVisual('bell-curve-weights');
    const slider = figure.querySelector('input[type="range"]') as HTMLInputElement;
    const summary = figure.querySelector('.docs-figure-summary')!;

    expect(slider).not.toBeNull();
    const initialSvg = new XMLSerializer().serializeToString(assertStrictSvg(figure));
    const initialSummary = summary.textContent ?? '';
    expect(initialSummary).toContain('Tolerance:');
    expect(initialSummary).toContain('Penalty');

    // Tight tolerance (0.05) should yield a higher squared penalty than loose tolerance (0.50)
    slider.value = '0.05';
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    const tightSvg = new XMLSerializer().serializeToString(assertStrictSvg(figure));
    const tightSummary = summary.textContent ?? '';

    slider.value = '0.50';
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    const looseSvg = new XMLSerializer().serializeToString(assertStrictSvg(figure));
    const looseSummary = summary.textContent ?? '';

    expect(tightSvg).not.toBe(looseSvg);
    expect(tightSummary).not.toBe(looseSummary);
    expect(initialSvg).toBeTruthy();

    const parsePenalty = (text: string): number => {
      const m = text.match(/Penalty[^:]*:\s*([0-9]+(?:\.[0-9]+)?)/);
      expect(m).not.toBeNull();
      return Number(m![1]);
    };

    expect(parsePenalty(tightSummary)).toBeGreaterThan(parsePenalty(looseSummary) * 5);
  });

  test('zigzag-vs-matrix toggles between 1D nudging and 2D matrix jump and steps cleanly', () => {
    const figure = mountSingleVisual('zigzag-vs-matrix');
    const buttons = Array.from(figure.querySelectorAll('button[data-mode]')) as HTMLButtonElement[];
    expect(buttons.map((b) => b.dataset.mode)).toEqual(['zigzag', 'matrix']);

    const slider = figure.querySelector('input[type="range"]') as HTMLInputElement;
    expect(slider).not.toBeNull();

    const initialSvg = new XMLSerializer().serializeToString(assertStrictSvg(figure));
    const initialSummary = figure.querySelector('.docs-figure-summary')?.textContent ?? '';
    expect(initialSummary).toContain('1D nudging');

    // Advance step slider in zigzag mode
    slider.value = slider.max;
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    const steppedSvg = new XMLSerializer().serializeToString(assertStrictSvg(figure));
    expect(steppedSvg).not.toBe(initialSvg);

    // Switch to 2D matrix jump mode
    const matrixBtn = buttons.find((b) => b.dataset.mode === 'matrix')!;
    matrixBtn.click();

    const matrixSvg = new XMLSerializer().serializeToString(assertStrictSvg(figure));
    const matrixSummary = figure.querySelector('.docs-figure-summary')?.textContent ?? '';
    expect(matrixSvg).not.toBe(steppedSvg);
    expect(matrixSummary).toContain('2D grid jump');
    expect(matrixBtn.getAttribute('aria-pressed')).toBe('true');
  });

  test('taylor-zoom shrinks the curve-to-tangent gap as zoom level increases', () => {
    const figure = mountSingleVisual('taylor-zoom');
    const slider = figure.querySelector('input[type="range"]') as HTMLInputElement;
    const summary = figure.querySelector('.docs-figure-summary')!;

    expect(slider).not.toBeNull();
    slider.value = slider.min;
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    const wideSvg = new XMLSerializer().serializeToString(assertStrictSvg(figure));
    const wideSummary = summary.textContent ?? '';

    slider.value = slider.max;
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    const closeSvg = new XMLSerializer().serializeToString(assertStrictSvg(figure));
    const closeSummary = summary.textContent ?? '';

    expect(closeSvg).not.toBe(wideSvg);
    expect(closeSummary).not.toBe(wideSummary);

    const parseGap = (text: string): number => {
      const m = text.match(/Max gap[^0-9]*([0-9]+(?:\.[0-9]+)?)/);
      expect(m).not.toBeNull();
      return Number(m![1]);
    };

    expect(parseGap(wideSummary)).toBeGreaterThan(parseGap(closeSummary) * 5);
  });

  test('loss-slider updates L2, Huber, and L1 lines and slopes live as outlier y changes', () => {
    const figure = mountSingleVisual('loss-slider');
    const slider = figure.querySelector('input[type="range"]') as HTMLInputElement;
    const summary = figure.querySelector('.docs-figure-summary')!;

    expect(slider).not.toBeNull();
    expect(slider.min).toBe('9');
    expect(slider.max).toBe('25');
    expect(slider.value).toBe('19');

    const initialSvg = new XMLSerializer().serializeToString(assertStrictSvg(figure));
    const initialSummary = summary.textContent ?? '';
    expect(initialSummary).toContain('L2');
    expect(initialSummary).toContain('Huber');
    expect(initialSummary).toContain('L1');

    // Drag outlier down to the true line (y = 9)
    slider.value = '9';
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    const cleanSvg = new XMLSerializer().serializeToString(assertStrictSvg(figure));
    const cleanSummary = summary.textContent ?? '';

    expect(cleanSvg).not.toBe(initialSvg);
    expect(cleanSummary).not.toBe(initialSummary);

    // Drag outlier high (y = 25) and confirm L2 moves far more than L1
    slider.value = '25';
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    const highSvg = new XMLSerializer().serializeToString(assertStrictSvg(figure));
    const highSummary = summary.textContent ?? '';

    expect(highSvg).not.toBe(cleanSvg);
    expect(highSummary).not.toBe(cleanSummary);

    const parseSlope = (text: string, label: string): number => {
      const m = text.match(new RegExp(`${label}[^\\d-]*(-?\\d+\\.\\d+)`));
      expect(m).not.toBeNull();
      return Number(m![1]);
    };

    const l2Delta = Math.abs(parseSlope(highSummary, 'L2') - parseSlope(cleanSummary, 'L2'));
    const l1Delta = Math.abs(parseSlope(highSummary, 'L1') - parseSlope(cleanSummary, 'L1'));
    expect(l2Delta).toBeGreaterThan(l1Delta * 3);
  });

  test('degree-slider updates polynomial curve and readout from degree 1 to 6', () => {
    const figure = mountSingleVisual('degree-slider');
    const slider = figure.querySelector('input[type="range"]') as HTMLInputElement;
    const summary = figure.querySelector('.docs-figure-summary')!;

    expect(slider).not.toBeNull();
    expect(slider.min).toBe('1');
    expect(slider.max).toBe('6');
    expect(slider.value).toBe('2');

    const deg2Svg = new XMLSerializer().serializeToString(assertStrictSvg(figure));
    const deg2Summary = summary.textContent ?? '';
    expect(deg2Summary).toContain('degree');

    slider.value = '5';
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    const deg5Svg = new XMLSerializer().serializeToString(assertStrictSvg(figure));
    const deg5Summary = summary.textContent ?? '';

    expect(deg5Svg).not.toBe(deg2Svg);
    expect(deg5Summary).not.toBe(deg2Summary);
    expect(deg5Summary).toContain('1.000');
  });

  test('traverse-closure renders observed legs, adjusted legs, and misclosure vector', () => {
    const figure = mountSingleVisual('traverse-closure');
    const svg = assertStrictSvg(figure);

    expect(svg.querySelectorAll('[data-role="observed-leg"]').length).toBeGreaterThanOrEqual(4);
    expect(svg.querySelectorAll('[data-role="adjusted-leg"]').length).toBeGreaterThanOrEqual(4);
    expect(svg.querySelector('[data-role="misclosure"]')).not.toBeNull();
    expect(figure.querySelector('.docs-figure-summary')?.textContent ?? '').toContain('Misclosure');
  });

  test('rigid-fenceline toggles between L2 and L1 and updates fitted polygon and readout', () => {
    const figure = mountSingleVisual('rigid-fenceline');
    const buttons = Array.from(figure.querySelectorAll('button[data-loss]')) as HTMLButtonElement[];
    expect(buttons.map((b) => b.dataset.loss)).toEqual(['l2', 'l1']);

    const l2Svg = new XMLSerializer().serializeToString(assertStrictSvg(figure));
    const l2Summary = figure.querySelector('.docs-figure-summary')?.textContent ?? '';
    expect(l2Summary).toContain('L2');

    const l1Btn = buttons.find((b) => b.dataset.loss === 'l1')!;
    l1Btn.click();

    const l1Svg = new XMLSerializer().serializeToString(assertStrictSvg(figure));
    const l1Summary = figure.querySelector('.docs-figure-summary')?.textContent ?? '';
    expect(l1Svg).not.toBe(l2Svg);
    expect(l1Summary).toContain('L1');
    expect(l1Summary).not.toBe(l2Summary);
    expect(l1Btn.getAttribute('aria-pressed')).toBe('true');
  });

  test.each([
    ['learn-loss.md', 'loss-slider'],
    ['learn-curves.md', 'degree-slider'],
    ['learn-surveying.md', 'traverse-closure'],
    ['learn-shapes.md', 'rigid-fenceline'],
    ['math-bell-curve.md', 'bell-curve-weights'],
    ['math-matrices.md', 'zigzag-vs-matrix'],
    ['math-linearization.md', 'taylor-zoom'],
    ['learn-core.md', 'triangle-tolerance'],
    ['learn-surveying.md', 'traverse-vs-network'],
    ['learn-surveying.md', 'distance-scaling'],
    ['math-solving-linear.md', 'qr-precision-digits'],
    ['math-iterations.md', 'lm-damping-leash'],
    ['math-robust-diagnostics.md', 'irls-weights'],
  ])('%s embeds <DocsVisual name="%s" />', (filename, visualKey) => {
    const md = readFileSync(resolve(REPO_ROOT, 'docs', filename), 'utf8');
    expect(md).toContain(`<DocsVisual name="${visualKey}" />`);
  });

  test('docs-visuals.js avoids innerHTML, eval, new Function, and Node imports', () => {
    const source = readFileSync(resolve(REPO_ROOT, 'docs', 'playground', 'docs-visuals.js'), 'utf8');
    expect(source).not.toMatch(/\.innerHTML\b/);
    expect(source).not.toMatch(/\beval\s*\(/);
    expect(source).not.toMatch(/\bnew\s+Function\s*\(/);
    expect(source).not.toMatch(/from\s+['"]node:/);
  });

  test.each([
    ['bell-curve-weights'],
    ['taylor-zoom'],
    ['zigzag-vs-matrix'],
    ['triangle-tolerance'],
    ['traverse-vs-network'],
    ['distance-scaling'],
    ['qr-precision-digits'],
    ['lm-damping-leash'],
    ['irls-weights'],
  ])('%s uses unified card border, radius, and muted label color', (kind) => {
    const figure = mountSingleVisual(kind);
    const svg = assertStrictSvg(figure);
    const style = svg.getAttribute('style') ?? '';
    expect(style).toContain('border:1px solid #d8dfda');
    expect(style).toContain('border-radius:10px');
    expect(style).toContain('Roboto');
    expect(new XMLSerializer().serializeToString(svg)).toContain('#526159');
  });

  test('loss-slider uses distinct non-duplicate colors, dashed Huber, and target ring at (4, 9.0)', () => {
    const figure = mountSingleVisual('loss-slider');
    const svg = assertStrictSvg(figure);

    const l2Line = svg.querySelector('[data-role="curve-l2"]');
    const huberLine = svg.querySelector('[data-role="curve-huber"]');
    const l1Line = svg.querySelector('[data-role="curve-l1"]');
    const outlierDot = svg.querySelector('[data-role="outlier-point"]');
    const targetRing = svg.querySelector('[data-role="target-ring"]');

    expect(l2Line).not.toBeNull();
    expect(huberLine).not.toBeNull();
    expect(l1Line).not.toBeNull();
    expect(outlierDot).not.toBeNull();
    expect(targetRing).not.toBeNull();

    const l2Color = l2Line!.getAttribute('stroke')?.toLowerCase();
    const huberColor = huberLine!.getAttribute('stroke')?.toLowerCase();
    const l1Color = l1Line!.getAttribute('stroke')?.toLowerCase();
    const outlierColor = outlierDot!.getAttribute('fill')?.toLowerCase();

    // Every series/marker must have a unique color (no duplicate red)
    const uniqueColors = new Set([l2Color, huberColor, l1Color, outlierColor]);
    expect(uniqueColors.size).toBe(4);
    expect(huberLine!.getAttribute('stroke-dasharray')).toBeTruthy();
    expect(targetRing!.getAttribute('fill')).toBe('none');
  });

  test('bell-curve-weights shows compact legend, Y-axis captions, and flips tight-tolerance callout left', () => {
    const figure = mountSingleVisual('bell-curve-weights');
    const svg = assertStrictSvg(figure);
    const legend = svg.querySelector('[aria-label="Legend"]');
    expect(legend).not.toBeNull();
    expect(legend!.textContent).toContain('Active tol');
    expect(legend!.textContent).toContain('Ref 0.25 m');
    expect(legend!.textContent).toContain('Sample r = +0.20 m');

    const text = svg.textContent ?? '';
    expect(text).toContain('density');
    expect(text).toContain('penalty');

    // Tight tolerance (0.05) should keep capped callout anchored to the left
    const slider = figure.querySelector('input[type="range"]') as HTMLInputElement;
    slider.value = '0.05';
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    const tightSvg = assertStrictSvg(figure);
    const callout = tightSvg.querySelector('[data-role="penalty-callout"]');
    expect(callout).not.toBeNull();
    expect(callout!.getAttribute('text-anchor')).toBe('end');
  });

  test('taylor-zoom includes top legend, crosshairs through (1, 1), axis labels, and inset gap bar', () => {
    const figure = mountSingleVisual('taylor-zoom');
    const svg = assertStrictSvg(figure);
    const legend = svg.querySelector('[aria-label="Legend"]');
    expect(legend).not.toBeNull();
    expect(legend!.textContent).toContain('y = x²');
    expect(legend!.textContent).toContain('tangent y = 2x - 1');
    expect(legend!.textContent).toContain('gap');

    expect(svg.querySelectorAll('[data-role="crosshair"]').length).toBe(2);
    const gapBar = svg.querySelector('[data-role="gap-bar"]');
    expect(gapBar).not.toBeNull();
    // Gap bar should be inset by at least 6px from the right border of the plot (640 - 64 = 576)
    expect(Number(gapBar!.getAttribute('x1'))).toBeLessThanOrEqual(570);
  });

  test('degree-slider draws true parabola and vertical guide at x = 0.5 with marker', () => {
    const figure = mountSingleVisual('degree-slider');
    const svg = assertStrictSvg(figure);
    const trueCurve = svg.querySelector('[data-role="true-curve"]');
    const guideLine = svg.querySelector('[data-role="guide-line"]');
    const trueMarker = svg.querySelector('[data-role="true-marker"]');

    expect(trueCurve).not.toBeNull();
    expect(trueCurve!.getAttribute('stroke-dasharray')).toBeTruthy();
    expect(guideLine).not.toBeNull();
    expect(trueMarker).not.toBeNull();
  });

  test('traverse-closure includes Misclosure in legend, leg arrows, and magnified shift vectors', () => {
    const figure = mountSingleVisual('traverse-closure');
    const svg = assertStrictSvg(figure);

    const legend = svg.querySelector('[aria-label="Legend"]');
    expect(legend).not.toBeNull();
    expect(legend!.textContent).toContain('Misclosure');
    expect(svg.querySelectorAll('[data-role="leg-arrow"]').length).toBe(4);
    // Only the 3 moving stations (B, C, D) get blue shift arrows; A_end → A is shown by misclosure
    expect(svg.querySelectorAll('[data-role="shift-vector"]').length).toBe(3);
    expect(svg.querySelector('[data-role="scale-badge"]')?.textContent ?? '').toMatch(/Shifts\s*×\d+/);
  });

  test('rigid-fenceline shows unique legend colors, clear P3 offset label, and truthful ×4 shift indicators', () => {
    const figure = mountSingleVisual('rigid-fenceline');
    const svg = assertStrictSvg(figure);

    const legend = svg.querySelector('[aria-label="Legend"]');
    expect(legend).not.toBeNull();
    expect(legend!.textContent).toContain('Title plan');
    expect(legend!.textContent).toContain('Fitted pegs');
    expect(legend!.textContent).toContain('Bumped peg');
    expect(legend!.textContent).toContain('P3 offset');
    expect(legend!.textContent).toContain('Shift ×4');

    // Collect every swatch color inside the legend (lines, circles, polygons) and verify zero duplicates / zero near-red duplicates
    const swatchColors = Array.from(legend!.querySelectorAll('line, circle, polygon'))
      .map((el) => (el.getAttribute('stroke') || el.getAttribute('fill') || '').toLowerCase())
      .filter((c) => c && c !== 'none');
    const uniqueSwatchColors = new Set(swatchColors);
    // Expect 5 distinct items: muted gray, teal, bright red, amber, cobalt blue
    expect(uniqueSwatchColors.size).toBe(5);
    expect(uniqueSwatchColors.has('#b42318')).toBe(false);
    expect(uniqueSwatchColors.has('#dc2626')).toBe(true);
    expect(uniqueSwatchColors.has('#d97706')).toBe(true);

    // Confirm on-chart misclosure/P3 offset line matches the non-red amber swatch
    expect(svg.querySelector('[data-role="misclosure"]')?.getAttribute('stroke')?.toLowerCase()).toBe('#d97706');

    const badge = svg.querySelector('[data-role="scale-badge"]');
    expect(badge).not.toBeNull();
    expect(badge!.textContent).toBe('Peg shifts ×4');
    expect(svg.querySelectorAll('[data-role="shift-vector"]').length).toBeGreaterThanOrEqual(3);
    expect(svg.querySelectorAll('[data-role="offset-bar"]').length).toBe(4);
    expect(svg.querySelector('[data-role="offset-strip"]')?.textContent ?? '').toContain('0 – 2.00 m uniform bar scale');
  });

  test('zigzag-vs-matrix labels equal-error contours, numbers steps 1-3, and adds jump arrowhead', () => {
    const figure = mountSingleVisual('zigzag-vs-matrix');
    const svg = assertStrictSvg(figure);
    const text = svg.textContent ?? '';
    expect(text).toContain('equal-error contours');
    expect(svg.querySelectorAll('[data-role="step-label"]').length).toBeGreaterThanOrEqual(3);

    const matrixBtn = figure.querySelector('button[data-mode="matrix"]') as HTMLButtonElement;
    matrixBtn.click();
    const matrixSvg = assertStrictSvg(figure);
    expect(matrixSvg.querySelector('[data-role="jump-arrow"]')).not.toBeNull();
  });

  test('triangle-tolerance updates live right-triangle and residual bars when sliders or lock change', () => {
    const figure = mountSingleVisual('triangle-tolerance');
    const svg = assertStrictSvg(figure);
    const sliders = Array.from(figure.querySelectorAll('input[type="range"]')) as HTMLInputElement[];
    const lockToggle = figure.querySelector('input[type="checkbox"]') as HTMLInputElement;
    expect(sliders.length).toBe(2);
    expect(lockToggle).not.toBeNull();
    expect(svg.querySelectorAll('[data-role="residual-bar"]').length).toBe(3);

    const initialSvg = new XMLSerializer().serializeToString(svg);
    const initialSummary = figure.querySelector('.docs-figure-summary')?.textContent ?? '';
    expect(initialSummary).toContain('a:');
    expect(initialSummary).toContain('b:');
    expect(initialSummary).toContain('c:');

    // Tighten side a tolerance and loosen side b tolerance
    sliders[0]!.value = '0.02';
    sliders[0]!.dispatchEvent(new Event('input', { bubbles: true }));
    sliders[1]!.value = '0.20';
    sliders[1]!.dispatchEvent(new Event('input', { bubbles: true }));
    const tightSvg = new XMLSerializer().serializeToString(assertStrictSvg(figure));
    const tightSummary = figure.querySelector('.docs-figure-summary')?.textContent ?? '';
    expect(tightSvg).not.toBe(initialSvg);
    expect(tightSummary).not.toBe(initialSummary);

    // Toggle lock diagonal c
    lockToggle.checked = true;
    lockToggle.dispatchEvent(new Event('change', { bubbles: true }));
    const lockedSvg = new XMLSerializer().serializeToString(assertStrictSvg(figure));
    const lockedSummary = figure.querySelector('.docs-figure-summary')?.textContent ?? '';
    expect(lockedSvg).not.toBe(tightSvg);
    expect(lockedSummary).toContain('5.000');

    // Verify distinct legend colors
    const legend = assertStrictSvg(figure).querySelector('[aria-label="Legend"]');
    expect(legend).not.toBeNull();
    const swatchColors = Array.from(legend!.querySelectorAll('line, rect, circle, polygon'))
      .map((el) => (el.getAttribute('stroke') || el.getAttribute('fill') || '').toLowerCase())
      .filter((c) => c && c !== 'none');
    expect(new Set(swatchColors).size).toBe(swatchColors.length);
  });

  test('traverse-vs-network renders two panels comparing 4-leg loop and diagonal cross-tie with distinct legend colors', () => {
    const figure = mountSingleVisual('traverse-vs-network');
    const svg = assertStrictSvg(figure);
    const text = svg.textContent ?? '';
    expect(text).toContain('adjustTraverse');
    expect(text).toContain('adjustNetwork');
    expect(text).toContain('max 2 legs');
    expect(text).toContain('3 legs');
    expect(svg.querySelector('[data-role="cross-tie"]')).not.toBeNull();

    const legend = svg.querySelector('[aria-label="Legend"]');
    expect(legend).not.toBeNull();
    const swatchColors = Array.from(legend!.querySelectorAll('line, rect, circle, polygon'))
      .map((el) => (el.getAttribute('stroke') || el.getAttribute('fill') || '').toLowerCase())
      .filter((c) => c && c !== 'none');
    expect(new Set(swatchColors).size).toBe(swatchColors.length);
    expect(swatchColors.length).toBeGreaterThanOrEqual(3);
  });

  test('distance-scaling toggles between absolute and proportional with live adjustTraverse mm bars', () => {
    const figure = mountSingleVisual('distance-scaling');
    const buttons = Array.from(figure.querySelectorAll('button[data-scaling]')) as HTMLButtonElement[];
    expect(buttons.map((b) => b.dataset.scaling)).toEqual(['absolute', 'proportional']);

    const absSvg = new XMLSerializer().serializeToString(assertStrictSvg(figure));
    const absSummary = figure.querySelector('.docs-figure-summary')?.textContent ?? '';
    expect(absSummary).toContain('100.0 mm');
    expect(assertStrictSvg(figure).querySelectorAll('[data-role="correction-bar"]').length).toBe(2);

    const propBtn = buttons.find((b) => b.dataset.scaling === 'proportional')!;
    propBtn.click();
    const propSvg = new XMLSerializer().serializeToString(assertStrictSvg(figure));
    const propSummary = figure.querySelector('.docs-figure-summary')?.textContent ?? '';
    expect(propSvg).not.toBe(absSvg);
    expect(propBtn.getAttribute('aria-pressed')).toBe('true');
    // Real adjustTraverse proportional scaling on 20 m + 500 m gives ~0.3 mm / ~199.7 mm
    expect(propSummary).toContain('0.3 mm');
    expect(propSummary).toContain('199.7 mm');

    const legend = assertStrictSvg(figure).querySelector('[aria-label="Legend"]');
    expect(legend).not.toBeNull();
    const swatchColors = Array.from(legend!.querySelectorAll('line, rect, circle, polygon'))
      .map((el) => (el.getAttribute('stroke') || el.getAttribute('fill') || '').toLowerCase())
      .filter((c) => c && c !== 'none');
    expect(new Set(swatchColors).size).toBe(swatchColors.length);
  });

  test('qr-precision-digits shows 16 digit slots for Householder QR (6/10) vs Normal Equations (12/4)', () => {
    const figure = mountSingleVisual('qr-precision-digits');
    const svg = assertStrictSvg(figure);
    expect(svg.querySelectorAll('[data-role="digit-slot"]').length).toBe(32);
    const text = svg.textContent ?? '';
    expect(text).toContain('Householder QR');
    expect(text).toContain('Normal Equations');
    expect(text).toContain('6');
    expect(text).toContain('10');
    expect(text).toContain('12');
    expect(text).toContain('4');

    const legend = svg.querySelector('[aria-label="Legend"]');
    expect(legend).not.toBeNull();
    const swatchColors = Array.from(legend!.querySelectorAll('line, rect, circle, polygon'))
      .map((el) => (el.getAttribute('stroke') || el.getAttribute('fill') || '').toLowerCase())
      .filter((c) => c && c !== 'none');
    expect(new Set(swatchColors).size).toBe(swatchColors.length);
    expect(swatchColors.length).toBe(2);
  });

  test('lm-damping-leash moves candidate step and switches Overshoot vs Accepted badge with lambda slider', () => {
    const figure = mountSingleVisual('lm-damping-leash');
    const slider = figure.querySelector('input[type="range"]') as HTMLInputElement;
    expect(slider).not.toBeNull();

    // Small lambda -> bold overshoot jump
    slider.value = slider.min;
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    const lowSvg = assertStrictSvg(figure);
    const lowSerialized = new XMLSerializer().serializeToString(lowSvg);
    const lowBadge = lowSvg.querySelector('[data-role="step-badge"]')?.textContent ?? '';
    expect(lowBadge).toContain('Overshoot');

    // Large lambda -> short safe accepted step
    slider.value = slider.max;
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    const highSvg = assertStrictSvg(figure);
    const highSerialized = new XMLSerializer().serializeToString(highSvg);
    const highBadge = highSvg.querySelector('[data-role="step-badge"]')?.textContent ?? '';
    expect(highSerialized).not.toBe(lowSerialized);
    expect(highBadge).toContain('Accepted');

    const legend = highSvg.querySelector('[aria-label="Legend"]');
    expect(legend).not.toBeNull();
    const swatchColors = Array.from(legend!.querySelectorAll('line, rect, circle, polygon'))
      .map((el) => (el.getAttribute('stroke') || el.getAttribute('fill') || '').toLowerCase())
      .filter((c) => c && c !== 'none');
    expect(new Set(swatchColors).size).toBe(swatchColors.length);
  });

  test('irls-weights renders penalty and weight panels with L2, Huber, L1 colors and u=10 callout', () => {
    const figure = mountSingleVisual('irls-weights');
    const svg = assertStrictSvg(figure);
    const text = svg.textContent ?? '';
    expect(text).toContain('Residual penalty');
    expect(text).toContain('IRLS weight');
    expect(text).toContain('1.0');
    expect(text).toContain('0.13');
    expect(text).toContain('0.10');

    const legend = svg.querySelector('[aria-label="Legend"]');
    expect(legend).not.toBeNull();
    const swatchColors = Array.from(legend!.querySelectorAll('line, rect, circle, polygon'))
      .map((el) => (el.getAttribute('stroke') || el.getAttribute('fill') || '').toLowerCase())
      .filter((c) => c && c !== 'none');
    expect(new Set(swatchColors).size).toBe(3);
    expect(swatchColors).toContain('#2563eb');
    expect(swatchColors).toContain('#d97706');
    expect(swatchColors).toContain('#0f6b53');
  });
});
