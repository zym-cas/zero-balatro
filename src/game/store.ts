/**
 * Front-end roguelike state machine.
 *
 * Owns the run, the UI state, the Worker conversation, the score animation
 * queue, localStorage resume and the daily result card. Everything the React
 * tree reads comes from one immutable snapshot via `useSyncExternalStore`.
 */
import { useSyncExternalStore } from 'react';
import type {
  CardDef,
  CardId,
  CardParams,
  DailyRecord,
  JokerState,
  Phase,
  PointParam,
  RunState,
  ScoreStep,
  ShopOffer,
  ShopState,
  TrigParam,
} from './types';
import {
  CARD_DEFS,
  STARTING_DECK_SIZE,
  cardDef,
  cardStats,
  startingDeck,
  startingLevels,
} from './cards';
import { JOKER_SLOTS, JOKER_ORDER, jokerDef, newJoker } from './jokers';
import {
  DISCARDS_PER_BLIND,
  FINAL_ANTE,
  HAND_SIZE,
  STEPS_PER_BLIND,
  STARTING_MONEY,
  blindFor,
  blindKind,
} from './blinds';
import { resolvePlay } from './scoring';
import { bandFor, dailySeed, generateFormulaCandidates, generateSeed, hashString, mulberry32, shuffle, todayKey } from '../engine/generator';
import { formatInt } from '../engine/bigScore';
import { audio } from '../engine/audio';
import { zymClient } from '../engine/workerClient';
import type { OpOutcome } from '../engine/protocol';

export type Theme = 'neon' | 'paper';

const SAVE_KEY = 'zero-balatro:run:v1';
const PREFS_KEY = 'zero-balatro:prefs:v1';
const DAILY_KEY = 'zero-balatro:daily:v1';
const SAVE_VERSION = 1;

export interface ResultSummary {
  victory: boolean;
  endless: boolean;
  ante: number;
  blindKind: string;
  score: number;
  target: number;
  maxSingleStep: number;
  bestZeroStreak: number;
  jokerNames: string[];
  marks: string[];
  cardText: string;
  daily: boolean;
  dateKey: string;
  seed: string;
}

export interface UiState {
  phase: Phase;
  theme: Theme;
  sound: boolean;
  selected: number | null;
  param: PointParam | TrigParam | null;
  preview: OpOutcome | null;
  previewPending: boolean;
  busy: boolean;
  scoreboard: { chips: number; mult: number; total: number };
  activeJoker: number | null;
  burst: { key: number; kind: 'zero' | 'buzz' } | null;
  toast: { key: number; text: string } | null;
  shopOpen: boolean;
  deckOpen: boolean;
  helpOpen: boolean;
  jokerDetail: number | null;
  scoreFlash: number;
  /** True only while the joker cascade is playing (enables tap-to-skip). */
  cascading: boolean;
  boot: { state: 'loading' | 'ready' | 'error'; message: string };
  result: ResultSummary | null;
  copied: boolean;
  singularAlert: number;
  /** Last standard seed (for "replay same seed" without a keyboard). */
  lastSeed: string | null;
}

export interface Snapshot {
  run: RunState | null;
  ui: UiState;
}

function initialUi(): UiState {
  let theme: Theme = 'neon';
  let sound = true;
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as { theme?: Theme; sound?: boolean };
      if (p.theme === 'paper' || p.theme === 'neon') theme = p.theme;
      if (typeof p.sound === 'boolean') sound = p.sound;
    }
  } catch {
    /* defaults */
  }
  return {
    phase: 'loading',
    theme,
    sound,
    selected: null,
    param: null,
    preview: null,
    previewPending: false,
    busy: false,
    scoreboard: { chips: 0, mult: 0, total: 0 },
    activeJoker: null,
    burst: null,
    toast: null,
    shopOpen: false,
    deckOpen: false,
    helpOpen: false,
    jokerDetail: null,
    scoreFlash: 0,
    cascading: false,
    boot: { state: 'loading', message: '正在加载 Zym 符号引擎…' },
    result: null,
    copied: false,
    singularAlert: 0,
    lastSeed: (() => {
      try {
        const raw = localStorage.getItem(PREFS_KEY);
        if (!raw) return null;
        const p = JSON.parse(raw) as { lastSeed?: string };
        return typeof p.lastSeed === 'string' ? p.lastSeed : null;
      } catch {
        return null;
      }
    })(),
  };
}

export class GameStore {
  private run: RunState | null = null;
  private ui: UiState = initialUi();
  private listeners = new Set<() => void>();
  private snapshot: Snapshot = { run: null, ui: this.ui };
  private previewToken = 0;
  private fastForward = false;
  /** Wakes the pending inter-step delay when the player taps to skip. */
  private skipWake: (() => void) | null = null;
  private toastSeq = 0;
  /** True when leaving the shop should advance to the next blind. */
  private shopAdvance = true;

  /* ------------------------------------------------------------------ */
  /* React plumbing                                                      */
  /* ------------------------------------------------------------------ */

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): Snapshot => this.snapshot;

  private emit(): void {
    this.snapshot = { run: this.run ? { ...this.run } : null, ui: { ...this.ui } };
    for (const l of this.listeners) l();
  }

  private persist(): void {
    try {
      if (this.run && (this.ui.phase === 'battle' || this.ui.phase === 'shop')) {
        localStorage.setItem(
          SAVE_KEY,
          JSON.stringify({ version: SAVE_VERSION, run: this.run, phase: this.ui.phase }),
        );
      }
      if (this.ui.phase === 'menu' || this.ui.phase === 'defeat') {
        localStorage.removeItem(SAVE_KEY);
      }
      localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({ theme: this.ui.theme, sound: this.ui.sound, lastSeed: this.ui.lastSeed }),
      );
    } catch {
      /* storage may be unavailable (private mode) */
    }
  }

  private toast(text: string): void {
    this.ui.toast = { key: ++this.toastSeq, text };
    this.emit();
    const key = this.ui.toast.key;
    setTimeout(() => {
      if (this.ui.toast?.key === key) {
        this.ui.toast = null;
        this.emit();
      }
    }, 1900);
  }

  /* ------------------------------------------------------------------ */
  /* Boot                                                                */
  /* ------------------------------------------------------------------ */

  async boot(): Promise<void> {
    try {
      await zymClient.init();
      audio.setEnabled(this.ui.sound);
      this.ui.boot = { state: 'ready', message: '符号引擎就绪' };
      this.emit();
      const restored = await this.tryResume();
      if (!restored) {
        this.ui.phase = 'menu';
        this.emit();
      }
    } catch (err) {
      this.ui.boot = {
        state: 'error',
        message: `无法加载 zym-wasm：${String((err as Error)?.message ?? err)}`,
      };
      this.ui.phase = 'menu';
      this.emit();
    }
  }

  private async tryResume(): Promise<boolean> {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const saved = JSON.parse(raw) as { version: number; run: RunState; phase: Phase };
      if (saved.version !== SAVE_VERSION || !saved.run) return false;
      const run = saved.run;
      if (run.ante > 40 || run.hand.length === 0) return false;
      const info = await zymClient.setFormula(run.formula);
      run.formula = info.text;
      run.formulaLatex = info.latex;
      run.complexity = info.complexity;
      this.run = run;
      this.ui.phase = saved.phase === 'shop' ? 'shop' : 'battle';
      if (this.ui.phase === 'shop') this.ensureShop();
      this.emit();
      return true;
    } catch {
      return false;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Run lifecycle                                                       */
  /* ------------------------------------------------------------------ */

  async startRun(options: { daily: boolean; seed?: string }): Promise<void> {
    audio.unlock();
    const dateKey = todayKey();
    const seed = options.daily ? dailySeed(dateKey) : options.seed?.trim() || generateSeed();
    const rng = mulberry32(hashString(`${seed}|deck`));
    const deck = shuffle(rng, startingDeck());
    const blind = blindFor(1, 0);
    this.run = {
      version: SAVE_VERSION,
      seed,
      daily: options.daily,
      dateKey,
      ante: 1,
      blindIndex: 0,
      money: STARTING_MONEY,
      levels: startingLevels(),
      jokers: [],
      deck,
      drawPile: deck.slice(),
      hand: [],
      discardPile: [],
      formula: '',
      formulaLatex: '',
      complexity: 0,
      formulaIndex: 0,
      score: 0,
      target: blind.target,
      steps: STEPS_PER_BLIND,
      maxSteps: STEPS_PER_BLIND,
      discards: DISCARDS_PER_BLIND,
      maxDiscards: DISCARDS_PER_BLIND,
      zeroStreak: 0,
      bestZeroStreak: 0,
      maxSingleStep: 0,
      totalZeros: 0,
      chainHits: 0,
      freeTrigUses: 0,
      shuffleCount: 0,
      shop: null,
      marks: [],
      startedAt: Date.now(),
      playedCards: 0,
      rerolls: 0,
      endless: false,
    };
    this.shopAdvance = true;
    this.ui.lastSeed = seed;
    this.drawTo(HAND_SIZE);
    this.ui = {
      ...this.ui,
      phase: 'battle',
      selected: null,
      param: null,
      preview: null,
      busy: true,
      scoreboard: { chips: 0, mult: 0, total: 0 },
      result: null,
      shopOpen: false,
      deckOpen: false,
    };
    this.emit();
    try {
      await this.loadFormula();
    } finally {
      this.ui.busy = false;
      this.emit();
      this.persist();
    }
  }

  abandonRun(): void {
    this.run = null;
    this.ui = {
      ...this.ui,
      phase: 'menu',
      selected: null,
      param: null,
      preview: null,
      result: null,
      shopOpen: false,
      deckOpen: false,
      busy: false,
    };
    this.emit();
    this.persist();
  }

  async continueEndless(): Promise<void> {
    if (!this.run) return;
    this.run.endless = true;
    this.run.ante += 1;
    this.run.blindIndex = 0;
    this.shopAdvance = false;
    this.ui.phase = 'shop';
    this.ui.result = null;
    this.ensureShop();
    this.emit();
    this.persist();
  }

  /* ------------------------------------------------------------------ */
  /* Deck / hand                                                         */
  /* ------------------------------------------------------------------ */

  private rng(tag: string): () => number {
    return mulberry32(hashString(`${this.run?.seed ?? 'seed'}|${tag}`));
  }

  private drawTo(size: number): void {
    const run = this.run;
    if (!run) return;
    while (run.hand.length < size) {
      if (run.drawPile.length === 0) {
        if (run.discardPile.length === 0) break;
        run.shuffleCount += 1;
        run.drawPile = shuffle(this.rng(`reshuffle-${run.shuffleCount}`), run.discardPile);
        run.discardPile = [];
      }
      const next = run.drawPile.shift();
      if (next === undefined) break;
      run.hand.push(next);
    }
  }

  /** Stable per-hand-slot key for animations. */
  handKey(index: number): string {
    return `${this.run?.seed ?? ''}-${this.run?.playedCards ?? 0}-${index}-${this.run?.hand[index] ?? ''}`;
  }

  selectHand(index: number | null): void {
    if (!this.run || this.ui.busy) return;
    audio.unlock();
    if (index === null) {
      this.ui.selected = null;
      this.ui.param = null;
      this.ui.preview = null;
      this.previewToken += 1;
      this.emit();
      return;
    }
    if (index === this.ui.selected) {
      void this.play();
      return;
    }
    this.ui.selected = index;
    this.ui.param = null;
    this.ui.preview = null;
    this.emit();
    audio.play('tick');
    void this.requestPreview();
  }

  selectParam(param: PointParam | TrigParam): void {
    if (!this.run || this.ui.busy) return;
    this.ui.param = param;
    this.emit();
    void this.requestPreview();
  }

  private paramsFor(def: CardDef): CardParams {
    if (def.id === 'snipe') return { point: (this.ui.param as PointParam | null) ?? 1 };
    if (def.id === 'trigPair') return { trig: (this.ui.param as TrigParam | null) ?? 'cos' };
    return {};
  }

  private paramReady(def: CardDef): boolean {
    return !def.param || this.ui.param !== null;
  }

  private positiveHeld(): boolean {
    return this.run?.jokers.some((j) => j.defId === 'positiveAxiom') ?? false;
  }

  private lhopitalHeld(): boolean {
    return this.run?.jokers.some((j) => j.defId === 'lhopital') ?? false;
  }

  private parityHeld(): boolean {
    return this.run?.jokers.some((j) => j.defId === 'parityMirror') ?? false;
  }

  private async requestPreview(): Promise<void> {
    const run = this.run;
    const index = this.ui.selected;
    if (!run || index === null) return;
    const cardId = run.hand[index];
    if (!cardId) return;
    const def = cardDef(cardId);
    if (!this.paramReady(def)) {
      this.ui.preview = null;
      this.emit();
      return;
    }
    const token = ++this.previewToken;
    this.ui.previewPending = true;
    this.emit();
    try {
      const op = await zymClient.preview({
        card: def.id,
        params: this.paramsFor(def),
        level: run.levels[def.id] ?? 1,
        positive: this.positiveHeld(),
        wantParity: this.parityHeld(),
        lhopital: this.lhopitalHeld(),
      });
      if (token !== this.previewToken) return; // superseded
      this.ui.preview = op;
      this.ui.previewPending = false;
      this.emit();
    } catch {
      if (token === this.previewToken) {
        this.ui.previewPending = false;
        this.ui.preview = null;
        this.emit();
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /* Play                                                                */
  /* ------------------------------------------------------------------ */

  async play(): Promise<void> {
    const run = this.run;
    const index = this.ui.selected;
    if (!run || index === null || this.ui.busy) return;
    const cardId = run.hand[index];
    if (!cardId) return;
    const def = cardDef(cardId);
    if (!this.paramReady(def)) {
      this.toast('先在卡牌上方选择参数');
      return;
    }
    this.ui.busy = true;
    this.ui.selected = null;
    this.ui.preview = null;
    this.ui.previewPending = false;
    this.previewToken += 1;
    this.emit();

    try {
      const op = await zymClient.play({
        card: def.id,
        params: this.paramsFor(def),
        level: run.levels[def.id] ?? 1,
        positive: this.positiveHeld(),
        wantParity: this.parityHeld(),
        lhopital: this.lhopitalHeld(),
      });
      await this.resolve(op, def, index);
    } catch (err) {
      this.toast(`演算失败：${String((err as Error)?.message ?? err)}`);
    } finally {
      this.ui.busy = false;
      this.ui.cascading = false;
      this.ui.param = null;
      this.emit();
      this.persist();
    }
  }

  private freeFor(def: CardDef): boolean {
    if (!def.freeUses || !this.run) return false;
    return this.run.freeTrigUses < def.freeUses;
  }

  private async resolve(op: OpOutcome, def: CardDef, handIndex: number): Promise<void> {
    const run = this.run!;
    const free = this.freeFor(def);
    const resolution = resolvePlay({
      card: def,
      level: run.levels[def.id] ?? 1,
      op,
      free,
      jokers: run.jokers,
      discardsLeft: run.discards,
      stepsLeft: run.steps,
      zeroStreak: run.zeroStreak,
      chainHits: run.chainHits,
      ante: run.ante,
      boss: blindFor(run.ante, run.blindIndex).boss,
      lhopital: this.lhopitalHeld(),
    });

    /* Spend the card and refill the hand before the animation so the row
       never looks short mid-cascade. */
    run.hand.splice(handIndex, 1);
    run.discardPile.push(def.id);
    run.playedCards += 1;
    this.drawTo(HAND_SIZE);
    if (free) run.freeTrigUses += 1;

    await this.playSteps(resolution.steps);

    /* Apply the ledger. */
    run.score += resolution.stepScore;
    run.maxSingleStep = Math.max(run.maxSingleStep, resolution.stepScore);
    run.steps = run.steps - (resolution.consumesStep ? 1 : 0) + resolution.stepRefund;
    run.zeroStreak = resolution.nextZeroStreak;
    run.bestZeroStreak = Math.max(run.bestZeroStreak, run.zeroStreak);
    run.chainHits = resolution.nextChainHits;
    run.money += resolution.moneyDelta;
    for (const [idx, delta] of Object.entries(resolution.growthDelta)) {
      const j = run.jokers[Number(idx)];
      if (j) j.growth += delta;
    }
    if (resolution.zero) run.totalZeros += 1;
    if (resolution.singularity === 'pole' || resolution.singularity === 'divergent' || resolution.overload) {
      this.ui.singularAlert += 1;
      this.ui.burst = { key: Date.now(), kind: 'buzz' };
    }

    if (resolution.zero) {
      this.ui.burst = { key: Date.now(), kind: 'zero' };
      audio.play('boom');
      await this.loadFormula();
    } else if (blindFor(run.ante, run.blindIndex).boss === 'taylorHeadwind' && !resolution.overload) {
      // Each non-zero step that did not kill the formula gets +sin²+cos².
      try {
        const info = await zymClient.setFormula(`(${op.text}) + sin(x)^2 + cos(x)^2`);
        run.formula = info.text;
        run.formulaLatex = info.latex;
        run.complexity = info.complexity;
      } catch {
        /* keep the current formula if the append cannot be parsed */
      }
    } else {
      run.formula = op.text;
      run.formulaLatex = op.latex;
      run.complexity = op.complexity;
      run.freeTrigUses = 0;
    }

    run.score = Math.min(run.score, Number.MAX_SAFE_INTEGER);
    this.ui.scoreboard = {
      chips: resolution.chips,
      mult: resolution.mult,
      total: run.score,
    };
    this.ui.activeJoker = null;
    this.emit();

    if (run.score >= run.target) {
      await this.completeBlind();
      return;
    }
    if (run.steps <= 0) {
      this.failRun();
      return;
    }
    this.persist();
  }

  /** Sleeps `ms`, but wakes immediately when the player taps to skip. */
  private pause(ms: number): Promise<void> {
    if (this.fastForward || ms <= 0) return Promise.resolve();
    return new Promise<void>((resolve) => {
      const timer = setTimeout(() => {
        this.skipWake = null;
        resolve();
      }, ms);
      this.skipWake = () => {
        clearTimeout(timer);
        this.skipWake = null;
        resolve();
      };
    });
  }

  private async playSteps(steps: ScoreStep[]): Promise<void> {
    this.fastForward = false;
    this.ui.cascading = true;
    this.emit();
    for (const step of steps) {
      this.ui.scoreboard = { chips: step.chips, mult: step.mult, total: step.chips * step.mult };
      this.ui.activeJoker = step.jokerIndex ?? null;
      this.ui.scoreFlash += 1;
      this.emit();
      if (step.kind === 'joker') audio.play('chime', step.jokerIndex ?? 0);
      else if (step.kind === 'zero') audio.play('boom');
      else if (step.kind === 'singularity' || step.kind === 'overload') audio.play('buzz');
      else audio.play(step.sound ?? 'tick');

      const delay = this.fastForward ? 0 : step.kind === 'joker' ? 180 : 110;
      if (delay > 0) await this.pause(delay);
    }
    if (steps.length) {
      const last = steps[steps.length - 1]!;
      this.ui.scoreboard = { chips: last.chips, mult: last.mult, total: last.total };
      this.ui.activeJoker = null;
      this.emit();
    }
    this.fastForward = false;
    this.ui.cascading = false;
    this.emit();
  }

  /** Tapping the screen speeds the remaining cascade up (spec §4.3). */
  skipAnimation(): void {
    if (!this.ui.cascading) return;
    this.fastForward = true;
    this.skipWake?.();
    this.emit();
  }

  /* ------------------------------------------------------------------ */
  /* Formula generation                                                  */
  /* ------------------------------------------------------------------ */

  private async loadFormula(): Promise<void> {
    const run = this.run;
    if (!run) return;
    const boss = blindFor(run.ante, run.blindIndex).boss;
    const band = bandFor(run.ante);
    const candidates = generateFormulaCandidates({
      seed: run.seed,
      index: run.formulaIndex,
      ante: run.ante,
      boss,
    });
    run.formulaIndex += 1;

    const trySet = async (text: string): Promise<boolean> => {
      try {
        const info = await zymClient.setFormula(text);
        run.formula = info.text;
        run.formulaLatex = info.latex;
        run.complexity = info.complexity;
        return true;
      } catch {
        return false;
      }
    };

    for (const candidate of candidates.slice(0, 18)) {
      try {
        const verdict = await zymClient.validate(candidate, band.min, band.max);
        if (!verdict.ok) continue;
        if (await trySet(verdict.text)) {
          run.freeTrigUses = 0;
          this.emit();
          return;
        }
      } catch {
        /* try the next candidate */
      }
    }
    // Relaxed sweep: never leave the player without a formula.
    for (const candidate of candidates.slice(0, 18)) {
      try {
        const verdict = await zymClient.validate(candidate, 1, 400);
        if (!verdict.ok) continue;
        if (await trySet(verdict.text)) {
          run.freeTrigUses = 0;
          this.emit();
          return;
        }
      } catch {
        /* try the next candidate */
      }
    }
    await trySet('(x^2 - 1)/(x - 1)');
    this.emit();
  }

  /* ------------------------------------------------------------------ */
  /* Blind resolution                                                    */
  /* ------------------------------------------------------------------ */

  private async completeBlind(): Promise<void> {
    const run = this.run;
    if (!run) return;
    const blind = blindFor(run.ante, run.blindIndex);
    this.shopAdvance = true;
    const reward = blind.reward + Math.max(0, run.steps);
    run.money += reward;
    run.marks.push(blind.index === 2 ? '⚡' : blind.index === 1 ? '🟦' : '🟩');
    audio.play('buy');
    this.toast(`${blind.name} 通过 · 奖励 $${reward}`);

    const wasFinal = run.ante >= FINAL_ANTE && run.blindIndex === 2 && !run.endless;
    if (wasFinal) {
      run.endless = false;
      this.ui.phase = 'victory';
      this.ui.result = this.buildResult(true);
      this.recordDaily('victory');
      this.emit();
      this.persist();
      return;
    }
    this.ui.phase = 'shop';
    this.ensureShop();
    this.emit();
    this.persist();
  }

  private failRun(): void {
    const run = this.run;
    if (!run) return;
    run.marks.push('🟥');
    this.ui.phase = 'defeat';
    this.ui.result = this.buildResult(false);
    this.recordDaily('defeat');
    audio.play('buzz');
    this.emit();
    this.persist();
  }

  /* ------------------------------------------------------------------ */
  /* Shop                                                                */
  /* ------------------------------------------------------------------ */

  private ensureShop(): void {
    const run = this.run;
    if (!run) return;
    if (!run.shop) run.shop = this.makeShop();
    this.ui.shopOpen = true;
  }

  private makeShop(): ShopState {
    const run = this.run!;
    const rng = mulberry32(hashString(`${run.seed}|shop|${run.ante}|${run.blindIndex}|${run.rerolls}`));
    const owned = new Set(run.jokers.map((j) => j.defId));
    const pool = JOKER_ORDER.filter((id) => !owned.has(id));
    const shuffledJokers = shuffle(rng, pool);
    const offers: ShopOffer[] = [];
    for (const jokerId of shuffledJokers.slice(0, 2)) {
      offers.push({ kind: 'joker', jokerId, cost: jokerDef(jokerId).cost, sold: false });
    }
    const manualPool = shuffle(rng, Object.keys(CARD_DEFS) as CardId[]);
    for (const cardId of manualPool.slice(0, 2)) {
      offers.push({ kind: 'manual', cardId, cost: 4, sold: false });
    }
    const cardPool = shuffle(rng, Object.keys(CARD_DEFS) as CardId[]);
    offers.push({ kind: 'card', cardId: cardPool[0]!, cost: 3, sold: false });
    return { offers, refreshes: run.rerolls, epoch: run.rerolls };
  }

  openShop(): void {
    if (!this.run) return;
    this.ensureShop();
    this.ui.phase = 'shop';
    this.emit();
  }

  closeShop(): void {
    this.ui.shopOpen = false;
    this.ui.deckOpen = false;
    this.ui.jokerDetail = null;
    this.emit();
  }

  refreshShop(): void {
    const run = this.run;
    if (!run) return;
    if (run.money < 3) {
      audio.play('error');
      this.toast('金币不足：刷新需要 $3');
      return;
    }
    run.money -= 3;
    run.rerolls += 1;
    run.shop = this.makeShop();
    audio.play('buy');
    this.emit();
    this.persist();
  }

  buyOffer(index: number): void {
    const run = this.run;
    const shop = run?.shop;
    if (!run || !shop) return;
    const offer = shop.offers[index];
    if (!offer || offer.sold) return;
    if (run.money < offer.cost) {
      audio.play('error');
      this.toast('金币不足');
      return;
    }
    if (offer.kind === 'joker') {
      if (run.jokers.length >= JOKER_SLOTS) {
        audio.play('error');
        this.toast('小丑槽位已满');
        return;
      }
      run.jokers.push(newJoker(offer.jokerId));
    } else if (offer.kind === 'manual') {
      const current = run.levels[offer.cardId] ?? 1;
      if (current >= 5) {
        audio.play('error');
        this.toast('该算子已满级');
        return;
      }
      run.levels[offer.cardId] = current + 1;
    } else {
      run.deck.push(offer.cardId);
      run.drawPile.push(offer.cardId);
    }
    run.money -= offer.cost;
    offer.sold = true;
    audio.play('buy');
    this.emit();
    this.persist();
  }

  openHelp(): void {
    this.ui.helpOpen = true;
    this.emit();
  }

  closeHelp(): void {
    this.ui.helpOpen = false;
    this.emit();
  }

  openDeckPicker(): void {
    this.ui.deckOpen = true;
    this.emit();
  }

  closeDeckPicker(): void {
    this.ui.deckOpen = false;
    this.emit();
  }

  /** Delete one card from the deck for $4. */
  removeCard(cardId: CardId): void {
    const run = this.run;
    if (!run) return;
    if (run.money < 4) {
      audio.play('error');
      this.toast('金币不足：删牌需要 $4');
      return;
    }
    if (run.deck.length <= STARTING_DECK_SIZE - 8) {
      audio.play('error');
      this.toast('牌库太薄了');
      return;
    }
    const idx = run.deck.indexOf(cardId);
    if (idx < 0) return;
    run.deck.splice(idx, 1);
    const removeOne = (pile: CardId[]) => {
      const i = pile.indexOf(cardId);
      if (i >= 0) pile.splice(i, 1);
    };
    // Prefer removing from hand so the UI visibly updates, then the piles.
    removeOne(run.hand);
    removeOne(run.drawPile);
    removeOne(run.discardPile);
    run.money -= 4;
    this.drawTo(HAND_SIZE);
    audio.play('buy');
    this.ui.deckOpen = false;
    this.emit();
    this.persist();
  }

  leaveShop(): void {
    const run = this.run;
    if (!run) return;
    run.shop = null;
    this.ui.shopOpen = false;
    this.ui.deckOpen = false;
    if (this.shopAdvance) {
      if (run.blindIndex < 2) {
        run.blindIndex = (run.blindIndex + 1) as 0 | 1 | 2;
      } else {
        run.ante += 1;
        run.blindIndex = 0;
      }
    }
    this.shopAdvance = true;
    const blind = blindFor(run.ante, run.blindIndex);
    run.score = 0;
    run.target = blind.target;
    run.steps = STEPS_PER_BLIND;
    run.maxSteps = STEPS_PER_BLIND;
    run.discards = DISCARDS_PER_BLIND;
    run.maxDiscards = DISCARDS_PER_BLIND;
    run.zeroStreak = 0;
    run.chainHits = 0;
    run.freeTrigUses = 0;
    run.shuffleCount += 1;
    run.drawPile = shuffle(this.rng(`ante-${run.ante}-${run.blindIndex}`), [...run.drawPile, ...run.hand, ...run.discardPile]);
    run.hand = [];
    run.discardPile = [];
    this.drawTo(HAND_SIZE);
    this.ui.phase = 'battle';
    this.ui.selected = null;
    this.ui.param = null;
    this.ui.preview = null;
    this.ui.scoreboard = { chips: 0, mult: 0, total: 0 };
    this.ui.busy = true;
    this.emit();
    void this.loadFormula()
      .catch(() => undefined)
      .then(() => {
        this.ui.busy = false;
        this.emit();
        this.persist();
      });
  }

  /* ------------------------------------------------------------------ */
  /* Discards                                                            */
  /* ------------------------------------------------------------------ */

  discardSelected(): void {
    const run = this.run;
    const index = this.ui.selected;
    if (!run || index === null || this.ui.busy) return;
    if (run.discards <= 0) {
      audio.play('error');
      this.toast('本关换牌次数已用尽');
      return;
    }
    const cardId = run.hand[index];
    if (!cardId) return;
    run.hand.splice(index, 1);
    run.discardPile.push(cardId);
    run.discards -= 1;
    this.drawTo(HAND_SIZE);
    this.ui.selected = null;
    this.ui.param = null;
    this.ui.preview = null;
    this.previewToken += 1;
    audio.play('tick');
    this.emit();
    this.persist();
  }

  /* ------------------------------------------------------------------ */
  /* Jokers                                                              */
  /* ------------------------------------------------------------------ */

  openJokerDetail(index: number): void {
    this.ui.jokerDetail = index;
    this.emit();
  }

  closeJokerDetail(): void {
    this.ui.jokerDetail = null;
    this.emit();
  }

  moveJoker(index: number, direction: -1 | 1): void {
    const run = this.run;
    if (!run) return;
    const target = index + direction;
    if (target < 0 || target >= run.jokers.length) return;
    const arr = run.jokers;
    const tmp = arr[index]!;
    arr[index] = arr[target]!;
    arr[target] = tmp;
    audio.play('tick');
    this.emit();
    this.persist();
  }

  sellJoker(index: number): void {
    const run = this.run;
    if (!run) return;
    const joker = run.jokers[index];
    if (!joker) return;
    const value = Math.max(1, Math.floor(jokerDef(joker.defId).cost / 2));
    run.jokers.splice(index, 1);
    run.money += value;
    this.ui.jokerDetail = null;
    audio.play('buy');
    this.toast(`出售 ${jokerDef(joker.defId).name} +$${value}`);
    this.emit();
    this.persist();
  }

  /* ------------------------------------------------------------------ */
  /* Prefs / misc                                                        */
  /* ------------------------------------------------------------------ */

  toggleTheme(): void {
    this.ui.theme = this.ui.theme === 'neon' ? 'paper' : 'neon';
    this.emit();
    this.persist();
  }

  toggleSound(): void {
    audio.unlock();
    this.ui.sound = !this.ui.sound;
    audio.setEnabled(this.ui.sound);
    if (this.ui.sound) audio.play('tick');
    this.emit();
    this.persist();
  }

  dismissResult(): void {
    this.ui.result = null;
    this.emit();
  }

  clearBurst(): void {
    if (!this.ui.burst) return;
    this.ui.burst = null;
    this.emit();
  }

  /* ------------------------------------------------------------------ */
  /* Result card                                                         */
  /* ------------------------------------------------------------------ */

  private buildResult(victory: boolean): ResultSummary {
    const run = this.run!;
    const kind = blindKind(run.blindIndex);
    const jokerNames = run.jokers.map((j) => jokerDef(j.defId).name);
    const cardText = this.composeCardText(victory, kind, jokerNames);
    return {
      victory,
      endless: run.endless,
      ante: run.ante,
      blindKind: kind === 'boss' ? 'Boss' : kind === 'big' ? 'Big' : 'Small',
      score: run.score,
      target: run.target,
      maxSingleStep: run.maxSingleStep,
      bestZeroStreak: run.bestZeroStreak,
      jokerNames,
      marks: run.marks.slice(),
      cardText,
      daily: run.daily,
      dateKey: run.dateKey,
      seed: run.seed,
    };
  }

  private composeCardText(victory: boolean, kind: string, jokerNames: string[]): string {
    const run = this.run!;
    const header = run.daily
      ? `🃏 Zero-Balatro 每日 #${run.dateKey}`
      : `🃏 Zero-Balatro 种子 #${run.seed}`;
    const stats = `🔥 最高单步: ${formatInt(run.maxSingleStep)} | 归零连杀: ×${run.bestZeroStreak}`;
    const build = `📐 构筑: ${jokerNames.length ? jokerNames.join(' + ') : '无小丑牌'}`;
    const marks = run.marks.join('') || (victory ? '🟩' : '🟥');
    const tail = `${marks} (Ante ${run.ante} · ${kind === 'boss' ? 'Boss' : kind === 'big' ? 'Big' : 'Small'})`;
    return [header, stats, build, tail].join('\n');
  }

  private recordDaily(outcome: 'victory' | 'defeat'): void {
    const run = this.run;
    if (!run) return;
    try {
      const raw = localStorage.getItem(DAILY_KEY);
      const map = raw ? (JSON.parse(raw) as Record<string, DailyRecord>) : {};
      const key = run.dateKey;
      const record: DailyRecord = {
        dateKey: key,
        seed: run.seed,
        ante: run.ante,
        blind: blindKind(run.blindIndex),
        maxSingleStep: run.maxSingleStep,
        bestZeroStreak: run.bestZeroStreak,
        jokerNames: run.jokers.map((j) => jokerDef(j.defId).name),
        marks: run.marks.slice(),
        outcome,
        updatedAt: Date.now(),
      };
      map[key] = record;
      localStorage.setItem(DAILY_KEY, JSON.stringify(map));
    } catch {
      /* ignore */
    }
  }

  hasDailyResult(): boolean {
    try {
      const raw = localStorage.getItem(DAILY_KEY);
      if (!raw) return false;
      const map = JSON.parse(raw) as Record<string, DailyRecord>;
      return Boolean(map[todayKey()]);
    } catch {
      return false;
    }
  }

  /** Clipboard write with a legacy fallback (no keyboard, no text input). */
  private async writeClipboard(text: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        // readOnly keeps mobile keyboards from opening during the copy fallback.
        ta.readOnly = true;
        ta.setAttribute('aria-hidden', 'true');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        ta.style.pointerEvents = 'none';
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return ok;
      } catch {
        return false;
      }
    }
  }

  async copyResultCard(): Promise<void> {
    const text = this.ui.result?.cardText;
    if (!text) return;
    const ok = await this.writeClipboard(text);
    this.ui.copied = ok;
    this.emit();
    if (ok) {
      this.toast('已复制战绩卡');
      setTimeout(() => {
        this.ui.copied = false;
        this.emit();
      }, 1800);
    } else {
      this.toast('复制失败，请长按选择文本');
    }
  }

  /** Copies the current/last seed so a standard run can be shared. */
  async copySeed(): Promise<void> {
    const seed = this.run?.seed ?? this.ui.lastSeed;
    if (!seed) return;
    const ok = await this.writeClipboard(seed);
    this.toast(ok ? `已复制种子 ${seed}` : '复制失败');
  }

  /* ------------------------------------------------------------------ */
  /* Debug seams (only reachable through `?debug=1` in main.tsx)         */
  /* ------------------------------------------------------------------ */

  /** Test-only: install a formula directly into the engine + run state. */
  async devSetFormula(text: string): Promise<void> {
    const run = this.run;
    if (!run) return;
    const info = await zymClient.setFormula(text);
    run.formula = info.text;
    run.formulaLatex = info.latex;
    run.complexity = info.complexity;
    this.emit();
  }

  /** Test-only: replace the hand with the given operator cards. */
  devSetHand(cards: CardId[]): void {
    const run = this.run;
    if (!run) return;
    run.hand = cards.slice(0, HAND_SIZE);
    while (run.hand.length < HAND_SIZE) run.hand.push('diff');
    this.ui.selected = null;
    this.ui.param = null;
    this.ui.preview = null;
    this.emit();
  }

  /* ------------------------------------------------------------------ */
  /* Derived helpers                                                     */
  /* ------------------------------------------------------------------ */

  previewChannels(): { chips: number; mult: number; safe: boolean; free: boolean } | null {
    const run = this.run;
    const op = this.ui.preview;
    const index = this.ui.selected;
    if (!run || !op || index === null) return null;
    const cardId = run.hand[index];
    if (!cardId) return null;
    const def = cardDef(cardId);
    const stats = cardStats(def.id, run.levels[def.id] ?? 1);
    const free = this.freeFor(def);
    const qualifies = op.deltaC > 0 || op.isZero || op.bonusMult > 1 || op.bonusFlatMult > 0 || def.id === 'trigPair';
    return {
      chips: qualifies ? stats.chips + Math.max(0, op.deltaC) * 25 : 10,
      mult: qualifies ? stats.mult : 1,
      safe: !(op.singularity === 'pole' || op.singularity === 'indeterminate' || op.singularity === 'divergent' || op.overload),
      free,
    };
  }

  targetProgress(): number {
    if (!this.run || this.run.target <= 0) return 0;
    return Math.min(1, this.run.score / this.run.target);
  }
}

export const gameStore = new GameStore();

/** React binding: one immutable snapshot per store mutation. */
export function useGameSnapshot(): Snapshot {
  return useSyncExternalStore(gameStore.subscribe, gameStore.getSnapshot, gameStore.getSnapshot);
}
