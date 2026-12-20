import { defineConfig } from 'vitest/config';

// Disable interactive TTY ticker when running under CI or when --no-color is passed (clean agent mode)
const isCleanMode = Boolean(process.env.CI) || process.argv.includes('--no-color');

export default defineConfig({
  test: {
    reporters: [['default', { isTTY: !isCleanMode }]],
  },
});
