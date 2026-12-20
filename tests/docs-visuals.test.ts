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
  ])('mounts %s with valid strict XML 1.0 SVG and zero NaN/Infinity', (kind) => {
    const figure = mountSingleVisual(kind);
    const svg = assertStrictSvg(figure);
    expect(svg.getAttribute('viewBox')).toBeTruthy();
    expect(svg.getAttribute('role')).toBe('img');
    expect(figure.querySelector('.docs-figure-summary')).not.toBeNull();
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
    ['learn-loss.html', 'loss-slider'],
    ['learn-curves.html', 'degree-slider'],
    ['learn-surveying.html', 'traverse-closure'],
    ['learn-shapes.html', 'rigid-fenceline'],
  ])('%s embeds data-visual="%s" and loads docs-visuals.js', (filename, visualKey) => {
    const html = readFileSync(resolve(REPO_ROOT, 'docs', filename), 'utf8');
    expect(html).toContain(`data-visual="${visualKey}"`);
    expect(html).toContain('src="./playground/docs-visuals.js"');
  });

  test('docs-visuals.js avoids innerHTML, eval, new Function, and Node imports', () => {
    const source = readFileSync(resolve(REPO_ROOT, 'docs', 'playground', 'docs-visuals.js'), 'utf8');
    expect(source).not.toMatch(/\.innerHTML\b/);
    expect(source).not.toMatch(/\beval\s*\(/);
    expect(source).not.toMatch(/\bnew\s+Function\s*\(/);
    expect(source).not.toMatch(/from\s+['"]node:/);
  });
});
