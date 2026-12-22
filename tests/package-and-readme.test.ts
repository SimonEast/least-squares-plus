import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, test } from 'vitest';

const REPO_ROOT = resolve(import.meta.dirname, '..');
const DIST_DIR = resolve(REPO_ROOT, 'dist');
const DIST_ENTRY_URL = pathToFileURL(resolve(DIST_DIR, 'index.js')).href;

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
 * Extract fenced ```js code blocks from a Markdown document.
 *
 * Regex breakdown:
 * - ```js\r?\n : opening fenced JS code block line
 * - ([\s\S]*?) : non-greedy capture of the block contents across newlines
 * - \r?\n``` : closing fence at start of a line
 */
function extractJsCodeBlocks(markdown: string): string[] {
  const blocks: string[] = [];
  const pattern = /```js\r?\n([\s\S]*?)\r?\n```/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(markdown)) !== null) {
    if (match[1] !== undefined) {
      blocks.push(match[1]);
    }
  }
  return blocks;
}

describe('npm package hygiene', () => {
  test('package.json has zero runtime dependencies', () => {
    const pkg = JSON.parse(readFileSync(resolve(REPO_ROOT, 'package.json'), 'utf8')) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };

    expect(Object.keys(pkg.dependencies ?? {})).toEqual([]);
    expect(pkg.devDependencies?.['ml-levenberg-marquardt']).toBeTruthy();
  });

  test('compiled dist/*.js contains zero Node-only imports or globals', () => {
    expect(existsSync(DIST_DIR)).toBe(true);
    const jsFiles = listJsFiles(DIST_DIR);
    expect(jsFiles.length).toBeGreaterThan(0);

    // Regex breakdown for forbidden Node-only tokens:
    // - \bfrom\s+['"](?:node:[^'"]+|fs|path|child_process|os|crypto|buffer|util|stream)['"] : ESM import from Node builtins
    // - \brequire\s*\( : CommonJS require() calls
    // - \bprocess\b : Node global `process`
    // - \bBuffer\b : Node global `Buffer`
    // - \bnode: : any `node:` specifier anywhere in output
    const forbiddenChecks: Array<[string, RegExp]> = [
      ['node: specifier', /\bnode:/],
      ['Node builtin import', /\bfrom\s+['"](?:fs|path|child_process|os|crypto|buffer|util|stream)['"]/],
      ['CommonJS require()', /\brequire\s*\(/],
      ['global process', /\bprocess\b/],
      ['global Buffer', /\bBuffer\b/],
    ];

    for (const file of jsFiles) {
      const contents = readFileSync(file, 'utf8');
      for (const [label, regex] of forbiddenChecks) {
        expect(contents, `${file} should not contain ${label}`).not.toMatch(regex);
      }
    }
  });
});

describe('README.md quality and runnable JS examples', () => {
  const readme = readFileSync(resolve(REPO_ROOT, 'README.md'), 'utf8');
  const jsBlocks = extractJsCodeBlocks(readme);

  test('README.md does not contain the literal phrase "Plain English"', () => {
    expect(readme).not.toMatch(/plain\s+english/i);
  });

  test('README.md includes runnable JS code blocks', () => {
    expect(jsBlocks.length).toBeGreaterThanOrEqual(8);
  });

  test.each(jsBlocks.map((code, index) => [index + 1, code] as const))(
    'README JS example #%i executes cleanly against dist/index.js',
    (_num, code) => {
      const runnable = code.replaceAll("'least-squares-plus'", JSON.stringify(DIST_ENTRY_URL));
      expect(() => {
        execFileSync(process.execPath, ['--input-type=module', '-e', runnable], {
          cwd: REPO_ROOT,
          encoding: 'utf8',
        });
      }).not.toThrow();
    },
  );

  test('README adjustNetwork() JS example converges with tiny residuals (cost < 10)', () => {
    const netBlock = jsBlocks.find((code) => code.includes('adjustNetwork('));
    expect(netBlock, 'Expected an adjustNetwork() JS block in README.md').toBeDefined();

    const runnable =
      netBlock!.replaceAll("'least-squares-plus'", JSON.stringify(DIST_ENTRY_URL)) +
      '\nconsole.log("__VERIFY__:" + JSON.stringify({ converged: net.converged, cost: net.cost, maxBearingRes: Math.max(...net.legs.map(l => Math.abs(l.bearing?.residual ?? 0))), maxDistRes: Math.max(...net.legs.map(l => Math.abs(l.distance?.residual ?? 0))) }));\n';
    const stdout = execFileSync(process.execPath, ['--input-type=module', '-e', runnable], {
      cwd: REPO_ROOT,
      encoding: 'utf8',
    });
    const markerLine = stdout.split(/\r?\n/).find((line) => line.startsWith('__VERIFY__:'));
    expect(markerLine).toBeDefined();
    const metrics = JSON.parse(markerLine!.slice('__VERIFY__:'.length)) as {
      converged: boolean;
      cost: number;
      maxBearingRes: number;
      maxDistRes: number;
    };

    expect(metrics.converged).toBe(true);
    expect(metrics.cost).toBeLessThan(10);
    expect(metrics.maxBearingRes).toBeLessThan(0.1);
    expect(metrics.maxDistRes).toBeLessThan(0.1);
  });

  test('README.md documents .mjs / "type": "module" under Install and import', () => {
    const sectionMatch = readme.match(/## Install and import([\s\S]*?)## Key ideas/);
    expect(sectionMatch, 'Expected Install and import section in README.md').not.toBeNull();
    const section = sectionMatch![1];
    expect(section).toContain('.mjs');
    expect(section).toContain('"type": "module"');
  });

  test('README.md dms(45.3015) comment matches exact Node 22 output', () => {
    const match = readme.match(/const decimal = dms\(45\.3015\);\s*\/\/\s*([0-9.]+)/);
    expect(match, 'Expected dms(45.3015) comment in README.md').not.toBeNull();
    expect(match![1]).toBe('45.504166666666656');
  });

  test('README.md uses @1/+esm jsDelivr CDN URL and has no stale v0.1 shortcuts label', () => {
    expect(readme).toContain('https://cdn.jsdelivr.net/npm/least-squares-plus@1/+esm');
    expect(readme).not.toContain('least-squares-plus@0.1');
    expect(readme).not.toMatch(/\bv0\.1\b/);
  });
});
