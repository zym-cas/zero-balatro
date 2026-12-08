/**
 * The twelve operator cards.
 *
 * Every card is an *exact* Zym transformation (see engine/zymAdapter.ts); the
 * numbers here are pure game tuning. Levels add +15 CHIPS and +1 MULT each and
 * are capped at Lv.5.
 */
import type { CardDef, CardId } from './types';

export const MAX_CARD_LEVEL = 5;

export const CARD_DEFS: Record<CardId, CardDef> = {
  diff: {
    id: 'diff',
    name: '一阶求导',
    glyph: 'd/dx',
    latex: '\\tfrac{d}{dx}',
    category: 'calculus',
    chips: 30,
    mult: 2,
    desc: '对 E(x) 求一阶导。若把纯常数直接打成 0，额外 ×1.5 MULT。',
    inStartingDeck: 3,
  },
  diff2: {
    id: 'diff2',
    name: '二阶重导',
    glyph: 'd²/dx²',
    latex: '\\tfrac{d^{2}}{dx^{2}}',
    category: 'calculus',
    chips: 50,
    mult: 3,
    desc: '二阶导数。若单步降阶归零，额外 +10 MULT。',
    inStartingDeck: 1,
  },
  taylor: {
    id: 'taylor',
    name: '泰勒截断',
    glyph: 'O(x⁴)',
    latex: 'O(x^{4})',
    category: 'calculus',
    chips: 40,
    mult: 3,
    desc: '在 x=0 展开到 3 阶并剥掉 O(x⁴)，专剥 eˣ / sin / ln 外壳；x=0 为极点则反噬。',
    inStartingDeck: 0,
  },
  expkill: {
    id: 'expkill',
    name: '指数中和',
    glyph: '·e⁻ˣ',
    latex: '\\cdot e^{-x}',
    category: 'calculus',
    chips: 35,
    mult: 2,
    desc: 'E ← E·e⁻ˣ 并精确合并 exp 因子，专杀 eˣ 再生体。',
    inStartingDeck: 1,
  },
  cancel: {
    id: 'cancel',
    name: '代数约分',
    glyph: 'Cancel',
    latex: '\\mathrm{Cancel}',
    category: 'algebra',
    chips: 45,
    mult: 3,
    desc: '精确约去分子分母公因式，击碎分母护壳。',
    inStartingDeck: 2,
  },
  together: {
    id: 'together',
    name: '通分合流',
    glyph: 'Together',
    latex: '\\mathrm{Together}',
    category: 'algebra',
    chips: 40,
    mult: 2,
    desc: '先通分再精确约分，多段分式一步坍缩。',
    inStartingDeck: 2,
  },
  factor: {
    id: 'factor',
    name: '零积坍缩',
    glyph: 'Factor',
    latex: '\\mathrm{Factor}',
    category: 'algebra',
    chips: 55,
    mult: 3,
    desc: '因式分解后只保留最简的非常数因子，分母原样保留。',
    inStartingDeck: 0,
  },
  snipe: {
    id: 'snipe',
    name: '零点狙击',
    glyph: 'x=c',
    latex: 'x{=}c',
    category: 'algebra',
    chips: 40,
    mult: 2,
    desc: '选点 c：若 E(c)=0 则精确剥离 (x−c) 并 +4 MULT；超越零点与极点会被拒绝。',
    inStartingDeck: 2,
    param: 'point',
  },
  trigPair: {
    id: 'trigPair',
    name: '三角配对',
    glyph: '+cos²',
    latex: '+\\cos^{2}',
    category: 'trig',
    chips: 20,
    mult: 2,
    desc: '叠加 +cos²x 或 +sin²x 主动凑恒等式。每条公式前 2 次不消耗步数。',
    inStartingDeck: 1,
    param: 'trig',
    freeUses: 2,
  },
  fu: {
    id: 'fu',
    name: '富氏坍缩',
    glyph: 'Fu',
    latex: '\\mathrm{Fu}',
    category: 'trig',
    chips: 50,
    mult: 4,
    desc: '完整三角恒等式重写（Fu / trigsimp），极易一步引爆巨额 CHIPS。',
    inStartingDeck: 2,
  },
  integral: {
    id: 'integral',
    name: '奇偶积分',
    glyph: '∫₋₁¹',
    latex: '\\int_{-1}^{1}',
    category: 'oracle',
    chips: 70,
    mult: 4,
    desc: '∫₋₁¹E(x)dx：严格为 0 即 ZERO 斩杀；区间含极点则反噬；非初等积分诚实惰性。',
    inStartingDeck: 0,
  },
  limit: {
    id: 'limit',
    name: '无穷极限',
    glyph: 'lim∞',
    latex: '\\lim_{x\\to\\infty}',
    category: 'oracle',
    chips: 60,
    mult: 3,
    desc: 'limₓ→∞E(x)：为 0 即 ZERO；有限非零 L 则剥离渐近线 E←E−L；发散反噬。',
    inStartingDeck: 0,
  },
};

export const CARD_IDS: CardId[] = [
  'diff',
  'diff2',
  'taylor',
  'expkill',
  'cancel',
  'together',
  'factor',
  'snipe',
  'trigPair',
  'fu',
  'integral',
  'limit',
];

export function cardDef(id: CardId): CardDef {
  return CARD_DEFS[id];
}

/** Lv.1 → Lv.5 growth: +15 CHIPS and +1 MULT per level. */
export function cardStats(id: CardId, level: number): { chips: number; mult: number } {
  const def = CARD_DEFS[id];
  const lv = Math.max(1, Math.min(MAX_CARD_LEVEL, Math.round(level)));
  const k = lv - 1;
  return { chips: def.chips + k * 15, mult: def.mult + k };
}

/** The fixed 14-card starting deck. */
export function startingDeck(): CardId[] {
  const deck: CardId[] = [];
  for (const id of CARD_IDS) {
    const def = CARD_DEFS[id];
    for (let i = 0; i < def.inStartingDeck; i++) deck.push(id);
  }
  return deck;
}

export const STARTING_DECK_SIZE = 14;

export function startingLevels(): Record<CardId, number> {
  const levels = {} as Record<CardId, number>;
  for (const id of CARD_IDS) levels[id] = 1;
  return levels;
}

export function cardCategoryLabel(id: CardId): string {
  switch (CARD_DEFS[id].category) {
    case 'calculus':
      return '微积分';
    case 'algebra':
      return '代数';
    case 'trig':
      return '三角';
    case 'oracle':
      return '审判';
  }
}
