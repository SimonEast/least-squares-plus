import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';
import { generateUrlsList } from '../scripts/build-site.mjs';

const REPO_ROOT = resolve(import.meta.dirname, '..');
const DOCS_DIR = resolve(REPO_ROOT, 'docs');
const URLS_FILE = resolve(DOCS_DIR, 'urls.txt');

/**
 * Pages listed in header/sidebar navigation that are not yet created.
 * Cleared in Ticket 18 so every nav link resolves on disk.
 */
const PENDING_PAGES = new Set<string>([]);

/**
 * Runtime exports from `src/index.ts` that do not yet have dedicated `id="<name>"`
 * headings in `docs/api.html`. Cleared in Ticket 18 for 100% export coverage.
 */
const PENDING_EXPORTS = new Set<string>([]);

function listDocsHtmlFiles(): string[] {
  return readdirSync(DOCS_DIR)
    .filter((name) => name.endsWith('.html'))
    .sort();
}

function extractIds(html: string): Set<string> {
  const ids = new Set<string>();
  const idPattern = /\bid=["']([^"']+)["']/g;
  for (const match of html.matchAll(idPattern)) {
    ids.add(match[1]);
  }
  return ids;
}

function extractInternalLinks(html: string): string[] {
  const hrefs: string[] = [];
  const hrefPattern = /<a\b[^>]*\bhref=["']([^"']+)["']/gi;
  for (const match of html.matchAll(hrefPattern)) {
    const href = match[1].trim();
    if (
      href.startsWith('http://') ||
      href.startsWith('https://') ||
      href.startsWith('mailto:') ||
      href.startsWith('tel:') ||
      href.startsWith('javascript:')
    ) {
      continue;
    }
    hrefs.push(href);
  }
  return hrefs;
}

function parseRuntimeExportsFromIndex(source: string): string[] {
  const exports = new Set<string>();

  // Match `export const NAME = ...` / `export function NAME` / `export class NAME`
  for (const match of source.matchAll(/\bexport\s+(?:const|let|var|function|class)\s+([A-Za-z_$][\w$]*)/g)) {
    exports.add(match[1]);
  }

  // Match `export { a, b as c } from '...'` (ignoring `export type { ... }`)
  for (const match of source.matchAll(/\bexport\s+\{([^}]+)\}/g)) {
    const clause = match[1];
    for (const part of clause.split(',')) {
      const trimmed = part.trim();
      if (!trimmed || trimmed.startsWith('type ')) continue;
      const aliasParts = trimmed.split(/\s+as\s+/);
      const exportedName = (aliasParts[1] ?? aliasParts[0]).trim();
      if (exportedName) exports.add(exportedName);
    }
  }

  return [...exports].sort();
}

describe('/perfect-docs automated checks (Ticket 15)', () => {
  test('docs/urls.txt matches freshly generated URL/anchor list verbatim', () => {
    expect(existsSync(URLS_FILE)).toBe(true);
    const committed = readFileSync(URLS_FILE, 'utf8');
    const generated = generateUrlsList(REPO_ROOT);
    expect(committed).toBe(generated);
  });

  test('no built docs/*.html file contains leaked {{...}} placeholders', () => {
    const files = listDocsHtmlFiles();
    expect(files.length).toBeGreaterThan(0);

    for (const file of files) {
      const html = readFileSync(resolve(DOCS_DIR, file), 'utf8');
      const leaked = html.match(/\{\{[^}]+\}\}/g) ?? [];
      expect(leaked, `Leaked placeholders in docs/${file}: ${leaked.join(', ')}`).toEqual([]);
    }
  });

  test('every internal link and #anchor in docs/*.html resolves (excluding PENDING_PAGES)', () => {
    const files = listDocsHtmlFiles();
    const htmlByFile = new Map<string, string>();
    const idsByFile = new Map<string, Set<string>>();

    for (const file of files) {
      const html = readFileSync(resolve(DOCS_DIR, file), 'utf8');
      htmlByFile.set(file, html);
      idsByFile.set(file, extractIds(html));
    }

    const broken: string[] = [];

    for (const file of files) {
      const html = htmlByFile.get(file)!;
      for (const href of extractInternalLinks(html)) {
        const [rawPath, hash] = href.split('#');
        const normalizedPath = rawPath.replace(/^\.\//, '');
        const targetFile = normalizedPath || file;

        if (!htmlByFile.has(targetFile)) {
          if (PENDING_PAGES.has(targetFile)) {
            continue;
          }
          broken.push(`${file}: missing target file "${targetFile}" (href="${href}")`);
          continue;
        }

        if (hash) {
          const targetIds = idsByFile.get(targetFile)!;
          if (!targetIds.has(hash)) {
            broken.push(`${file}: missing anchor "#${hash}" in "${targetFile}" (href="${href}")`);
          }
        }
      }
    }

    expect(broken).toEqual([]);
  });

  test('runtime exports from src/index.ts are tracked for docs/api.html coverage', () => {
    const indexSource = readFileSync(resolve(REPO_ROOT, 'src', 'index.ts'), 'utf8');
    const apiHtml = readFileSync(resolve(DOCS_DIR, 'api.html'), 'utf8');
    const apiIds = extractIds(apiHtml);
    const runtimeExports = parseRuntimeExportsFromIndex(indexSource);

    expect(runtimeExports.length).toBeGreaterThan(0);

    const missing = runtimeExports.filter((name) => !apiIds.has(name));
    const unexpectedMissing = missing.filter((name) => !PENDING_EXPORTS.has(name));
    expect(
      unexpectedMissing,
      `Unexpected undocumented exports missing id="<name>" in docs/api.html: ${unexpectedMissing.join(', ')}`,
    ).toEqual([]);
  });

  test('every runtime export entry in docs/api.html links back to at least one learn-*.html page', () => {
    const indexSource = readFileSync(resolve(REPO_ROOT, 'src', 'index.ts'), 'utf8');
    const apiHtml = readFileSync(resolve(DOCS_DIR, 'api.html'), 'utf8');
    const runtimeExports = parseRuntimeExportsFromIndex(indexSource);

    const missingLearnLinks: string[] = [];
    for (const name of runtimeExports) {
      const entryPattern = new RegExp(
        `<article[^>]*>[\\s\\S]*?<h3[^>]*\\bid=["']${name}["'][\\s\\S]*?<\\/article>`,
      );
      const match = entryPattern.exec(apiHtml);
      if (!match) {
        missingLearnLinks.push(`${name}: missing <article> entry wrapper`);
        continue;
      }
      if (!/href=["']\.\/learn-[^"']+\.html(?:#[^"']*)?["']/.test(match[0])) {
        missingLearnLinks.push(`${name}: missing link to ./learn-*.html`);
      }
    }

    expect(missingLearnLinks).toEqual([]);
  });

  test('docs/*.html contains no redundant boilerplate ("What this assumes: nothing" or "What this unlocks")', () => {
    const files = listDocsHtmlFiles();
    const hits: string[] = [];

    for (const file of files) {
      const html = readFileSync(resolve(DOCS_DIR, file), 'utf8');
      const plain = html.replace(/<[^>]+>/g, '');
      if (/what this assumes:\s*nothing/i.test(plain)) {
        hits.push(`${file}: contains "What this assumes: nothing"`);
      }
      if (/what this unlocks/i.test(plain)) {
        hits.push(`${file}: contains "What this unlocks"`);
      }
    }

    expect(hits).toEqual([]);
  });

  test('using-least-squares-in-surveying.html exists with expected data-page and links', () => {
    const pagePath = resolve(DOCS_DIR, 'using-least-squares-in-surveying.html');
    expect(existsSync(pagePath)).toBe(true);
    const html = readFileSync(pagePath, 'utf8');
    expect(html).toContain('data-page="using-least-squares-in-surveying"');
    expect(html).toContain('Using Least Squares in Surveying');
    for (const target of [
      './index.html#playground',
      './learn-why.html',
      './learn-core.html',
      './learn-loss.html',
      './learn-surveying.html',
      './learn-shapes.html',
      './guide-excel.html',
      './guide-cases.html#case-traverse',
    ]) {
      expect(html, `Missing link to ${target}`).toContain(target);
    }
  });
});
