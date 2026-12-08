/**
 * The ten theorem jokers.
 *
 * Each `onScore` hook is a pure function of the step's Zym features and the
 * run state, so the whole left-to-right cascade is unit-testable without a DOM
 * or a Worker. Returning `null` means "did not trigger".
 */
import type { CardId, JokerDef, JokerId, JokerState } from './types';
import type { OpOutcome } from '../engine/protocol';

export interface JokerHookContext {
  /** Permanent growth accumulated *before* this step. */
  growth: number;
  jokerIndex: number;
  joker: JokerState;
  op: OpOutcome;
  card: CardId;
  level: number;
  chips: number;
  mult: number;
  discardsLeft: number;
  stepsLeft: number;
  zeroStreak: number;
  chainHits: number;
  ante: number;
  boss: string | null;
}

export interface JokerEffect {
  label: string;
  detail?: string;
  chipsAdd?: number;
  multAdd?: number;
  multMul?: number;
  growthAdd?: number;
  money?: number;
  /** 恒等式共振: the neighbour on the right triggers one extra time. */
  repeatNext?: boolean;
  sound?: 'tick' | 'chime' | 'boom';
  emphasis?: 'chips' | 'mult' | 'both' | 'none';
}

export interface JokerDefinition extends JokerDef {
  onScore: (ctx: JokerHookContext) => JokerEffect | null;
}

const JOKER_LIST: JokerDefinition[] = [
  {
    id: 'pythagoras',
    name: '毕达哥拉斯狂热',
    glyph: '△',
    rarity: 'common',
    cost: 5,
    desc: '每次操作消除 sin/cos/tan，永久成长 +4 MULT（本次即生效）。',
    onScore: (ctx) => {
      if (ctx.op.trigRemoved <= 0) return null;
      const next = ctx.growth + 4;
      return {
        label: `+${next} MULT`,
        detail: `消除 ${ctx.op.trigRemoved} 个三角函数 · 成长 +4`,
        multAdd: next,
        growthAdd: 4,
        emphasis: 'mult',
      };
    },
  },
  {
    id: 'chain',
    name: '链式收割机',
    glyph: '∂∂',
    rarity: 'common',
    cost: 5,
    desc: '打出 d/dx 或 d²/dx² 时 ×1.5 MULT；其他牌会打断连锁。',
    onScore: (ctx) => {
      if (ctx.card !== 'diff' && ctx.card !== 'diff2') return null;
      return {
        label: '×1.5',
        detail: `求导连锁 ${ctx.chainHits + 1}`,
        multMul: 1.5,
        emphasis: 'mult',
      };
    },
  },
  {
    id: 'cancelAssassin',
    name: '约分刺客',
    glyph: '✕',
    rarity: 'uncommon',
    cost: 6,
    desc: '消除含 x 的分母时 ×2.5 MULT 并 +$2。',
    onScore: (ctx) => {
      if (!ctx.op.denomCleared) return null;
      return {
        label: '×2.5 · +$2',
        detail: '分母护甲被击碎',
        multMul: 2.5,
        money: 2,
        emphasis: 'mult',
      };
    },
  },
  {
    id: 'resonance',
    name: '恒等式共振',
    glyph: '≋',
    rarity: 'rare',
    cost: 8,
    desc: '单步复杂度骤降 ≥50% 时，右侧相邻小丑牌额外触发一次。',
    onScore: (ctx) => {
      if (ctx.op.oldComplexity <= 0) return null;
      if (ctx.op.deltaC < ctx.op.oldComplexity * 0.5) return null;
      return {
        label: '共振',
        detail: `C ${ctx.op.oldComplexity} → ${ctx.op.complexity}`,
        repeatNext: true,
        emphasis: 'none',
      };
    },
  },
  {
    id: 'emptyHand',
    name: '空手归零',
    glyph: '∅',
    rarity: 'common',
    cost: 5,
    desc: '剩余换牌 ≥2 时，每次 ZERO! 额外 ×2 MULT。',
    onScore: (ctx) => {
      if (!ctx.op.isZero || ctx.discardsLeft < 2) return null;
      return { label: '×2', detail: '空手而归', multMul: 2, emphasis: 'mult' };
    },
  },
  {
    id: 'positiveAxiom',
    name: '正实数公理',
    glyph: 'ℝ⁺',
    rarity: 'uncommon',
    cost: 6,
    desc: '激活 x>0 假设：每步先免费 refine（√(x²)→x、ln(eˣ)→x）并 +60 CHIPS。',
    onScore: () => ({
      label: '+60 CHIPS',
      detail: 'x > 0 已生效',
      chipsAdd: 60,
      emphasis: 'chips',
    }),
  },
  {
    id: 'lhopital',
    name: '洛必达护身符',
    glyph: 'ℓ',
    rarity: 'uncommon',
    cost: 6,
    desc: '撞上 0/0 可去奇点时不扣步，免费 cancel 并 +15 MULT。真实极点不可豁免。',
    onScore: (ctx) => {
      if (!ctx.op.tags.includes('lhopital')) return null;
      return {
        label: '+15 MULT',
        detail: '洛必达拦截',
        multAdd: 15,
        emphasis: 'mult',
      };
    },
  },
  {
    id: 'parityMirror',
    name: '奇偶镜面',
    glyph: '±',
    rarity: 'uncommon',
    cost: 7,
    desc: '实时标注 EVEN/ODD；处于纯奇或纯偶态时任意出牌 ×2 MULT。',
    onScore: (ctx) => {
      if (ctx.op.parity === 'none') return null;
      return {
        label: '×2',
        detail: ctx.op.parity === 'even' ? 'EVEN 对称态' : 'ODD 反对称态',
        multMul: 2,
        emphasis: 'mult',
      };
    },
  },
  {
    id: 'constantInflation',
    name: '常数通胀',
    glyph: 'C',
    rarity: 'common',
    cost: 5,
    desc: '把公式打成非零常数时永久成长 +30 CHIPS，并在每次计分时生效。',
    onScore: (ctx) => {
      const stays = ctx.growth > 0 ? { label: `+${ctx.growth} CHIPS`, chipsAdd: ctx.growth } : null;
      if (!ctx.op.isConstant || ctx.op.isZero) return stays;
      const next = ctx.growth + 30;
      return {
        label: `+${next} CHIPS`,
        detail: '常数通胀 +30',
        chipsAdd: next,
        growthAdd: 30,
        emphasis: 'chips',
      };
    },
  },
  {
    id: 'imaginaryPass',
    name: '虚数通行证',
    glyph: 'ⅈ',
    rarity: 'rare',
    cost: 7,
    desc: '为零点狙击解锁 c=i；命中实不可约因子 x²+1 时剥离并 ×3 MULT。',
    onScore: (ctx) => {
      if (!ctx.op.tags.includes('imaginaryHit')) return null;
      return { label: '×3', detail: '剥离 x²+1', multMul: 3, emphasis: 'mult' };
    },
  },
];

export const JOKERS: Record<JokerId, JokerDefinition> = Object.fromEntries(
  JOKER_LIST.map((j) => [j.id, j]),
) as Record<JokerId, JokerDefinition>;

export const JOKER_ORDER: JokerId[] = JOKER_LIST.map((j) => j.id);

export function jokerDef(id: JokerId): JokerDefinition {
  return JOKERS[id];
}

export function newJoker(id: JokerId): JokerState {
  return { defId: id, growth: 0 };
}

export const JOKER_SLOTS = 5;

export const RARITY_LABEL: Record<string, string> = {
  common: '普通',
  uncommon: '罕见',
  rare: '稀有',
};
