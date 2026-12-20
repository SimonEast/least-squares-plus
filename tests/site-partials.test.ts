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

describe('shared site layout partials (Ticket 11)', () => {
  test.each([
    ['site-partials/header.html', resolve(PARTIALS_DIR, 'header.html')],
    ['site-partials/footer.html', resolve(PARTIALS_DIR, 'footer.html')],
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
      expect(renderedFooter).toContain(`href="${expectedFooterAltHref}"`);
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
      expect(html).not.toContain('{{API_ACTIVE}}');
      expect(html).not.toContain('{{FOOTER_ALT_LINK}}');
    }
  });
});
