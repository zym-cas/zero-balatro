/**
 * Pure scoring engine.
 *
 * `resolvePlay` takes the Zym feature report for one operator play and emits
 * the full `ScoreStep[]` animation queue (base → card bonus → each joker from
 * left to right → ZERO!), plus the state deltas the store applies.
 */
import type { CardDef, JokerState, PlayResolution, ScoreStep } from './types';
import type { OpOutcome } from '../engine/protocol';
import { cardStats } from './cards';
import { jokerDef } from './jokers';
import type { BossId } from './types';

export interface PlayInput {
  card: CardDef;
  level: number;
  op: OpOutcome;
  /** 三角配对 free preparation (first two uses of the current formula). */
  free: boolean;
  jokers: JokerState[];
  discardsLeft: number;
  stepsLeft: number;
  zeroStreak: number;
  chainHits: number;
  ante: number;
  boss: BossId | null;
  /** 洛必达护身符 held. */
  lhopital: boolean;
}

const SINGULARITY_LABEL: Record<string, string> = {
  pole: '本性极点 · 公式反噬',
  indeterminate: '未定奇点 · 公式反噬',
  divergent: '发散 / 无极限 · 公式反噬',
  non_elementary: '惰性：无初等闭式解',
};

export function resolvePlay(input: PlayInput): PlayResolution {
  const { card, level, op, jokers } = input;
  const steps: ScoreStep[] = [];
  const growthDelta: Record<number, number> = {};
  let chips = 0;
  let mult = 0;
  let money = 0;

  const fatal = op.singularity === 'pole' || op.singularity === 'indeterminate' || op.singularity === 'divergent';

  /* 1. Backlash / meltdown ------------------------------------------------ */
  if (fatal) {
    steps.push({
      kind: 'singularity',
      label: SINGULARITY_LABEL[op.singularity] ?? '奇点反噬',
      detail: op.note,
      chips: 0,
      mult: 0,
      total: 0,
      sound: 'buzz',
      emphasis: 'none',
    });
    return {
      steps,
      chips: 0,
      mult: 0,
      stepScore: 0,
      zero: false,
      singularity: op.singularity,
      overload: false,
      consumesStep: true,
      stepRefund: 0,
      moneyDelta: 0,
      nextChainHits: 0,
      nextZeroStreak: 0,
      growthDelta,
      blockNote: op.note,
    };
  }

  if (op.overload) {
    steps.push({
      kind: 'overload',
      label: '算力熔毁',
      detail: op.note ?? '复杂度超过 80 或文本超过 600 字符',
      chips: 0,
      mult: 0,
      total: 0,
      sound: 'buzz',
      emphasis: 'none',
    });
    return {
      steps,
      chips: 0,
      mult: 0,
      stepScore: 0,
      zero: false,
      singularity: 'none',
      overload: true,
      consumesStep: true,
      stepRefund: 0,
      moneyDelta: 0,
      nextChainHits: 0,
      nextZeroStreak: 0,
      growthDelta,
      blockNote: op.note,
    };
  }

  /* 2. Base score --------------------------------------------------------- */
  const stats = cardStats(card.id, level);
  const cardSpecial = op.bonusMult > 1 || op.bonusFlatMult > 0 || card.id === 'trigPair';
  const qualifies = op.deltaC > 0 || op.isZero || cardSpecial;

  let bossScale = 1;
  if (input.boss === 'singularityMinefield' && card.id === 'diff') bossScale = 0.5;

  chips = qualifies ? stats.chips + Math.max(0, op.deltaC) * 25 : 10;
  mult = qualifies ? stats.mult : 1;
  if (bossScale !== 1) mult = Math.max(1, mult * bossScale);

  steps.push({
    kind: 'base',
    label: qualifies ? `${card.name} Lv.${level}` : '空转铺垫',
    detail:
      op.deltaC > 0
        ? `ΔC +${op.deltaC} → +${op.deltaC * 25} CHIPS`
        : op.isZero
          ? '归零在望'
          : qualifies
            ? '触发牌面特效'
            : '无化简：按 10 × 1 结算',
    chips,
    mult,
    total: chips * mult,
    sound: 'tick',
    emphasis: 'both',
  });

  /* 3. Card-specific bonus ------------------------------------------------ */
  if (op.bonusMult > 1) {
    mult = mult * op.bonusMult;
    steps.push({
      kind: 'cardBonus',
      label: `×${op.bonusMult}`,
      detail: card.id === 'diff' ? '常数直接归零' : '剥离 x²+1',
      chips,
      mult,
      total: chips * mult,
      sound: 'chime',
      emphasis: 'mult',
    });
  }
  if (op.bonusFlatMult > 0) {
    mult += op.bonusFlatMult;
    steps.push({
      kind: 'cardBonus',
      label: `+${op.bonusFlatMult} MULT`,
      detail: card.id === 'diff2' ? '降阶归零' : '零点命中',
      chips,
      mult,
      total: chips * mult,
      sound: 'chime',
      emphasis: 'mult',
    });
  }

  /* 4. Jokers, left to right --------------------------------------------- */
  let repeatNext = false;
  for (let i = 0; i < jokers.length; i++) {
    const state = jokers[i]!;
    const def = jokerDef(state.defId);
    const repeats = repeatNext ? 2 : 1;
    repeatNext = false;
    for (let r = 0; r < repeats; r++) {
      const effect = def.onScore({
        growth: state.growth + (growthDelta[i] ?? 0),
        jokerIndex: i,
        joker: state,
        op,
        card: card.id,
        level,
        chips,
        mult,
        discardsLeft: input.discardsLeft,
        stepsLeft: input.stepsLeft,
        zeroStreak: input.zeroStreak,
        chainHits: input.chainHits,
        ante: input.ante,
        boss: input.boss,
      });
      if (!effect) break;
      if (effect.chipsAdd) chips += effect.chipsAdd;
      if (effect.multAdd) mult += effect.multAdd;
      if (effect.multMul) mult *= effect.multMul;
      if (effect.money) money += effect.money;
      if (effect.growthAdd) growthDelta[i] = (growthDelta[i] ?? 0) + effect.growthAdd;
      if (effect.repeatNext) repeatNext = true;
      steps.push({
        kind: 'joker',
        jokerIndex: i,
        jokerId: state.defId,
        label: effect.label,
        detail: effect.detail,
        chips,
        mult,
        total: chips * mult,
        sound: effect.sound ?? 'chime',
        emphasis: effect.emphasis ?? 'both',
      });
    }
  }

  /* 5. ZERO! -------------------------------------------------------------- */
  const zero = op.isZero;
  const rawTotal = chips * mult;
  const stepScore = zero ? rawTotal * 2 : rawTotal;
  if (zero) {
    steps.push({
      kind: 'zero',
      label: 'ZERO! ×2 · +1 步',
      detail: 'E(x) ≡ 0',
      chips,
      mult,
      total: stepScore,
      sound: 'boom',
      emphasis: 'both',
    });
  }

  /* 6. Step accounting ---------------------------------------------------- */
  const consumesStep = input.free ? false : !op.tags.includes('lhopital');
  const stepRefund = zero ? 1 : 0;
  const nextZeroStreak = zero ? input.zeroStreak + 1 : 0;
  const nextChainHits = card.id === 'diff' || card.id === 'diff2' ? input.chainHits + 1 : 0;

  return {
    steps,
    chips,
    mult,
    stepScore,
    zero,
    singularity: op.singularity,
    overload: false,
    consumesStep,
    stepRefund,
    moneyDelta: money,
    nextChainHits,
    nextZeroStreak,
    growthDelta,
    blockNote: op.note,
  };
}
