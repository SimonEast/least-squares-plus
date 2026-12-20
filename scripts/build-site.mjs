/**
 * Zero-dependency build script for the static `docs/` showcase site.
 *
 * 1. Copies compiled ES module JS from `dist/` → `docs/lib/`, stripping
 *    `//# sourceMappingURL=...` comments so the browser never 404s on `.map` files.
 * 2. Injects shared `site-partials/header.html` and `site-partials/footer.html`
 *    into `docs/index.html` and `docs/api.html` between marker comments, using
 *    each page's `data-page` attribute to set active nav state and footer links.
 *
 * Helpers are exported so Vitest can assert zero drift between partials and
 * committed static HTML pages.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE_PAGES = ['docs/index.html', 'docs/api.html'];

const PAGE_SUBSTITUTIONS = {
  index: {
    INDEX_ACTIVE: ' class="is-active"',
    API_ACTIVE: '',
    FOOTER_ALT_LINK: '<a href="./api.html">JavaScript Library &amp; API</a>',
  },
  api: {
    INDEX_ACTIVE: '',
    API_ACTIVE: ' class="is-active"',
    FOOTER_ALT_LINK: '<a href="./index.html#playground">Calculators</a>',
  },
};

/**
 * Load canonical header and footer partial templates from `site-partials/`.
 *
 * @param {string} repoRoot
 * @returns {{ header: string, footer: string }}
 */
export function loadSitePartials(repoRoot) {
  const partialsDir = path.join(repoRoot, 'site-partials');
  return {
    header: fs.readFileSync(path.join(partialsDir, 'header.html'), 'utf8').trimEnd(),
    footer: fs.readFileSync(path.join(partialsDir, 'footer.html'), 'utf8').trimEnd(),
  };
}

/**
 * Substitute page-specific placeholders in a partial template.
 *
 * @param {string} template
 * @param {'index' | 'api'} pageKey
 * @returns {string}
 */
export function renderPartial(template, pageKey) {
  const vars = PAGE_SUBSTITUTIONS[pageKey];
  if (!vars) {
    throw new Error(`Unknown site page key "${pageKey}". Expected one of: ${Object.keys(PAGE_SUBSTITUTIONS).join(', ')}.`);
  }
  return template
    .replaceAll('{{INDEX_ACTIVE}}', vars.INDEX_ACTIVE)
    .replaceAll('{{API_ACTIVE}}', vars.API_ACTIVE)
    .replaceAll('{{FOOTER_ALT_LINK}}', vars.FOOTER_ALT_LINK);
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
function replacePartialRegion(html, name, renderedContent) {
  const pattern = new RegExp(
    `([ \\t]*)<!-- partial:${name}:start -->[\\s\\S]*?[ \\t]*<!-- partial:${name}:end -->`,
  );
  const match = pattern.exec(html);
  if (!match) {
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
 * Inject rendered header and footer partials into an HTML page string using
 * its `data-page="index|api"` attribute on `<html>` or `<body>`.
 *
 * @param {string} html
 * @param {{ header: string, footer: string }} partials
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
 * Run the full static site sync: copy `dist/` → `docs/lib/` and inject
 * shared header/footer partials into all HTML pages.
 *
 * @param {string} repoRoot
 */
export function buildSite(repoRoot) {
  copyDistToDocsLib(repoRoot);
  const partials = loadSitePartials(repoRoot);

  for (const relPath of SITE_PAGES) {
    const filePath = path.join(repoRoot, relPath);
    const current = fs.readFileSync(filePath, 'utf8');
    const updated = injectPartialsIntoHtml(current, partials);
    if (updated !== current) {
      fs.writeFileSync(filePath, updated, 'utf8');
    }
  }
}

// Run only when invoked directly from the command line (`node scripts/build-site.mjs`).
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  buildSite(repoRoot);
}
