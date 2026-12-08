#!/usr/bin/env node
/**
 * Builds the browser-only `zym-wasm` artefact into ./vendor/zym-wasm.
 *
 * Why a separate build:
 *   - $ZYM_WASM_DIR/pkg is a `--target nodejs` package used by the crate's own
 *     Node test-suite. We must never overwrite it, so this script always writes
 *     into ./vendor/zym-wasm (inside this repo, committable, so GitHub Actions
 *     can publish Pages without access to the private `zym` checkout).
 *   - `--target web` produces an ESM glue module + raw .wasm, which needs no
 *     COOP/COEP headers (no SharedArrayBuffer, no threaded build).
 *
 * Feature profile: `--no-default-features` (this drops the Gröbner module and
 * the heavy defaults) plus `calculus`, because `series/limit/integrate` are
 * `#[cfg(feature = "calculus")]` in zym-wasm and three of the twelve operator
 * cards need them. Override with ZYM_WASM_FEATURES (space separated, "" = none).
 *
 * Env:
 *   ZYM_WASM_DIR       crate dir, default ../zym/crates/zym-wasm
 *   ZYM_WASM_FEATURES  cargo features, default "calculus"
 *   ZYM_WASM_OUT       output dir, default ./vendor/zym-wasm
 *   WASM_BINDGEN_BIN   wasm-bindgen CLI (must match the crate's =0.2.130 pin)
 *   WASM_OPT           wasm-opt binary ("" disables the size pass)
 */
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PROJECT = path.resolve(HERE, '..');

const ZYM_WASM_DIR = path.resolve(
  PROJECT,
  process.env.ZYM_WASM_DIR || '../zym/crates/zym-wasm',
);
const OUT_DIR = path.resolve(PROJECT, process.env.ZYM_WASM_OUT || './vendor/zym-wasm');
const FEATURES = (process.env.ZYM_WASM_FEATURES ?? 'calculus').split(/\s+/).filter(Boolean);
const TARGET_DIR = process.env.CARGO_TARGET_DIR || path.join(PROJECT, '.wasm-target');

const log = (...args) => console.log('[build-wasm]', ...args);
const die = (msg) => {
  console.error('[build-wasm] error:', msg);
  process.exit(1);
};

if (!fs.existsSync(path.join(ZYM_WASM_DIR, 'Cargo.toml'))) {
  die(
    `no Cargo.toml in ${ZYM_WASM_DIR}. Set ZYM_WASM_DIR to the zym-wasm crate ` +
      '(e.g. ZYM_WASM_DIR=/path/to/zym/crates/zym-wasm npm run build:wasm).',
  );
}

/* ------------------------------------------------------------------ */
/* Locate the wasm-bindgen CLI. Its version must equal the crate pin.   */
/* ------------------------------------------------------------------ */

const cargoToml = fs.readFileSync(path.join(ZYM_WASM_DIR, 'Cargo.toml'), 'utf8');
const pinMatch = cargoToml.match(/wasm-bindgen\s*=\s*"=?([0-9]+\.[0-9]+\.[0-9]+)"/);
const PINNED = pinMatch ? pinMatch[1] : null;

function versionOf(bin) {
  const r = spawnSync(bin, ['--version'], { encoding: 'utf8' });
  if (r.status !== 0) return null;
  const m = (r.stdout || '').match(/([0-9]+\.[0-9]+\.[0-9]+)/);
  return m ? m[1] : null;
}

function findWasmBindgen() {
  const candidates = [];
  if (process.env.WASM_BINDGEN_BIN) candidates.push(process.env.WASM_BINDGEN_BIN);
  candidates.push('wasm-bindgen');
  // wasm-pack keeps its CLI downloads here; reuse one when the version matches.
  const cacheRoot = path.join(os.homedir(), '.cache', '.wasm-pack');
  if (fs.existsSync(cacheRoot)) {
    for (const entry of fs.readdirSync(cacheRoot)) {
      if (!entry.startsWith('wasm-bindgen-')) continue;
      const bin = path.join(cacheRoot, entry, 'wasm-bindgen');
      if (fs.existsSync(bin)) candidates.push(bin);
    }
  }
  for (const bin of candidates) {
    const v = versionOf(bin);
    if (!v) continue;
    if (PINNED && v !== PINNED) {
      log(`skip ${bin} (wasm-bindgen ${v} != crate pin ${PINNED})`);
      continue;
    }
    return { bin, version: v };
  }
  return null;
}

const wb = findWasmBindgen();
if (!wb) {
  die(
    `no wasm-bindgen CLI matching ${PINNED ?? 'the crate pin'} on PATH. ` +
      'Install it with `cargo install wasm-bindgen-cli --version ' +
      `${PINNED ?? '<pin>'}\` or set WASM_BINDGEN_BIN.`,
  );
}
log(`wasm-bindgen ${wb.version} -> ${wb.bin}`);

/* ------------------------------------------------------------------ */
/* cargo build                                                         */
/* ------------------------------------------------------------------ */

const profileArgs = ['--profile', 'wasm-release'];
// `wasm-release` is defined in the zym workspace; fall back to --release when
// the crate is consumed stand-alone.
const workspaceToml = path.resolve(ZYM_WASM_DIR, '../..', 'Cargo.toml');
const hasWasmProfile =
  fs.existsSync(workspaceToml) &&
  /\[profile\.wasm-release\]/.test(fs.readFileSync(workspaceToml, 'utf8'));
if (!hasWasmProfile) profileArgs.splice(0, 2, '--release');

const cargoArgs = [
  'build',
  '--manifest-path',
  workspaceToml,
  ...profileArgs,
  '--target',
  'wasm32-unknown-unknown',
  '--no-default-features',
  ...(FEATURES.length ? ['--features', FEATURES.join(',')] : []),
  '-p',
  'zym-wasm',
];

log(`cargo ${cargoArgs.join(' ')}`);
log(`CARGO_TARGET_DIR=${TARGET_DIR}`);

/**
 * Selects a rustup toolchain that satisfies the workspace `rust-version`.
 * `cargo` on PATH may be an older stable; the crate declares an MSRV, so a
 * plain `cargo build` can hard-fail before compiling anything.
 */
function cmpVersion(a, b) {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
  }
  return 0;
}

function cargoCommand() {
  if (process.env.ZYM_RUST_TOOLCHAIN) {
    return { bin: 'rustup', prefix: ['run', process.env.ZYM_RUST_TOOLCHAIN, 'cargo'] };
  }
  const rootToml = fs.existsSync(workspaceToml) ? fs.readFileSync(workspaceToml, 'utf8') : '';
  const msrvMatch = rootToml.match(/^rust-version\s*=\s*"([0-9.]+)"/m);
  const msrv = msrvMatch ? msrvMatch[1] : null;
  if (msrv) {
    const list = spawnSync('rustup', ['toolchain', 'list'], { encoding: 'utf8' });
    if (list.status === 0) {
      const installed = (list.stdout || '')
        .split('\n')
        .map((line) => line.trim().replace(/\s*\(.*\)$/, '').replace(/\s*\(default\)$/, ''))
        .map((full) => ({ full, v: (full.match(/^([0-9]+\.[0-9]+\.[0-9]+)/) || [])[1] }))
        .filter((t) => t.v);
      const viable = installed
        .filter((t) => cmpVersion(t.v, msrv) >= 0)
        .sort((a, b) => cmpVersion(b.v, a.v));
      if (viable.length) {
        log(`workspace MSRV ${msrv}; using toolchain ${viable[0].full}`);
        return { bin: 'rustup', prefix: ['run', viable[0].full, 'cargo'] };
      }
    }
  }
  return { bin: 'cargo', prefix: [] };
}

const cargo = cargoCommand();
const build = spawnSync(cargo.bin, [...cargo.prefix, ...cargoArgs], {
  stdio: 'inherit',
  env: { ...process.env, CARGO_TARGET_DIR: TARGET_DIR },
});
if (build.status !== 0) die(`cargo build failed with exit code ${build.status}`);

const profileDir = hasWasmProfile ? 'wasm-release' : 'release';
const wasmInput = path.join(TARGET_DIR, 'wasm32-unknown-unknown', profileDir, 'zym_wasm.wasm');
if (!fs.existsSync(wasmInput)) die(`cargo produced no wasm at ${wasmInput}`);
const rawSize = fs.statSync(wasmInput).size;
log(`cargo output ${wasmInput} (${(rawSize / 1024 / 1024).toFixed(2)} MiB)`);

/* ------------------------------------------------------------------ */
/* wasm-bindgen --target web                                           */
/* ------------------------------------------------------------------ */

fs.mkdirSync(OUT_DIR, { recursive: true });
for (const f of ['zym_wasm.js', 'zym_wasm_bg.wasm', 'zym_wasm.d.ts', 'zym_wasm_bg.wasm.d.ts']) {
  fs.rmSync(path.join(OUT_DIR, f), { force: true });
}
fs.rmSync(path.join(OUT_DIR, 'snippets'), { recursive: true, force: true });

const bindgen = spawnSync(
  wb.bin,
  ['--target', 'web', '--out-dir', OUT_DIR, wasmInput],
  { stdio: 'inherit' },
);
if (bindgen.status !== 0) die(`wasm-bindgen failed with exit code ${bindgen.status}`);

for (const f of ['zym_wasm.js', 'zym_wasm_bg.wasm', 'zym_wasm.d.ts']) {
  if (!fs.existsSync(path.join(OUT_DIR, f))) die(`wasm-bindgen did not emit ${f}`);
}

/*
 * Stable wrapper identity.
 *
 * zym-wasm's Rust side detects a ZymExpr argument by reading the wrapper's
 * `constructor.name` (expr.rs `live_ptr`, and the bulk `zym_expr_ptrs` helper
 * in the generated snippets). A bundler minifier renames local classes, which
 * silently turns every array-taking call (`subs`, `parallel`, `compile`) into
 * "must be a symbol expression". Pinning the `name` property keeps the public
 * identity intact no matter how the glue is minified downstream.
 */
{
  const gluePath = path.join(OUT_DIR, 'zym_wasm.js');
  const glue = fs.readFileSync(gluePath, 'utf8');
  const marker = '/* zym-wasm: stable wrapper identity */';
  if (!glue.includes(marker)) {
    const epilogue =
      `\n${marker}\n` +
      `// Rust \`live_ptr\` / \`zym_expr_ptrs\` compare constructor.name to "ZymExpr";\n` +
      `// keep that name even when this module is minified by the bundler.\n` +
      `if (typeof ZymExpr === 'function') {\n` +
      `  try { Object.defineProperty(ZymExpr, 'name', { value: 'ZymExpr', configurable: true }); } catch {}\n` +
      `}\n`;
    fs.appendFileSync(gluePath, epilogue);
  }
}

/* ------------------------------------------------------------------ */
/* Optional wasm-opt size/速度 pass                                    */
/* ------------------------------------------------------------------ */

const wasmOpt = process.env.WASM_OPT ?? 'wasm-opt';
const optProbe = spawnSync(wasmOpt, ['--version'], { encoding: 'utf8' });
if (optProbe.status === 0) {
  const raw = path.join(OUT_DIR, 'zym_wasm_bg.raw.wasm');
  fs.copyFileSync(path.join(OUT_DIR, 'zym_wasm_bg.wasm'), raw);
  const out = path.join(OUT_DIR, 'zym_wasm_bg.wasm.opt');
  const opt = spawnSync(
    wasmOpt,
    [
      '-O3',
      '--strip-debug',
      '--enable-simd',
      '--enable-bulk-memory',
      '--enable-mutable-globals',
      '--enable-nontrapping-float-to-int',
      '--enable-reference-types',
      '--enable-sign-ext',
      '--enable-multivalue',
      '--enable-extended-const',
      path.join(OUT_DIR, 'zym_wasm_bg.wasm'),
      '-o',
      out,
    ],
    { stdio: 'inherit' },
  );
  if (opt.status === 0) {
    fs.renameSync(out, path.join(OUT_DIR, 'zym_wasm_bg.wasm'));
    log(`wasm-opt: ${(rawSize / 1024 / 1024).toFixed(2)} -> ` +
        `${(fs.statSync(path.join(OUT_DIR, 'zym_wasm_bg.wasm')).size / 1024 / 1024).toFixed(2)} MiB`);
  } else {
    fs.rmSync(out, { force: true });
    log('wasm-opt failed; keeping the unoptimised binary');
  }
} else {
  log('wasm-opt not found; keeping the unoptimised binary');
}

/* ------------------------------------------------------------------ */
/* Package metadata + a manifest of what was built                     */
/* ------------------------------------------------------------------ */

const pkg = {
  name: 'zym-wasm',
  version: '0.0.0-vendored',
  private: true,
  type: 'module',
  description: 'Vendored browser (--target web) build of the zym-wasm crate',
  main: 'zym_wasm.js',
  module: 'zym_wasm.js',
  types: 'zym_wasm.d.ts',
  sideEffects: false,
};
fs.writeFileSync(path.join(OUT_DIR, 'package.json'), JSON.stringify(pkg, null, 2) + '\n');

const wasmSize = fs.statSync(path.join(OUT_DIR, 'zym_wasm_bg.wasm')).size;
fs.writeFileSync(
  path.join(OUT_DIR, 'BUILD-INFO.json'),
  JSON.stringify(
    {
      source: path.relative(PROJECT, ZYM_WASM_DIR) || ZYM_WASM_DIR,
      target: 'wasm32-unknown-unknown',
      cargoProfile: profileDir,
      cargoFeatures: FEATURES,
      wasmBindgen: wb.version,
      bytes: wasmSize,
      builtAt: new Date().toISOString(),
    },
    null,
    2,
  ) + '\n',
);

log(`ok: ${OUT_DIR} (${(wasmSize / 1024 / 1024).toFixed(2)} MiB wasm)`);
