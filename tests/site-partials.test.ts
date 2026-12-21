import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';
import {
  injectPartialsIntoHtml,
  loadSitePartials,
  renderPartial,
} from '../scripts/build-site.mjs';

const REPO_ROOT = resolve(import.meta.dirname, '..');
const PARTIALS_DIR = resolve(REPO_ROOT, 'site-partials');
const DOCS_DIR = resolve(REPO_ROOT, 'docs');

describe('shared site layout partials (Tickets 11 & 15)', () => {
  test.each([
    ['site-partials/header.html', resolve(PARTIALS_DIR, 'header.html')],
    ['site-partials/footer.html', resolve(PARTIALS_DIR, 'footer.html')],
    ['site-partials/docs-sidebar.html', resolve(PARTIALS_DIR, 'docs-sidebar.html')],
    ['scripts/build-site.mjs', resolve(REPO_ROOT, 'scripts', 'build-site.mjs')],
  ])('%s exists', (_label, filePath) => {
    expect(existsSync(filePath)).toBe(true);
  });

  test('package.json build:site delegates to scripts/build-site.mjs', () => {
    const pkg = JSON.parse(readFileSync(resolve(REPO_ROOT, 'package.json'), 'utf8')) as {
      scripts?: Record<string, string>;
      files?: string[];
    };
    expect(pkg.scripts?.['build:site']).toBe('npm run build && node scripts/build-site.mjs');
    expect(pkg.files).not.toContain('site-partials');
    expect(pkg.files).not.toContain('scripts');
    expect(pkg.files).not.toContain('docs');
  });

  test.each([
    ['index', 'docs/index.html', './index.html#playground', './api.html'],
    ['api', 'docs/api.html', './api.html', './index.html#playground'],
  ])(
    '%s (%s) matches freshly rendered header and footer partials verbatim',
    (pageKey, relPath, expectedActiveHref, expectedFooterAltHref) => {
      const htmlPath = resolve(REPO_ROOT, relPath);
      const html = readFileSync(htmlPath, 'utf8');
      const partials = loadSitePartials(REPO_ROOT);

      expect(html).toContain(`data-page="${pageKey}"`);
      expect(html).toContain('<!-- partial:header:start -->');
      expect(html).toContain('<!-- partial:header:end -->');
      expect(html).toContain('<!-- partial:footer:start -->');
      expect(html).toContain('<!-- partial:footer:end -->');

      const expected = injectPartialsIntoHtml(html, partials);
      expect(html).toBe(expected);

      const renderedHeader = renderPartial(partials.header, pageKey);
      const renderedFooter = renderPartial(partials.footer, pageKey);
      expect(renderedHeader).toContain(`href="${expectedActiveHref}" class="is-active"`);
      expect(renderedHeader).toContain('href="./learn-why.html"');
      expect(renderedFooter).toContain(`href="${expectedFooterAltHref}"`);
    },
  );

  test.each(['start-web', 'start-code', 'learn-why', 'learn-core', 'guide-excel'])(
    'renderPartial highlights Learn nav link for %s',
    (pageKey) => {
      const partials = loadSitePartials(REPO_ROOT);
      const renderedHeader = renderPartial(partials.header, pageKey);
      const renderedSidebar = renderPartial(partials.docsSidebar, pageKey);
      expect(renderedHeader).toContain('href="./learn-why.html" class="is-active"');
      expect(renderedSidebar).toContain(`href="./${pageKey}.html" class="is-active" aria-current="page"`);
    },
  );

  test('injectPartialsIntoHtml throws if data-page attribute or markers are missing', () => {
    const partials = loadSitePartials(REPO_ROOT);
    expect(() => injectPartialsIntoHtml('<html><body></body></html>', partials)).toThrow(
      /data-page/i,
    );
    expect(() =>
      injectPartialsIntoHtml('<html data-page="index"><body></body></html>', partials),
    ).toThrow(/partial:header:start/i);
  });

  test('docs/lib and site-partials stay clean in static docs output', () => {
    const indexHtml = readFileSync(resolve(DOCS_DIR, 'index.html'), 'utf8');
    const apiHtml = readFileSync(resolve(DOCS_DIR, 'api.html'), 'utf8');
    for (const html of [indexHtml, apiHtml]) {
      expect(html).not.toContain('{{INDEX_ACTIVE}}');
      expect(html).not.toContain('{{LEARN_ACTIVE}}');
      expect(html).not.toContain('{{API_ACTIVE}}');
      expect(html).not.toContain('{{FOOTER_ALT_LINK}}');
    }
  });

  test('version pill appears only on docs/index.html hero and not in shared header', () => {
    const partials = loadSitePartials(REPO_ROOT);
    const renderedHeader = renderPartial(partials.header, 'index');
    expect(renderedHeader).not.toContain('id="version-badge"');
    expect(renderedHeader).not.toContain('version-pill');

    const indexHtml = readFileSync(resolve(DOCS_DIR, 'index.html'), 'utf8');
    const apiHtml = readFileSync(resolve(DOCS_DIR, 'api.html'), 'utf8');
    const learnHtml = readFileSync(resolve(DOCS_DIR, 'learn-why.html'), 'utf8');

    expect(indexHtml).toContain('id="version-badge"');
    expect(indexHtml).toContain('class="version-pill"');
    const heroMatch = indexHtml.match(/<section class="hero">[\s\S]*?<\/section>/);
    expect(heroMatch?.[0]).toContain('id="version-badge"');

    expect(apiHtml).not.toContain('id="version-badge"');
    expect(learnHtml).not.toContain('id="version-badge"');
  });

  test('shared footer includes Suggest a doc improvement GitHub Issues link', () => {
    const partials = loadSitePartials(REPO_ROOT);
    const renderedFooter = renderPartial(partials.footer, 'index');
    expect(renderedFooter).toContain('Suggest a doc improvement');
    expect(renderedFooter).toContain(
      'href="https://github.com/SimonEast/least-squares-plus/issues/new?title=Docs%3A%20"',
    );
  });
});
