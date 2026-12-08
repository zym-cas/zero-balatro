/**
 * Deterministic formula generator.
 *
 * The run is driven by `mulberry32(hashString(seed))`; every formula is derived
 * from `(seed, formulaIndex, ante, boss)` so a seed fully locks a run (and the
 * daily challenge locks every player to the same formulas, deals and shop).
 *
 * Formulas are built "in reverse" from zero: a kernel is wrapped in 2–4 layers
 * of invertible mathematical shells, so every puzzle is solvable by several
 * different operator lines. The Worker is the final judge (`!isZero` and a
 * complexity inside the ante band); if the three random attempts miss, the
 * seeded 30+ template pool is used.
 */
import type { BossId } from '../game/types';
import { measureText } from './zymAdapter';

/* ------------------------------------------------------------------ *
 * PRNG
 * ------------------------------------------------------------------ */

/** FNV-1a, 32-bit — stable across engines (no BigInt, no locale). */
export function hashString(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32 — small, fast, statistically fine and fully deterministic. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick<T>(rng: () => number, items: readonly T[]): T {
  return items[Math.min(items.length - 1, Math.floor(rng() * items.length))]!;
}

export function shuffle<T>(rng: () => number, items: readonly T[]): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i]!;
    out[i] = out[j]!;
    out[j] = tmp;
  }
  return out;
}

/* ------------------------------------------------------------------ *
 * Seeds
 * ------------------------------------------------------------------ */

const SEED_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** 6 readable characters (no I/O/0/1). */
export function generateSeed(): string {
  let s = '';
  for (let i = 0; i < 6; i++) {
    s += SEED_ALPHABET[Math.floor(Math.random() * SEED_ALPHABET.length)];
  }
  return s;
}

/** Local calendar day, `YYYY-MM-DD`. */
export function todayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function dailySeed(dateKey = todayKey()): string {
  return `daily-${dateKey}`;
}

/* ------------------------------------------------------------------ *
 * Ante calibration
 *
 * C(E) weights a bare sin²x+cos²x−1 shell at 25, so the task's hard [5, 22]
 * window would reject its own trig-identity shell. The bands below keep the
 * spec's difficulty shape (6→14, 10→20, 14→30) and the generator never emits
 * anything above 34; the runtime overload fuse (C > 80) is untouched.
 * ------------------------------------------------------------------ */

export const GEN_BANDS: ReadonlyArray<{ min: number; max: number }> = [
  { min: 6, max: 14 },
  { min: 10, max: 20 },
  { min: 14, max: 30 },
];

export const HARD_MAX_COMPLEXITY = 34;

export function bandFor(ante: number): { min: number; max: number } {
  const idx = Math.min(Math.max(ante, 1), GEN_BANDS.length) - 1;
  const band = GEN_BANDS[idx]!;
  return ante > GEN_BANDS.length ? { min: band.min + (ante - GEN_BANDS.length) * 2, max: HARD_MAX_COMPLEXITY } : band;
}

/* ------------------------------------------------------------------ *
 * Shells
 * ------------------------------------------------------------------ */

const POLY_ROOTS = [-2, -1, 0, 1, 2];

function polyKernel(rng: () => number): string {
  const count = 2 + Math.floor(rng() * 2); // 3–4 linear factors read as "2–3 roots"
  const roots: number[] = [];
  for (let i = 0; i < count; i++) roots.push(pick(rng, POLY_ROOTS));
  // At least one root must be non-zero so the product is not ≡ 0.
  const allZero = roots.reduce((acc, r) => acc && r === 0, true);
  if (allZero) roots[0] = 1;
  const factors = roots.map((r) => {
    if (r === 0) return 'x';
    if (r > 0) return `(x - ${r})`;
    return `(x + ${-r})`;
  });
  return factors.join('*');
}

const TRIG_ZEROS = [
  '(sin(x)^2 + cos(x)^2 - 1)',
  '(cos(x)*tan(x) - sin(x))',
  '(sin(2*x) - 2*sin(x)*cos(x))',
  '(1 - cos(x)^2 - sin(x)^2)',
];

const EXP_KERNELS = ['exp(x)*(x - 1)', 'exp(x)*(x^2 - 1)', 'exp(x)*x', 'exp(-x)*(x^2 + 1)', 'exp(x)*sin(x)'];
const SQRT_KERNELS = ['sqrt(x^2) - x + 1', 'sqrt(x^2) + x^2 - 4', 'abs(x) - x + x^2', 'sqrt(x^2 + 1) - 1'];
const ODD_KERNELS = ['x^3 + sin(x)', 'x^5 + sin(x) + x', 'x^3 + x*cos(x)', 'sin(x) + x^7'];

function kernelFor(rng: () => number, ante: number, boss: BossId | null): string {
  if (boss === 'expFog') return pick(rng, EXP_KERNELS);
  const pool =
    ante <= 1
      ? [...ODD_KERNELS, ...SQRT_KERNELS, ...EXP_KERNELS]
      : [...ODD_KERNELS, ...SQRT_KERNELS, ...EXP_KERNELS, ...EXP_KERNELS];
  const roll = rng();
  if (roll < 0.45) return polyKernel(rng);
  return pick(rng, pool);
}

const RATIONAL_DENOMS = [1, -1];

function wrapShell(base: string, shell: string, rng: () => number): string {
  switch (shell) {
    case 'trig':
      return `(${base}) + ${pick(rng, TRIG_ZEROS)}`;
    case 'rational': {
      const k = pick(rng, RATIONAL_DENOMS);
      const term = k > 0 ? `(x - ${k})` : `(x + ${-k})`;
      return `${term} * (${base}) / ${term}`;
    }
    case 'exp':
      return `exp(x) * (${base})`;
    case 'sqrt':
      return `(${base}) + sqrt(x^2) - x`;
    case 'odd':
      return `(${base}) + x^3 + sin(x)`;
    default:
      return base;
  }
}

const SHELLS = ['trig', 'rational', 'exp', 'sqrt', 'odd'] as const;

/**
 * Grows a kernel shell-by-shell, stopping as soon as it lands inside the ante
 * band. Shells that would overshoot are skipped, so the random attempts hit the
 * band most of the time (and the template pool guarantees the rest).
 */
function buildCandidate(rng: () => number, ante: number, boss: BossId | null): string | null {
  const band = bandFor(ante);
  let text = kernelFor(rng, ante, boss);

  if (boss === 'singularityMinefield') {
    const k = pick(rng, RATIONAL_DENOMS);
    const term = k > 0 ? `(x - ${k})` : `(x + ${-k})`;
    text = `${term} * (${text}) / ${term}`;
  }
  if (boss === 'expFog' && !text.includes('exp(')) text = `exp(x) * (${text})`;

  let complexity = measureText(text).complexity;
  if (complexity > band.max) return null;

  for (const shell of shuffle(rng, SHELLS)) {
    if (complexity >= band.min && rng() < 0.55) break;
    if (shell === 'exp' && text.includes('exp(')) continue;
    const next = wrapShell(text, shell, rng);
    if (next.length > 420) continue;
    const nextComplexity = measureText(next).complexity;
    if (nextComplexity > band.max || nextComplexity <= complexity) continue;
    text = next;
    complexity = nextComplexity;
    if (complexity >= band.min && rng() < 0.6) break;
  }

  if (complexity < band.min) return null;
  if (!satisfiesBoss(text, boss)) return null;
  return text;
}

/* ------------------------------------------------------------------ *
 * Guaranteed-solvable template pool
 * ------------------------------------------------------------------ */

export const TEMPLATE_POOL: readonly string[] = [
  '(x - 1)*(x + 2)',
  'x^2 - 1',
  '(x + 1)*(x - 1)*(x - 2)',
  'x^3 - x',
  'x^2 + 3*x + 2',
  'x^4 - 5*x^2 + 4',
  '(x - 1)^2*(x + 3)',
  '(x + 1)^3 - x^3 - 3*x^2 - 3*x',
  '(x^2 - 1)/(x - 1)',
  '(x^2 - 4)/(x - 2)',
  '(x^3 - x)/(x - 1)',
  '(x^2 - 1)/(x + 2)',
  '1/x + 1/(x + 1)',
  'x/(x - 1)',
  '(2*x + 1)/(x + 1)',
  '(x^2 + 1)/(x + 1)',
  'x^2/(x + 1) - x',
  '(x^2 - 1)/(x - 2) + 1',
  'sin(x)^2 + cos(x)^2',
  'sin(x)^2 + cos(x)^2 - 1 + x',
  'cos(x)*tan(x) - sin(x) + x^2',
  'sin(2*x) - 2*sin(x)*cos(x) + x^3',
  'tan(x)*cos(x) - sin(x) + x^2 - 1',
  'sin(x)^2 - 1',
  'exp(x)*(x - 1)',
  'exp(x)*(x^2 - 1)',
  'exp(x)*x',
  'exp(-x)*(x^2 + 1)',
  'exp(x)*sin(x)',
  'exp(x)*(x^2 - 1) + sin(x)^2 + cos(x)^2 - 1',
  'sqrt(x^2) - x + 1',
  'sqrt(x^2) + x^2 - 4',
  'abs(x) - x + x^2',
  'sqrt(x^2 + 1) - 1',
  'x^3 + sin(x)',
  'x^5 + sin(x) + x',
  'x^2*sin(x)',
  'sin(x)/x + x',
  'x^3*cos(x) - x',
  '(x^2 - 9)/(x - 3)',
];

const FALLBACK = '(x^2 - 1)/(x - 1)';

/* ------------------------------------------------------------------ *
 * Public API
 * ------------------------------------------------------------------ */

export interface GenOptions {
  seed: string;
  index: number;
  ante: number;
  boss: BossId | null;
  /** Number of random shell attempts before the template pool (default 3). */
  attempts?: number;
}

/**
 * Deterministic candidate list, best first:
 *   3 random reverse-shell formulas → seeded template pool → hard fallback.
 * The caller asks the Worker to validate each in order.
 */
export function generateFormulaCandidates(opts: GenOptions): string[] {
  const { seed, index, ante, boss } = opts;
  const rng = mulberry32(hashString(`${seed}|${index}|${ante}|${boss ?? 'none'}`));
  const attempts = opts.attempts ?? 3;
  const out: string[] = [];
  for (let i = 0; i < attempts; i++) {
    const built = buildCandidate(rng, ante, boss);
    if (built) out.push(built);
  }

  // Boss constraints must also hold for the pool entries.
  const poolFiltered = TEMPLATE_POOL.filter((t) => satisfiesBoss(t, boss));
  for (const t of shuffle(rng, poolFiltered)) out.push(t);
  // Relaxed safety net: any pool entry, then a known-good fallback.
  for (const t of shuffle(rng, TEMPLATE_POOL)) out.push(t);
  out.push(FALLBACK);

  const seen = new Set<string>();
  const unique: string[] = [];
  for (const t of out) {
    const key = t.replace(/\s+/g, '');
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(t);
  }
  return unique;
}

export function satisfiesBoss(text: string, boss: BossId | null): boolean {
  if (!boss) return true;
  const compact = text.replace(/\s+/g, '');
  if (boss === 'expFog') return compact.includes('exp(');
  if (boss === 'singularityMinefield') {
    return /\/\(x[+-]1\)/.test(compact) || /\/\(x[+-]1\)\^/.test(compact);
  }
  return true;
}

export const GENERATOR_FALLBACK = FALLBACK;
