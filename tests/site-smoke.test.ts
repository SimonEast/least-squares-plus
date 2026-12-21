import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, test } from 'vitest';

const REPO_ROOT = resolve(import.meta.dirname, '..');
const DOCS_DIR = resolve(REPO_ROOT, 'docs');
const PLAYGROUND_JS_DIR = resolve(DOCS_DIR, 'playground');
const SITE_INDEX_MD = resolve(DOCS_DIR, 'index.md');
const SITE_API_MD = resolve(DOCS_DIR, 'api.md');
const SITE_FAVICON = resolve(DOCS_DIR, 'favicon.svg');
const VITEPRESS_CONFIG = resolve(DOCS_DIR, '.vitepress', 'config.mts');
const THEME_CSS = resolve(DOCS_DIR, '.vitepress', 'theme', 'custom.css');
const PLAYGROUND_VUE = resolve(DOCS_DIR, '.vitepress', 'theme', 'components', 'PlaygroundApp.vue');
const DOCS_VISUAL_VUE = resolve(DOCS_DIR, '.vitepress', 'theme', 'components', 'DocsVisual.vue');
const DEPLOY_WORKFLOW = resolve(REPO_ROOT, '.github', 'workflows', 'deploy.yml');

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

function readIfPresent(filePath: string): string {
  return existsSync(filePath) ? readFileSync(filePath, 'utf8') : '';
}

describe('VitePress site files and component structure', () => {
  test.each([
    ['docs/index.md', SITE_INDEX_MD],
    ['docs/api.md', SITE_API_MD],
    ['docs/favicon.svg', SITE_FAVICON],
    ['docs/.vitepress/config.mts', VITEPRESS_CONFIG],
    ['docs/.vitepress/theme/custom.css', THEME_CSS],
    ['docs/.vitepress/theme/components/PlaygroundApp.vue', PLAYGROUND_VUE],
    ['docs/.vitepress/theme/components/DocsVisual.vue', DOCS_VISUAL_VUE],
    ['.github/workflows/deploy.yml', DEPLOY_WORKFLOW],
  ])('%s exists', (_label, filePath) => {
    expect(existsSync(filePath)).toBe(true);
  });

  test('docs/index.md uses full-width page layout without sidebar or aside and mounts PlaygroundApp', () => {
    const md = readIfPresent(SITE_INDEX_MD);
    expect(md).toMatch(/^---[\s\S]*?\blayout:\s*page\b[\s\S]*?---/);
    expect(md).toMatch(/^---[\s\S]*?\bsidebar:\s*false\b[\s\S]*?---/);
    expect(md).toMatch(/^---[\s\S]*?\baside:\s*false\b[\s\S]*?---/);
    expect(md).toContain('<PlaygroundApp />');
  });

  test('PlaygroundApp.vue includes #playground, API link, and accurate pre-JS triangle fallback digits', () => {
    const vue = readIfPresent(PLAYGROUND_VUE);

    expect(vue).toMatch(/id=["']playground["']/);
    expect(vue).toContain('/api.html');
    expect(vue).toContain('2.953');
    expect(vue).toContain('4.035');
    expect(vue).toContain('5.000');
    expect(vue).toContain('<ClientOnly>');
  });
});

describe('docs/playground JavaScript hygiene', () => {
  test('docs/playground/ JS files contain zero Node-only imports/globals, eval(), new Function, or innerHTML', () => {
    expect(existsSync(PLAYGROUND_JS_DIR)).toBe(true);
    const jsFiles = listJsFiles(PLAYGROUND_JS_DIR);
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
      ['new Function', /\bnew\s+Function\s*\(/],
      ['innerHTML', /\.innerHTML\b/],
    ];

    for (const file of jsFiles) {
      const contents = readFileSync(file, 'utf8');
      for (const [label, regex] of forbiddenChecks) {
        expect(contents, `${file} should not contain ${label}`).not.toMatch(regex);
      }
    }
  });
});

describe('Theme CSS, copy hygiene, README link, and npm packing', () => {
  test('docs/api.md contains no internal notes or "observations" jargon in visitor copy', () => {
    const apiMd = readIfPresent(SITE_API_MD);
    expect(apiMd).toContain('API Reference');
    expect(apiMd).not.toContain('./lib/index.js');
    expect(apiMd).not.toMatch(/tickets?\s*0?[89]|ticket\s*10/i);
    expect(apiMd).not.toMatch(/css\s+tokens?|css\s+custom\s+properties/i);
    expect(apiMd).not.toMatch(/\bobservations\b/i);
  });

  test('docs/.vitepress/theme/custom.css defines required tokens, [hidden] rule, and 2x2 concepts grid', () => {
    const css = readIfPresent(THEME_CSS);

    for (const token of ['--bg', '--surface', '--text', '--muted', '--accent', '--border', '--danger']) {
      expect(css, `Expected CSS token ${token} in custom.css`).toContain(`${token}:`);
    }
    expect(css).toMatch(/\[hidden\]\s*\{[^}]*display:\s*none\s*!important\s*;/);
    expect(css).toMatch(/\.concepts-grid\s*\{[^}]*repeat\(2,\s*minmax\(0,\s*1fr\)\)/s);
  });

  test('docs/.vitepress/theme/custom.css scopes .vp-doc button/pill link colors, widens .lsp-home container, and keeps .api-meta-row.is-errors neutral', () => {
    const css = readIfPresent(THEME_CSS);

    // Full-width homepage container (1200px–1280px centered)
    expect(css).toMatch(/\.lsp-home\s+\.container\s*\{[^}]*max-width:\s*12[0-8]\dpx/s);

    // High-specificity selectors beating VitePress `.vp-doc a`
    expect(css).toMatch(/\.vp-doc\s+a\.btn-primary\s*\{[^}]*color:\s*#fff(?:fff)?\b/s);
    expect(css).toMatch(/\.vp-doc\s+a\.btn-primary:hover\s*\{[^}]*color:\s*#fff(?:fff)?\b/s);
    expect(css).toMatch(/\.vp-doc\s+a\.btn-secondary\s*\{[^}]*color:\s*var\(--text\)/s);
    expect(css).toMatch(/\.vp-doc\s+a\.api-link-pill\s*\{[^}]*color:\s*var\(--accent\)/s);
    expect(css).toMatch(/\.vp-doc\s+\.api-quick-jump-grid\s+a\s*\{[^}]*color:\s*var\(--text\)/s);

    // Errors metadata row must not use danger/red styling
    expect(css).not.toMatch(/\.api-meta-row\.is-errors\b[^}]*(?:--danger|180,\s*35,\s*24|#5c1f1a)/s);
  });

  test('README.md links to https://simoneast.github.io/least-squares-plus/', () => {
    const readme = readFileSync(resolve(REPO_ROOT, 'README.md'), 'utf8');
    expect(readme).toContain('https://simoneast.github.io/least-squares-plus/');
  });

  test('package.json defines VitePress scripts and excludes docs/, .github/, and scripts/ from npm pack', () => {
    const pkg = JSON.parse(readFileSync(resolve(REPO_ROOT, 'package.json'), 'utf8')) as {
      files?: string[];
      scripts?: Record<string, string>;
    };

    expect(pkg.scripts?.['build:site']).toBe('npm run build && vitepress build docs');
    expect(pkg.scripts?.serve).toBe('vitepress dev docs');
    expect(pkg.scripts?.['preview:site']).toBe('vitepress preview docs');
    expect(pkg.scripts?.prepublishOnly).toBe('npm run typecheck && npm run build && npm test');

    expect(pkg.files).toBeDefined();
    expect(pkg.files).not.toContain('docs');
    expect(pkg.files).not.toContain('.github');
    expect(pkg.files).not.toContain('scripts');

    const packOutput = execFileSync(
      process.platform === 'win32' ? 'npm.cmd' : 'npm',
      ['pack', '--dry-run', '--json'],
      { cwd: REPO_ROOT, encoding: 'utf8' },
    );
    const parsed = JSON.parse(packOutput) as Array<{ files: Array<{ path: string }> }>;
    const packedPaths = parsed[0]?.files.map((entry) => entry.path) ?? [];
    expect(packedPaths.some((p) => p.startsWith('docs/'))).toBe(false);
    expect(packedPaths.some((p) => p.startsWith('.github/'))).toBe(false);
    expect(packedPaths.some((p) => p.startsWith('scripts/'))).toBe(false);
  });
});
