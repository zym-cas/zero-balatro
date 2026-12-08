/**
 * Game-domain types: operator cards, theorem jokers, blinds, scoring flow and
 * the roguelike state machine.
 */

export type CardId =
  | 'diff'
  | 'diff2'
  | 'taylor'
  | 'expkill'
  | 'cancel'
  | 'together'
  | 'factor'
  | 'snipe'
  | 'trigPair'
  | 'fu'
  | 'integral'
  | 'limit';

export type CardCategory = 'calculus' | 'algebra' | 'trig' | 'oracle';

export interface CardDef {
  id: CardId;
  /** Chinese display name. */
  name: string;
  /** Short glyph used on the card face. */
  glyph: string;
  /** KaTeX for the card face. */
  latex: string;
  category: CardCategory;
  /** Lv.1 base chips. */
  chips: number;
  /** Lv.1 base mult. */
  mult: number;
  desc: string;
  /** How many copies the starting deck holds. */
  inStartingDeck: number;
  /** Cards that ask for a parameter before they can be played. */
  param?: 'point' | 'trig';
  /** Free preparation cards do not consume a step for the first N uses. */
  freeUses?: number;
}

export type PointParam = 1 | -1 | 0 | 2 | 'i';
export type TrigParam = 'cos' | 'sin';

export interface CardParams {
  point?: PointParam;
  trig?: TrigParam;
}

export interface CardInstance {
  /** Stable instance id (deck / hand bookkeeping). */
  uid: string;
  cardId: CardId;
}

export type JokerId =
  | 'pythagoras'
  | 'chain'
  | 'cancelAssassin'
  | 'resonance'
  | 'emptyHand'
  | 'positiveAxiom'
  | 'lhopital'
  | 'parityMirror'
  | 'constantInflation'
  | 'imaginaryPass';

export type Rarity = 'common' | 'uncommon' | 'rare';

export interface JokerDef {
  id: JokerId;
  name: string;
  glyph: string;
  rarity: Rarity;
  cost: number;
  desc: string;
}

export interface JokerState {
  defId: JokerId;
  /** Accumulated permanent growth (mult for pythagoras, chips for inflation). */
  growth: number;
}

export type BossId = 'expFog' | 'singularityMinefield' | 'taylorHeadwind';

export interface BlindDef {
  id: string;
  name: string;
  subtitle: string;
  ante: number;
  index: 0 | 1 | 2;
  target: number;
  boss: BossId | null;
  reward: number;
}

export type BlindKind = 'small' | 'big' | 'boss';

/* ------------------------------------------------------------------ *
 * Scoring flow
 * ------------------------------------------------------------------ */

export type ScoreStepKind =
  | 'applied'
  | 'base'
  | 'cardBonus'
  | 'joker'
  | 'zero'
  | 'singularity'
  | 'overload'
  | 'inert';

export interface ScoreStep {
  kind: ScoreStepKind;
  /** Which joker popped for this step (left-to-right order index). */
  jokerIndex?: number;
  jokerId?: JokerId;
  label?: string;
  detail?: string;
  chips: number;
  mult: number;
  /** Running total after this step. */
  total: number;
  sound?: 'tick' | 'chime' | 'boom' | 'buzz';
  /** Highlight the chip line (gold) or the mult line (cyan) instead of both. */
  emphasis?: 'chips' | 'mult' | 'both' | 'none';
}

export interface PlayResolution {
  steps: ScoreStep[];
  chips: number;
  mult: number;
  /** Final (zero-doubled) step score. */
  stepScore: number;
  zero: boolean;
  singularity: 'none' | 'pole' | 'indeterminate' | 'divergent' | 'non_elementary';
  overload: boolean;
  /** True when the play cost a step. */
  consumesStep: boolean;
  /** Step refund from ZERO! */
  stepRefund: number;
  moneyDelta: number;
  nextChainHits: number;
  nextZeroStreak: number;
  /** Growth updates keyed by joker slot index. */
  growthDelta: Record<number, number>;
  blockNote?: string;
}

/* ------------------------------------------------------------------ *
 * Shop
 * ------------------------------------------------------------------ */

export type ShopOffer =
  | { kind: 'joker'; jokerId: JokerId; cost: number; sold: boolean }
  | { kind: 'manual'; cardId: CardId; cost: number; sold: boolean }
  | { kind: 'card'; cardId: CardId; cost: number; sold: boolean };

export interface ShopState {
  offers: ShopOffer[];
  refreshes: number;
  /** Shop revision, part of the deterministic stream key. */
  epoch: number;
}

/* ------------------------------------------------------------------ *
 * Run state
 * ------------------------------------------------------------------ */

export type Phase = 'loading' | 'menu' | 'battle' | 'shop' | 'victory' | 'defeat';

export interface RunState {
  version: number;
  seed: string;
  daily: boolean;
  dateKey: string;
  ante: number;
  blindIndex: 0 | 1 | 2;
  money: number;
  levels: Record<CardId, number>;
  jokers: JokerState[];
  deck: CardId[];
  drawPile: CardId[];
  hand: CardId[];
  discardPile: CardId[];
  formula: string;
  formulaLatex: string;
  complexity: number;
  formulaIndex: number;
  score: number;
  target: number;
  steps: number;
  maxSteps: number;
  discards: number;
  maxDiscards: number;
  zeroStreak: number;
  bestZeroStreak: number;
  maxSingleStep: number;
  totalZeros: number;
  chainHits: number;
  freeTrigUses: number;
  shuffleCount: number;
  shop: ShopState | null;
  /** Per-blind mark for the emoji result card. */
  marks: string[];
  startedAt: number;
  playedCards: number;
  rerolls: number;
  endless: boolean;
}

export interface DailyRecord {
  dateKey: string;
  seed: string;
  ante: number;
  blind: BlindKind;
  maxSingleStep: number;
  bestZeroStreak: number;
  jokerNames: string[];
  marks: string[];
  outcome: 'victory' | 'defeat' | 'running';
  updatedAt: number;
}
