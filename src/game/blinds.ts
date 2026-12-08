/**
 * Blind curve: Ante 1–3 are hand-tuned, Ante 4+ is the endless climb.
 */
import type { BlindDef, BlindKind, BossId } from './types';

export const BOSSES: Record<BossId, { name: string; glyph: string; desc: string }> = {
  expFog: {
    name: '指数迷雾',
    glyph: 'eˣ',
    desc: '本关公式必含 eˣ 结构：光靠求导无法归零，请用指数中和 / 泰勒截断。',
  },
  singularityMinefield: {
    name: '奇点雷区',
    glyph: '⚡',
    desc: '本关公式必带 (x−1) 或 (x+1) 可去分母；一阶求导基础倍率减半。',
  },
  taylorHeadwind: {
    name: '泰勒逆风',
    glyph: 'O',
    desc: '每走 1 步若未归零，公式末尾被叠加 +sin²x+cos²x（等价 +1，但复杂度飙升）。',
  },
};

export const BLIND_NAMES: Record<BlindKind, string> = {
  small: '小盲注',
  big: '大盲注',
  boss: 'Boss 盲注',
};

const ANTE_TARGETS: Array<[number, number, number]> = [
  [300, 500, 800],
  [1400, 2400, 4000],
  [7500, 13000, 22000],
];

const ANTE_REWARDS: Array<[number, number, number]> = [
  [4, 5, 7],
  [4, 5, 7],
  [4, 5, 7],
];

const ENDLESS_BOSSES: BossId[] = ['expFog', 'singularityMinefield', 'taylorHeadwind'];

export function blindKind(index: 0 | 1 | 2): BlindKind {
  return index === 0 ? 'small' : index === 1 ? 'big' : 'boss';
}

/** Endless scaling: ×2.6 per ante, with the usual small/big/boss spread. */
const ENDLESS_SPREAD = [1, 1.73, 2.93];

export function targetFor(ante: number, index: 0 | 1 | 2): number {
  const table = ANTE_TARGETS[Math.min(ante, 3) - 1]!;
  if (ante <= 3) return table[index];
  const base = ANTE_TARGETS[2]![2] * Math.pow(2.6, ante - 3);
  return Math.round(base * ENDLESS_SPREAD[index]!);
}

export function rewardFor(ante: number, index: 0 | 1 | 2): number {
  const table = ANTE_REWARDS[Math.min(ante, 3) - 1]!;
  return table[index];
}

export function bossFor(ante: number, index: 0 | 1 | 2): BossId | null {
  if (index !== 2) return null;
  if (ante <= 3) return ENDLESS_BOSSES[(ante - 1) % ENDLESS_BOSSES.length]!;
  return ENDLESS_BOSSES[(ante - 1) % ENDLESS_BOSSES.length]!;
}

export function blindFor(ante: number, index: 0 | 1 | 2): BlindDef {
  const kind = blindKind(index);
  const boss = bossFor(ante, index);
  return {
    id: `ante-${ante}-${kind}`,
    name: BLIND_NAMES[kind],
    subtitle: boss ? BOSSES[boss].name : kind === 'small' ? '热身演算' : '加压演算',
    ante,
    index,
    target: targetFor(ante, index),
    boss,
    reward: rewardFor(ante, index),
  };
}

export const STEPS_PER_BLIND = 5;
export const DISCARDS_PER_BLIND = 3;
export const HAND_SIZE = 5;
export const STARTING_MONEY = 6;

/** Ante 3 boss cleared → the victory screen, then endless if the player wants. */
export const FINAL_ANTE = 3;
