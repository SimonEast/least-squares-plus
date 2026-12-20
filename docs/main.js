/**
 * Browser entry script for Least Squares Plus (shared by index.html and api.html).
 * Uses only relative ESM imports (`./lib/index.js`) so it works identically
 * on GitHub Pages subpaths (`/least-squares-plus/`) and local preview servers.
 */
import { VERSION } from './lib/index.js';
import { mountSurveyingTabs } from './playground/surveying-demos.js';
import { mountShapesCurvesTabs } from './playground/shapes-curves-demos.js';

/**
 * Parse a required numeric input value strictly so empty strings trigger a
 * validation error instead of silently coercing to `0` (which would lock a tolerance).
 */
export function readRequiredNumber(inputEl, label) {
  const raw = inputEl?.value?.trim() ?? '';
  if (raw === '') {
    throw new Error(`Enter a number for ${label} (use 0 to lock a tolerance).`);
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) {
    throw new Error(`${label} must be a valid number.`);
  }
  return parsed;
}

/* ---------- 1. Version badges ---------- */
const versionBadge = document.getElementById('version-badge');
const footerVersion = document.getElementById('footer-version');
if (versionBadge) versionBadge.textContent = `v${VERSION}`;
if (footerVersion) footerVersion.textContent = `v${VERSION}`;

/* ---------- 2. Mount interactive playground tabs (index.html) ---------- */
const playgroundCard = document.querySelector('#playground .playground-card');
if (playgroundCard) {
  mountSurveyingTabs(playgroundCard);
}
const playgroundEl = document.getElementById('playground');
if (playgroundEl) {
  mountShapesCurvesTabs(playgroundEl);
}

/* ---------- 3. Accessible tab switching & copy buttons ---------- */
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
      if (tab.hasAttribute('disabled')) return;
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

/* ---------- 4. Global JS / TS toggle for API tour cards (api.html) ---------- */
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
