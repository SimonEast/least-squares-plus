import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Disable interactive TTY ticker when running under CI or when --no-color is passed (clean agent mode)
const isCleanMode = Boolean(process.env.CI) || process.argv.includes('--no-color');

export default defineConfig({
  resolve: {
    alias: {
      // Mirrors docs/.vitepress/config.mts so playground/visual modules resolve identically in tests and VitePress.
      'least-squares-plus': path.resolve(__dirname, 'src/index.ts'),
    },
  },
  test: {
    reporters: [['default', { isTTY: !isCleanMode }]],
  },
});
