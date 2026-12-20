/**
 * Browser entry script for the least-squares-plus showcase website.
 * Uses only relative ESM imports (`./lib/index.js`) so it works identically
 * on GitHub Pages subpaths (`/least-squares-plus/`) and local preview servers.
 */
import { VERSION, adjustRightTriangle } from './lib/index.js';

const DEFAULT_TRIANGLE = {
  a: { value: 3.0, tolerance: 0.1 },
  b: { value: 4.1, tolerance: 0.1 },
  c: { value: 5.0, tolerance: 0 },
};

/** Format a number with fixed decimals, stripping `-0.000` sign noise. */
function formatNum(value, decimals = 3) {
  const rounded = Math.abs(value) < 10 ** -(decimals + 1) ? 0 : value;
  return rounded.toFixed(decimals);
}

/** Format a residual with an explicit `+` / `-` sign when non-zero. */
function formatResidual(value, decimals = 4) {
  if (Math.abs(value) < 10 ** -(decimals + 1)) {
    return '0.0000';
  }
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(decimals)}`;
}

/* ---------- 1. Version badges ---------- */
const versionBadge = document.getElementById('version-badge');
const footerVersion = document.getElementById('footer-version');
if (versionBadge) versionBadge.textContent = `v${VERSION}`;
if (footerVersion) footerVersion.textContent = `v${VERSION}`;

/* ---------- 2. Accessible tab switching ---------- */
function activateTab(widget, targetId) {
  const tabs = widget.querySelectorAll('[role="tab"]');
  const panels = widget.querySelectorAll('[role="tabpanel"]');

  for (const tab of tabs) {
    const isMatch = tab.getAttribute('data-tab-target') === targetId;
    tab.setAttribute('aria-selected', String(isMatch));
  }
  for (const panel of panels) {
    panel.hidden = panel.id !== targetId;
  }
}

for (const widget of document.querySelectorAll('[data-tab-widget]')) {
  for (const tab of widget.querySelectorAll('[role="tab"]')) {
    tab.addEventListener('click', () => {
      const targetId = tab.getAttribute('data-tab-target');
      if (targetId) activateTab(widget, targetId);
    });
  }

  const copyBtn = widget.querySelector('[data-copy-active]');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const activePanel = widget.querySelector('[role="tabpanel"]:not([hidden])');
      const text = activePanel?.textContent?.trim() ?? '';
      if (!text) return;

      const originalLabel = copyBtn.textContent;
      try {
        await navigator.clipboard.writeText(text);
        copyBtn.textContent = 'Copied';
        copyBtn.classList.add('is-copied');
      } catch {
        // Clipboard API may be unavailable on insecure origins; fall back to selection.
        const range = document.createRange();
        range.selectNodeContents(activePanel);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
        copyBtn.textContent = 'Selected';
      }
      window.setTimeout(() => {
        copyBtn.textContent = originalLabel;
        copyBtn.classList.remove('is-copied');
      }, 1500);
    });
  }
}

/* ---------- 3. Global JS / TS toggle for API tour cards ---------- */
const globalLangButtons = document.querySelectorAll('[data-global-lang]');
for (const btn of globalLangButtons) {
  btn.addEventListener('click', () => {
    const lang = btn.getAttribute('data-global-lang');
    for (const other of globalLangButtons) {
      other.setAttribute('aria-selected', String(other === btn));
    }
    for (const card of document.querySelectorAll('[data-lang-card]')) {
      const matchingTab = card.querySelector(`[role="tab"][data-lang="${lang}"]`);
      const targetId = matchingTab?.getAttribute('data-tab-target');
      if (targetId) activateTab(card, targetId);
    }
  });
}

/* ---------- 4. Live hero right-triangle preview ---------- */
const triInputs = {
  aVal: document.getElementById('tri-a-val'),
  aTol: document.getElementById('tri-a-tol'),
  bVal: document.getElementById('tri-b-val'),
  bTol: document.getElementById('tri-b-tol'),
  cVal: document.getElementById('tri-c-val'),
  cTol: document.getElementById('tri-c-tol'),
};

const triOutputs = {
  aAdj: document.getElementById('tri-a-adj'),
  aRes: document.getElementById('tri-a-res'),
  bAdj: document.getElementById('tri-b-adj'),
  bRes: document.getElementById('tri-b-res'),
  cAdj: document.getElementById('tri-c-adj'),
  cRes: document.getElementById('tri-c-res'),
  labelA: document.getElementById('tri-label-a'),
  labelB: document.getElementById('tri-label-b'),
  labelC: document.getElementById('tri-label-c'),
  status: document.getElementById('tri-status'),
};

function updateSideRow(adjEl, resEl, adjusted, residual, tolerance) {
  if (adjEl) {
    adjEl.textContent = formatNum(adjusted, 3);
    adjEl.classList.toggle('tri-locked', tolerance === 0);
  }
  if (resEl) {
    resEl.textContent = formatResidual(residual, 4);
    resEl.classList.toggle('nonzero', Math.abs(residual) >= 1e-5);
  }
}

function renderTriangle() {
  const statusEl = triOutputs.status;
  if (!statusEl) return;

  const aVal = Number(triInputs.aVal?.value);
  const aTol = Number(triInputs.aTol?.value);
  const bVal = Number(triInputs.bVal?.value);
  const bTol = Number(triInputs.bTol?.value);
  const cVal = Number(triInputs.cVal?.value);
  const cTol = Number(triInputs.cTol?.value);

  try {
    const result = adjustRightTriangle({
      a: { value: aVal, tolerance: aTol },
      b: { value: bVal, tolerance: bTol },
      c: { value: cVal, tolerance: cTol },
    });

    updateSideRow(triOutputs.aAdj, triOutputs.aRes, result.values.a, result.residuals.a, aTol);
    updateSideRow(triOutputs.bAdj, triOutputs.bRes, result.values.b, result.residuals.b, bTol);
    updateSideRow(triOutputs.cAdj, triOutputs.cRes, result.values.c, result.residuals.c, cTol);

    if (triOutputs.labelA) triOutputs.labelA.textContent = `a = ${formatNum(result.values.a, 3)}`;
    if (triOutputs.labelB) triOutputs.labelB.textContent = `b = ${formatNum(result.values.b, 3)}`;
    if (triOutputs.labelC) triOutputs.labelC.textContent = `c = ${formatNum(result.values.c, 3)}`;

    const closureErr = Math.abs(
      result.values.a ** 2 + result.values.b ** 2 - result.values.c ** 2,
    );
    statusEl.classList.remove('is-error');
    statusEl.textContent =
      `Converged (${result.stopReason}) · ${result.iterations} iters · ` +
      `cost ${result.cost.toFixed(3)} · |a²+b²−c²| = ${closureErr.toExponential(1)}`;
  } catch (err) {
    statusEl.classList.add('is-error');
    statusEl.textContent = err instanceof Error ? err.message : 'Unable to adjust triangle.';
    for (const el of [triOutputs.aAdj, triOutputs.bAdj, triOutputs.cAdj]) {
      if (el) el.textContent = '—';
    }
    for (const el of [triOutputs.aRes, triOutputs.bRes, triOutputs.cRes]) {
      if (el) el.textContent = '—';
    }
  }
}

for (const input of Object.values(triInputs)) {
  input?.addEventListener('input', renderTriangle);
}

const resetBtn = document.getElementById('tri-reset');
resetBtn?.addEventListener('click', () => {
  if (triInputs.aVal) triInputs.aVal.value = String(DEFAULT_TRIANGLE.a.value);
  if (triInputs.aTol) triInputs.aTol.value = String(DEFAULT_TRIANGLE.a.tolerance);
  if (triInputs.bVal) triInputs.bVal.value = String(DEFAULT_TRIANGLE.b.value);
  if (triInputs.bTol) triInputs.bTol.value = String(DEFAULT_TRIANGLE.b.tolerance);
  if (triInputs.cVal) triInputs.cVal.value = String(DEFAULT_TRIANGLE.c.value);
  if (triInputs.cTol) triInputs.cTol.value = String(DEFAULT_TRIANGLE.c.tolerance);
  renderTriangle();
});

// Initial live solve on load
renderTriangle();
