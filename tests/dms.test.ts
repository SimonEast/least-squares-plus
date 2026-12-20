import { describe, expect, test } from 'vitest';
import { dms, toDms } from '../src/index.js';

describe('dms() and toDms()', () => {
  test.each([
    [0, 0],
    [45, 45],
    [45.3, 45.5],
    [45.3015, 45 + 30 / 60 + 15 / 3600],
    [45.30155, 45 + 30 / 60 + 15.5 / 3600],
    [-45.3015, -(45 + 30 / 60 + 15 / 3600)],
    [180, 180],
    [359.5959, 359 + 59 / 60 + 59 / 3600],
    [0.003, 30 / 3600],
  ])('dms(%s) -> %s', (input, expected) => {
    expect(dms(input)).toBeCloseTo(expected, 10);
  });

  test.each([
    [0, 0],
    [45, 45],
    [45.5, 45.3],
    [45 + 30 / 60 + 15 / 3600, 45.3015],
    [45 + 30 / 60 + 15.5 / 3600, 45.30155],
    [-(45 + 30 / 60 + 15 / 3600), -45.3015],
    [359 + 59 / 60 + 59 / 3600, 359.5959],
  ])('toDms(%s) -> %s', (input, expected) => {
    expect(toDms(input)).toBe(expected);
  });

  test('toDms() carries rounded seconds cleanly into minutes and degrees', () => {
    expect(toDms(45 + 59 / 60 + 59.99999 / 3600)).toBe(46);
    expect(toDms(45 + 10 / 60 + 59.99999 / 3600)).toBe(45.11);
    expect(toDms(-(45 + 59 / 60 + 59.99999 / 3600))).toBe(-46);
    // Custom rounding precision
    expect(toDms(45 + 30 / 60 + 59.96 / 3600, 1)).toBe(45.31);
  });

  test('dms() rejects invalid minutes, invalid seconds, and non-finite inputs', () => {
    expect(() => dms(45.6)).toThrow('minutes');
    expect(() => dms(45.99)).toThrow('minutes');
    expect(() => dms(45.596)).toThrow('seconds');
    expect(() => dms(-12.3075)).toThrow('seconds');
    expect(() => dms(Number.NaN)).toThrow('finite');
    expect(() => dms(Number.POSITIVE_INFINITY)).toThrow('finite');
  });

  test('toDms() rejects invalid inputs and secondDecimals', () => {
    expect(() => toDms(Number.NaN)).toThrow('finite');
    expect(() => toDms(Number.NEGATIVE_INFINITY)).toThrow('finite');
    expect(() => toDms(45, -1)).toThrow('secondDecimals');
    expect(() => toDms(45, 1.5)).toThrow('secondDecimals');
  });
});
