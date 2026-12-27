import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';

const REPO_ROOT = resolve(import.meta.dirname, '..');
const DOCS_DIR = resolve(REPO_ROOT, 'docs');
const VITEPRESS_CONFIG = resolve(DOCS_DIR, '.vitepress', 'config.mts');

/** Internal repo notes stored in docs/ that are excluded from VitePress via srcExclude. */
const EXCLUDED_INTERNAL_DOCS = new Set<string>(['RELEASE.md', 'closure plan.md']);

function listSiteMarkdownFiles(): string[] {
  return readdirSync(DOCS_DIR)
    .filter((name) => name.endsWith('.md') && !EXCLUDED_INTERNAL_DOCS.has(name))
    .sort();
}

function extractIds(content: string): Set<string> {
  const ids = new Set<string>();
  // Match HTML id="..." attributes
  for (const match of content.matchAll(/\bid=["']([^"']+)["']/g)) {
    ids.add(match[1]);
  }
  // Match Markdown heading custom anchors `{#anchor-id}`
  for (const match of content.matchAll(/\{#([A-Za-z0-9_-]+)\}/g)) {
    ids.add(match[1]);
  }
  return ids;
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

/**
 * Extract sidebar links from `docs/.vitepress/config.mts`.
 *
 * Regex breakdown:
 * - sidebar:\s*\[([\s\S]*?)\n\s*\], : captures the sidebar array block
 * - link:\s*'([^']+)'               : captures each single-quoted route link
 */
function extractSidebarLinks(configSource: string): string[] {
  const sidebarMatch = configSource.match(/    sidebar:\s*\[([\s\S]*?)\n    \],/);
  if (!sidebarMatch) return [];
  const links: string[] = [];
  for (const match of sidebarMatch[1].matchAll(/link:\s*['"]([^'"]+)['"]/g)) {
    links.push(match[1]);
  }
  return links;
}

describe('/perfect-docs automated checks (VitePress)', () => {
  test('VitePress config excludes internal docs and every sidebar link matches an existing docs/*.md file', () => {
    expect(existsSync(VITEPRESS_CONFIG)).toBe(true);
    const configSource = readFileSync(VITEPRESS_CONFIG, 'utf8');

    // Internal notes in docs/ must stay excluded from the public site build.
    for (const internalDoc of EXCLUDED_INTERNAL_DOCS) {
      expect(configSource, `Expected srcExclude to include "${internalDoc}"`).toContain(
        `'${internalDoc}'`,
      );
    }

    const sidebarLinks = extractSidebarLinks(configSource);
    expect(sidebarLinks.length).toBeGreaterThan(0);

    const missing: string[] = [];
    for (const link of sidebarLinks) {
      // Convert `/learn-why.html` -> `learn-why.md`
      const normalized = link.replace(/^\//, '').split('#')[0]!.replace(/\.html$/, '.md');
      const mdPath = resolve(DOCS_DIR, normalized);
      if (!existsSync(mdPath)) {
        missing.push(`${link} -> missing docs/${normalized}`);
      }
    }

    expect(missing).toEqual([]);
  });

  test('docs/api.md frontmatter sets pageClass: api-page and outline: [2, 3] for right-sidebar functions', () => {
    const apiMd = readFileSync(resolve(DOCS_DIR, 'api.md'), 'utf8');
    expect(apiMd).toMatch(/^---[\s\S]*?\bpageClass:\s*api-page\b[\s\S]*?---/);
    expect(apiMd).toMatch(/^---[\s\S]*?\boutline:\s*\[2,\s*3\][\s\S]*?---/);
  });

  test('all runtime exports from src/index.ts have Markdown ### headings in docs/api.md', () => {
    const indexSource = readFileSync(resolve(REPO_ROOT, 'src', 'index.ts'), 'utf8');
    const apiMd = readFileSync(resolve(DOCS_DIR, 'api.md'), 'utf8');
    const runtimeExports = parseRuntimeExportsFromIndex(indexSource);

    expect(runtimeExports.length).toBeGreaterThan(0);

    const missingHeadings = runtimeExports.filter(
      (name) => !new RegExp(`^###\\s+\`${name}(?:\\(\\))?\``, 'm').test(apiMd),
    );
    expect(
      missingHeadings,
      `Exports missing Markdown ### headings in docs/api.md (won't appear in VitePress outline): ${missingHeadings.join(', ')}`,
    ).toEqual([]);

    const builtApiPath = resolve(DOCS_DIR, '.vitepress', 'dist', 'api.html');
    if (existsSync(builtApiPath)) {
      const builtApi = readFileSync(builtApiPath, 'utf8');
      const missingRendered = runtimeExports.filter(
        (name) => !new RegExp(`<h3[^>]*\\bid=["']${name.toLowerCase()}["']`).test(builtApi),
      );
      expect(
        missingRendered,
        `Built api.html missing rendered <h3 id="..."> for exports: ${missingRendered.join(', ')}`,
      ).toEqual([]);
    }
  });

  test('every runtime export entry in docs/api.md links back to at least one learn-*.html page', () => {
    const indexSource = readFileSync(resolve(REPO_ROOT, 'src', 'index.ts'), 'utf8');
    const apiMd = readFileSync(resolve(DOCS_DIR, 'api.md'), 'utf8');
    const runtimeExports = parseRuntimeExportsFromIndex(indexSource);

    const missingLearnLinks: string[] = [];
    for (const name of runtimeExports) {
      const entryPattern = new RegExp(
        `^::: api-entry[\\s\\S]*?^###\\s+\`${name}(?:\\(\\))?\`[\\s\\S]*?^:::$`,
        'm',
      );
      const match = entryPattern.exec(apiMd);
      if (!match) {
        missingLearnLinks.push(`${name}: missing ::: api-entry block with ### heading`);
        continue;
      }
      if (!/(?:\]\(\.\/learn-[^)]+\.html(?:#[^)]*)?\)|href=["']\.\/learn-[^"']+\.html(?:#[^"']*)?["'])/.test(match[0])) {
        missingLearnLinks.push(`${name}: missing link to ./learn-*.html`);
      }
    }

    expect(missingLearnLinks).toEqual([]);
  });

  test('every api.html#anchor link across docs/*.md and README.md resolves to a heading in built api.html', () => {
    const builtApiPath = resolve(DOCS_DIR, '.vitepress', 'dist', 'api.html');
    if (!existsSync(builtApiPath)) return;

    const builtIds = extractIds(readFileSync(builtApiPath, 'utf8'));
    const filesToCheck = [
      resolve(REPO_ROOT, 'README.md'),
      ...listSiteMarkdownFiles().map((f) => resolve(DOCS_DIR, f)),
    ];

    const broken: string[] = [];
    for (const filePath of filesToCheck) {
      const content = readFileSync(filePath, 'utf8');
      for (const match of content.matchAll(/api\.html#([A-Za-z0-9_-]+)/g)) {
        const anchor = match[1]!;
        if (!builtIds.has(anchor)) {
          broken.push(`${filePath.replace(REPO_ROOT + '/', '')}: api.html#${anchor}`);
        }
      }
    }

    expect(broken).toEqual([]);
  });

  test('site docs/*.md files contain no redundant boilerplate ("What this assumes: nothing" or "What this unlocks")', () => {
    const files = listSiteMarkdownFiles();
    expect(files.length).toBeGreaterThan(0);
    const hits: string[] = [];

    for (const file of files) {
      const md = readFileSync(resolve(DOCS_DIR, file), 'utf8');
      const plain = md.replace(/<[^>]+>/g, '');
      if (/what this assumes:\s*nothing/i.test(plain)) {
        hits.push(`${file}: contains "What this assumes: nothing"`);
      }
      if (/what this unlocks/i.test(plain)) {
        hits.push(`${file}: contains "What this unlocks"`);
      }
    }

    expect(hits).toEqual([]);
  });

  test('using-least-squares-in-surveying.md exists with expected heading and links', () => {
    const pagePath = resolve(DOCS_DIR, 'using-least-squares-in-surveying.md');
    expect(existsSync(pagePath)).toBe(true);
    const md = readFileSync(pagePath, 'utf8');
    expect(md).toContain('# Using Least Squares in Surveying');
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
      expect(md, `Missing link to ${target}`).toContain(target);
    }
  });

  test('docs/guide-excel.md lists exact live Excel paste columns (including 6-column Fenceline Fit) and native browser D.MMSS note', () => {
    const excelMd = readFileSync(resolve(DOCS_DIR, 'guide-excel.md'), 'utf8');

    // Exact live tab names (no stale Polygon / Curves labels in the table)
    for (const label of ['**Line & Curve Fit**', '**Traverse**', '**Network**', '**Fenceline Fit**']) {
      expect(excelMd, `Missing live tab label ${label} in docs/guide-excel.md`).toContain(label);
    }
    expect(excelMd).not.toMatch(/^\|\s*\*\*Polygon\*\*\s*\|/m);
    expect(excelMd).not.toMatch(/^\|\s*\*\*Curves\*\*\s*\|/m);

    // Exact 6-column Fenceline Fit order matching runPolygonFitDemo()
    const fenceRow = excelMd.split('\n').find((line) => line.startsWith('| **Fenceline Fit** |'));
    expect(fenceRow, 'Expected Fenceline Fit table row').toBeDefined();
    for (const col of ['Label', 'Measured East', 'Measured North', 'Target East', 'Target North', 'Tolerance']) {
      expect(fenceRow, `Fenceline Fit row missing column "${col}"`).toContain(col);
    }

    // Native browser D.MMSS default note in Step 3
    expect(excelMd).toMatch(/default to\s+\*\*`D\.MMSS`/i);
    expect(excelMd).toMatch(/only needed when writing JavaScript\/TypeScript code/i);
  });

  test('docs/start-web.md uses exact live homepage calculator tab names', () => {
    const webMd = readFileSync(resolve(DOCS_DIR, 'start-web.md'), 'utf8');
    for (const label of [
      '**Line & Curve Fit**',
      '**Traverse**',
      '**Network**',
      '**Fenceline Fit**',
      '**Right Triangle**',
      '**Formula Examples**',
    ]) {
      expect(webMd, `Missing live tab label ${label} in docs/start-web.md`).toContain(label);
    }
  });

  test('docs/start-code.md uses the standardized @1/+esm jsDelivr CDN URL and prints standardizedResiduals', () => {
    const startCodeMd = readFileSync(resolve(DOCS_DIR, 'start-code.md'), 'utf8');
    expect(startCodeMd).toContain('https://cdn.jsdelivr.net/npm/least-squares-plus@1/+esm');
    expect(startCodeMd).not.toContain('least-squares-plus@0.1');
    expect(startCodeMd).not.toContain('least-squares-plus@1.0.0/+esm');
    expect(startCodeMd).toContain('"standardizedResiduals"');
  });

  test('docs/api.md documents VERSION 1.0.0 and avoids stale v0.1 references', () => {
    const apiMd = readFileSync(resolve(DOCS_DIR, 'api.md'), 'utf8');
    expect(apiMd).toContain("export const VERSION: '1.0.0';");
    expect(apiMd).toContain("`'1.0.0'`");
    expect(apiMd).not.toContain("0.1.0");
    expect(apiMd).not.toMatch(/\bv0\.1\b/);
  });

  test('docs/.vitepress/config.mts defines a top-nav Learn dropdown with Start & Guides, Concepts, and Behind the Math groups', () => {
    const configSource = readFileSync(VITEPRESS_CONFIG, 'utf8');
    const navMatch = configSource.match(/    nav:\s*\[([\s\S]*?)\n    \],/);
    expect(navMatch, 'Expected nav array in config.mts').not.toBeNull();
    const navBlock = navMatch![1];

    expect(navBlock).toContain("text: 'Learn'");
    expect(navBlock).toContain("text: 'Start & Guides'");
    expect(navBlock).toContain("text: 'Concepts'");
    expect(navBlock).toContain("text: 'Behind the Math'");

    // Behind the Math must appear after Concepts inside the Learn dropdown
    expect(navBlock.indexOf("text: 'Behind the Math'")).toBeGreaterThan(
      navBlock.indexOf("text: 'Concepts'"),
    );

    const expectedLinks = [
      '/start-web.html',
      '/start-code.html',
      '/guide-excel.html',
      '/using-least-squares-in-surveying.html',
      '/guide-cases.html',
      '/learn-why.html',
      '/learn-core.html',
      '/learn-loss.html',
      '/learn-curves.html',
      '/learn-surveying.html',
      '/learn-shapes.html',
      '/math-bell-curve.html',
      '/math-matrices.html',
      '/math-solving-linear.html',
      '/math-linearization.html',
      '/math-iterations.html',
      '/math-robust-diagnostics.html',
    ];
    for (const link of expectedLinks) {
      expect(navBlock, `Learn dropdown missing link ${link}`).toContain(link);
    }
  });

  test('Behind the Math Articles 1-6 exist, appear in sidebar between Guides and Reference, and link forward cleanly', () => {
    const mathPages = [
      'math-bell-curve.md',
      'math-matrices.md',
      'math-solving-linear.md',
      'math-linearization.md',
      'math-iterations.md',
      'math-robust-diagnostics.md',
    ];
    for (const page of mathPages) {
      const fullPath = resolve(DOCS_DIR, page);
      expect(existsSync(fullPath), `Missing docs/${page}`).toBe(true);
      const md = readFileSync(fullPath, 'utf8');
      expect(md, `docs/${page} should not use the phrase "Plain English"`).not.toMatch(/plain english/i);
    }

    const configSource = readFileSync(VITEPRESS_CONFIG, 'utf8');
    const sidebarMatch = configSource.match(/    sidebar:\s*\[([\s\S]*?)\n    \],/);
    expect(sidebarMatch, 'Expected sidebar array in config.mts').not.toBeNull();
    const sidebarBlock = sidebarMatch![1];

    const guidesIdx = sidebarBlock.indexOf("text: 'Guides'");
    const mathIdx = sidebarBlock.indexOf("text: 'Behind the Math'");
    const refIdx = sidebarBlock.indexOf("text: 'Reference'");
    expect(mathIdx, 'Expected Behind the Math group in sidebar').toBeGreaterThan(-1);
    expect(mathIdx).toBeGreaterThan(guidesIdx);
    expect(mathIdx).toBeLessThan(refIdx);

    const mathLinks = mathPages.map((p) => `/${p.replace(/\.md$/, '.html')}`);
    let lastPos = mathIdx;
    for (const link of mathLinks) {
      const pos = sidebarBlock.indexOf(link, mathIdx);
      expect(pos, `Sidebar Behind the Math missing or misordered link ${link}`).toBeGreaterThan(lastPos);
      lastPos = pos;
    }

    // Article 3 links forward to Article 4
    const article3 = readFileSync(resolve(DOCS_DIR, 'math-solving-linear.md'), 'utf8');
    expect(article3).toContain('./math-linearization.html');
  });

  test('Learn pages include gentle cross-links to matching Behind the Math articles', () => {
    const crossLinks: Array<[string, string]> = [
      ['learn-why.md', './math-bell-curve.html'],
      ['learn-core.md', './math-iterations.html'],
      ['learn-loss.md', './math-robust-diagnostics.html'],
      ['learn-surveying.md', './math-linearization.html'],
    ];
    for (const [file, target] of crossLinks) {
      const md = readFileSync(resolve(DOCS_DIR, file), 'utf8');
      expect(md, `Expected gentle cross-link ${target} in docs/${file}`).toContain(target);
    }
  });

  test('docs/learn-*.md pair recurring English idioms with literal wording for ESL readers', () => {
    const checks: Array<[string, RegExp]> = [
      ['learn-why.md', /creep in\s*\([^)]+\)/i],
      ['learn-core.md', /wiggle room\s*\([^)]+\)/i],
      ['learn-core.md', /bumped peg\s*\([^)]+\)/i],
      ['learn-loss.md', /yank\s*\([^)]+\)/i],
      ['learn-loss.md', /shrugs off\s*\([^)]+\)/i],
      ['learn-curves.md', /veers off fast:\s*turns sharply away/i],
      ['learn-shapes.md', /bumped peg\s*\([^)]+\)/i],
    ];
    for (const [file, pattern] of checks) {
      const md = readFileSync(resolve(DOCS_DIR, file), 'utf8');
      expect(md, `Expected literal explanation beside idiom in docs/${file}`).toMatch(pattern);
    }
  });
});
