import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bracketedSpans from 'markdown-it-bracketed-spans';
import container from 'markdown-it-container';
import { defineConfig } from 'vitepress';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Shared Learn navigation groups used by both the top-nav Learn dropdown and the left sidebar.
const learnNavGroups = [
  {
    text: 'Quick Starts',
    items: [
      { text: 'Online Calculators', link: '/start-web.html' },
      { text: 'First Script', link: '/start-code.html' },
    ],
  },
  {
    text: 'Concepts',
    items: [
      { text: '1. Why Measurements Disagree', link: '/learn-why.html' },
      { text: '2. Core Concepts', link: '/learn-core.html' },
      { text: '3. L2 vs L1 vs Huber', link: '/learn-loss.html' },
      { text: '4. Lines & Curves', link: '/learn-curves.html' },
      { text: '5. Surveying Adjustments', link: '/learn-surveying.html' },
      { text: '6. Triangles & Rigid Fit', link: '/learn-shapes.html' },
    ],
  },
  {
    text: 'Guides',
    items: [
      { text: 'Excel to Code', link: '/guide-excel.html' },
      { text: 'Real-World Case Studies', link: '/guide-cases.html' },
      {
        text: 'Using Least Squares in Surveying',
        link: '/using-least-squares-in-surveying.html',
      },
    ],
  },
  {
    text: 'Behind the Math',
    items: [
      { text: '1. Why Squaring Works: The Bell Curve', link: '/math-bell-curve.html' },
      { text: '2. Do You Really Need Matrices?', link: '/math-matrices.html' },
      { text: '3. Solving Flat Problems: Normals & QR', link: '/math-solving-linear.html' },
      {
        text: '4. Straightening Curves: Taylor & Sensitivities',
        link: '/math-linearization.html',
      },
      {
        text: '5. Taking Safe Steps: Damping & Convergence',
        link: '/math-iterations.html',
      },
      {
        text: '6. Outliers & Locked Values: IRLS & Flags',
        link: '/math-robust-diagnostics.html',
      },
    ],
  },
];

export default defineConfig({
  title: 'Least Squares Plus',
  description:
    'Zero-dependency TypeScript and JavaScript library for weighted least-squares (L2), least-absolute-error (L1), and Huber adjustments — surveying traverses and networks, triangles, best-fit shapes, and curves.',

  // Preserve GitHub Pages subpath and all existing .html live URLs.
  base: '/least-squares-plus/',
  cleanUrls: false,

  // Keep internal repo notes in docs/ out of the published website.
  srcExclude: ['RELEASE.md', 'closure plan.md'],

  // Phased dark mode: Markdown/API pages follow --vp-c-* tokens; unadapted interactive cards stay on a crisp light surface.
  appearance: true,

  // Render $...$ and $$...$$ LaTeX equations to static inline SVGs at build time (via markdown-it-mathjax3),
  // enable [text]{.class} bracketed spans, and register the ::: api-entry card container.
  markdown: {
    math: true,
    config: (md) => {
      md.use(bracketedSpans);
      md.use(container, 'api-entry', {
        render: (tokens, idx) =>
          tokens[idx].nesting === 1 ? '<article class="api-entry">\n' : '</article>\n',
      });
    },
  },

  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/least-squares-plus/favicon.svg' }],
  ],

  themeConfig: {
    nav: [
      { text: 'Calculators', link: '/#playground' },
      { text: 'Learn', items: learnNavGroups },
      { text: 'API Reference', link: '/api.html' },
    ],

    sidebar: [
      ...learnNavGroups,
      {
        text: 'Reference',
        items: [{ text: 'API Reference', link: '/api.html' }],
      },
    ],

    search: {
      provider: 'local',
    },

    socialLinks: [
      { icon: 'github', link: 'https://github.com/SimonEast/least-squares-plus' },
    ],

    editLink: {
      pattern: 'https://github.com/SimonEast/least-squares-plus/edit/main/docs/:path',
      text: 'Edit this page on GitHub',
    },

    footer: {
      message:
        'MIT License · Zero runtime dependencies · <a href="https://github.com/SimonEast/least-squares-plus/issues/new?title=Docs%3A%20">Suggest a doc improvement</a>',
    },
  },

  vite: {
    resolve: {
      alias: {
        // Mirrors vitest.config.ts so interactive playground/visual modules import straight from TypeScript source.
        'least-squares-plus': path.resolve(__dirname, '../../src/index.ts'),
      },
    },
  },
});
