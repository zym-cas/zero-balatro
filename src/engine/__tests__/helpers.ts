import { readFileSync } from 'node:fs';
import path from 'node:path';
import { initZym, SymbolicSession, type ZymModule } from '../zymAdapter';

let cached: ZymModule | null = null;

/** Loads the *real* vendored zym-wasm (no mocks anywhere in this folder). */
export async function loadZymModule(): Promise<ZymModule> {
  if (cached) return cached;
  const wasmPath = path.resolve(process.cwd(), 'vendor/zym-wasm/zym_wasm_bg.wasm');
  cached = await initZym(readFileSync(wasmPath));
  return cached;
}

export async function makeSession(formula = 'x^2 - 1'): Promise<SymbolicSession> {
  const mod = await loadZymModule();
  const session = new SymbolicSession(mod);
  session.setFormula(formula);
  return session;
}

/** True when the adapter's Zym-normalised `isZeroSymbolic` accepts the text. */
export async function isZeroText(text: string): Promise<boolean> {
  const s = await makeSession(text);
  return s.currentAnalysis.isZero;
}

/** Exact `[numerator, denominator]` split of a printed expression. */
export async function splitOf(text: string): Promise<{ num: string; den: string }> {
  const mod = await loadZymModule();
  const ctx = new mod.ZymContext(4);
  ctx.symbols('x');
  const e = ctx.parse(text, false, true);
  const parts = e.asNumerDenomFlat();
  const out = { num: parts[0]!.toInfix(false, false), den: parts[1]!.toInfix(false, false) };
  for (const p of parts) p.free();
  e.free();
  for (const sym of ctx.symbols('x')) sym.free();
  ctx.free();
  return out;
}
