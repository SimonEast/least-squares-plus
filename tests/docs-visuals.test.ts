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
});
