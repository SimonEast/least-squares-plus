// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, test } from 'vitest';
import {
  FORMULA_PRESETS,
  mountShapesCurvesTabs,
} from '../docs/playground/shapes-curves-demos.js';
import { mountSurveyingTabs } from '../docs/playground/surveying-demos.js';

const REPO_ROOT = resolve(import.meta.dirname, '..');
const SITE_INDEX_HTML = readFileSync(resolve(REPO_ROOT, 'docs', 'index.html'), 'utf8');

/** Match DMS bearing display format `D° MM’ SS”` (optionally prefixed with `+` or `-` and 0.1" fraction). */
const DMS_DISPLAY_PATTERN = /[+-]?\d+° \d{2}’ \d{2}(?:\.\d)?”/;

/**
 * Load `docs/index.html` into the happy-dom document and mount both playground
 * modules exactly as `docs/main.js` does at runtime.
 */
function mountShowcaseSite(): void {
  const htmlWithoutExternalAssets = SITE_INDEX_HTML.replace(
    /<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi,
    '',
  ).replace(/<script\b[^>]*src=["']\.\/main\.js["'][^>]*><\/script>/gi, '');
  const parsed = new DOMParser().parseFromString(htmlWithoutExternalAssets, 'text/html');
  document.head.innerHTML = parsed.head.innerHTML;
  document.body.innerHTML = parsed.body.innerHTML;

  const playgroundCard = document.querySelector('#playground .playground-card');
  expect(playgroundCard).not.toBeNull();
  mountSurveyingTabs(playgroundCard);

  const playgroundEl = document.getElementById('playground');
  expect(playgroundEl).not.toBeNull();
  mountShapesCurvesTabs(playgroundEl);
}

/** Dispatch a standard bubbling DOM event on a form control. */
function dispatchControlEvent(el: Element, type: 'input' | 'change'): void {
  el.dispatchEvent(new Event(type, { bubbles: true }));
}

describe('showcase site DOM integration (happy-dom)', () => {
  beforeEach(() => {
    mountShowcaseSite();
  });

  test.each([
    ['Right Triangle', 'calc-tab-triangle', 'calc-panel-triangle'],
    ['Traverse', 'calc-tab-traverse', 'calc-panel-traverse'],
    ['Network', 'calc-tab-network', 'calc-panel-network'],
    ['Fenceline Fit', 'calc-tab-polygon', 'calc-panel-polygon'],
    ['Line & Curve Fit', 'calc-tab-curves', 'calc-panel-curves'],
    ['Formula Examples', 'calc-tab-formulas', 'calc-panel-formulas'],
  ])('mounts tab "%s" (%s → %s) with non-empty content', (expectedLabel, tabId, panelId) => {
    const tab = document.getElementById(tabId);
    const panel = document.getElementById(panelId);

    expect(tab).not.toBeNull();
    expect(tab?.textContent?.trim()).toBe(expectedLabel);
    expect(tab?.getAttribute('aria-controls')).toBe(panelId);

    expect(panel).not.toBeNull();
    expect(panel?.getAttribute('role')).toBe('tabpanel');
    expect(panel?.children.length).toBeGreaterThan(0);
  });

  test.each([
    ['Right Triangle', 'calc-panel-triangle'],
    ['Traverse', 'calc-panel-traverse'],
    ['Network', 'calc-panel-network'],
    ['Fenceline Fit', 'calc-panel-polygon'],
    ['Line & Curve Fit', 'calc-panel-curves'],
  ])('graphical tab "%s" renders a valid <svg> with geometry and zero <parsererror> nodes', (_name, panelId) => {
    const panel = document.getElementById(panelId);
    expect(panel).not.toBeNull();

    expect(panel?.querySelectorAll('parsererror').length).toBe(0);

    const svg = panel?.querySelector('svg');
    expect(svg).not.toBeNull();

    const geometryCount = svg?.querySelectorAll('polygon, line, circle, polyline').length ?? 0;
    expect(geometryCount).toBeGreaterThan(0);
  });

  test('happy-dom DOMParser detects malformed SVG XML with unescaped quotes in style attribute', () => {
    const malformedSvg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' +
      '<text x="10" y="20" style="font-size: 12px; font-family: "Segoe UI", sans-serif">Label</text>' +
      '</svg>';

    const doc = new DOMParser().parseFromString(malformedSvg, 'image/svg+xml');
    const parserErrors = doc.querySelectorAll('parsererror');

    // Confirm happy-dom flags this as an XML parse error instead of silently accepting it.
    expect(parserErrors.length).toBeGreaterThan(0);
    expect(parserErrors[0]?.textContent).toMatch(/attributes construct error/i);
  });

  test('Line & Curve Fit toggles degree slider visibility and updates equation/table for degree 2 → 3', () => {
    const panel = document.getElementById('calc-panel-curves')!;
    const modelSelect = panel.querySelector('#curve-model-select') as HTMLSelectElement;
    const degreeSlider = panel.querySelector('#curve-degree-slider') as HTMLInputElement;
    const degreeWrap = degreeSlider.closest('.demo-inline-field') as HTMLElement;
    const statusEl = panel.querySelector('.tri-status') as HTMLElement;
    const tbody = panel.querySelector('tbody') as HTMLTableSectionElement;

    // Default model is linear-l1, so the polynomial degree control starts hidden.
    expect(modelSelect.value).toBe('linear-l1');
    expect(degreeWrap.hidden).toBe(true);

    // Switch to polynomial mode → degree slider becomes visible and cubic term not yet present.
    modelSelect.value = 'polynomial';
    dispatchControlEvent(modelSelect, 'change');
    expect(degreeWrap.hidden).toBe(false);

    degreeSlider.value = '2';
    dispatchControlEvent(degreeSlider, 'input');
    const degree2Status = statusEl.textContent ?? '';
    const degree2Rows = Array.from(tbody.querySelectorAll('tr')).map((r) => r.textContent ?? '');
    expect(degree2Status).toContain('x²');
    expect(degree2Status).not.toContain('x³');
    expect(degree2Rows.length).toBeGreaterThan(0);

    // Increase degree 2 → 3 → status equation and fitted table rows both update.
    degreeSlider.value = '3';
    dispatchControlEvent(degreeSlider, 'input');
    const degree3Status = statusEl.textContent ?? '';
    const degree3Rows = Array.from(tbody.querySelectorAll('tr')).map((r) => r.textContent ?? '');
    expect(degree3Status).toContain('x³');
    expect(degree3Status).not.toBe(degree2Status);
    expect(degree3Rows.length).toBe(degree2Rows.length);
    expect(degree3Rows).not.toEqual(degree2Rows);
  });

  test('Traverse and Network display D° MM’ SS” bearings in DMS mode, and Network L2 → L1 updates table and SVG', () => {
    const traversePanel = document.getElementById('calc-panel-traverse')!;
    const traverseDmsCells = Array.from(traversePanel.querySelectorAll('tbody td')).filter((td) =>
      DMS_DISPLAY_PATTERN.test(td.textContent ?? ''),
    );
    expect(traverseDmsCells.length).toBeGreaterThan(0);

    const networkPanel = document.getElementById('calc-panel-network')!;
    const networkDmsCells = Array.from(networkPanel.querySelectorAll('tbody td')).filter((td) =>
      DMS_DISPLAY_PATTERN.test(td.textContent ?? ''),
    );
    expect(networkDmsCells.length).toBeGreaterThan(0);

    const lossSelect = networkPanel.querySelector('#net-loss') as HTMLSelectElement;
    expect(lossSelect.value).toBe('l2');

    const beforeTableText = networkPanel.querySelectorAll('.demo-table-wrap')[1]?.textContent ?? '';
    const beforeSvgMarkup = networkPanel.querySelector('svg')?.outerHTML ?? '';
    expect(beforeTableText.length).toBeGreaterThan(0);
    expect(beforeSvgMarkup.length).toBeGreaterThan(0);

    lossSelect.value = 'l1';
    dispatchControlEvent(lossSelect, 'change');

    const afterTableText = networkPanel.querySelectorAll('.demo-table-wrap')[1]?.textContent ?? '';
    const afterSvgMarkup = networkPanel.querySelector('svg')?.outerHTML ?? '';
    expect(afterTableText).not.toBe(beforeTableText);
    expect(afterSvgMarkup).not.toBe(beforeSvgMarkup);
    expect(networkPanel.querySelectorAll('parsererror').length).toBe(0);
  });

  test('Formula Examples dropdown switches code snippet and editable rows across all 3 presets', () => {
    const panel = document.getElementById('calc-panel-formulas')!;
    const presetSelect = panel.querySelector('#formula-preset-select') as HTMLSelectElement;
    const snippetCode = panel.querySelector('pre code') as HTMLElement;
    const tbody = panel.querySelector('tbody') as HTMLTableSectionElement;

    const presetIds = Object.keys(FORMULA_PRESETS) as Array<keyof typeof FORMULA_PRESETS>;
    expect(presetIds).toEqual(['right-triangle', 'rectangle', 'elevation-loop']);

    const seenSnippets = new Set<string>();
    for (const presetId of presetIds) {
      presetSelect.value = presetId;
      dispatchControlEvent(presetSelect, 'change');

      const preset = FORMULA_PRESETS[presetId];
      expect(snippetCode.textContent).toBe(preset.snippet);
      seenSnippets.add(snippetCode.textContent ?? '');

      const rows = Array.from(tbody.querySelectorAll('tr'));
      expect(rows.length).toBe(preset.fields.length);

      for (let i = 0; i < preset.fields.length; i += 1) {
        const row = rows[i]!;
        const field = preset.fields[i]!;
        const inputs = row.querySelectorAll('input');
        expect(row.querySelector('.tri-side-label')?.textContent).toBe(field.label);
        expect(inputs.length).toBe(2);
        expect(inputs[0]?.value).toBe(String(field.value));
        expect(inputs[1]?.value).toBe(String(field.tolerance));
      }
    }

    expect(seenSnippets.size).toBe(3);
  });
});
