import { describe, expect, it } from 'vitest';
import {
  formatCompact,
  formatInt,
  formatMoney,
  formatMult,
  formatScore,
  formatScoreParts,
} from '../bigScore';

describe('bigScore', () => {
  it('groups integers below 1e6', () => {
    expect(formatScore(0)).toBe('0');
    expect(formatScore(300)).toBe('300');
    expect(formatScore(48_600)).toBe('48,600');
    expect(formatScore(999_999)).toBe('999,999');
    expect(formatScoreParts(1234)).toEqual({ kind: 'plain', text: '1,234' });
  });

  it('switches to scientific notation at 1e6', () => {
    expect(formatScore(1_000_000)).toBe('1.00e6');
    expect(formatScore(1_234_567)).toBe('1.23e6');
    expect(formatScoreParts(2.5e9)).toEqual({ kind: 'sci', mantissa: '2.50', exponent: 9 });
  });

  it('handles negative, NaN and Infinity without throwing', () => {
    expect(formatScore(-48_600)).toBe('-48,600');
    expect(formatScoreParts(Number.NaN).kind).toBe('special');
    expect(formatScoreParts(Number.POSITIVE_INFINITY)).toEqual({ kind: 'special', text: '∞' });
  });

  it('formats money, mult and compact forms', () => {
    expect(formatMoney(6)).toBe('$6');
    expect(formatMoney(1234)).toBe('$1,234');
    expect(formatMult(2)).toBe('2');
    expect(formatMult(2.5)).toBe('2.5');
    expect(formatMult(2.125)).toBe('2.13');
    expect(formatInt(1300.4)).toBe('1,300');
    expect(formatCompact(48_600)).toBe('48.6K');
    expect(formatCompact(1_200_000)).toBe('1.2M');
  });
});
