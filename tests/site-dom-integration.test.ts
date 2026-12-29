// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeEach, describe, expect, test } from 'vitest';
import {
  FORMULA_PRESETS,
  mountShapesCurvesTabs,
} from '../docs/playground/shapes-curves-demos.js';
import { D_MMSS_HINT_TEXT, mountSurveyingTabs } from '../docs/playground/surveying-demos.js';

const REPO_ROOT = resolve(import.meta.dirname, '..');
const PLAYGROUND_VUE = readFileSync(
  resolve(REPO_ROOT, 'docs', '.vitepress', 'theme', 'components', 'PlaygroundApp.vue'),
  'utf8',
);

/** Match DMS bearing display format `D° MM’ SS”` (optionally prefixed with `+` or `-` and 0.1" fraction). */
const DMS_DISPLAY_PATTERN = /[+-]?\d+° \d{2}’ \d{2}(?:\.\d)?”/;

/**
 * Extract the `<template>` markup from `PlaygroundApp.vue`, strip Vue wrapper
 * tags (`<ClientOnly>`), and mount both playground modules in `happy-dom`.
 */
function mountShowcaseSite(): void {
  const templateMatch = PLAYGROUND_VUE.match(/<template>([\s\S]*)<\/template>/);
  expect(templateMatch).not.toBeNull();

  const rawHtml = templateMatch![1]
    .replace(/<\/?ClientOnly>/g, '')
    .replace(/v\{\{\s*VERSION\s*\}\}/g, 'v1.1.1');
  const parsed = new DOMParser().parseFromString(
    `<!DOCTYPE html><html><body>${rawHtml}</body></html>`,
    'text/html',
  );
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

  test('tabs appear in requested order with Line & Curve Fit active by default', () => {
    const tabs = Array.from(document.querySelectorAll('.playground-tablist [role="tab"]'));
    expect(tabs.map((t) => t.textContent?.trim())).toEqual([
      'Line & Curve Fit',
      'Traverse',
      'Network',
      'Fenceline Fit',
      'Right Triangle',
      'Formula Examples',
    ]);
    expect(tabs[0]?.id).toBe('calc-tab-curves');
    expect(tabs[0]?.getAttribute('aria-selected')).toBe('true');
    for (const tab of tabs.slice(1)) {
      expect(tab.getAttribute('aria-selected')).toBe('false');
    }

    const curvesPanel = document.getElementById('calc-panel-curves');
    const trianglePanel = document.getElementById('calc-panel-triangle');
    expect(curvesPanel?.hidden).toBe(false);
    expect(trianglePanel?.hidden).toBe(true);
  });

  test.each([
    ['Line & Curve Fit', 'calc-panel-curves', 'fitLinearL1'],
    ['Traverse', 'calc-panel-traverse', 'adjustTraverse'],
    ['Network', 'calc-panel-network', 'adjustNetwork'],
    ['Fenceline Fit', 'calc-panel-polygon', 'fitPolygon'],
    ['Right Triangle', 'calc-panel-triangle', 'adjustRightTriangle'],
    ['Formula Examples', 'calc-panel-formulas', 'adjust('],
  ])('tab "%s" has a collapsible Show code widget with Copy code button and live JS snippet', (_name, panelId, expectedToken) => {
    const panel = document.getElementById(panelId)!;
    const toggleBtn = panel.querySelector('.show-code-toggle') as HTMLButtonElement | null;
    const codePanel = panel.querySelector('.show-code-panel') as HTMLElement | null;
    const copyBtn = panel.querySelector('.show-code-copy') as HTMLButtonElement | null;
    const codeEl = panel.querySelector('.show-code-panel pre code') as HTMLElement | null;

    expect(toggleBtn).not.toBeNull();
    expect(codePanel).not.toBeNull();
    expect(copyBtn).not.toBeNull();
    expect(codeEl).not.toBeNull();

    // Collapsed by default
    expect(codePanel!.hidden).toBe(true);
    expect(toggleBtn!.getAttribute('aria-expanded')).toBe('false');
    expect(toggleBtn!.textContent?.trim()).toBe('Show code');

    // Expand
    toggleBtn!.click();
    expect(codePanel!.hidden).toBe(false);
    expect(toggleBtn!.getAttribute('aria-expanded')).toBe('true');
    expect(toggleBtn!.textContent?.trim()).toBe('Hide code');
    expect(codeEl!.textContent).toContain("from 'least-squares-plus'");
    expect(codeEl!.textContent).toContain(expectedToken);

    // Collapse again
    toggleBtn!.click();
    expect(codePanel!.hidden).toBe(true);
    expect(toggleBtn!.getAttribute('aria-expanded')).toBe('false');
  });

  test('Show code snippets update live when controls change across calculators', () => {
    // Line & Curve Fit: switch model to polynomial degree 5
    const curvesPanel = document.getElementById('calc-panel-curves')!;
    (curvesPanel.querySelector('.show-code-toggle') as HTMLButtonElement).click();
    const curvesCode = curvesPanel.querySelector('.show-code-panel pre code')!;
    const modelSelect = curvesPanel.querySelector('#curve-model-select') as HTMLSelectElement;
    const degreeSlider = curvesPanel.querySelector('#curve-degree-slider') as HTMLInputElement;
    expect(degreeSlider.max).toBe('6');
    modelSelect.value = 'polynomial';
    dispatchControlEvent(modelSelect, 'change');
    degreeSlider.value = '5';
    dispatchControlEvent(degreeSlider, 'input');
    expect(curvesCode.textContent).toContain('fitPolynomial');
    expect(curvesCode.textContent).toContain('degree: 5');

    // Traverse: toggle lockBearings and switch to decimal degrees
    const travPanel = document.getElementById('calc-panel-traverse')!;
    (travPanel.querySelector('.show-code-toggle') as HTMLButtonElement).click();
    const travCode = travPanel.querySelector('.show-code-panel pre code')!;
    expect(travCode.textContent).toContain('dms(');
    const travDms = travPanel.querySelector('#trav-dms') as HTMLSelectElement;
    const travLock = travPanel.querySelector('#trav-lock-brg') as HTMLInputElement;
    const travScale = travPanel.querySelector('#trav-scaling') as HTMLSelectElement;
    travDms.value = 'deg';
    dispatchControlEvent(travDms, 'change');
    travLock.checked = true;
    dispatchControlEvent(travLock, 'change');
    travScale.value = 'proportional';
    dispatchControlEvent(travScale, 'change');
    expect(travCode.textContent).not.toContain('dms(');
    expect(travCode.textContent).toContain('lockBearings: true');
    expect(travCode.textContent).toContain("distanceScaling: 'proportional'");

    // Right Triangle: change side a value and loss mode
    const triPanel = document.getElementById('calc-panel-triangle')!;
    (triPanel.querySelector('.show-code-toggle') as HTMLButtonElement).click();
    const triCode = triPanel.querySelector('.show-code-panel pre code')!;
    const triA = triPanel.querySelector('#tri-a-val') as HTMLInputElement;
    triA.value = '3.5';
    dispatchControlEvent(triA, 'input');
    expect(triCode.textContent).toContain('value: 3.5');
    (triPanel.querySelector('[data-loss="l1"]') as HTMLButtonElement).click();
    expect(triCode.textContent).toContain("loss: 'l1'");
  });

  test('Formula Examples buttons switch code snippet and editable rows across all 3 presets', () => {
    const panel = document.getElementById('calc-panel-formulas')!;
    const toggleBtn = panel.querySelector('.show-code-toggle') as HTMLButtonElement;
    toggleBtn.click();
    const snippetCode = panel.querySelector('.show-code-panel pre code') as HTMLElement;
    const tbody = panel.querySelector('tbody') as HTMLTableSectionElement;

    const presetIds = Object.keys(FORMULA_PRESETS) as Array<keyof typeof FORMULA_PRESETS>;
    expect(presetIds).toEqual(['right-triangle', 'rectangle', 'elevation-loop']);

    const seenSnippets = new Set<string>();
    for (const presetId of presetIds) {
      const btn = panel.querySelector(`.demo-presets [data-preset-id="${presetId}"]`) as HTMLButtonElement | null;
      expect(btn).not.toBeNull();
      btn!.click();
      expect(btn!.getAttribute('aria-pressed')).toBe('true');

      const preset = FORMULA_PRESETS[presetId];
      expect(snippetCode.textContent).toContain("from 'least-squares-plus'");
      expect(snippetCode.textContent).toContain('adjust(');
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

    // Editing a value updates the live snippet
    const firstInput = tbody.querySelector('tr input') as HTMLInputElement;
    firstInput.value = '1.99';
    dispatchControlEvent(firstInput, 'input');
    expect(snippetCode.textContent).toContain('1.99');
  });

  test('concepts grid stays at 6 cards and Card 03, README.md, and api.html explain Huber k=1.345', () => {
    const cards = Array.from(document.querySelectorAll('.concepts-grid .concept-card'));
    expect(cards.length).toBe(6);

    const card03Text = cards[2]?.textContent ?? '';
    expect(card03Text).toMatch(/L2 vs L1 vs Huber/i);
    expect(card03Text).toMatch(/small/i);
    expect(card03Text).toMatch(/L2/);
    expect(card03Text).toMatch(/L1/);
    expect(card03Text).toMatch(/1\.345/);
    expect(card03Text).toMatch(/cutoff\s+k/i);

    const readme = readFileSync(resolve(REPO_ROOT, 'README.md'), 'utf8');
    expect(readme).toMatch(/Huber[\s\S]{0,200}1\.345[\s\S]{0,200}small[\s\S]{0,200}L2[\s\S]{0,200}L1/i);

    const apiMd = readFileSync(resolve(REPO_ROOT, 'docs', 'api.md'), 'utf8');
    expect(apiMd).toMatch(/blends L2 for small errors with L1 past cutoff `k = 1\.345`/i);
  });

  test('inline demo explanations appear in Line & Curve Fit, Traverse, Network, and Fenceline Fit', () => {
    // Line & Curve Fit: polynomial degree hint + coefficients order hint
    const curvesPanel = document.getElementById('calc-panel-curves')!;
    const modelSelect = curvesPanel.querySelector('#curve-model-select') as HTMLSelectElement;
    const curvesDegreeHint = curvesPanel.querySelector('.demo-degree-hint') as HTMLElement | null;
    expect(curvesDegreeHint).not.toBeNull();
    expect(curvesDegreeHint!.hidden).toBe(true);

    modelSelect.value = 'polynomial';
    dispatchControlEvent(modelSelect, 'change');
    expect(curvesDegreeHint!.hidden).toBe(false);
    expect(curvesDegreeHint!.textContent).toMatch(/degree \+ 1/i);
    expect(curvesDegreeHint!.textContent).toMatch(/overfit/i);

    const curvesPanelText = curvesPanel.textContent ?? '';
    expect(curvesPanelText).toMatch(/highest-power-first/i);
    expect(curvesPanelText).toMatch(/ascending/i);
    expect(curvesPanelText).toContain('fitPolynomial()');

    // Traverse: misclosure + D.MMSS hints
    const travText = document.getElementById('calc-panel-traverse')!.textContent ?? '';
    expect(travText).toMatch(/misclosure is how far/i);
    expect(travText).toMatch(/D\.MMSS/i);
    expect(travText).toContain('dms()');
    expect(travText).toContain('toDms()');

    // Network: D.MMSS hint
    const netText = document.getElementById('calc-panel-network')!.textContent ?? '';
    expect(netText).toMatch(/D\.MMSS/i);
    expect(netText).toContain('dms()');

    // Fenceline Fit: rigid fit hint
    const polyText = document.getElementById('calc-panel-polygon')!.textContent ?? '';
    expect(polyText).toMatch(/rigid fit/i);
    expect(polyText).toMatch(/without stretching/i);
  });

  test('Line & Curve Fit polynomial loss selector shows only in polynomial mode and updates fit + Show code', () => {
    const panel = document.getElementById('calc-panel-curves')!;
    const modelSelect = panel.querySelector('#curve-model-select') as HTMLSelectElement;
    const lossSelect = panel.querySelector('#curve-loss-select') as HTMLSelectElement | null;
    expect(lossSelect).not.toBeNull();
    const lossWrap = lossSelect!.closest('.demo-inline-field') as HTMLElement;
    const textarea = panel.querySelector('#curve-paste-input') as HTMLTextAreaElement;
    const statusEl = panel.querySelector('.tri-status') as HTMLElement;

    (panel.querySelector('.show-code-toggle') as HTMLButtonElement).click();
    const snippetCode = panel.querySelector('.show-code-panel pre code')!;

    // Hidden in linear modes (default linear-l1, linear-l2, linear-huber)
    for (const linearModel of ['linear-l1', 'linear-l2', 'linear-huber']) {
      modelSelect.value = linearModel;
      dispatchControlEvent(modelSelect, 'change');
      expect(lossWrap.hidden).toBe(true);
    }

    // Visible in polynomial mode and defaults to l2
    textarea.value = [
      'x\ty\tTolerance',
      '0\t1.0\t0.15',
      '1\t2.0\t0.15',
      '2\t5.0\t0.15',
      '3\t10.0\t0.15',
      '4\t35.0\t0.15', // outlier
      '5\t26.0\t0.15',
      '6\t37.0\t0.15',
    ].join('\n');
    modelSelect.value = 'polynomial';
    dispatchControlEvent(modelSelect, 'change');
    expect(lossWrap.hidden).toBe(false);
    expect(lossSelect!.value).toBe('l2');
    expect(snippetCode.textContent).toContain("loss: 'l2'");
    const l2Status = statusEl.textContent ?? '';

    // Switching l2 -> l1 updates fit output and snippet
    lossSelect!.value = 'l1';
    dispatchControlEvent(lossSelect!, 'change');
    expect(snippetCode.textContent).toContain("loss: 'l1'");
    const l1Status = statusEl.textContent ?? '';
    expect(l1Status).not.toBe(l2Status);

    // Switching l1 -> huber updates snippet
    lossSelect!.value = 'huber';
    dispatchControlEvent(lossSelect!, 'change');
    expect(snippetCode.textContent).toContain("loss: { type: 'huber', k: 1.345 }");

    // Switching back to linear hides the selector again
    modelSelect.value = 'linear-l2';
    dispatchControlEvent(modelSelect, 'change');
    expect(lossWrap.hidden).toBe(true);
  });

  test.each([
    ['Traverse', 'calc-panel-traverse', '#trav-dms'],
    ['Network', 'calc-panel-network', '#net-dms'],
  ])('%s uses shared D_MMSS_HINT_TEXT and toggles hint off for Decimal degrees', (_name, panelId, selectId) => {
    const panel = document.getElementById(panelId)!;
    const dmsSelect = panel.querySelector(selectId) as HTMLSelectElement;
    const dmsHint = panel.querySelector('.demo-dms-hint') as HTMLElement | null;

    expect(dmsHint).not.toBeNull();
    expect(dmsHint!.textContent).toBe(D_MMSS_HINT_TEXT);
    expect(dmsHint!.hidden).toBe(false);

    dmsSelect.value = 'deg';
    dispatchControlEvent(dmsSelect, 'change');
    expect(dmsHint!.hidden).toBe(true);

    dmsSelect.value = 'dms';
    dispatchControlEvent(dmsSelect, 'change');
    expect(dmsHint!.hidden).toBe(false);
  });

  describe('accessible Tab-inserts-tab in calculator textareas', () => {
    function dispatchKey(
      el: HTMLTextAreaElement,
      key: string,
      modifiers: Partial<{ shiftKey: boolean; ctrlKey: boolean; altKey: boolean; metaKey: boolean }> = {},
    ): KeyboardEvent {
      const event = new KeyboardEvent('keydown', {
        key,
        bubbles: true,
        cancelable: true,
        ...modifiers,
      });
      el.dispatchEvent(event);
      return event;
    }

    test.each([
      'poly-paste-input',
      'curve-paste-input',
      'trav-legs-input',
      'net-fixed-input',
      'net-legs-input',
    ])('%s has an aria-describedby hint explaining Tab and Esc', (textareaId) => {
      const textarea = document.getElementById(textareaId) as HTMLTextAreaElement | null;
      expect(textarea).not.toBeNull();

      const describedBy = textarea!.getAttribute('aria-describedby');
      expect(describedBy).toBeTruthy();
      const hintIds = describedBy!.trim().split(/\s+/);
      const hintTexts = hintIds
        .map((id) => document.getElementById(id)?.textContent ?? '')
        .join(' ');
      expect(hintTexts).toMatch(/Tab/i);
      expect(hintTexts).toMatch(/Esc/i);
    });

    test.each([
      'poly-paste-input',
      'curve-paste-input',
      'trav-legs-input',
      'net-fixed-input',
      'net-legs-input',
    ])('%s inserts a literal tab at the caret and fires a bubbling input event', (textareaId) => {
      const textarea = document.getElementById(textareaId) as HTMLTextAreaElement;
      textarea.value = 'ab';
      textarea.setSelectionRange(1, 1);

      let inputEvents = 0;
      const onInput = () => {
        inputEvents += 1;
      };
      textarea.addEventListener('input', onInput);

      const event = dispatchKey(textarea, 'Tab');
      textarea.removeEventListener('input', onInput);

      expect(event.defaultPrevented).toBe(true);
      expect(textarea.value).toBe('a\tb');
      expect(textarea.selectionStart).toBe(2);
      expect(textarea.selectionEnd).toBe(2);
      expect(inputEvents).toBe(1);
    });

    test('Tab replaces selected text range and preserves surrounding text', () => {
      const textarea = document.getElementById('trav-legs-input') as HTMLTextAreaElement;
      textarea.value = '90, 100';
      textarea.setSelectionRange(2, 4);

      const event = dispatchKey(textarea, 'Tab');
      expect(event.defaultPrevented).toBe(true);
      expect(textarea.value).toBe('90\t100');
      expect(textarea.selectionStart).toBe(3);
      expect(textarea.selectionEnd).toBe(3);
    });

    test.each([
      ['Shift+Tab', { shiftKey: true }],
      ['Ctrl+Tab', { ctrlKey: true }],
      ['Alt+Tab', { altKey: true }],
      ['Meta+Tab', { metaKey: true }],
    ])('%s is not intercepted and leaves text unchanged', (_label, modifiers) => {
      const textarea = document.getElementById('poly-paste-input') as HTMLTextAreaElement;
      textarea.value = 'ab';
      textarea.setSelectionRange(1, 1);

      const event = dispatchKey(textarea, 'Tab', modifiers);
      expect(event.defaultPrevented).toBe(false);
      expect(textarea.value).toBe('ab');
    });

    test('Escape releases the next Tab without preventing default or inserting a tab, then re-arms', () => {
      const textarea = document.getElementById('curve-paste-input') as HTMLTextAreaElement;
      textarea.value = '1 2';
      textarea.setSelectionRange(1, 1);

      dispatchKey(textarea, 'Escape');
      const releasedTab = dispatchKey(textarea, 'Tab');
      expect(releasedTab.defaultPrevented).toBe(false);
      expect(textarea.value).toBe('1 2');

      // Next Tab after the released Tab inserts a tab again.
      const rearmedTab = dispatchKey(textarea, 'Tab');
      expect(rearmedTab.defaultPrevented).toBe(true);
      expect(textarea.value).toBe('1\t 2');
    });

    test('typing a non-modifier key or blurring after Escape re-arms Tab insertion', () => {
      const textarea = document.getElementById('net-legs-input') as HTMLTextAreaElement;
      textarea.value = 'A B';
      textarea.setSelectionRange(1, 1);

      // Re-arm via regular keydown
      dispatchKey(textarea, 'Escape');
      dispatchKey(textarea, 'x');
      const tabAfterTyping = dispatchKey(textarea, 'Tab');
      expect(tabAfterTyping.defaultPrevented).toBe(true);
      expect(textarea.value).toBe('A\t B');

      // Re-arm via blur
      dispatchKey(textarea, 'Escape');
      textarea.dispatchEvent(new Event('blur'));
      const tabAfterBlur = dispatchKey(textarea, 'Tab');
      expect(tabAfterBlur.defaultPrevented).toBe(true);
      expect(textarea.value).toBe('A\t\t B');
    });
  });

  test('calculator status footers and stat cards use friendly labels with accessible tooltips', () => {
    const curvesStatus = document.querySelector('#calc-panel-curves .tri-status') as HTMLElement;
    expect(curvesStatus.textContent).toContain('R² =');
    expect(curvesStatus.textContent).toContain('Weighted error:');
    expect(curvesStatus.textContent).toMatch(/Converged \(settled in \d+ steps?\)/);
    expect(curvesStatus.textContent).not.toMatch(/cost-tolerance|step-tolerance|gradient-tolerance|\biters\b/);

    const curveTips = Array.from(curvesStatus.querySelectorAll('.demo-tooltip')) as HTMLElement[];
    expect(curveTips.length).toBeGreaterThanOrEqual(3);
    for (const tip of curveTips) {
      expect(tip.dataset.tooltip?.length).toBeGreaterThan(20);
      expect(tip.getAttribute('tabindex')).toBe('0');
      expect(tip.getAttribute('aria-label')).toContain(tip.textContent ?? '');
    }
    expect(curveTips[curveTips.length - 1]?.classList.contains('demo-tooltip--end')).toBe(true);

    // Fenceline, Right Triangle, and Formula Examples also render tooltipped status items.
    for (const panelId of ['calc-panel-polygon', 'calc-panel-triangle', 'calc-panel-formulas']) {
      const statusEl = document.querySelector(`#${panelId} .tri-status`) as HTMLElement;
      expect(statusEl.querySelectorAll('.demo-tooltip').length).toBeGreaterThanOrEqual(2);
      expect(statusEl.textContent).not.toMatch(/\biters\b/);
    }

    // Traverse and Network sigma0 and chi-square metric cards expose tooltips.
    for (const panelId of ['calc-panel-traverse', 'calc-panel-network']) {
      const tips = document.querySelectorAll(`#${panelId} .demo-metrics .demo-tooltip`);
      expect(tips.length).toBeGreaterThanOrEqual(2);
    }
  });

  test('all 6 tabs share a consistent header + Examples bar + controls flow', () => {
    const allPanels = [
      'calc-panel-curves',
      'calc-panel-traverse',
      'calc-panel-network',
      'calc-panel-polygon',
      'calc-panel-triangle',
      'calc-panel-formulas',
    ];
    for (const panelId of allPanels) {
      const panel = document.getElementById(panelId)!;
      const header = panel.querySelector('.playground-panel-header');
      const presetBar = panel.querySelector('.demo-presets');
      expect(header, `${panelId} header`).not.toBeNull();
      expect(presetBar, `${panelId} .demo-presets bar`).not.toBeNull();
      expect(header!.nextElementSibling).toBe(presetBar);
      expect(presetBar!.querySelectorAll('button').length).toBeGreaterThanOrEqual(1);
    }

    // All 4 spreadsheet/table calculators place Copy results for Excel (TSV) in the top-right header.
    for (const panelId of [
      'calc-panel-curves',
      'calc-panel-traverse',
      'calc-panel-network',
      'calc-panel-polygon',
    ]) {
      const copyBtn = document.querySelector(`#${panelId} .playground-panel-header .copy-btn`);
      expect(copyBtn, `${panelId} header copy button`).not.toBeNull();
      expect(copyBtn!.textContent).toBe('Copy results for Excel (TSV)');
    }

    const css = readFileSync(resolve(REPO_ROOT, 'docs', '.vitepress', 'theme', 'custom.css'), 'utf8');
    expect(css).toMatch(/\.tri-status\s*\{[^}]*margin:\s*16px\s+0\s+14px;/);
  });
});
