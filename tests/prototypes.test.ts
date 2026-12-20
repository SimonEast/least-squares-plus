import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';
import { VERSION } from '../src/index.js';

const REPO_ROOT = resolve(import.meta.dirname, '..');

/**
 * Execute one of the legacy prototype scripts using the active Node binary
 * and return its standard output as a UTF-8 string.
 *
 * Example:
 * runPrototype('main.js') -> 'Iteration 0 Params: ...'
 */
function runPrototype(scriptName: string): string {
  const scriptPath = resolve(REPO_ROOT, scriptName);
  return execFileSync(process.execPath, [scriptPath], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
  });
}

/**
 * Parse a numeric array printed by `console.log(..., [a, b, c])`.
 *
 * Regex breakdown:
 * - label (escaped literal): matches the preceding output heading
 * - \s*: optional whitespace after the heading
 * - \[\s*([^\]]+)\s*\]: captures the comma-separated numbers inside brackets
 */
function parseNumberArray(output: string, label: string): number[] {
  const escapedLabel = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = output.match(new RegExp(`${escapedLabel}\\s*\\[\\s*([^\\]]+)\\s*\\]`));
  if (!match?.[1]) {
    throw new Error(`Could not find array for label "${label}" in script output.`);
  }
  return match[1].split(',').map((token) => Number(token.trim()));
}

/**
 * Parse a single floating-point value printed after a label.
 *
 * Regex breakdown:
 * - label (escaped literal): matches the preceding output heading
 * - \s*: optional whitespace
 * - (-?\d+(?:\.\d+)?(?:e[+-]?\d+)?): captures optional sign, integer/decimal, and optional exponent
 */
function parseNumber(output: string, label: string): number {
  const escapedLabel = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = output.match(
    new RegExp(`${escapedLabel}\\s*(-?\\d+(?:\\.\\d+)?(?:e[+-]?\\d+)?)`, 'i'),
  );
  if (!match?.[1]) {
    throw new Error(`Could not find number for label "${label}" in script output.`);
  }
  return Number(match[1]);
}

describe('package entry point', () => {
  test('VERSION matches package.json version', () => {
    const pkg = JSON.parse(readFileSync(resolve(REPO_ROOT, 'package.json'), 'utf8')) as {
      version: string;
    };
    expect(VERSION).toBe(pkg.version);
  });
});

describe('prototype baseline scripts', () => {
  // Run each prototype script once and confirm it exits cleanly with output
  test.each([
    ['main.js', 'Adjusted sides (a, b, c):'],
    ['closure-adjust.js', '===== TRAVERSE CLOSURE ADJUSTMENT ====='],
    ['test2.js', '=== FINAL RESULT ==='],
  ])('%s runs cleanly via node and prints expected section header', (script, header) => {
    const output = runPrototype(script);
    expect(output).toContain(header);
  });

  test('main.js produces a valid Pythagorean triangle adjustment', () => {
    const output = runPrototype('main.js');
    const adjusted = parseNumberArray(output, 'Adjusted sides (a, b, c):');
    const residuals = parseNumberArray(output, 'Residuals (obs - adjusted):');
    const ssr = parseNumber(output, 'Sum of squared residuals:');
    const iterations = parseNumber(output, 'Iterations taken:');

    expect(adjusted).toHaveLength(3);
    expect(residuals).toHaveLength(3);

    const [a, b, c] = adjusted as [number, number, number];
    expect(Math.sqrt(a * a + b * b)).toBeCloseTo(c, 10);
    expect(a).toBeCloseTo(2.9762929, 5);
    expect(b).toBeCloseTo(4.0678101, 5);
    expect(c).toBeCloseTo(5.0403768, 5);
    expect(ssr).toBeGreaterThan(0);
    expect(ssr).toBeLessThan(0.01);
    expect(iterations).toBeGreaterThan(0);
  });

  test('closure-adjust.js closes the 4-leg traverse accurately', () => {
    const output = runPrototype('closure-adjust.js');
    const closureBefore = parseNumber(output, 'Closure error before:');
    const closureAfter = parseNumber(output, 'Closure error after:');
    const wssr = parseNumber(output, 'Sum of squared residuals (weighted):');
    const iterations = parseNumber(output, 'Iterations taken:');

    // All 4 legs should be reported in the output table
    for (let leg = 1; leg <= 4; leg += 1) {
      expect(output).toContain(`LEG ${leg}`);
    }

    expect(closureBefore).toBeCloseTo(0.01, 6);
    expect(closureAfter).toBeCloseTo(0, 8);
    expect(wssr).toBeGreaterThan(0);
    expect(wssr).toBeLessThan(0.01);
    expect(iterations).toBeGreaterThan(0);
  });

  test('test2.js produces a valid weighted Pythagorean triangle adjustment', () => {
    const output = runPrototype('test2.js');
    const adjusted = parseNumberArray(output, 'Adjusted sides (a, b, c):');
    const residuals = parseNumberArray(output, 'Residuals               :');
    const iterations = parseNumber(output, 'Iterations taken        :');
    const finalError = parseNumber(output, 'Final parameter error   :');

    expect(adjusted).toHaveLength(3);
    expect(residuals).toHaveLength(3);

    const [a, b, c] = adjusted as [number, number, number];
    // Side c has weight 100 vs 1 for a and b, so c stays very close to 5.0
    expect(Math.sqrt(a * a + b * b)).toBeCloseTo(c, 10);
    expect(Math.abs(c - 5.0)).toBeLessThan(0.005);
    expect(iterations).toBeGreaterThan(0);
    expect(finalError).toBeGreaterThan(0);
    expect(finalError).toBeLessThan(0.01);
  });
});
