/**
 * M8 — the ten mathematical red lines, exercised against the REAL vendored
 * zym-wasm (no mocks). Every assertion is an exact symbolic result.
 */
import { describe, expect, it } from 'vitest';
import { isZeroText, loadZymModule, makeSession, splitOf } from './helpers';

const opts = { positive: false, wantParity: false, commit: true };

describe('M8.1 implicit identity zero is certified by isZeroSymbolic', () => {
  it('recognises the Pythagorean identity after one Zym normalisation', async () => {
    const mod = await loadZymModule();
    const ctx = new mod.ZymContext(4);
    ctx.symbols('x');
    const e = ctx.parse('sin(x)^2 + cos(x)^2 - 1', false, true);
    // The raw probe is ratNormal-based; the adapter adds one simplify pass and
    // re-asks isZeroSymbolic (never a text comparison).
    expect(e.simplify().isZeroSymbolic()).toBe(true);
    e.free();
    ctx.free();
    expect(await isZeroText('sin(x)^2 + cos(x)^2 - 1')).toBe(true);
  });

  it('recognises the expanded cube identity', async () => {
    const mod = await loadZymModule();
    const ctx = new mod.ZymContext(4);
    ctx.symbols('x');
    const e = ctx.parse('(x + 1)^3 - x^3 - 3*x^2 - 3*x - 1', false, true);
    expect(e.isZeroSymbolic()).toBe(true);
    e.free();
    ctx.free();
    expect(await isZeroText('(x + 1)^3 - x^3 - 3*x^2 - 3*x - 1')).toBe(true);
  });

  it('does not certify non-zero expressions', async () => {
    expect(await isZeroText('x^2 - 1')).toBe(false);
    expect(await isZeroText('sin(x)')).toBe(false);
    expect(await isZeroText('sin(x)^2 + cos(x)^2')).toBe(false);
    expect(await isZeroText('1')).toBe(false);
  });
});

describe('M8.2 removable singularity is a structural change', () => {
  it('Cancel turns (x²-1)/(x-1) into x+1 and reports the cleared denominator', async () => {
    const s = await makeSession('(x^2 - 1)/(x - 1)');
    const r = s.apply('cancel', {}, opts);
    expect(r.ok).toBe(true);
    expect(r.text).toBe('x + 1');
    expect(r.changed).toBe(true);
    expect(r.denomCleared).toBe(true);
    expect(r.deltaC).toBeGreaterThan(0);
    expect(r.hasVarDenom).toBe(false);
    expect(r.isZero).toBe(false);
  });

  it('marks a no-op cancel as unchanged (no free reward)', async () => {
    const s = await makeSession('x + 1');
    const r = s.apply('cancel', {}, opts);
    expect(r.changed).toBe(false);
    expect(r.deltaC).toBe(0);
    expect(r.trigRemoved).toBe(0);
  });
});

describe('M8.3 removable vs L’Hôpital interception', () => {
  it('reports indeterminate without the amulet', async () => {
    const s = await makeSession('(x^2 - 1)/(x - 1)');
    const r = s.apply('snipe', { point: 1 }, opts);
    expect(r.singularity).toBe('indeterminate');
    expect(r.changed).toBe(false);
    expect(r.text).toBe(s.formula);
  });

  it('cures it with a free cancel when the amulet is held', async () => {
    const s = await makeSession('(x^2 - 1)/(x - 1)');
    const r = s.apply('snipe', { point: 1 }, { ...opts, lhopital: true });
    expect(r.singularity).toBe('none');
    expect(r.tags).toContain('lhopital');
    expect(r.text).toBe('x + 1');
  });

  it('keeps genuine poles fatal even with the amulet', async () => {
    const s = await makeSession('1/x');
    const r = s.apply('snipe', { point: 0 }, { ...opts, lhopital: true });
    expect(r.singularity).toBe('pole');
    expect(r.changed).toBe(false);
  });
});

describe('M8.4 transcendental zeros are never faked', () => {
  it('refuses to turn sin(x) into sin(x)/x at c=0', async () => {
    const s = await makeSession('sin(x)');
    const r = s.apply('snipe', { point: 0 }, opts);
    expect(r.text).toBe('sin(x)');
    expect(r.text).not.toContain('/');
    expect(r.blocked).toBe('transcendental_zero');
    expect(r.changed).toBe(false);
    expect(r.singularity).toBe('none');
  });
});

describe('M8.5 odd functions across a pole are not short-circuited', () => {
  it('∫₋₁¹ 1/x dx is a pole, not a parity-based ZERO', async () => {
    const s = await makeSession('1/x');
    const r = s.apply('integral', {}, opts);
    expect(r.singularity).toBe('pole');
    expect(r.isZero).toBe(false);
    expect(r.changed).toBe(false);
  });

  it('∫₋₁¹ 1/x² dx is rejected as a pole too', async () => {
    const s = await makeSession('1/x^2');
    const r = s.apply('integral', {}, opts);
    expect(['pole', 'divergent']).toContain(r.singularity);
    expect(r.isZero).toBe(false);
  });
});

describe('M8.6 a legal odd function is an exact ZERO', () => {
  it('∫₋₁¹ (x³+sin x) dx = 0', async () => {
    const s = await makeSession('x^3 + sin(x)');
    const r = s.apply('integral', {}, opts);
    expect(r.ok).toBe(true);
    expect(r.isZero).toBe(true);
    expect(r.text).toBe('0');
    expect(r.deltaC).toBeGreaterThan(0);
    expect(r.trigRemoved).toBe(1);
  });
});

describe('M8.7 non-elementary integrals stay honest and lazy', () => {
  it('∫₋₁¹ e^(−x²) dx is non_elementary (no penalty, no fake number)', async () => {
    const s = await makeSession('exp(-x^2)');
    const r = s.apply('integral', {}, opts);
    expect(r.singularity).toBe('non_elementary');
    expect(r.isZero).toBe(false);
    expect(r.changed).toBe(false);
    expect(r.scalarText).toContain('integral');
  });
});

describe('M8.8 horizontal asymptote stripping never collapses to a constant', () => {
  it('lim∞ (2x+1)/(x+1) = 2 strips the asymptote instead of writing 2', async () => {
    const s = await makeSession('(2*x + 1)/(x + 1)');
    const r = s.apply('limit', {}, opts);
    expect(r.scalarText).toBe('2');
    expect(r.text).not.toBe('2');
    expect(r.isConstant).toBe(false);
    // E − 2 must be exactly −1/(x+1)
    expect(await isZeroText(`(${r.text}) + 1/(x + 1)`)).toBe(true);
  });

  it('a zero limit is a ZERO kill', async () => {
    const s = await makeSession('1/x');
    const r = s.apply('limit', {}, opts);
    expect(r.isZero).toBe(true);
    expect(r.text).toBe('0');
  });

  it('divergent limits are reported, not silently clamped', async () => {
    for (const formula of ['x^2', 'exp(x)']) {
      const s = await makeSession(formula);
      const r = s.apply('limit', {}, opts);
      expect(r.singularity).toBe('divergent');
      expect(r.isZero).toBe(false);
      expect(r.changed).toBe(false);
    }
    const osc = await makeSession('sin(x)');
    expect(osc.apply('limit', {}, opts).singularity).toBe('divergent');
  });
});

describe('M8.9 Factor keeps the denominator armour', () => {
  it('(x²-1)/(x-2) collapses to (x-1)/(x-2)', async () => {
    const s = await makeSession('(x^2 - 1)/(x - 2)');
    const r = s.apply('factor', {}, opts);
    expect(r.ok).toBe(true);
    const { den } = await splitOf(r.text);
    expect(den).toContain('x - 2');
    expect(await isZeroText(`(${r.text}) - (x - 1)/(x - 2)`)).toBe(true);
  });

  it('a repeated root is peeled without touching the denominator', async () => {
    const s = await makeSession('(x - 1)^2*(x + 2)/(x^2 + 1)');
    const r = s.apply('factor', {}, opts);
    const { den } = await splitOf(r.text);
    expect(den).toContain('x^2 + 1');
  });
});

describe('M8.10 the x > 0 overlay mounts and unmounts', () => {
  it('refine(sqrt(x²)) stays sqrt(x²) without the assumption', async () => {
    const mod = await loadZymModule();
    const ctx = new mod.ZymContext(4);
    ctx.symbols('x');
    const e = ctx.parse('sqrt(x^2)', false, true);
    expect(e.refine().toInfix(false, false)).toBe('sqrt(x^2)');
    e.free();
    ctx.free();
  });

  it('refine folds sqrt(x²), |x| and ln(eˣ) once x > 0 is registered', async () => {
    const mod = await loadZymModule();
    const ctx = new mod.ZymContext(4);
    ctx.assumePositive('x');
    ctx.symbols('x');
    const cases: Array<[string, string]> = [
      ['sqrt(x^2)', 'x'],
      ['abs(x)', 'x'],
      ['log(exp(x))', 'x'],
    ];
    for (const [input, expected] of cases) {
      const e = ctx.parse(input, false, true);
      expect(e.refine().toInfix(false, false)).toBe(expected);
      e.free();
    }
    ctx.free();
  });

  it('the session applies the overlay only while the joker is held', async () => {
    // `cancel` is a genuine no-op here, so the only possible change is refine().
    const off = await makeSession('sqrt(x^2)');
    const unchanged = off.apply('cancel', {}, { positive: false, wantParity: false, commit: true });
    expect(unchanged.text).toBe('sqrt(x^2)');
    expect(unchanged.changed).toBe(false);

    const on = await makeSession('sqrt(x^2)');
    const refined = on.apply('cancel', {}, { positive: true, wantParity: false, commit: true });
    expect(refined.text).toBe('x');
    expect(refined.changed).toBe(true);
  });
});
