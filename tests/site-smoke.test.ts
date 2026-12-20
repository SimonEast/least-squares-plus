import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, test } from 'vitest';

const REPO_ROOT = resolve(import.meta.dirname, '..');
const DOCS_DIR = resolve(REPO_ROOT, 'docs');
const SITE_INDEX = resolve(DOCS_DIR, 'index.html');
const SITE_STYLES = resolve(DOCS_DIR, 'styles.css');
const SITE_MAIN = resolve(DOCS_DIR, 'main.js');
const SITE_LIB_DIR = resolve(DOCS_DIR, 'lib');
const SITE_LIB_ENTRY = resolve(SITE_LIB_DIR, 'index.js');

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
    ['docs/styles.css', SITE_STYLES],
    ['docs/main.js', SITE_MAIN],
    ['docs/lib/index.js', SITE_LIB_ENTRY],
  ])('%s exists', (_label, filePath) => {
    expect(existsSync(filePath)).toBe(true);
  });

  test('docs/index.html and docs/main.js contain zero root-relative /lib/ or /dist/ paths', () => {
    const html = readIfPresent(SITE_INDEX);
    const mainJs = readIfPresent(SITE_MAIN);

    expect(html.length).toBeGreaterThan(0);
    expect(mainJs.length).toBeGreaterThan(0);

    // Check HTML attributes for leading root-relative asset paths (/lib/, /dist/, /styles.css, /main.js)
    const htmlRefs = extractHtmlAssetRefs(html);
    for (const ref of htmlRefs) {
      expect(ref, `HTML ref "${ref}" must not be root-relative`).not.toMatch(/^\/(?:lib|dist)\//);
      expect(ref, `HTML ref "${ref}" must not start with "/"`).not.toMatch(/^\/(?!\/)/);
    }

    // Check JS imports and string literals for root-relative /lib/ or /dist/ paths
    expect(mainJs).not.toMatch(/["']\/(?:lib|dist)\//);
  });

  test('all local relative references in docs/index.html and docs/main.js resolve on disk', () => {
    const html = readIfPresent(SITE_INDEX);
    const mainJs = readIfPresent(SITE_MAIN);

    const htmlRefs = extractHtmlAssetRefs(html).filter(
      (ref) => ref.startsWith('./') && !ref.startsWith('./#'),
    );
    expect(htmlRefs).toContain('./styles.css');
    expect(htmlRefs).toContain('./main.js');

    for (const ref of htmlRefs) {
      const cleanRef = ref.split('#')[0]!.split('?')[0]!;
      expect(existsSync(resolve(DOCS_DIR, cleanRef)), `Missing HTML asset: ${cleanRef}`).toBe(true);
    }

    const jsSpecs = extractEsmSpecifiers(mainJs).filter((spec) => spec.startsWith('./'));
    expect(jsSpecs).toContain('./lib/index.js');

    for (const spec of jsSpecs) {
      expect(existsSync(resolve(DOCS_DIR, spec)), `Missing JS import: ${spec}`).toBe(true);
    }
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

describe('HTML landmarks, CSS tokens, README link, and npm packing', () => {
  test('docs/index.html includes responsive viewport meta and semantic landmarks', () => {
    const html = readIfPresent(SITE_INDEX);

    expect(html).toMatch(/<meta\s+name=["']viewport["'][^>]*width=device-width/i);
    expect(html).toMatch(/<header\b/i);
    expect(html).toMatch(/<main\b/i);
    expect(html).toMatch(/<footer\b/i);
    expect(html).toMatch(/id=["']playground["']/);
  });

  test('docs/styles.css defines the shared CSS custom property tokens', () => {
    const css = readIfPresent(SITE_STYLES);

    for (const token of ['--bg', '--surface', '--text', '--muted', '--accent', '--border', '--danger']) {
      expect(css, `Expected CSS token ${token} in docs/styles.css`).toContain(`${token}:`);
    }
  });

  test('README.md links to https://simoneast.github.io/least-squares-plus/', () => {
    const readme = readFileSync(resolve(REPO_ROOT, 'README.md'), 'utf8');
    expect(readme).toContain('https://simoneast.github.io/least-squares-plus/');
  });

  test('package.json files excludes docs/ and npm pack --dry-run excludes docs/', () => {
    const pkg = JSON.parse(readFileSync(resolve(REPO_ROOT, 'package.json'), 'utf8')) as {
      files?: string[];
    };

    expect(pkg.files).toBeDefined();
    expect(pkg.files).not.toContain('docs');
    expect(pkg.files).not.toContain('docs/');

    const packOutput = execFileSync(
      process.platform === 'win32' ? 'npm.cmd' : 'npm',
      ['pack', '--dry-run', '--json'],
      { cwd: REPO_ROOT, encoding: 'utf8' },
    );
    const parsed = JSON.parse(packOutput) as Array<{ files: Array<{ path: string }> }>;
    const packedPaths = parsed[0]?.files.map((entry) => entry.path) ?? [];
    expect(packedPaths.some((p) => p.startsWith('docs/'))).toBe(false);
  });
});
