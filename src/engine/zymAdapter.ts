/**
 * Thin, audited adapter over the real `zym-wasm` exports.
 *
 * Everything here is built from the exports that actually exist in
 * `crates/zym-wasm/src/{lib,context,expr,error}.rs` (verified against the
 * generated `zym_wasm.d.ts`):
 *
 *   ZymContext: new(shards), symbols, parse, integer, assumePositive,
 *               clearAssumptions, stats
 *   ZymExpr:    add sub mul div pow neg, diff, seriesTerms, integrate, limit,
 *               subs, xreplace, cancel, ratNormal, together, factor, factorList,
 *               asNumerDenomFlat, fu, trigsimp, simplify, simplifyFast, expand,
 *               powsimp, refine, solve, polyCoeffs, evalfMp, asRealImag,
 *               isZeroSymbolic, toInfix, toLatex, freeSymbols
 *
 * Adaptations (no such export, or the export alone is not sufficient in the
 * vendored build) are marked `ADAPTATION:` and are pure compositions of the
 * calls above — never a text comparison standing in for mathematics.
 */
import type { CardId, CardParams } from '../game/types';
import type { BlockedReason, OpOutcome, Parity, Singularity, ValidateResult } from './protocol';

export type ZymModule = typeof import('zym-wasm');
type ZymExpr = import('zym-wasm').ZymExpr;
type ZymContext = import('zym-wasm').ZymContext;

let loaded: ZymModule | null = null;
let loading: Promise<ZymModule> | null = null;

/**
 * Loads and instantiates the vendored `--target web` wasm module.
 * `moduleOrPath` is forwarded to the generated `__wbg_init` (ArrayBuffer,
 * Uint8Array, URL or URL string).
 */
export function initZym(moduleOrPath?: unknown): Promise<ZymModule> {
  if (loaded) return Promise.resolve(loaded);
  if (!loading) {
    loading = (async () => {
      const mod = (await import('zym-wasm')) as ZymModule;
      const initFn = (mod as unknown as { default?: (arg?: unknown) => Promise<unknown> }).default;
      if (typeof initFn === 'function') {
        await initFn(moduleOrPath ? { module_or_path: moduleOrPath } : undefined);
      }
      loaded = mod;
      return mod;
    })();
  }
  return loading;
}

export function zymModule(): ZymModule {
  if (!loaded) throw new Error('zym-wasm is not initialised');
  return loaded;
}

/* ------------------------------------------------------------------ *
 * Structural infix parser: complexity potential + sub-expression scan
 *
 * Zym does not expose its AST to JS, so C(E) is measured by parsing the
 * canonical infix text the engine itself prints. This is a real recursive
 * descent parser (not a regex count) over the engine's own grammar.
 * ------------------------------------------------------------------ */

type TokKind = 'num' | 'id' | 'op' | 'lparen' | 'rparen' | 'comma' | 'eof';

interface Tok {
  k: TokKind;
  v: string;
  s: number;
  e: number;
}

interface Ast {
  kind: 'num' | 'sym' | 'call' | 'un' | 'bin';
  name?: string;
  op?: string;
  v?: string;
  args?: Ast[];
  a?: Ast;
  b?: Ast;
  s: number;
  e: number;
}

const TRIG_FNS = new Set([
  'sin',
  'cos',
  'tan',
  'cot',
  'sec',
  'csc',
  'sinh',
  'cosh',
  'tanh',
  'asin',
  'acos',
  'atan',
  'arcsin',
  'arccos',
  'arctan',
]);
const NUMERIC_CALLS = new Set(['float', 'Float', 'bigfloat', 'BigFloat']);

function tokenize(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  const n = src.length;
  while (i < n) {
    const c = src[i]!;
    if (c === ' ' || c === '\t' || c === '\n' || c === '\r') {
      i += 1;
      continue;
    }
    if ((c >= '0' && c <= '9') || (c === '.' && src[i + 1]! >= '0' && src[i + 1]! <= '9')) {
      const start = i;
      while (i < n && /[0-9.]/.test(src[i]!)) i += 1;
      if (i < n && (src[i] === 'e' || src[i] === 'E')) {
        const save = i;
        i += 1;
        if (src[i] === '+' || src[i] === '-') i += 1;
        if (/[0-9]/.test(src[i] ?? '')) {
          while (i < n && /[0-9]/.test(src[i]!)) i += 1;
        } else {
          i = save;
        }
      }
      out.push({ k: 'num', v: src.slice(start, i), s: start, e: i });
      continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      const start = i;
      while (i < n && /[A-Za-z0-9_]/.test(src[i]!)) i += 1;
      out.push({ k: 'id', v: src.slice(start, i), s: start, e: i });
      continue;
    }
    if (c === '(') {
      out.push({ k: 'lparen', v: c, s: i, e: i + 1 });
      i += 1;
      continue;
    }
    if (c === ')') {
      out.push({ k: 'rparen', v: c, s: i, e: i + 1 });
      i += 1;
      continue;
    }
    if (c === ',') {
      out.push({ k: 'comma', v: c, s: i, e: i + 1 });
      i += 1;
      continue;
    }
    out.push({ k: 'op', v: c, s: i, e: i + 1 });
    i += 1;
  }
  out.push({ k: 'eof', v: '', s: n, e: n });
  return out;
}

class InfixParser {
  private i = 0;
  constructor(private readonly toks: Tok[]) {}

  parse(): Ast {
    return this.expr();
  }

  private peek(): Tok {
    return this.toks[this.i]!;
  }

  private next(): Tok {
    const t = this.toks[this.i]!;
    if (this.i < this.toks.length - 1) this.i += 1;
    return t;
  }

  private expr(): Ast {
    let left = this.term();
    for (;;) {
      const t = this.peek();
      if (t.k === 'op' && (t.v === '+' || t.v === '-')) {
        this.next();
        const right = this.term();
        left = { kind: 'bin', op: t.v, a: left, b: right, s: left.s, e: right.e };
        continue;
      }
      break;
    }
    return left;
  }

  private term(): Ast {
    let left = this.unary();
    for (;;) {
      const t = this.peek();
      if (t.k === 'op' && (t.v === '*' || t.v === '/')) {
        this.next();
        const right = this.unary();
        left = { kind: 'bin', op: t.v, a: left, b: right, s: left.s, e: right.e };
        continue;
      }
      // Juxtaposition (`2 x`, `3 sin(x)`) is implicit multiplication.
      if (t.k === 'id' || t.k === 'num' || t.k === 'lparen') {
        const right = this.unary();
        left = { kind: 'bin', op: '*', a: left, b: right, s: left.s, e: right.e };
        continue;
      }
      break;
    }
    return left;
  }

  private unary(): Ast {
    const t = this.peek();
    if (t.k === 'op' && (t.v === '-' || t.v === '+')) {
      this.next();
      const a = this.unary();
      return { kind: 'un', op: t.v, a, s: t.s, e: a.e };
    }
    return this.power();
  }

  private power(): Ast {
    const base = this.primary();
    const t = this.peek();
    if (t.k === 'op' && t.v === '^') {
      this.next();
      const exp = this.unary();
      return { kind: 'bin', op: '^', a: base, b: exp, s: base.s, e: exp.e };
    }
    return base;
  }

  private primary(): Ast {
    const t = this.next();
    if (t.k === 'num') return { kind: 'num', v: t.v, s: t.s, e: t.e };
    if (t.k === 'id') {
      if (this.peek().k === 'lparen') {
        this.next();
        const args: Ast[] = [];
        if (this.peek().k !== 'rparen') {
          for (;;) {
            args.push(this.expr());
            if (this.peek().k === 'comma') {
              this.next();
              continue;
            }
            break;
          }
        }
        let end = this.peek().e;
        if (this.peek().k === 'rparen') end = this.next().e;
        return { kind: 'call', name: t.v, args, s: t.s, e: end };
      }
      return { kind: 'sym', name: t.v, s: t.s, e: t.e };
    }
    if (t.k === 'lparen') {
      const inner = this.expr();
      let end = inner.e;
      if (this.peek().k === 'rparen') end = this.next().e;
      return { ...inner, s: t.s, e: end };
    }
    return { kind: 'num', v: '0', s: t.s, e: t.e };
  }
}

export interface Measure {
  /** N_x + N_alg + 3·N_trans + 3·I(hasVarDenom) */
  complexity: number;
  nx: number;
  nalg: number;
  ntrans: number;
  hasVarDenom: boolean;
  hasX: boolean;
  trigCount: number;
  /** Source text of every `exp(...)` argument, for the exponential fold. */
  expArgs: string[];
  /** Every call name present, used to detect lazy integral/limit nodes. */
  calls: Set<string>;
}

function containsX(n: Ast): boolean {
  if (n.kind === 'sym') return n.name === 'x';
  if (n.kind === 'num') return false;
  if (n.kind === 'un') return containsX(n.a!);
  if (n.kind === 'bin') return containsX(n.a!) || containsX(n.b!);
  return (n.args ?? []).some(containsX);
}

/** Exact numeric value of a pure-number subtree. */
function constNumber(n: Ast): number | null {
  if (n.kind === 'num') {
    const v = Number(n.v);
    return Number.isFinite(v) ? v : null;
  }
  if (n.kind === 'un') {
    const a = constNumber(n.a!);
    if (a === null) return null;
    return n.op === '-' ? -a : a;
  }
  if (n.kind === 'bin') {
    const a = constNumber(n.a!);
    const b = constNumber(n.b!);
    if (a === null || b === null) return null;
    switch (n.op) {
      case '+':
        return a + b;
      case '-':
        return a - b;
      case '*':
        return a * b;
      case '/':
        return b === 0 ? null : a / b;
      case '^':
        return Math.pow(a, b);
      default:
        return null;
    }
  }
  return null;
}

function walk(n: Ast, m: Measure, src: string): void {
  switch (n.kind) {
    case 'num':
      return;
    case 'sym':
      if (n.name === 'x') {
        m.nx += 1;
        m.hasX = true;
      }
      return;
    case 'un':
      m.nalg += 1;
      walk(n.a!, m, src);
      return;
    case 'bin': {
      m.nalg += 1;
      if (n.op === '/') {
        if (containsX(n.b!)) m.hasVarDenom = true;
      } else if (n.op === '^') {
        const exp = constNumber(n.b!);
        const baseHasX = containsX(n.a!);
        if (exp === null) {
          m.ntrans += 1; // symbolic exponent: genuinely transcendental
        } else if (!Number.isInteger(exp)) {
          if (baseHasX) m.ntrans += 1; // x^(1/2) is a branch point like sqrt(x)
        } else if (exp < 0 && baseHasX) {
          m.hasVarDenom = true; // x^(-2) == 1/x^2
        }
      }
      walk(n.a!, m, src);
      walk(n.b!, m, src);
      return;
    }
    case 'call': {
      const name = n.name ?? '';
      if (NUMERIC_CALLS.has(name)) {
        for (const a of n.args ?? []) walk(a, m, src);
        return;
      }
      if (TRIG_FNS.has(name)) m.trigCount += 1;
      m.ntrans += 1;
      m.calls.add(name);
      if (name === 'exp' && n.args && n.args.length === 1) {
        m.expArgs.push(src.slice(n.args[0]!.s, n.args[0]!.e));
      }
      for (const a of n.args ?? []) walk(a, m, src);
      return;
    }
    default:
      return;
  }
}

const emptyMeasure = (): Measure => ({
  complexity: 0,
  nx: 0,
  nalg: 0,
  ntrans: 0,
  hasVarDenom: false,
  hasX: false,
  trigCount: 0,
  expArgs: [],
  calls: new Set<string>(),
});

/** Structural complexity potential C(E) of a printed expression. */
export function measureText(src: string): Measure {
  try {
    const ast = new InfixParser(tokenize(src)).parse();
    const m = emptyMeasure();
    walk(ast, m, src);
    m.complexity = m.nx + m.nalg + 3 * m.ntrans + (m.hasVarDenom ? 3 : 0);
    return m;
  } catch {
    // Defensive: the parser does not throw on any engine output, but a
    // conservative estimate beats a crash if it ever does.
    const m = emptyMeasure();
    m.hasX = /(^|[^A-Za-z0-9_])x([^A-Za-z0-9_]|$)/.test(src);
    m.hasVarDenom = src.includes('/');
    m.complexity = 24 + Math.floor(src.length / 10);
    return m;
  }
}

/** Source text of both sides when the printed expression is a top-level quotient. */
export function topLevelDivision(src: string): { num: string; den: string } | null {
  try {
    const ast = new InfixParser(tokenize(src)).parse();
    if (ast.kind === 'bin' && ast.op === '/') {
      return { num: src.slice(ast.a!.s, ast.a!.e), den: src.slice(ast.b!.s, ast.b!.e) };
    }
  } catch {
    /* not a quotient */
  }
  return null;
}

/* ------------------------------------------------------------------ *
 * Handle bookkeeping
 * ------------------------------------------------------------------ */

class Keep {
  private items: Array<{ free(): void }> = [];
  add<T extends { free(): void }>(e: T): T {
    this.items.push(e);
    return e;
  }
  release(): void {
    for (const it of this.items) {
      try {
        it.free();
      } catch {
        /* already freed */
      }
    }
    this.items.length = 0;
  }
}

interface CtxBundle {
  ctx: ZymContext;
  x: ZymExpr;
  oo: ZymExpr;
  positive: boolean;
}

interface Core {
  out: ZymExpr | null;
  singularity: Singularity;
  blocked?: BlockedReason;
  note?: string;
  scalarText?: string;
  bonusMult: number;
  bonusFlatMult: number;
  tags: string[];
}

export interface ApplyOptions {
  positive: boolean;
  wantParity: boolean;
  commit: boolean;
  /** 洛必达护身符 is held: an `indeterminate` hit is cured by a free cancel. */
  lhopital?: boolean;
}

export interface FormulaState {
  text: string;
  latex: string;
  complexity: number;
  isZero: boolean;
  isConstant: boolean;
  ok: boolean;
  reason?: string;
  parity?: Parity;
  singularity?: Singularity;
}

/** Rebuild the arena every N operations: the arena is hash-consed and append-only. */
const REBUILD_EVERY = 120;

export class SymbolicSession {
  private plain: CtxBundle;
  private positiveBundle: CtxBundle | null = null;
  private text = '0';
  private analysis = { complexity: 0, isZero: false, isConstant: false };
  private ops = 0;
  private rebuildCount = 0;

  constructor(private readonly mod: ZymModule) {
    this.plain = this.makeBundle(false);
  }

  /* ---------------- context lifecycle ---------------- */

  private makeBundle(positive: boolean): CtxBundle {
    const ctx = new this.mod.ZymContext(4);
    // Symbol attributes are immutable once interned, so the x > 0 overlay must
    // be requested before `x` exists in this arena.
    if (positive) ctx.assumePositive('x');
    const syms = ctx.symbols('x');
    const x = syms[0]!;
    const oo = ctx.parse('oo', false, true);
    return { ctx, x, oo, positive };
  }

  private bundle(positive: boolean): CtxBundle {
    if (!positive) return this.plain;
    if (!this.positiveBundle) this.positiveBundle = this.makeBundle(true);
    return this.positiveBundle;
  }

  private freeBundle(b: CtxBundle | null): void {
    if (!b) return;
    for (const h of [b.oo, b.x, b.ctx]) {
      try {
        (h as { free(): void }).free();
      } catch {
        /* already freed */
      }
    }
  }

  /** Drops both arenas and rebuilds the plain one (memory-zeroing reset). */
  reset(): void {
    this.freeBundle(this.positiveBundle);
    this.positiveBundle = null;
    this.freeBundle(this.plain);
    this.plain = this.makeBundle(false);
    this.ops = 0;
    this.rebuildCount += 1;
  }

  dispose(): void {
    this.freeBundle(this.positiveBundle);
    this.positiveBundle = null;
    this.freeBundle(this.plain);
    this.plain = null as unknown as CtxBundle;
    this.rebuildCount += 1;
  }

  private maybeRebuild(): void {
    this.ops += 1;
    if (this.ops % REBUILD_EVERY !== 0) return;
    this.freeBundle(this.positiveBundle);
    this.positiveBundle = null;
    this.freeBundle(this.plain);
    this.plain = this.makeBundle(false);
    this.rebuildCount += 1;
  }

  stats(): { baseNodes: number; scratchNodes: number; rebuilds: number; ops: number } {
    let baseNodes = 0;
    let scratchNodes = 0;
    try {
      const s = this.plain.ctx.stats() as { baseNodes?: number; scratchNodes?: number };
      baseNodes = s.baseNodes ?? 0;
      scratchNodes = s.scratchNodes ?? 0;
    } catch {
      /* diagnostics only */
    }
    return { baseNodes, scratchNodes, rebuilds: this.rebuildCount, ops: this.ops };
  }

  /* ---------------- primitives ---------------- */

  get formula(): string {
    return this.text;
  }

  get currentAnalysis(): { complexity: number; isZero: boolean; isConstant: boolean } {
    return { ...this.analysis };
  }

  private parse(b: CtxBundle, text: string, keep: Keep): ZymExpr {
    return keep.add(b.ctx.parse(text, false, true));
  }

  private int(b: CtxBundle, v: number, keep: Keep): ZymExpr {
    return keep.add(b.ctx.integer(v));
  }

  private isZeroSymbolic(e: ZymExpr): boolean {
    try {
      return e.isZeroSymbolic();
    } catch {
      return false;
    }
  }

  /**
   * ADAPTATION: the vendored `isZeroSymbolic` is structural-zero or
   * `ratNormal`-zero; it does not trigonometric-normalise, so an identity such
   * as sin²x+cos²x−1 needs one Zym normalisation pass first. The judge is
   * always `isZeroSymbolic` on a Zym-normalised form — never text equality.
   */
  zeroOf(e: ZymExpr): boolean {
    if (this.isZeroSymbolic(e)) return true;

    const probe = (make: () => ZymExpr): boolean => {
      let t: ZymExpr | null = null;
      try {
        t = make();
        return this.isZeroSymbolic(t);
      } catch {
        return false;
      } finally {
        try {
          t?.free();
        } catch {
          /* ignore */
        }
      }
    };

    if (probe(() => e.simplify())) return true;
    if (probe(() => e.fu())) return true;
    if (probe(() => e.trigsimp())) return true;
    if (probe(() => e.simplifyFast())) return true;

    let expanded: ZymExpr | null = null;
    let simplified: ZymExpr | null = null;
    try {
      expanded = e.expand();
      if (this.isZeroSymbolic(expanded)) return true;
      simplified = expanded.simplify();
      if (this.isZeroSymbolic(simplified)) return true;
    } catch {
      /* ignore */
    } finally {
      try {
        simplified?.free();
      } catch {
        /* ignore */
      }
      try {
        expanded?.free();
      } catch {
        /* ignore */
      }
    }
    return false;
  }

  /** Constant / non-finite leaf classification. */
  private valueKind(e: ZymExpr): 'finite' | 'nan' | 'zoo' | 'oo' | '-oo' {
    let text = '';
    try {
      text = e.toInfix(false, false).trim();
    } catch {
      return 'finite';
    }
    if (text === 'nan' || text === '-nan' || text === 'NaN') return 'nan';
    if (text === 'zoo') return 'zoo';
    if (text === 'oo' || text === 'inf' || text === '+oo') return 'oo';
    if (text === '-oo' || text === '-inf') return '-oo';
    return 'finite';
  }

  /** Localisation helper only — never used as a zero judgement. */
  private numericValue(e: ZymExpr): number | null {
    let t = '';
    try {
      t = e.toInfix(false, false).trim();
    } catch {
      return null;
    }
    const wrapped = t.match(/^(?:float|Float|bigfloat)\((.*)\)$/);
    const s = wrapped ? wrapped[1]!.trim() : t;
    const frac = s.match(/^(-?\d+)\s*\/\s*(-?\d+)$/);
    if (frac) {
      const den = Number(frac[2]);
      return den === 0 ? null : Number(frac[1]) / den;
    }
    const v = Number(s);
    return Number.isFinite(v) ? v : null;
  }

  private realInRange(e: ZymExpr, lo: number, hi: number): boolean {
    let ap: ZymExpr | null = null;
    const parts: ZymExpr[] = [];
    try {
      ap = e.evalfMp(20);
      const ri = ap.asRealImag();
      parts.push(ri[0]!, ri[1]!);
      const re = this.numericValue(parts[0]!);
      const im = this.numericValue(parts[1]!);
      if (re === null) return false;
      if (im !== null && Math.abs(im) > 1e-9) return false;
      return re >= lo - 1e-9 && re <= hi + 1e-9;
    } catch {
      return false;
    } finally {
      for (const p of parts) {
        try {
          p.free();
        } catch {
          /* ignore */
        }
      }
      try {
        ap?.free();
      } catch {
        /* ignore */
      }
    }
  }

  private sameText(a: ZymExpr, b: ZymExpr): boolean {
    try {
      return a.toInfix(false, true) === b.toInfix(false, true);
    } catch {
      return false;
    }
  }

  private subsAt(b: CtxBundle, e: ZymExpr, value: ZymExpr, keep: Keep): ZymExpr {
    const substituted = keep.add(e.subs([b.x], [value]));
    return keep.add(substituted.simplify());
  }

  private splitRational(e: ZymExpr, keep: Keep): [ZymExpr, ZymExpr] {
    const parts = e.asNumerDenomFlat();
    const num = keep.add(parts[0]!);
    const den = keep.add(parts[1]!);
    return [num, den];
  }

  /* ---------------- formula state ---------------- */

  setFormula(text: string): FormulaState {
    const b = this.plain;
    const keep = new Keep();
    try {
      const e = this.parse(b, text, keep);
      const pretty = e.toInfix(false, false);
      const latex = e.toLatex(false);
      const m = measureText(pretty);
      const zero = this.zeroOf(e);
      const constant = !m.hasX;
      const complexity = zero ? 0 : constant ? 1 : m.complexity;
      this.text = pretty;
      this.analysis = { complexity, isZero: zero, isConstant: constant };
      return { text: pretty, latex, complexity, isZero: zero, isConstant: constant, ok: true };
    } catch (err) {
      return {
        text: this.text,
        latex: '',
        complexity: this.analysis.complexity,
        isZero: false,
        isConstant: false,
        ok: false,
        reason: String((err as Error)?.message ?? err),
      };
    } finally {
      keep.release();
    }
  }

  /** Full analysis of the current formula (complexity, parity, singular state). */
  inspect(wantParity: boolean): FormulaState {
    const b = this.plain;
    const keep = new Keep();
    try {
      const e = this.parse(b, this.text, keep);
      const pretty = e.toInfix(false, false);
      const latex = e.toLatex(false);
      const m = measureText(pretty);
      const zero = this.zeroOf(e);
      const constant = !m.hasX;
      const complexity = zero ? 0 : constant ? 1 : m.complexity;
      const parity: Parity = wantParity && !zero && !constant ? this.parityOf(pretty) : 'none';
      const kind = this.valueKind(e);
      const singularity: Singularity =
        kind === 'finite' ? 'none' : kind === 'zoo' || kind === 'nan' ? 'pole' : 'divergent';
      this.analysis = { complexity, isZero: zero, isConstant: constant };
      return { text: pretty, latex, complexity, isZero: zero, isConstant: constant, ok: true, parity, singularity };
    } catch (err) {
      return {
        text: this.text,
        latex: this.text,
        complexity: this.analysis.complexity,
        isZero: false,
        isConstant: false,
        ok: false,
        parity: 'none',
        singularity: 'none',
        reason: String((err as Error)?.message ?? err),
      };
    } finally {
      keep.release();
    }
  }

  validate(text: string, minComplexity: number, maxComplexity: number): ValidateResult {
    const b = this.plain;
    const keep = new Keep();
    try {
      const e = this.parse(b, text, keep);
      const pretty = e.toInfix(false, false);
      const latex = e.toLatex(false);
      const zero = this.zeroOf(e);
      const m = measureText(pretty);
      const complexity = zero ? 0 : !m.hasX ? 1 : m.complexity;
      if (zero) return { ok: false, text: pretty, latex, complexity, isZero: true, reason: 'zero' };
      if (complexity < minComplexity) {
        return { ok: false, text: pretty, latex, complexity, isZero: false, reason: 'too-simple' };
      }
      if (complexity > maxComplexity) {
        return { ok: false, text: pretty, latex, complexity, isZero: false, reason: 'too-complex' };
      }
      return { ok: true, text: pretty, latex, complexity, isZero: false };
    } catch (err) {
      return {
        ok: false,
        text,
        latex: text,
        complexity: 0,
        isZero: false,
        reason: String((err as Error)?.message ?? err),
      };
    } finally {
      keep.release();
    }
  }

  /**
   * ADAPTATION: parity has no dedicated export. `E(x) - E(-x)` ≡ 0 ⇒ even and
   * `E(x) + E(-x)` ≡ 0 ⇒ odd, evaluated in the *plain* context so the x > 0
   * overlay cannot rewrite `-x`.
   */
  parityOf(text: string): Parity {
    if (!measureText(text).hasX) return 'none';
    const b = this.plain;
    const keep = new Keep();
    try {
      const e = this.parse(b, text, keep);
      const negX = keep.add(b.x.neg());
      const eNeg = keep.add(e.subs([b.x], [negX]));
      const diff = keep.add(e.sub(eNeg));
      if (this.zeroOf(diff)) return 'even';
      const sum = keep.add(e.add(eNeg));
      if (this.zeroOf(sum)) return 'odd';
      return 'none';
    } catch {
      return 'none';
    } finally {
      keep.release();
    }
  }

  /* ---------------- operator engine ---------------- */

  apply(card: CardId, params: CardParams, opts: ApplyOptions): OpOutcome {
    const started = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const elapsed = () =>
      Math.round(((typeof performance !== 'undefined' ? performance.now() : Date.now()) - started) * 10) / 10;
    const keep = new Keep();
    const b = this.bundle(opts.positive);
    const oldText = this.text;
    try {
      let old: ZymExpr;
      try {
        old = this.parse(b, this.text, keep);
      } catch (err) {
        return this.failure(oldText, String((err as Error)?.message ?? err), elapsed());
      }

      const oldPretty = old.toInfix(false, false);
      const oldCanonical = old.toInfix(false, true);
      const oldLatex = old.toLatex(false);
      const oldMeasure = measureText(oldPretty);
      const oldZero = this.zeroOf(old);
      const oldComplexity = oldZero ? 0 : !oldMeasure.hasX ? 1 : oldMeasure.complexity;

      // 正实数公理: free `refine` before the operator runs.
      let base = old;
      if (opts.positive) {
        try {
          base = keep.add(old.refine());
        } catch {
          base = old;
        }
      }

      const core = this.runCard(card, base, b, params, keep, oldMeasure, opts);

      let out: ZymExpr = core.out ?? base;
      let outPretty = out.toInfix(false, false);
      let outMeasure = measureText(outPretty);
      const overloaded = outPretty.length > 600 || outMeasure.complexity > 80;
      if (overloaded) {
        out = base;
        outPretty = base.toInfix(false, false);
        outMeasure = measureText(outPretty);
      }
      let outLatex = out.toLatex(false);
      const outCanonical = out.toInfix(false, true);
      const outZero = overloaded ? false : this.zeroOf(out);
      const outConstant = !outMeasure.hasX && this.valueKind(out) === 'finite';
      const outComplexity = outZero ? 0 : !outMeasure.hasX ? 1 : outMeasure.complexity;

      const changed =
        !overloaded &&
        (outCanonical !== oldCanonical ||
          outComplexity !== oldComplexity ||
          outMeasure.hasVarDenom !== oldMeasure.hasVarDenom);

      if (!changed) {
        // Keep the previous rendering so an inert card does not make the
        // stage flicker between equivalent textual forms.
        outPretty = oldPretty;
        outLatex = oldLatex;
      }

      const trigRemoved = changed ? Math.max(0, oldMeasure.trigCount - outMeasure.trigCount) : 0;
      const denomCleared = changed && oldMeasure.hasVarDenom && !outMeasure.hasVarDenom;
      const parity: Parity =
        opts.wantParity && !outZero && outMeasure.hasX ? this.parityOf(outPretty) : 'none';
      const singularity: Singularity = overloaded ? 'none' : core.singularity;

      if (opts.commit && changed && !overloaded) {
        this.text = outPretty;
        this.analysis = { complexity: outComplexity, isZero: outZero, isConstant: outConstant };
      }

      return {
        ok: true,
        text: outPretty,
        latex: outLatex,
        oldText,
        oldLatex,
        oldComplexity,
        complexity: outComplexity,
        deltaC: oldComplexity - outComplexity,
        isZero: outZero,
        isConstant: outConstant,
        hasTrig: outMeasure.trigCount > 0,
        trigCount: outMeasure.trigCount,
        trigRemoved,
        hasVarDenom: outMeasure.hasVarDenom,
        denomCleared,
        parity,
        singularity,
        overload: overloaded,
        changed,
        blocked: core.blocked,
        note: core.note,
        scalarText: core.scalarText,
        bonusMult: core.bonusMult,
        bonusFlatMult: core.bonusFlatMult,
        tags: core.tags,
        ms: elapsed(),
      };
    } catch (err) {
      return this.failure(oldText, String((err as Error)?.message ?? err), elapsed());
    } finally {
      keep.release();
      this.maybeRebuild();
    }
  }

  private failure(oldText: string, message: string, ms: number): OpOutcome {
    const m = measureText(oldText);
    const c = m.hasX ? m.complexity : 1;
    return {
      ok: false,
      text: oldText,
      latex: oldText,
      oldText,
      oldLatex: oldText,
      oldComplexity: c,
      complexity: c,
      deltaC: 0,
      isZero: false,
      isConstant: !m.hasX,
      hasTrig: m.trigCount > 0,
      trigCount: m.trigCount,
      trigRemoved: 0,
      hasVarDenom: m.hasVarDenom,
      denomCleared: false,
      parity: 'none',
      singularity: 'none',
      overload: false,
      changed: false,
      blocked: 'inert',
      note: message,
      bonusMult: 1,
      bonusFlatMult: 0,
      tags: [],
      ms,
    };
  }

  private core(partial: Partial<Core> = {}): Core {
    return {
      out: null,
      singularity: 'none',
      bonusMult: 1,
      bonusFlatMult: 0,
      tags: [],
      ...partial,
    };
  }

  private runCard(
    card: CardId,
    e: ZymExpr,
    b: CtxBundle,
    params: CardParams,
    keep: Keep,
    oldMeasure: Measure,
    opts: ApplyOptions,
  ): Core {
    switch (card) {
      /* ---------------- calculus ---------------- */
      case 'diff': {
        const out = keep.add(e.diff(b.x, 1));
        const oldConstant = !oldMeasure.hasX;
        const zero = this.zeroOf(out);
        return this.core({
          out,
          bonusMult: oldConstant && zero ? 1.5 : 1,
          tags: oldConstant && zero ? ['constantKill'] : [],
        });
      }
      case 'diff2': {
        const out = keep.add(e.diff(b.x, 2));
        const zero = this.zeroOf(out);
        return this.core({
          out,
          bonusFlatMult: zero && oldMeasure.hasX ? 10 : 0,
          tags: zero && oldMeasure.hasX ? ['orderCollapse'] : [],
        });
      }
      case 'taylor': {
        const zeroPoint = this.int(b, 0, keep);
        const at0 = this.subsAt(b, e, zeroPoint, keep);
        if (this.valueKind(at0) !== 'finite') {
          return this.core({
            singularity: 'pole',
            note: 'x = 0 是极点，泰勒截断拒绝展开',
            tags: ['pole'],
          });
        }
        const t = keep.add(e.seriesTerms(b.x, 0, 3));
        // Analytical guard: the truncated series must be a polynomial. A
        // Laurent tail or a branch point (sqrt/ln at 0) must never be dropped.
        let polynomial = true;
        try {
          const coeffs = t.polyCoeffs(b.x);
          for (const c of coeffs) c.free();
        } catch {
          polynomial = false;
        }
        if (!polynomial) {
          return this.core({
            singularity: 'pole',
            note: 'x = 0 非解析（洛朗级数/支点），拒绝截断',
            tags: ['pole'],
          });
        }
        return this.core({ out: t });
      }
      case 'expkill': {
        const negX = keep.add(b.ctx.parse('exp(-x)', false, true));
        const raw = keep.add(e.mul(negX));
        let folded = this.foldExponentials(raw, b, keep);
        if (this.sameText(folded, raw)) {
          try {
            folded = keep.add(raw.simplify());
          } catch {
            /* keep raw */
          }
        }
        return this.core({ out: folded, tags: ['expNeutral'] });
      }

      /* ---------------- algebra ---------------- */
      case 'cancel':
        return this.core({ out: keep.add(e.cancel()) });

      case 'together': {
        const t = keep.add(e.together());
        return this.core({ out: keep.add(t.cancel()) });
      }
      case 'factor': {
        const cancelled = keep.add(e.cancel());
        const [num, den] = this.splitRational(cancelled, keep);
        if (this.zeroOf(num)) return this.core({ blocked: 'no_change' });
        const factors: Array<{ expr: ZymExpr; multiplicity: number }> = [];
        let unit: ZymExpr = this.int(b, 1, keep);
        try {
          const list = num.factorList();
          list.forEach((f, i) => {
            const expr = keep.add(f.factor);
            const multiplicity = f.multiplicity;
            try {
              f.free();
            } catch {
              /* ignore */
            }
            if (i === 0) unit = expr;
            else factors.push({ expr, multiplicity });
          });
        } catch {
          return this.core({ blocked: 'no_factor' });
        }
        const nonConstant = factors.filter((f) => measureText(f.expr.toInfix(false, false)).hasX);
        const hasRepeated = nonConstant.some((f) => f.multiplicity >= 2);
        if (nonConstant.length < 2 && !hasRepeated) {
          return this.core({ blocked: 'no_factor', note: '分子只有一个非常数因子' });
        }
        // Keep the cheapest non-constant factor; the denominator is preserved.
        let best = nonConstant[0]!;
        let bestC = measureText(best.expr.toInfix(false, false)).complexity;
        for (const f of nonConstant.slice(1)) {
          const c = measureText(f.expr.toInfix(false, false)).complexity;
          if (c < bestC) {
            best = f;
            bestC = c;
          }
        }
        const scaled = keep.add(unit.mul(best.expr));
        const denText = den.toInfix(false, false);
        const out = denText === '1' ? scaled : keep.add(scaled.div(den));
        return this.core({ out, tags: ['factorCollapse'] });
      }
      case 'snipe':
        return this.snipe(e, b, params, keep, opts);

      /* ---------------- trigonometry ---------------- */
      case 'trigPair': {
        const trig = params.trig ?? 'cos';
        const term = keep.add(b.ctx.parse(trig === 'sin' ? 'sin(x)^2' : 'cos(x)^2', false, true));
        return this.core({ out: keep.add(e.add(term)), tags: ['freesetup'] });
      }
      case 'fu': {
        let out = keep.add(e.fu());
        if (this.sameText(out, e)) {
          try {
            out = keep.add(e.trigsimp());
          } catch {
            /* keep fu result */
          }
        }
        if (this.sameText(out, e)) {
          try {
            out = keep.add(e.simplify());
          } catch {
            /* keep fu result */
          }
        }
        return this.core({ out, tags: ['trigCollapse'] });
      }

      /* ---------------- scalar oracles ---------------- */
      case 'integral':
        return this.integral(e, b, keep);
      case 'limit':
        return this.limit(e, b, keep);
      default:
        return this.core({ blocked: 'inert', note: `unknown operator ${String(card)}` });
    }
  }

  /**
   * ADAPTATION: Zym's `simplify` does not merge `exp` factors with additive
   * exponents (`exp(x)*exp(-x)` survives inside a product). Rewriting every
   * `exp(u)` sub-expression into the exactly-equal power `e^u` lets `powsimp`
   * combine them. The rewrite is an identity — nothing is approximated.
   */
  private foldExponentials(e: ZymExpr, b: CtxBundle, keep: Keep): ZymExpr {
    let text = '';
    try {
      text = e.toInfix(false, false);
    } catch {
      return e;
    }
    const m = measureText(text);
    let cur = e;
    const seen = new Set<string>();
    for (const arg of m.expArgs) {
      if (seen.has(arg)) continue;
      seen.add(arg);
      let from: ZymExpr;
      let to: ZymExpr;
      try {
        from = keep.add(b.ctx.parse(`exp(${arg})`, false, true));
        to = keep.add(b.ctx.parse(`e^(${arg})`, false, true));
      } catch {
        continue;
      }
      try {
        cur = keep.add(cur.xreplace(from, to));
      } catch {
        /* leave this occurrence alone */
      }
    }
    try {
      cur = keep.add(cur.powsimp(true));
    } catch {
      /* ignore */
    }
    try {
      cur = keep.add(cur.simplify());
    } catch {
      /* ignore */
    }
    return cur;
  }

  private pointLabel(p: number | 'i'): string {
    return p === 'i' ? 'i' : String(p);
  }

  /**
   * 零点狙击 x = c — algebraic divisibility guard.
   *
   * The *un-cancelled* quotient decides `pole` vs `indeterminate`: when both
   * numerator and denominator vanish at c the point is removable (that is
   * exactly what L'Hôpital can rescue). A removable zero is only stripped when
   * the quotient's denominator really lost the factor. Transcendental zeros
   * (sin at 0) are reported, never turned into sin(x)/x.
   */
  private snipe(
    e: ZymExpr,
    b: CtxBundle,
    params: CardParams,
    keep: Keep,
    opts: ApplyOptions,
  ): Core {
    const point = params.point ?? 1;
    const label = this.pointLabel(point);
    const cExpr = point === 'i' ? keep.add(b.ctx.parse('I', false, true)) : this.int(b, point, keep);

    const lhopitalCure = (why: string): Core => {
      if (!opts.lhopital) return this.core({ singularity: 'indeterminate', note: why, tags: ['indeterminate'] });
      const cured = keep.add(e.cancel());
      return this.core({
        out: cured,
        singularity: 'none',
        note: '洛必达护身符：免费约去可去奇点',
        tags: ['lhopital'],
      });
    };

    // 1) Top-level quotient: denominator / numerator vanish independently.
    const q = topLevelDivision(e.toInfix(false, false));
    if (q) {
      const denE = keep.add(b.ctx.parse(q.den, false, true));
      const numE = keep.add(b.ctx.parse(q.num, false, true));
      const denAt = this.subsAt(b, denE, cExpr, keep);
      const denZero = this.isZeroSymbolic(denAt) || this.zeroOf(denAt);
      if (denZero || this.valueKind(denAt) !== 'finite') {
        const numAt = this.subsAt(b, numE, cExpr, keep);
        const numZero = this.isZeroSymbolic(numAt) || this.zeroOf(numAt);
        if (numZero) return lhopitalCure(`x = ${label} 处为 0/0 可去奇点`);
        return this.core({ singularity: 'pole', note: `x = ${label} 是极点`, tags: ['pole'] });
      }
    }

    // 2) Nested / implicit singularity at c (e.g. a sum of fractions).
    const atC = this.subsAt(b, e, cExpr, keep);
    if (this.valueKind(atC) !== 'finite') {
      const cancelled = keep.add(e.cancel());
      const atCancelled = this.subsAt(b, cancelled, cExpr, keep);
      const removable =
        this.valueKind(atCancelled) === 'finite' &&
        !this.isZeroSymbolic(atCancelled) &&
        !this.zeroOf(atCancelled);
      if (removable) return lhopitalCure(`x = ${label} 处为可去奇点`);
      return this.core({ singularity: 'pole', note: `x = ${label} 是极点`, tags: ['pole'] });
    }
    const isRoot = this.isZeroSymbolic(atC) || this.zeroOf(atC);
    if (!isRoot) {
      return this.core({ blocked: 'no_zero', note: `E(${label}) ≠ 0，未命中零点` });
    }

    if (point === 'i') {
      const negI = keep.add(b.ctx.parse('-I', false, true));
      const atNegI = this.subsAt(b, e, negI, keep);
      const conjZero = this.isZeroSymbolic(atNegI) || this.zeroOf(atNegI);
      if (!conjZero) {
        return this.core({
          blocked: 'transcendental_zero',
          note: 'E(i)=0 但 E(−i)≠0：没有实二次因子 x²+1',
        });
      }
      const quad = keep.add(b.ctx.parse('x^2+1', false, true));
      const divided = keep.add(e.div(quad));
      const quot = keep.add(divided.cancel());
      const [, qden] = this.splitRational(quot, keep);
      const qdenAt = this.subsAt(b, qden, cExpr, keep);
      if (this.isZeroSymbolic(qdenAt) || this.zeroOf(qdenAt)) {
        return this.core({
          blocked: 'transcendental_zero',
          note: '约除后分母仍含 x²+1，拒绝伪剥离',
        });
      }
      return this.core({ out: quot, bonusMult: 3, tags: ['imaginaryHit'] });
    }

    const linear = keep.add(b.x.sub(cExpr));
    const divided = keep.add(e.div(linear));
    const quot = keep.add(divided.cancel());
    const [, qden] = this.splitRational(quot, keep);
    const qdenAt = this.subsAt(b, qden, cExpr, keep);
    if (this.isZeroSymbolic(qdenAt) || this.zeroOf(qdenAt)) {
      return this.core({
        blocked: 'transcendental_zero',
        note: '超越零点不可代数剥离，改试泰勒截断或奇偶积分',
      });
    }
    return this.core({ out: quot, bonusFlatMult: 4, tags: ['snipe'] });
  }

  /**
   * 奇偶积分 ∫₋₁¹ — always delegated to Zym's pole-aware definite integral.
   * Never short-circuits on odd parity: ∫₋₁¹ dx/x diverges although 1/x is odd
   * (only the Cauchy principal value is 0).
   */
  private integral(e: ZymExpr, b: CtxBundle, keep: Keep): Core {
    const cancelled = keep.add(e.cancel());
    const [, den] = this.splitRational(cancelled, keep);
    if (measureText(den.toInfix(false, false)).hasX) {
      let pole = false;
      try {
        const roots = den.solve(b.x);
        for (const r of roots) {
          const rk = keep.add(r);
          if (this.realInRange(rk, -1, 1)) {
            pole = true;
            break;
          }
        }
      } catch {
        /* root isolation unavailable: fall through to Zym's integral */
      }
      if (pole) {
        return this.core({
          singularity: 'pole',
          note: '积分区间 [-1, 1] 内含极点，黎曼积分发散',
          tags: ['pole'],
        });
      }
    }

    const res = keep.add(e.integrate(b.x, -1, 1));
    const resText = res.toInfix(false, false);
    const resKind = this.valueKind(res);
    const zero = this.isZeroSymbolic(res) || this.zeroOf(res);
    if (zero) {
      return this.core({ out: res, tags: ['integralZero'] });
    }
    if (resKind !== 'finite') {
      return this.core({
        singularity: resKind === 'nan' ? 'pole' : 'divergent',
        note: '定积分发散',
        tags: ['divergent'],
      });
    }
    if (measureText(resText).calls.has('integral')) {
      return this.core({
        singularity: 'non_elementary',
        blocked: 'transcendental_zero',
        note: '惰性：无初等闭式解（Zym 保留 Integral 节点）',
        scalarText: resText,
        tags: ['lazy'],
      });
    }
    return this.core({
      blocked: 'nonzero_scalar',
      note: '定积分非零：不写回常数（防止求值秒杀）',
      scalarText: resText,
    });
  }

  /**
   * lim∞ — a zero limit is a kill; a finite non-zero limit strips the
   * horizontal asymptote (E ← E − L) instead of collapsing to a constant.
   */
  private limit(e: ZymExpr, b: CtxBundle, keep: Keep): Core {
    const res = keep.add(e.limit(b.x, b.oo, '+-'));
    const resText = res.toInfix(false, false);
    const resKind = this.valueKind(res);
    if (this.isZeroSymbolic(res) || this.zeroOf(res)) {
      return this.core({ out: keep.add(b.ctx.parse('0', false, true)), tags: ['limitZero'] });
    }
    const lazy = measureText(resText).calls.has('limit');
    if (resKind !== 'finite' || lazy) {
      return this.core({
        singularity: 'divergent',
        note: lazy ? '极限发散或振荡（无极限）' : '极限为无穷',
        tags: ['divergent'],
      });
    }
    if (measureText(resText).hasX) {
      return this.core({
        blocked: 'nonzero_scalar',
        note: '极限仍是变量表达式，无法剥离',
        scalarText: resText,
      });
    }
    const stripped = keep.add(e.sub(res));
    let out = stripped;
    try {
      out = keep.add(stripped.simplify());
    } catch {
      out = stripped;
    }
    return this.core({ out, scalarText: resText, tags: ['asymptote'] });
  }
}
