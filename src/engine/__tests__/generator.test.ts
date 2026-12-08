import { describe, expect, it } from 'vitest';
import {
  GEN_BANDS,
  HARD_MAX_COMPLEXITY,
  TEMPLATE_POOL,
  bandFor,
  dailySeed,
  generateFormulaCandidates,
  generateSeed,
  hashString,
  mulberry32,
  satisfiesBoss,
  todayKey,
} from '../generator';
import { measureText } from '../zymAdapter';

describe('mulberry32 / deterministic seeds', () => {
  it('hashString is stable and 32-bit', () => {
    expect(hashString('daily-2026-12-08')).toBe(hashString('daily-2026-12-08'));
    expect(hashString('a')).not.toBe(hashString('b'));
    for (const s of ['', 'x', 'daily-2026-12-08', 'ABC123']) {
      const h = hashString(s);
      expect(Number.isInteger(h)).toBe(true);
      expect(h).toBeGreaterThanOrEqual(0);
      expect(h).toBeLessThanOrEqual(0xffffffff);
    }
  });

  it('mulberry32 replays the same stream for the same seed', () => {
    const a = mulberry32(hashString('daily-2026-12-08'));
    const b = mulberry32(hashString('daily-2026-12-08'));
    const seqA = Array.from({ length: 16 }, () => a());
    const seqB = Array.from({ length: 16 }, () => b());
    expect(seqA).toEqual(seqB);
    for (const v of seqA) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
    const c = mulberry32(hashString('daily-2026-12-09'));
    expect(Array.from({ length: 4 }, () => c())).not.toEqual(seqA.slice(0, 4));
  });

  it('daily seeds are stable per local date and different across days', () => {
    expect(todayKey(new Date(2026, 11, 8))).toBe('2026-12-08');
    expect(todayKey(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(dailySeed('2026-12-08')).toBe('daily-2026-12-08');
    expect(dailySeed('2026-12-08')).not.toBe(dailySeed('2026-12-09'));
  });

  it('random seeds are 6 readable characters', () => {
    for (let i = 0; i < 25; i++) {
      const seed = generateSeed();
      expect(seed).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
    }
  });
});

describe('formula candidates', () => {
  it('is deterministic per (seed, index, ante, boss)', () => {
    const opts = { seed: 'ABC123', index: 3, ante: 2, boss: 'expFog' as const };
    const a = generateFormulaCandidates(opts);
    const b = generateFormulaCandidates(opts);
    expect(a).toEqual(b);
    const c = generateFormulaCandidates({ ...opts, index: 4 });
    expect(c).not.toEqual(a);
  });

  it('always has a fallback and unique entries', () => {
    const list = generateFormulaCandidates({ seed: 'ZZZ999', index: 0, ante: 3, boss: null });
    expect(list.length).toBeGreaterThan(30);
    expect(new Set(list.map((t) => t.replace(/\s+/g, ''))).size).toBe(list.length);
    expect(list).toContain('(x^2 - 1)/(x - 1)');
  });

  it('keeps the template pool above 30 multi-style entries', () => {
    expect(TEMPLATE_POOL.length).toBeGreaterThan(30);
    const kinds = TEMPLATE_POOL.join(' ');
    expect(kinds).toMatch(/exp\(/);
    expect(kinds).toMatch(/sin\(/);
    expect(kinds).toMatch(/sqrt\(/);
    expect(kinds).toContain('/');
  });

  it('respects boss constraints', () => {
    expect(satisfiesBoss('(x - 1) * (x^2 - 1) / (x - 1)', 'singularityMinefield')).toBe(true);
    expect(satisfiesBoss('x^2 - 1', 'singularityMinefield')).toBe(false);
    expect(satisfiesBoss('exp(x) * x', 'expFog')).toBe(true);
    expect(satisfiesBoss('x^2 - 1', 'expFog')).toBe(false);
    expect(satisfiesBoss('x^2 - 1', 'taylorHeadwind')).toBe(true);
  });

  it('candidate shells land inside the ante band most of the time', () => {
    for (const ante of [1, 2, 3]) {
      const band = bandFor(ante);
      let inBand = 0;
      for (let index = 0; index < 12; index++) {
        const [first] = generateFormulaCandidates({ seed: 'SEED42', index, ante, boss: null });
        const c = measureText(first!).complexity;
        if (c >= band.min && c <= band.max) inBand += 1;
      }
      expect(inBand).toBeGreaterThanOrEqual(9);
    }
  });

  it('never generates something above the hard ceiling', () => {
    for (const ante of [1, 2, 3, 4, 5]) {
      const band = bandFor(ante);
      expect(band.max).toBeLessThanOrEqual(HARD_MAX_COMPLEXITY);
      for (let index = 0; index < 10; index++) {
        for (const boss of [null, 'expFog', 'singularityMinefield', 'taylorHeadwind'] as const) {
          const first = generateFormulaCandidates({ seed: 'EDGE', index, ante, boss })[0]!;
          expect(measureText(first).complexity).toBeLessThanOrEqual(HARD_MAX_COMPLEXITY);
          expect(satisfiesBoss(first, boss)).toBe(true);
        }
      }
    }
  });

  it('bands are monotonically harder', () => {
    expect(GEN_BANDS[0]!.min).toBeLessThan(GEN_BANDS[1]!.min);
    expect(GEN_BANDS[1]!.min).toBeLessThan(GEN_BANDS[2]!.min);
  });
});
