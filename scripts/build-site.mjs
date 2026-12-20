/**
 * Zero-dependency build script for the static `docs/` showcase and docs site.
 *
 * 1. Copies compiled ES module JS from `dist/` → `docs/lib/`, stripping
 *    `//# sourceMappingURL=...` comments so the browser never 404s on `.map` files.
 * 2. Scans existing `docs/*.html` files and injects shared `site-partials/header.html`,
 *    `site-partials/footer.html`, and (for documentation pages in `DOCS_NAV`)
 *    `site-partials/docs-sidebar.html` + prev/next pagination cards between marker
 *    comments, using each page's `data-page` attribute.
 * 3. Deterministically regenerates `docs/urls.txt` listing every existing `docs/*.html`
 *    page and every heading/section `id="..."` anchor.
 *
 * Helpers are exported so Vitest can assert zero drift between partials, HTML pages,
 * and `docs/urls.txt`.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Ordered documentation navigation manifest matching `.agents/tracks/docs-site/spec.md`.
 * Controls prev/next pagination order and which `data-page` keys highlight the `Learn`
 * top-nav link and receive the documentation sidebar.
 */
export const DOCS_NAV = [
  { key: 'start-web', file: 'start-web.html', section: 'Quick Starts', title: 'Online Calculators' },
  { key: 'start-code', file: 'start-code.html', section: 'Quick Starts', title: 'First Script' },
  { key: 'learn-why', file: 'learn-why.html', section: 'Learn', title: '1. Why Measurements Disagree' },
  { key: 'learn-core', file: 'learn-core.html', section: 'Learn', title: '2. Core Concepts' },
  { key: 'learn-loss', file: 'learn-loss.html', section: 'Learn', title: '3. L2 vs L1 vs Huber' },
  { key: 'learn-curves', file: 'learn-curves.html', section: 'Learn', title: '4. Lines & Curves' },
  { key: 'learn-surveying', file: 'learn-surveying.html', section: 'Learn', title: '5. Surveying Adjustments' },
  { key: 'learn-shapes', file: 'learn-shapes.html', section: 'Learn', title: '6. Triangles & Rigid Fit' },
  { key: 'guide-excel', file: 'guide-excel.html', section: 'Guides', title: 'Excel to Code' },
  { key: 'guide-cases', file: 'guide-cases.html', section: 'Guides', title: 'Real-World Case Studies' },
  { key: 'using-least-squares-in-surveying', file: 'using-least-squares-in-surveying.html', section: 'Guides', title: 'Using Least Squares in Surveying' },
  { key: 'api', file: 'api.html', section: 'Reference', title: 'API Reference' },
];

const DOCS_NAV_KEYS = new Set(DOCS_NAV.map((item) => item.key));

/**
 * Escape text safely for HTML element content.
 *
 * @param {string} value
 * @returns {string}
 */
function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/**
 * Determine placeholder substitution values for a page key.
 *
 * - `index` highlights **Calculators** and points the footer alt link to **API Reference**.
 * - `api` highlights **API Reference** and points the footer alt link to **Calculators**.
 * - `start-*`, `learn-*`, and `guide-*` highlight **Learn**.
 *
 * @param {string} pageKey
 * @returns {{ INDEX_ACTIVE: string, LEARN_ACTIVE: string, API_ACTIVE: string, FOOTER_ALT_LINK: string }}
 */
function getSubstitutions(pageKey) {
  if (pageKey === 'index') {
    return {
      INDEX_ACTIVE: ' class="is-active"',
      LEARN_ACTIVE: '',
      API_ACTIVE: '',
      FOOTER_ALT_LINK: '<a href="./api.html">API Reference</a>',
    };
  }
  if (pageKey === 'api') {
    return {
      INDEX_ACTIVE: '',
      LEARN_ACTIVE: '',
      API_ACTIVE: ' class="is-active"',
      FOOTER_ALT_LINK: '<a href="./index.html#playground">Calculators</a>',
    };
  }
  if (DOCS_NAV_KEYS.has(pageKey) || /^(start|learn|guide)-/.test(pageKey)) {
    return {
      INDEX_ACTIVE: '',
      LEARN_ACTIVE: ' class="is-active"',
      API_ACTIVE: '',
      FOOTER_ALT_LINK: '<a href="./index.html#playground">Calculators</a>',
    };
  }
  const known = ['index', ...DOCS_NAV.map((item) => item.key)].join(', ');
  throw new Error(`Unknown site page key "${pageKey}". Expected one of: ${known}.`);
}

/**
 * Load canonical header, footer, and docs-sidebar partial templates from `site-partials/`.
 *
 * @param {string} repoRoot
 * @returns {{ header: string, footer: string, docsSidebar: string }}
 */
export function loadSitePartials(repoRoot) {
  const partialsDir = path.join(repoRoot, 'site-partials');
  return {
    header: fs.readFileSync(path.join(partialsDir, 'header.html'), 'utf8').trimEnd(),
    footer: fs.readFileSync(path.join(partialsDir, 'footer.html'), 'utf8').trimEnd(),
    docsSidebar: fs.readFileSync(path.join(partialsDir, 'docs-sidebar.html'), 'utf8').trimEnd(),
  };
}

/**
 * Substitute page-specific placeholders in a partial template (header, footer, or sidebar).
 *
 * @param {string} template
 * @param {string} pageKey
 * @returns {string}
 */
export function renderPartial(template, pageKey) {
  const vars = getSubstitutions(pageKey);
  let output = template
    .replaceAll('{{INDEX_ACTIVE}}', vars.INDEX_ACTIVE)
    .replaceAll('{{LEARN_ACTIVE}}', vars.LEARN_ACTIVE)
    .replaceAll('{{API_ACTIVE}}', vars.API_ACTIVE)
    .replaceAll('{{FOOTER_ALT_LINK}}', vars.FOOTER_ALT_LINK);

  for (const item of DOCS_NAV) {
    const marker = `{{ACTIVE_${item.key}}}`;
    const activeAttr = item.key === pageKey ? ' class="is-active" aria-current="page"' : '';
    output = output.replaceAll(marker, activeAttr);
  }
  return output;
}

/**
 * Render previous/next pagination cards for a documentation page in `DOCS_NAV`.
 *
 * @param {string} pageKey
 * @returns {string}
 */
export function renderPrevNext(pageKey) {
  const idx = DOCS_NAV.findIndex((item) => item.key === pageKey);
  if (idx === -1) return '';

  const prev = idx > 0 ? DOCS_NAV[idx - 1] : null;
  const next = idx < DOCS_NAV.length - 1 ? DOCS_NAV[idx + 1] : null;

  const prevCard = prev
    ? `<a class="docs-prev-next-card is-prev" href="./${prev.file}">\n` +
      `  <span class="docs-prev-next-label">&larr; Previous · ${escapeHtml(prev.section)}</span>\n` +
      `  <span class="docs-prev-next-title">${escapeHtml(prev.title)}</span>\n` +
      `</a>`
    : '<span class="docs-prev-next-spacer" aria-hidden="true"></span>';

  const nextCard = next
    ? `<a class="docs-prev-next-card is-next" href="./${next.file}">\n` +
      `  <span class="docs-prev-next-label">Next · ${escapeHtml(next.section)} &rarr;</span>\n` +
      `  <span class="docs-prev-next-title">${escapeHtml(next.title)}</span>\n` +
      `</a>`
    : '<span class="docs-prev-next-spacer" aria-hidden="true"></span>';

  return (
    `<nav class="docs-prev-next" aria-label="Page pagination">\n` +
    `${indentBlock(prevCard, '  ')}\n` +
    `${indentBlock(nextCard, '  ')}\n` +
    `</nav>`
  );
}

/**
 * Prefix every non-empty line in a block with the given indentation string.
 */
function indentBlock(content, indent) {
  if (!indent) return content;
  return content
    .split('\n')
    .map((line) => (line.length > 0 ? `${indent}${line}` : line))
    .join('\n');
}

/**
 * Replace the content between `<!-- partial:<name>:start -->` and
 * `<!-- partial:<name>:end -->` while preserving the marker line indentation.
 *
 * Regex breakdown:
 * - `([ \t]*)`                               : capture leading indentation on the start marker line
 * - `<!-- partial:${name}:start -->`         : exact opening marker comment
 * - `[\s\S]*?`                               : existing injected markup (non-greedy across lines)
 * - `[ \t]*<!-- partial:${name}:end -->`     : exact closing marker comment with optional indent
 */
function replacePartialRegion(html, name, renderedContent, optional = false) {
  const pattern = new RegExp(
    `([ \\t]*)<!-- partial:${name}:start -->[\\s\\S]*?[ \\t]*<!-- partial:${name}:end -->`,
  );
  const match = pattern.exec(html);
  if (!match) {
    if (optional) return html;
    throw new Error(`Missing <!-- partial:${name}:start --> ... <!-- partial:${name}:end --> markers.`);
  }
  const indent = match[1] ?? '';
  const indented = indentBlock(renderedContent.trimEnd(), indent);
  return html.replace(
    pattern,
    `${indent}<!-- partial:${name}:start -->\n${indented}\n${indent}<!-- partial:${name}:end -->`,
  );
}

/**
 * Inject rendered header, footer, and (for docs pages with markers) sidebar and
 * prev/next pagination partials into an HTML page string using its `data-page`
 * attribute on `<html>` or `<body>`.
 *
 * @param {string} html
 * @param {{ header: string, footer: string, docsSidebar: string }} partials
 * @returns {string}
 */
export function injectPartialsIntoHtml(html, partials) {
  const pageMatch = html.match(/<(?:html|body)\b[^>]*\bdata-page=["']([^"']+)["']/i);
  if (!pageMatch) {
    throw new Error('Missing data-page attribute on <html> or <body>.');
  }
  const pageKey = pageMatch[1];
  const headerHtml = renderPartial(partials.header, pageKey);
  const footerHtml = renderPartial(partials.footer, pageKey);

  let next = replacePartialRegion(html, 'header', headerHtml);
  next = replacePartialRegion(next, 'footer', footerHtml);

  if (DOCS_NAV_KEYS.has(pageKey)) {
    const sidebarHtml = renderPartial(partials.docsSidebar, pageKey);
    next = replacePartialRegion(next, 'docs-sidebar', sidebarHtml, true);
    const prevNextHtml = renderPrevNext(pageKey);
    next = replacePartialRegion(next, 'prev-next', prevNextHtml, true);
  }

  return next;
}

/**
 * Recursively copy compiled `.js` files from `dist/` to `docs/lib/`, stripping
 * `//# sourceMappingURL=...` lines.
 *
 * @param {string} repoRoot
 */
export function copyDistToDocsLib(repoRoot) {
  const src = path.join(repoRoot, 'dist');
  const dest = path.join(repoRoot, 'docs', 'lib');
  fs.rmSync(dest, { recursive: true, force: true });

  const copyJs = (from, to) => {
    fs.mkdirSync(to, { recursive: true });
    for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
      const a = path.join(from, entry.name);
      const b = path.join(to, entry.name);
      if (entry.isDirectory()) {
        copyJs(a, b);
      } else if (entry.name.endsWith('.js')) {
        const code = fs.readFileSync(a, 'utf8').replace(/\n?\/\/# sourceMappingURL=.*$/m, '\n');
        fs.writeFileSync(b, code, 'utf8');
      }
    }
  };

  copyJs(src, dest);
}

/**
 * Deterministically generate the contents of `docs/urls.txt`: every existing
 * `docs/*.html` page plus every `<h1..h6>` or `<section>` `id="..."` anchor.
 *
 * @param {string} repoRoot
 * @returns {string}
 */
export function generateUrlsList(repoRoot) {
  const docsDir = path.join(repoRoot, 'docs');
  const htmlFiles = fs
    .readdirSync(docsDir)
    .filter((name) => name.endsWith('.html'))
    .sort();

  const entries = [];
  // Capture `id="..."` on headings (`h1`–`h6`) and `<section>` landmarks.
  const anchorTagPattern = /<(?:h[1-6]|section)\b[^>]*\bid=["']([^"']+)["']/gi;

  for (const file of htmlFiles) {
    entries.push(file);
    const html = fs.readFileSync(path.join(docsDir, file), 'utf8');
    const anchors = new Set();
    for (const match of html.matchAll(anchorTagPattern)) {
      anchors.add(match[1]);
    }
    for (const anchor of [...anchors].sort()) {
      entries.push(`${file}#${anchor}`);
    }
  }

  return `${entries.join('\n')}\n`;
}

/**
 * Run the full static site sync:
 * 1. Copy `dist/` → `docs/lib/`
 * 2. Inject shared partials into all existing `docs/*.html` pages
 * 3. Regenerate `docs/urls.txt`
 *
 * @param {string} repoRoot
 */
export function buildSite(repoRoot) {
  copyDistToDocsLib(repoRoot);
  const partials = loadSitePartials(repoRoot);
  const docsDir = path.join(repoRoot, 'docs');

  const htmlFiles = fs
    .readdirSync(docsDir)
    .filter((name) => name.endsWith('.html'))
    .sort();

  for (const fileName of htmlFiles) {
    const filePath = path.join(docsDir, fileName);
    const current = fs.readFileSync(filePath, 'utf8');
    const updated = injectPartialsIntoHtml(current, partials);
    if (updated !== current) {
      fs.writeFileSync(filePath, updated, 'utf8');
    }
  }

  const urlsPath = path.join(docsDir, 'urls.txt');
  const urlsContent = generateUrlsList(repoRoot);
  if (!fs.existsSync(urlsPath) || fs.readFileSync(urlsPath, 'utf8') !== urlsContent) {
    fs.writeFileSync(urlsPath, urlsContent, 'utf8');
  }
}

// Run only when invoked directly from the command line (`node scripts/build-site.mjs`).
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  buildSite(repoRoot);
}
