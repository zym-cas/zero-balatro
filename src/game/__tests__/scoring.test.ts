import { describe, expect, it } from 'vitest';
import { CARD_DEFS, CARD_IDS, STARTING_DECK_SIZE, cardStats, startingDeck } from '../cards';
import { JOKER_ORDER, JOKERS } from '../jokers';
import { blindFor, targetFor } from '../blinds';
import { resolvePlay, type PlayInput } from '../scoring';
import type { CardId, JokerState, ScoreStep } from '../types';
import type { OpOutcome } from '../../engine/protocol';

function op(partial: Partial<OpOutcome> = {}): OpOutcome {
  return {
    ok: true,
    text: 'x + 1',
    latex: 'x + 1',
    oldText: '(x^2 - 1)/(x - 1)',
    oldLatex: '(x^2 - 1)/(x - 1)',
    oldComplexity: 9,
    complexity: 2,
    deltaC: 7,
    isZero: false,
    isConstant: false,
    hasTrig: false,
    trigCount: 0,
    trigRemoved: 0,
    hasVarDenom: false,
    denomCleared: true,
    parity: 'none',
    singularity: 'none',
    overload: false,
    changed: true,
    bonusMult: 1,
    bonusFlatMult: 0,
    tags: [],
    ms: 1,
    ...partial,
  };
}

function joker(defId: JokerState['defId'], growth = 0): JokerState {
  return { defId, growth };
}

function baseInput(partial: Partial<PlayInput> = {}): PlayInput {
  return {
    card: CARD_DEFS.cancel,
    level: 1,
    op: op(),
    free: false,
    jokers: [],
    discardsLeft: 3,
    stepsLeft: 5,
    zeroStreak: 0,
    chainHits: 0,
    ante: 1,
    boss: null,
    lhopital: false,
    ...partial,
  };
}

const labels = (steps: ScoreStep[]) => steps.map((s) => s.label);

describe('cards', () => {
  it('ships the 12 operators and the 14-card starting deck', () => {
    expect(CARD_IDS).toHaveLength(12);
    const deck = startingDeck();
    expect(deck).toHaveLength(STARTING_DECK_SIZE);
    const counts = deck.reduce<Record<string, number>>((acc, id) => {
      acc[id] = (acc[id] ?? 0) + 1;
      return acc;
    }, {});
    expect(counts).toEqual({
      diff: 3,
      cancel: 2,
      together: 2,
      snipe: 2,
      fu: 2,
      trigPair: 1,
      diff2: 1,
      expkill: 1,
    });
  });

  it('grows +15 CHIPS / +1 MULT per level, capped at Lv.5', () => {
    expect(cardStats('diff', 1)).toEqual({ chips: 30, mult: 2 });
    expect(cardStats('diff', 3)).toEqual({ chips: 60, mult: 4 });
    expect(cardStats('diff', 9)).toEqual({ chips: 90, mult: 6 });
    expect(cardStats('integral', 5)).toEqual({ chips: 130, mult: 8 });
  });

  it('defines 10 jokers with unique ids and costs', () => {
    expect(JOKER_ORDER).toHaveLength(10);
    expect(new Set(JOKER_ORDER).size).toBe(10);
    for (const id of JOKER_ORDER) {
      expect(JOKERS[id].cost).toBeGreaterThan(0);
      expect(JOKERS[id].name.length).toBeGreaterThan(0);
    }
  });
});

describe('blinds', () => {
  it('matches the specified Ante 1–3 curve', () => {
    expect(blindFor(1, 0).target).toBe(300);
    expect(blindFor(1, 1).target).toBe(500);
    expect(blindFor(1, 2).target).toBe(800);
    expect(blindFor(2, 0).target).toBe(1400);
    expect(blindFor(2, 1).target).toBe(2400);
    expect(blindFor(2, 2).target).toBe(4000);
    expect(blindFor(3, 0).target).toBe(7500);
    expect(blindFor(3, 1).target).toBe(13000);
    expect(blindFor(3, 2).target).toBe(22000);
  });

  it('assigns one boss per ante', () => {
    expect(blindFor(1, 2).boss).toBe('expFog');
    expect(blindFor(2, 2).boss).toBe('singularityMinefield');
    expect(blindFor(3, 2).boss).toBe('taylorHeadwind');
    expect(blindFor(1, 0).boss).toBeNull();
    expect(blindFor(1, 1).boss).toBeNull();
  });

  it('keeps climbing in endless mode', () => {
    expect(targetFor(4, 0)).toBeGreaterThan(targetFor(3, 2));
    expect(targetFor(6, 2)).toBeGreaterThan(targetFor(5, 2));
  });
});

describe('base scoring', () => {
  it('pays base + 25 per point of ΔC', () => {
    const r = resolvePlay(baseInput());
    const base = r.steps[0]!;
    expect(base.kind).toBe('base');
    expect(base.chips).toBe(45 + 7 * 25);
    expect(base.mult).toBe(3);
    expect(r.stepScore).toBe((45 + 175) * 3);
    expect(r.consumesStep).toBe(true);
  });

  it('falls back to 10 × 1 for an inert preparation step', () => {
    const r = resolvePlay(baseInput({ op: op({ deltaC: -4, changed: true, denomCleared: false }) }));
    expect(r.steps[0]!.chips).toBe(10);
    expect(r.steps[0]!.mult).toBe(1);
    expect(r.stepScore).toBe(10);
  });

  it('halves the d/dx multiplier on the singularity minefield boss', () => {
    const r = resolvePlay(
      baseInput({ card: CARD_DEFS.diff, boss: 'singularityMinefield', op: op({ denomCleared: false }) }),
    );
    expect(r.steps[0]!.mult).toBe(1); // 2 × 0.5
  });
});

describe('singularity handling', () => {
  it('poles roll the formula back, cost a step and score nothing', () => {
    const r = resolvePlay(baseInput({ op: op({ singularity: 'pole', changed: false, deltaC: 0 }) }));
    expect(r.stepScore).toBe(0);
    expect(r.consumesStep).toBe(true);
    expect(r.singularity).toBe('pole');
    expect(r.nextZeroStreak).toBe(0);
    expect(r.steps[0]!.kind).toBe('singularity');
  });

  it('divergent limits are fatal too', () => {
    const r = resolvePlay(baseInput({ op: op({ singularity: 'divergent', changed: false, deltaC: 0 }) }));
    expect(r.stepScore).toBe(0);
    expect(r.singularity).toBe('divergent');
  });

  it('compute meltdown is fatal', () => {
    const r = resolvePlay(baseInput({ op: op({ overload: true, changed: false, deltaC: 0 }) }));
    expect(r.overload).toBe(true);
    expect(r.stepScore).toBe(0);
  });

  it('a lazy non-elementary integral is not punished', () => {
    const r = resolvePlay(
      baseInput({
        card: CARD_DEFS.integral,
        op: op({ singularity: 'non_elementary', changed: false, deltaC: 0, isConstant: false }),
      }),
    );
    expect(r.singularity).toBe('non_elementary');
    expect(r.stepScore).toBe(10);
    expect(r.consumesStep).toBe(true);
  });
});

describe('joker cascade', () => {
  it('triggers left to right and shows the running totals', () => {
    const r = resolvePlay(
      baseInput({
        jokers: [joker('chain'), joker('parityMirror')],
        card: CARD_DEFS.diff,
        op: op({ parity: 'odd', denomCleared: false }),
      }),
    );
    const chainStep = r.steps.find((s) => s.jokerId === 'chain')!;
    const parityStep = r.steps.find((s) => s.jokerId === 'parityMirror')!;
    expect(chainStep.jokerIndex).toBe(0);
    expect(parityStep.jokerIndex).toBe(1);
    // d/dx is 30 × 2 at Lv.1 → ×1.5 chain → ×2 parity
    expect(chainStep.mult).toBeCloseTo(2 * 1.5);
    expect(parityStep.mult).toBeCloseTo(2 * 1.5 * 2);
  });

  it('毕达哥拉斯狂热 grows +4 MULT and applies it immediately', () => {
    const first = resolvePlay(
      baseInput({ jokers: [joker('pythagoras')], op: op({ trigRemoved: 2 }) }),
    );
    expect(first.growthDelta[0]).toBe(4);
    const pyth = first.steps.find((s) => s.jokerId === 'pythagoras')!;
    expect(pyth.label).toBe('+4 MULT');

    const second = resolvePlay(
      baseInput({ jokers: [joker('pythagoras', 4)], op: op({ trigRemoved: 1 }) }),
    );
    expect(second.growthDelta[0]).toBe(4);
    expect(second.steps.find((s) => s.jokerId === 'pythagoras')!.label).toBe('+8 MULT');
  });

  it('链式收割机 only fires on derivatives', () => {
    expect(resolvePlay(baseInput({ jokers: [joker('chain')], card: CARD_DEFS.cancel })).steps.some((s) => s.jokerId === 'chain')).toBe(false);
    const hit = resolvePlay(baseInput({ jokers: [joker('chain')], card: CARD_DEFS.diff2 }));
    expect(hit.steps.some((s) => s.jokerId === 'chain')).toBe(true);
    expect(hit.nextChainHits).toBe(1);
  });

  it('约分刺客 pays ×2.5 and +$2 on a cleared denominator', () => {
    const r = resolvePlay(baseInput({ jokers: [joker('cancelAssassin')] }));
    expect(r.moneyDelta).toBe(2);
    expect(r.steps.some((s) => s.jokerId === 'cancelAssassin')).toBe(true);
    const noHit = resolvePlay(baseInput({ jokers: [joker('cancelAssassin')], op: op({ denomCleared: false }) }));
    expect(noHit.moneyDelta).toBe(0);
  });

  it('恒等式共振 repeats the right neighbour once', () => {
    const r = resolvePlay(
      baseInput({
        jokers: [joker('resonance'), joker('parityMirror')],
        op: op({ parity: 'even', oldComplexity: 10, deltaC: 8 }),
      }),
    );
    const parityHits = r.steps.filter((s) => s.jokerId === 'parityMirror');
    expect(parityHits).toHaveLength(2);
    // ×2 twice → mult 3 → 6 → 12
    expect(parityHits[1]!.mult).toBeCloseTo(12);
  });

  it('共振 does not fire below a 50% drop', () => {
    const r = resolvePlay(
      baseInput({ jokers: [joker('resonance'), joker('parityMirror')], op: op({ parity: 'even', oldComplexity: 10, deltaC: 4 }) }),
    );
    expect(r.steps.filter((s) => s.jokerId === 'parityMirror')).toHaveLength(1);
  });

  it('空手归零 doubles a ZERO only while discards remain', () => {
    const withDiscards = resolvePlay(
      baseInput({ jokers: [joker('emptyHand')], op: op({ isZero: true, complexity: 0, deltaC: 9 }), discardsLeft: 2 }),
    );
    expect(withDiscards.zero).toBe(true);
    expect(withDiscards.steps.some((s) => s.jokerId === 'emptyHand')).toBe(true);

    const empty = resolvePlay(
      baseInput({ jokers: [joker('emptyHand')], op: op({ isZero: true, complexity: 0, deltaC: 9 }), discardsLeft: 1 }),
    );
    expect(empty.steps.some((s) => s.jokerId === 'emptyHand')).toBe(false);
  });

  it('正实数公理 always adds +60 CHIPS', () => {
    const r = resolvePlay(baseInput({ jokers: [joker('positiveAxiom')] }));
    const step = r.steps.find((s) => s.jokerId === 'positiveAxiom')!;
    expect(step.label).toBe('+60 CHIPS');
    expect(step.chips).toBe(45 + 175 + 60);
  });

  it('洛必达护身符 refunds the step and adds +15 MULT', () => {
    const r = resolvePlay(
      baseInput({ jokers: [joker('lhopital')], op: op({ tags: ['lhopital'] }) }),
    );
    expect(r.consumesStep).toBe(false);
    expect(r.steps.find((s) => s.jokerId === 'lhopital')!.label).toBe('+15 MULT');
  });

  it('奇偶镜面 doubles in a pure parity state', () => {
    const r = resolvePlay(baseInput({ jokers: [joker('parityMirror')], op: op({ parity: 'odd' }) }));
    expect(r.steps.find((s) => s.jokerId === 'parityMirror')!.mult).toBeCloseTo(6);
    const none = resolvePlay(baseInput({ jokers: [joker('parityMirror')], op: op({ parity: 'none' }) }));
    expect(none.steps.some((s) => s.jokerId === 'parityMirror')).toBe(false);
  });

  it('常数通胀 grows +30 CHIPS on non-zero constants and applies every step', () => {
    const grow = resolvePlay(
      baseInput({
        card: CARD_DEFS.diff,
        jokers: [joker('constantInflation')],
        op: op({ isConstant: true, isZero: false, deltaC: 1 }),
      }),
    );
    expect(grow.growthDelta[0]).toBe(30);
    expect(grow.steps.find((s) => s.jokerId === 'constantInflation')!.label).toBe('+30 CHIPS');

    const every = resolvePlay(
      baseInput({ jokers: [joker('constantInflation', 30)], op: op({ isConstant: false }) }),
    );
    expect(every.steps.find((s) => s.jokerId === 'constantInflation')!.label).toBe('+30 CHIPS');
  });

  it('虚数通行证 triples the imaginary hit', () => {
    const r = resolvePlay(
      baseInput({ jokers: [joker('imaginaryPass')], card: CARD_DEFS.snipe, op: op({ tags: ['imaginaryHit'], bonusMult: 3 }) }),
    );
    const step = r.steps.find((s) => s.jokerId === 'imaginaryPass')!;
    // snipe 40 × 2, card bonus ×3 for x²+1, joker ×3
    expect(step.mult).toBeCloseTo(2 * 3 * 3);
  });

  it('never triggers event jokers on an unchanged formula', () => {
    const r = resolvePlay(
      baseInput({
        jokers: [joker('pythagoras'), joker('cancelAssassin'), joker('resonance')],
        op: op({ changed: false, deltaC: 0, trigRemoved: 0, denomCleared: false }),
      }),
    );
    expect(r.steps.filter((s) => s.kind === 'joker')).toHaveLength(0);
  });
});

describe('ZERO!', () => {
  it('doubles the step, refunds a step and grows the streak', () => {
    const r = resolvePlay(
      baseInput({ op: op({ isZero: true, complexity: 0, deltaC: 9 }), zeroStreak: 2 }),
    );
    expect(r.zero).toBe(true);
    expect(r.stepRefund).toBe(1);
    expect(r.nextZeroStreak).toBe(3);
    expect(r.stepScore).toBe((45 + 9 * 25) * 3 * 2);
    expect(labels(r.steps)).toContain('ZERO! ×2 · +1 步');
  });

  it('a free preparation does not consume a step', () => {
    const r = resolvePlay(baseInput({ card: CARD_DEFS.trigPair, free: true, op: op({ deltaC: 0, denomCleared: false }) }));
    expect(r.consumesStep).toBe(false);
  });

  it('resets the streak on a normal step', () => {
    const r = resolvePlay(baseInput({ zeroStreak: 4 }));
    expect(r.nextZeroStreak).toBe(0);
  });
});
