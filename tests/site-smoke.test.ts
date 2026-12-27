import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, test } from 'vitest';
import vitepressConfig from '../docs/.vitepress/config.mts';

const REPO_ROOT = resolve(import.meta.dirname, '..');
const DOCS_DIR = resolve(REPO_ROOT, 'docs');
const PLAYGROUND_JS_DIR = resolve(DOCS_DIR, 'playground');
const SITE_INDEX_MD = resolve(DOCS_DIR, 'index.md');
const SITE_API_MD = resolve(DOCS_DIR, 'api.md');
const SITE_FAVICON = resolve(DOCS_DIR, 'public', 'favicon.svg');
const LEGACY_FAVICON = resolve(DOCS_DIR, 'favicon.svg');
const DIST_DIR = resolve(DOCS_DIR, '.vitepress', 'dist');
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
    ['docs/public/favicon.svg', SITE_FAVICON],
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
    expect(css).toMatch(/\.vp-doc\s+\.api-links\s+a\s*\{[^}]*color:\s*var\(--accent\)/s);
    expect(css).toMatch(/\.vp-doc\s+\.api-quick-jump-grid\s+a[\s\S]*?\{[^}]*color:\s*var\(--text\)/s);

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

describe('Ticket 29: phased dark mode, bold headings, CSS baseline, and favicon', () => {
  test('config.mts enables appearance: true and links /least-squares-plus/favicon.svg in head', () => {
    const config = readIfPresent(VITEPRESS_CONFIG);
    expect(config).toMatch(/\bappearance:\s*true\b/);
    expect(config).toMatch(/head:\s*\[[\s\S]*?rel:\s*['"]icon['"][\s\S]*?href:\s*['"]\/least-squares-plus\/favicon\.svg['"]/);
  });

  test('favicon is moved from docs/favicon.svg to docs/public/favicon.svg and emitted into dist/', () => {
    expect(existsSync(LEGACY_FAVICON)).toBe(false);
    expect(existsSync(SITE_FAVICON)).toBe(true);
    expect(existsSync(resolve(DIST_DIR, 'favicon.svg'))).toBe(true);

    const builtIndex = readIfPresent(resolve(DIST_DIR, 'index.html'));
    expect(builtIndex).toMatch(/<link[^>]+rel=["']icon["'][^>]+href=["']\/least-squares-plus\/favicon\.svg["']/);
  });

  test('custom.css maps shared theme tokens to VitePress --vp-c-* tokens and sets dark brand overrides', () => {
    const css = readIfPresent(THEME_CSS);
    expect(css).toMatch(/--bg:\s*var\(--vp-c-bg\)/);
    expect(css).toMatch(/--surface:\s*var\(--vp-c-bg\)/);
    expect(css).toMatch(/--surface-alt:\s*var\(--vp-c-bg-soft\)/);
    expect(css).toMatch(/--text:\s*var\(--vp-c-text-1\)/);
    expect(css).toMatch(/--muted:\s*var\(--vp-c-text-2\)/);
    expect(css).toMatch(/--border:\s*var\(--vp-c-divider\)/);
    expect(css).toMatch(/--accent:\s*var\(--vp-c-brand-1\)/);
    expect(css).toMatch(/\.dark\s*\{[^}]*--vp-c-brand-1:/s);
    expect(css).toMatch(/\.dark\s*\{[^}]*--vp-c-brand-2:/s);
    expect(css).toMatch(/\.dark\s*\{[^}]*--vp-c-brand-3:/s);
  });

  test('custom.css restores bold headings and includes non-clashing simon-vitepress.scss baseline tweaks', () => {
    const css = readIfPresent(THEME_CSS);
    // Bold headings (700)
    expect(css).toMatch(/\.vp-doc\s+h1,\s*\.vp-doc\s+h2,\s*\.vp-doc\s+h3,\s*\.vp-doc\s+h4[\s\S]*?\{[^}]*font-weight:\s*700/s);
    // Active top nav border & sidebar spacing
    expect(css).toMatch(/\.VPNavBarMenuLink\.active\s*\{[^}]*border-bottom:\s*1px\s+solid\s+var\(--vp-c-brand-1\)/s);
    expect(css).toMatch(/\.VPSidebar\s+\.group\s*\{[^}]*padding-top:\s*12px\s*!important/s);
    expect(css).toMatch(/\.VPSidebar\s+\.VPSidebarItem\.level-0\s*\{[^}]*padding-bottom:\s*12px/s);
    // Narrow outline dropdown fix
    expect(css).toMatch(/@media\s*\(min-width:\s*960px\)\s*\{[^}]*\.VPLocalNavOutlineDropdown\s*>\s*\.items\s*\{[^}]*width:\s*auto/s);
    // Prose/table readability, captions, last-updated, kbd, and print rules
    expect(css).toMatch(/\.vp-doc\s+h1\s*\{[^}]*line-height:\s*1\.1\b/s);
    expect(css).toMatch(/\.vp-doc\s+p,\s*\.vp-doc\s+li\s*\{[^}]*line-height:\s*1\.75\b/s);
    expect(css).toMatch(/\.vp-doc\s+td\s*\{[^}]*vertical-align:\s*top/s);
    expect(css).toMatch(/table\s*>\s*caption[\s\S]*?color:\s*var\(--vp-c-text-3\)/);
    expect(css).toMatch(/\.VPLastUpdated\.VPLastUpdated\s*\{[^}]*font-size:\s*11px/s);
    expect(css).toMatch(/\.VPDoc\s+kbd\s*\{/);
    expect(css).toMatch(/@media\s+print\s*\{[\s\S]*?\.VPNav\s+\.content-body[\s\S]*?\.VPLocalNav[\s\S]*?\.VPSidebar/);
    // Must NOT flatten monospace inline code fonts
    expect(css).not.toMatch(/html\s+\.vp-doc\s+code\s*\{\s*font-family:\s*inherit/);
  });

  test('custom.css isolates .playground-card and .docs-figure on a crisp light surface in .dark mode', () => {
    const css = readIfPresent(THEME_CSS);
    const darkSurfaceMatch = css.match(/\.dark\s+\.playground-card,\s*\.dark\s+\.docs-figure\s*\{([^}]*)\}/s);
    expect(darkSurfaceMatch, 'Expected .dark .playground-card, .dark .docs-figure block').not.toBeNull();
    const block = darkSurfaceMatch?.[1] ?? '';

    expect(block).toMatch(/background:\s*#ffffff\b/i);
    expect(block).toMatch(/color:\s*#18201c\b/i);
    expect(block).toMatch(/border-color:\s*var\(--vp-c-divider\)/);
    for (const token of [
      '--bg',
      '--surface',
      '--surface-alt',
      '--surface-soft',
      '--text',
      '--muted',
      '--border',
      '--accent',
      '--accent-soft',
      '--accent-hover',
      '--danger',
      '--danger-soft',
    ]) {
      expect(block, `Expected light-mode reset for ${token} inside .dark card block`).toContain(`${token}:`);
    }
  });
});

describe('Ticket 30: homepage bold headings and hero Learn the concepts CTA', () => {
  test('custom.css sets font-weight: 700 for .lsp-home h1-h4 alongside .vp-doc h1-h4', () => {
    const css = readIfPresent(THEME_CSS);
    expect(css).toMatch(
      /\.vp-doc\s+h1,\s*\.vp-doc\s+h2,\s*\.vp-doc\s+h3,\s*\.vp-doc\s+h4,\s*\.lsp-home\s+h1,\s*\.lsp-home\s+h2,\s*\.lsp-home\s+h3,\s*\.lsp-home\s+h4\s*\{[^}]*font-weight:\s*700/s,
    );
    // Ensure no homepage heading selector resets font-weight below 700
    expect(css).not.toMatch(
      /(?:\.lsp-home\s+h[1-4]|\.hero\s+h1|\.section-heading\s+h2|\.playground-panel-header\s+h3|\.concept-card\s+h3)\s*\{[^}]*font-weight:\s*(?:400|500|600|normal|inherit)\b/s,
    );
  });

  test('PlaygroundApp.vue renders 3 hero CTAs in order with Learn the concepts linking to /learn-why.html', () => {
    const vue = readIfPresent(PLAYGROUND_VUE);
    const actionsMatch = vue.match(/<div\s+class="hero-actions">([\s\S]*?)<\/div>/);
    expect(actionsMatch, 'Expected .hero-actions container in PlaygroundApp.vue').not.toBeNull();
    const actionsHtml = actionsMatch?.[1] ?? '';

    const links = [...actionsHtml.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/g)].map((m) => ({
      attrs: m[1] ?? '',
      text: (m[2] ?? '').replace(/\s+/g, ' ').trim(),
    }));

    expect(links).toHaveLength(3);
    expect(links[0]?.attrs).toMatch(/class="btn-primary"/);
    expect(links[0]?.attrs).toMatch(/href="#playground"/);
    expect(links[0]?.text).toBe('Try the calculators');

    expect(links[1]?.attrs).toMatch(/class="btn-secondary"/);
    expect(links[1]?.attrs).toMatch(/:href="withBase\('\/learn-why\.html'\)"/);
    expect(links[1]?.text).toBe('Learn the concepts');

    expect(links[2]?.attrs).toMatch(/class="btn-secondary"/);
    expect(links[2]?.attrs).toMatch(/:href="withBase\('\/api\.html'\)"/);
    expect(links[2]?.text).toBe('Explore the JavaScript &amp; TypeScript API →');
  });
});

describe('Ticket 32: v1.0.0 release prep and homepage hero lead order', () => {
  test('PlaygroundApp.vue hero lead sentence 2 leads with curve/triangle/fenceline before traverse/network', () => {
    const vue = readIfPresent(PLAYGROUND_VUE);
    const leadMatch = vue.match(/<p\s+class="hero-lead">([\s\S]*?)<\/p>/);
    expect(leadMatch, 'Expected .hero-lead paragraph in PlaygroundApp.vue').not.toBeNull();
    const normalized = (leadMatch?.[1] ?? '').replace(/\s+/g, ' ').trim();

    expect(normalized).toContain(
      'Use the calculators right here to fit a line or curve, square up a right-angle triangle, align a fenceline, or close a surveying traverse and balance a network — or drop the library into Node.js or any web app for custom formulas, batch scripts, and custom tolerances.',
    );
  });

  test('package.json version is 1.0.0', () => {
    const pkg = JSON.parse(readFileSync(resolve(REPO_ROOT, 'package.json'), 'utf8')) as {
      version: string;
    };
    expect(pkg.version).toBe('1.0.0');
  });

  test('PlaygroundApp.vue uses @1/+esm jsDelivr CDN URL and not least-squares-plus@0.1', () => {
    const vue = readIfPresent(PLAYGROUND_VUE);
    expect(vue).toContain('https://cdn.jsdelivr.net/npm/least-squares-plus@1/+esm');
    expect(vue).not.toContain('least-squares-plus@0.1');
  });
});

describe('Ticket 34: Behind the Math navigation wiring', () => {
  test('config.mts includes Behind the Math in both sidebar and top-nav Learn dropdown', () => {
    type NavGroup = { text: string; items: Array<{ text: string; link: string }> };
    const learnDropdown = vitepressConfig.themeConfig?.nav?.find((n) => n.text === 'Learn');
    const navGroups =
      learnDropdown && 'items' in learnDropdown ? (learnDropdown.items as NavGroup[]) : [];
    const sidebarGroups = Array.isArray(vitepressConfig.themeConfig?.sidebar)
      ? (vitepressConfig.themeConfig.sidebar as NavGroup[])
      : [];

    const expectedMathLinks = [
      '/math-bell-curve.html',
      '/math-matrices.html',
      '/math-solving-linear.html',
      '/math-linearization.html',
      '/math-iterations.html',
      '/math-robust-diagnostics.html',
    ];

    for (const [label, groups] of [
      ['nav Learn dropdown', navGroups],
      ['sidebar', sidebarGroups],
    ] as const) {
      const mathGroup = groups.find((g) => g.text === 'Behind the Math');
      expect(mathGroup, `Expected "Behind the Math" in ${label}`).toBeDefined();
      expect(mathGroup!.items.map((i) => i.link)).toEqual(expectedMathLinks);
    }
  });

  test('config.mts enables markdown.math and built math pages render MathJax SVGs', () => {
    const config = readIfPresent(VITEPRESS_CONFIG);
    expect(config).toMatch(/markdown:\s*\{[\s\S]*?math:\s*true/);

    const bellCurveHtml = resolve(REPO_ROOT, 'docs/.vitepress/dist/math-bell-curve.html');
    if (existsSync(bellCurveHtml)) {
      const html = readFileSync(bellCurveHtml, 'utf8');
      expect(html).toContain('<mjx-container');
      expect(html).not.toContain('$$');
    }
  });
});
