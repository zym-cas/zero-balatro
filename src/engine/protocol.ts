/**
 * Main thread <-> Worker message protocol.
 *
 * Everything crossing the boundary is plain data: the worker owns the only
 * `ZymContext` and never hands a `ZymExpr` handle to the UI, so no wasm object
 * can outlive the context that produced it.
 */
import type { CardId, CardParams } from '../game/types';

export type Singularity =
  | 'none'
  | 'pole'
  | 'indeterminate'
  | 'divergent'
  | 'non_elementary';

export type Parity = 'even' | 'odd' | 'none';

/** Why an operator produced no new formula (honest, user-facing reasons). */
export type BlockedReason =
  | 'no_zero' // x = c is not a root
  | 'transcendental_zero' // root exists but the factor is not algebraically divisible
  | 'no_factor' // nothing to factor / single factor
  | 'no_change' // the operator is a no-op on this expression
  | 'nonzero_scalar' // oracle returned a finite non-zero constant (never written back)
  | 'inert';

export interface OpOutcome {
  ok: boolean;
  /** Formula after the operator (== input text when nothing changed). */
  text: string;
  latex: string;
  oldText: string;
  oldLatex: string;
  oldComplexity: number;
  complexity: number;
  /** oldComplexity - complexity (positive = simplification). */
  deltaC: number;
  isZero: boolean;
  isConstant: boolean;
  hasTrig: boolean;
  trigCount: number;
  /** Number of trigonometric function nodes removed by this step. */
  trigRemoved: number;
  hasVarDenom: boolean;
  denomCleared: boolean;
  parity: Parity;
  singularity: Singularity;
  overload: boolean;
  changed: boolean;
  blocked?: BlockedReason;
  note?: string;
  /** Oracle result rendered for the UI (never written into the formula). */
  scalarText?: string;
  /** Card-specific multiplier applied during scoring. */
  bonusMult: number;
  /** Card-specific flat MULT applied during scoring. */
  bonusFlatMult: number;
  tags: string[];
  ms: number;
}

export interface FormulaInfo {
  text: string;
  latex: string;
  complexity: number;
  isZero: boolean;
  isConstant: boolean;
  parity: Parity;
  singularity: Singularity;
}

export interface ValidateResult {
  ok: boolean;
  text: string;
  latex: string;
  complexity: number;
  isZero: boolean;
  reason?: string;
}

export interface CardRequest {
  card: CardId;
  params: CardParams;
  /** Card level (shop upgrades), used for the preview numbers only. */
  level: number;
  /** 正实数公理 (x > 0) is held. */
  positive: boolean;
  /** 奇偶镜面 is held: compute the EVEN/ODD badge. */
  wantParity: boolean;
  /** 洛必达护身符 is held: cure an `indeterminate` hit with a free cancel. */
  lhopital?: boolean;
}

export type WorkerRequest =
  | { id: number; kind: 'boot'; wasm: ArrayBuffer }
  | { id: number; kind: 'setFormula'; text: string }
  | { id: number; kind: 'preview'; req: CardRequest }
  | { id: number; kind: 'play'; req: CardRequest }
  | { id: number; kind: 'validate'; text: string; minComplexity: number; maxComplexity: number }
  | { id: number; kind: 'reset' }
  | { id: number; kind: 'ping' };

export interface WorkerStats {
  baseNodes: number;
  scratchNodes: number;
  rebuilds: number;
  ops: number;
}

export type WorkerResponse =
  | { id: number; kind: 'ready' }
  | { id: number; kind: 'op'; result: OpOutcome }
  | { id: number; kind: 'formula'; result: FormulaInfo }
  | { id: number; kind: 'validate'; result: ValidateResult }
  | { id: number; kind: 'pong'; stats: WorkerStats }
  | { id: number; kind: 'error'; message: string; category: 'parse' | 'engine' | 'timeout' };

export const TIMEOUT_MS = 800;
export const BOOT_TIMEOUT_MS = 60_000;
