/**
 * The twelve operator cards against the real engine, plus singularity
 * classification and a 200-play zero-leak audit.
 */
import { describe, expect, it } from 'vitest';
import { makeSession } from './helpers';

const opts = { positive: false, wantParity: false, commit: true };

describe('twelve operator cards', () => {
  it('一阶求导 d/dx', async () => {
    const s = await makeSession('x^2 - 1');
    const r = s.apply('diff', {}, opts);
    expect(r.text).toBe('2*x');
    expect(r.isZero).toBe(false);
  });

  it('一阶求导 on a pure constant is a ZERO with the ×1.5 bonus', async () => {
    const s = await makeSession('5');
    const r = s.apply('diff', {}, opts);
    expect(r.isZero).toBe(true);
    expect(r.bonusMult).toBe(1.5);
    expect(r.tags).toContain('constantKill');
  });

  it('二阶重导 d²/dx² and its +10 MULT collapse bonus', async () => {
    const s = await makeSession('x^2 - 1');
    expect(s.apply('diff2', {}, opts).text).toBe('2');

    const cubic = await makeSession('x^3');
    const r = cubic.apply('diff2', {}, opts);
    expect(r.isZero).toBe(false);
    expect(r.text).toBe('6*x');
  });

  it('泰勒截断 O(x⁴) strips exp/sin shells and refuses poles', async () => {
    const exp = await makeSession('exp(x)');
    const r = exp.apply('taylor', {}, opts);
    expect(r.text).toContain('x^3/6');
    expect(r.hasTrig).toBe(false);

    const pole = await makeSession('1/x');
    expect(pole.apply('taylor', {}, opts).singularity).toBe('pole');

    const branch = await makeSession('sqrt(x)');
    expect(branch.apply('taylor', {}, opts).singularity).toBe('pole');
  });

  it('指数中和 ·e⁻ˣ removes an exp shell exactly', async () => {
    const s = await makeSession('exp(x)*(x^2 - 1)');
    const r = s.apply('expkill', {}, opts);
    expect(r.text).toBe('x^2 - 1');
    expect(r.deltaC).toBeGreaterThan(0);
  });

  it('代数约分 Cancel / 通分合流 Together', async () => {
    const cancel = await makeSession('(x^2 - 1)/(x - 1)');
    expect(cancel.apply('cancel', {}, opts).text).toBe('x + 1');

    const together = await makeSession('1/x + 1/(x + 1)');
    const r = together.apply('together', {}, opts);
    expect(r.text).toBe('(2*x + 1)/(x*(x + 1))');
  });

  it('零积坍缩 Factor keeps the denominator', async () => {
    const s = await makeSession('(x - 1)^2*(x + 2)');
    const r = s.apply('factor', {}, opts);
    expect(r.text).not.toContain('^2');
    expect(r.deltaC).toBeGreaterThan(0);
  });

  it('零点狙击 x=c strips a real root and adds +4 MULT', async () => {
    const s = await makeSession('x^2 - 1');
    const r = s.apply('snipe', { point: 1 }, opts);
    expect(r.text).toBe('x + 1');
    expect(r.bonusFlatMult).toBe(4);
  });

  it('零点狙击 with the imaginary pass strips x²+1 and adds ×3', async () => {
    const s = await makeSession('(x^2 + 1)*(x + 2)');
    const r = s.apply('snipe', { point: 'i' }, opts);
    expect(r.text).toBe('x + 2');
    expect(r.bonusMult).toBe(3);
    expect(r.tags).toContain('imaginaryHit');
  });

  it('三角配对 +cos²/+sin² is a free setup that can complete an identity', async () => {
    const s = await makeSession('sin(x)^2 - 1');
    const r = s.apply('trigPair', { trig: 'cos' }, opts);
    expect(r.isZero).toBe(true);

    const other = await makeSession('cos(x)^2 - 1');
    expect(other.apply('trigPair', { trig: 'sin' }, opts).isZero).toBe(true);
  });

  it('富氏坍缩 Fu collapses trigonometric identities', async () => {
    for (const formula of [
      'sin(x)^2 + cos(x)^2 - 1',
      'cos(x)*tan(x) - sin(x)',
      'sin(2*x) - 2*sin(x)*cos(x)',
    ]) {
      const s = await makeSession(formula);
      const r = s.apply('fu', {}, opts);
      expect(r.isZero).toBe(true);
      expect(r.trigRemoved).toBeGreaterThan(0);
    }
  });

  it('奇偶积分 ∫₋₁¹ kills odd functions and keeps non-zero scalars out', async () => {
    const odd = await makeSession('x^3 + sin(x)');
    expect(odd.apply('integral', {}, opts).isZero).toBe(true);

    const even = await makeSession('x^2');
    const r = even.apply('integral', {}, opts);
    expect(r.isZero).toBe(false);
    expect(r.blocked).toBe('nonzero_scalar');
    expect(r.scalarText).toBe('2/3');
    expect(r.text).toBe('x^2');
  });

  it('无穷极限 lim∞ kills zero limits and strips asymptotes', async () => {
    const zero = await makeSession('1/x');
    expect(zero.apply('limit', {}, opts).isZero).toBe(true);

    const asymptote = await makeSession('(2*x + 1)/(x + 1)');
    const r = asymptote.apply('limit', {}, opts);
    expect(r.scalarText).toBe('2');
    expect(r.tags).toContain('asymptote');
  });
});

describe('feature report', () => {
  it('reports complexity, deltaC, trig and denominator events', async () => {
    const s = await makeSession('(x^2 - 1)/(x - 1) + sin(x)^2');
    const before = s.currentAnalysis.complexity;
    const r = s.apply('cancel', {}, opts);
    expect(r.oldComplexity).toBe(before);
    expect(r.deltaC).toBe(r.oldComplexity - r.complexity);
    expect(r.hasTrig).toBe(true);
    expect(r.trigCount).toBe(1);
    expect(r.hasVarDenom).toBe(false);
  });

  it('rejects runaway growth as a compute meltdown', async () => {
    const s = await makeSession('x^2');
    const r = s.apply('diff', {}, opts);
    expect(r.overload).toBe(false);
    // A deliberately oversized expression trips the 600-char fuse.
    const big = Array.from({ length: 60 }, (_, i) => `sin(x)^${i + 1}`).join(' + ');
    const s2 = await makeSession(big);
    const r2 = s2.apply('expkill', {}, opts);
    expect(r2.overload).toBe(true);
    expect(r2.changed).toBe(false);
  });

  it('detects parity exactly', async () => {
    const s = await makeSession('x^3 + sin(x)');
    expect(s.parityOf('x^3 + sin(x)')).toBe('odd');
    expect(s.parityOf('x^2 + cos(x)')).toBe('even');
    expect(s.parityOf('x^2 + x')).toBe('none');
    expect(s.parityOf('5')).toBe('none');
  });

  it('detects the x > 0 parity overlay does not interfere', async () => {
    const s = await makeSession('x^3 + sin(x)');
    const r = s.apply('diff', {}, { positive: true, wantParity: true, commit: false });
    // d/dx (x³ + sin x) = 3x² + cos x — even, and the parity probe must run in
    // the plain context even though the x > 0 overlay is mounted.
    expect(r.parity).toBe('even');
  });
});

describe('zero-leak audit', () => {
  it('survives 200 plays while rebuilding the arena', async () => {
    const s = await makeSession('(x^2 - 1)/(x - 1)');
    const before = s.stats();
    const formulas = [
      '(x^2 - 1)/(x - 1)',
      'x^2 - 1',
      'sin(x)^2 + cos(x)^2 - 1',
      'exp(x)*(x^2 - 1)',
      'x^3 + sin(x)',
      '(2*x + 1)/(x + 1)',
    ];
    const cards = ['cancel', 'diff', 'fu', 'together', 'integral', 'limit', 'factor', 'snipe', 'expkill', 'taylor'] as const;
    for (let i = 0; i < 200; i++) {
      const formula = formulas[i % formulas.length]!;
      const card = cards[i % cards.length]!;
      s.setFormula(formula);
      const r = s.apply(card, { point: 1, trig: 'cos' }, opts);
      expect(r.ms).toBeGreaterThanOrEqual(0);
    }
    const after = s.stats();
    expect(after.ops).toBe(before.ops + 200);
    expect(after.rebuilds).toBeGreaterThan(before.rebuilds);
    // The arena is rebuilt every 120 operations, so the live node count stays
    // bounded no matter how long the run is.
    expect(after.baseNodes).toBeLessThan(60_000);
  });
});
