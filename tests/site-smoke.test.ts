import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, test } from 'vitest';

const REPO_ROOT = resolve(import.meta.dirname, '..');
const DOCS_DIR = resolve(REPO_ROOT, 'docs');
const SITE_INDEX = resolve(DOCS_DIR, 'index.html');
const SITE_API = resolve(DOCS_DIR, 'api.html');
const SITE_FAVICON = resolve(DOCS_DIR, 'favicon.svg');
const SITE_STYLES = resolve(DOCS_DIR, 'styles.css');
const SITE_MAIN = resolve(DOCS_DIR, 'main.js');
const SITE_LIB_DIR = resolve(DOCS_DIR, 'lib');
const SITE_LIB_ENTRY = resolve(SITE_LIB_DIR, 'index.js');
const SERVE_SCRIPT = resolve(REPO_ROOT, 'scripts', 'serve-docs.mjs');

/** Recursively collect every `.js` file inside a directory. */
function listJsFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = join(dir, entry);
    if (statSync(fullPath).isDirectory()) {
      files.push(...listJsFiles(fullPath));
    } else if (entry.endsWith('.js')) {
      files.push(fullPath);
    }
  }
  return files.sort();
}

/**
 * Read a text file if it exists, otherwise return an empty string so
 * individual assertions fail cleanly with clear messages.
 */
function readIfPresent(filePath: string): string {
  return existsSync(filePath) ? readFileSync(filePath, 'utf8') : '';
}

/**
 * Collect relative asset paths referenced by href/src attributes in HTML.
 *
 * Regex breakdown:
 * - \b(?:href|src)\s*=\s* : HTML href or src attribute
 * - ["']([^"']+)["']      : quoted attribute value
 */
function extractHtmlAssetRefs(html: string): string[] {
  const refs: string[] = [];
  const pattern = /\b(?:href|src)\s*=\s*["']([^"']+)["']/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(html)) !== null) {
    const value = match[1];
    if (value !== undefined) {
      refs.push(value);
    }
  }
  return refs;
}

/**
 * Collect static ESM import specifiers from browser JS.
 *
 * Regex breakdown:
 * - \bfrom\s+          : `from ` keyword in static import/export
 * - ["']([^"']+)["']   : quoted module specifier
 */
function extractEsmSpecifiers(jsSource: string): string[] {
  const specifiers: string[] = [];
  const pattern = /\bfrom\s+["']([^"']+)["']/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(jsSource)) !== null) {
    const value = match[1];
    if (value !== undefined) {
      specifiers.push(value);
    }
  }
  return specifiers;
}

describe('showcase site files and subpath safety', () => {
  test.each([
    ['docs/index.html', SITE_INDEX],
    ['docs/api.html', SITE_API],
    ['docs/favicon.svg', SITE_FAVICON],
    ['docs/styles.css', SITE_STYLES],
    ['docs/main.js', SITE_MAIN],
    ['docs/lib/index.js', SITE_LIB_ENTRY],
    ['scripts/serve-docs.mjs', SERVE_SCRIPT],
  ])('%s exists', (_label, filePath) => {
    expect(existsSync(filePath)).toBe(true);
  });

  test.each([
    ['docs/index.html', SITE_INDEX],
    ['docs/api.html', SITE_API],
  ])('%s uses only subpath-safe relative local references that resolve on disk', (_label, htmlPath) => {
    const html = readIfPresent(htmlPath);
    expect(html.length).toBeGreaterThan(0);

    const htmlRefs = extractHtmlAssetRefs(html);
    for (const ref of htmlRefs) {
      expect(ref, `HTML ref "${ref}" must not be root-relative`).not.toMatch(/^\/(?:lib|dist)\//);
      expect(ref, `HTML ref "${ref}" must not start with "/"`).not.toMatch(/^\/(?!\/)/);
    }

    const localRefs = htmlRefs.filter((ref) => ref.startsWith('./') && !ref.startsWith('./#'));
    expect(localRefs).toContain('./favicon.svg');
    expect(localRefs).toContain('./styles.css');
    expect(localRefs).toContain('./main.js');

    // Pages listed in header/docs-sidebar that will be created in Tickets 16–18.
    // Ticket 18 will remove this allowlist so every nav link resolves on disk.
    const pendingDocsPages = new Set([
      './start-web.html',
      './start-code.html',
      './learn-why.html',
      './learn-core.html',
      './learn-loss.html',
      './learn-curves.html',
      './learn-surveying.html',
      './learn-shapes.html',
      './guide-excel.html',
      './guide-cases.html',
    ]);

    for (const ref of localRefs) {
      const cleanRef = ref.split('#')[0]!.split('?')[0]!;
      if (pendingDocsPages.has(cleanRef)) continue;
      expect(existsSync(resolve(DOCS_DIR, cleanRef)), `Missing HTML asset: ${cleanRef}`).toBe(true);
    }
  });

  test('docs/main.js uses subpath-safe relative ESM imports and guards empty numeric inputs', () => {
    const mainJs = readIfPresent(SITE_MAIN);
    expect(mainJs.length).toBeGreaterThan(0);
    expect(mainJs).not.toMatch(/["']\/(?:lib|dist)\//);

    const jsSpecs = extractEsmSpecifiers(mainJs).filter((spec) => spec.startsWith('./'));
    expect(jsSpecs).toContain('./lib/index.js');
    for (const spec of jsSpecs) {
      expect(existsSync(resolve(DOCS_DIR, spec)), `Missing JS import: ${spec}`).toBe(true);
    }

    // Ensure empty strings trigger validation instead of silently coercing to 0
    expect(mainJs).toMatch(/raw === ''/);
  });
});

describe('docs/lib browser bundle hygiene', () => {
  test('docs/lib/index.js imports cleanly and exports VERSION matching package.json', async () => {
    const pkg = JSON.parse(readFileSync(resolve(REPO_ROOT, 'package.json'), 'utf8')) as {
      version: string;
    };
    const mod = (await import(pathToFileURL(SITE_LIB_ENTRY).href)) as {
      VERSION: string;
      adjustRightTriangle: (input: {
        a: { value: number; tolerance: number };
        b: { value: number; tolerance: number };
        c: { value: number; tolerance: number };
      }) => { converged: boolean; values: { a: number; b: number; c: number } };
    };

    expect(mod.VERSION).toBe(pkg.version);
    const sample = mod.adjustRightTriangle({
      a: { value: 3.0, tolerance: 0.1 },
      b: { value: 4.1, tolerance: 0.1 },
      c: { value: 5.0, tolerance: 0 },
    });
    expect(sample.converged).toBe(true);
    expect(sample.values.c).toBeCloseTo(5, 10);
  });

  test('docs/ JavaScript files contain zero Node-only imports/globals or eval()', () => {
    expect(existsSync(DOCS_DIR)).toBe(true);
    const jsFiles = listJsFiles(DOCS_DIR);
    expect(jsFiles.length).toBeGreaterThan(0);

    const forbiddenChecks: Array<[string, RegExp]> = [
      ['node: specifier', /\bnode:/],
      [
        'Node builtin import',
        /\bfrom\s+['"](?:fs|path|child_process|os|crypto|buffer|util|stream)['"]/,
      ],
      ['CommonJS require()', /\brequire\s*\(/],
      ['global process', /\bprocess\b/],
      ['global Buffer', /\bBuffer\b/],
      ['eval() call', /\beval\s*\(/],
    ];

    for (const file of jsFiles) {
      const contents = readFileSync(file, 'utf8');
      for (const [label, regex] of forbiddenChecks) {
        expect(contents, `${file} should not contain ${label}`).not.toMatch(regex);
      }
    }
  });
});

describe('HTML landmarks, copy polish, CSS layout, README link, and npm packing', () => {
  test.each([
    ['docs/index.html', SITE_INDEX],
    ['docs/api.html', SITE_API],
  ])('%s includes viewport meta, favicon, semantic landmarks, and no internal notes', (_label, htmlPath) => {
    const html = readIfPresent(htmlPath);

    expect(html).toMatch(/<meta\s+name=["']viewport["'][^>]*width=device-width/i);
    expect(html).toMatch(/<link\s+rel=["']icon["'][^>]*href=["']\.\/favicon\.svg["']/i);
    expect(html).toMatch(/<header\b/i);
    expect(html).toMatch(/<main\b/i);
    expect(html).toMatch(/<footer\b/i);
    expect(html).toContain('Least Squares Plus');

    // No internal implementation notes or "observations" jargon in visitor copy
    expect(html).not.toContain('./lib/index.js');
    expect(html).not.toMatch(/tickets?\s*0?[89]|ticket\s*10/i);
    expect(html).not.toMatch(/css\s+tokens?|css\s+custom\s+properties/i);
    expect(html).not.toMatch(/\bobservations\b/i);
  });

  test('docs/index.html includes #playground, API link, and accurate pre-JS triangle fallback digits', () => {
    const html = readIfPresent(SITE_INDEX);

    expect(html).toMatch(/id=["']playground["']/);
    expect(html).toContain('./api.html');
    expect(html).toContain('2.953');
    expect(html).toContain('4.035');
    expect(html).toContain('5.000');
  });

  test('docs/styles.css defines required tokens and 2x2 concepts grid', () => {
    const css = readIfPresent(SITE_STYLES);

    for (const token of ['--bg', '--surface', '--text', '--muted', '--accent', '--border', '--danger']) {
      expect(css, `Expected CSS token ${token} in docs/styles.css`).toContain(`${token}:`);
    }
    expect(css).toMatch(/\.concepts-grid\s*\{[^}]*repeat\(2,\s*minmax\(0,\s*1fr\)\)/s);
  });

  test('README.md links to https://simoneast.github.io/least-squares-plus/', () => {
    const readme = readFileSync(resolve(REPO_ROOT, 'README.md'), 'utf8');
    expect(readme).toContain('https://simoneast.github.io/least-squares-plus/');
  });

  test('package.json defines serve script and excludes docs/ and scripts/ from npm pack', () => {
    const pkg = JSON.parse(readFileSync(resolve(REPO_ROOT, 'package.json'), 'utf8')) as {
      files?: string[];
      scripts?: Record<string, string>;
    };

    expect(pkg.scripts?.serve).toBe('node scripts/serve-docs.mjs');
    expect(pkg.files).toBeDefined();
    expect(pkg.files).not.toContain('docs');
    expect(pkg.files).not.toContain('scripts');

    const packOutput = execFileSync(
      process.platform === 'win32' ? 'npm.cmd' : 'npm',
      ['pack', '--dry-run', '--json'],
      { cwd: REPO_ROOT, encoding: 'utf8' },
    );
    const parsed = JSON.parse(packOutput) as Array<{ files: Array<{ path: string }> }>;
    const packedPaths = parsed[0]?.files.map((entry) => entry.path) ?? [];
    expect(packedPaths.some((p) => p.startsWith('docs/'))).toBe(false);
    expect(packedPaths.some((p) => p.startsWith('scripts/'))).toBe(false);
  });
});
