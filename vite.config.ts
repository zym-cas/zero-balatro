import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const root = path.dirname(fileURLToPath(new URL(import.meta.url)));

/**
 * The `zym-wasm` alias always points at a *built browser package* (the output of
 * `npm run build:wasm`), never at the crate sources.
 *
 *   1. ZYM_WASM_PKG — explicit path to a `--target web` package dir.
 *   2. ZYM_WASM_OUT — the build:wasm output dir.
 *   3. ZYM_WASM_DIR — the crate dir from the task spec; used when it already
 *      holds a built package (`zym_wasm.js`), otherwise ignored with a warning.
 *   4. ./vendor/zym-wasm — the committed, GitHub-Pages-ready artefact.
 */
function resolveZymPackage(): string {
  const candidates: Array<[string, string | undefined]> = [
    ['ZYM_WASM_PKG', process.env.ZYM_WASM_PKG],
    ['ZYM_WASM_OUT', process.env.ZYM_WASM_OUT],
    ['ZYM_WASM_DIR', process.env.ZYM_WASM_DIR],
  ];
  for (const [name, value] of candidates) {
    if (!value) continue;
    const dir = path.resolve(root, value);
    if (existsSync(path.join(dir, 'zym_wasm.js'))) return dir;
    if (name !== 'ZYM_WASM_DIR') {
      console.warn(`[vite] ${name}=${value} has no zym_wasm.js; ignoring`);
    }
  }
  return path.resolve(root, 'vendor/zym-wasm');
}

export default defineConfig({
  // GitHub Pages serves the app from /<repo>/, and relative asset URLs keep the
  // same build working on a user page, a project page and plain file hosts.
  base: './',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      'zym-wasm': resolveZymPackage(),
    },
  },
  worker: {
    format: 'es',
  },
  optimizeDeps: {
    // The glue module resolves its `.wasm` next to itself; letting esbuild
    // pre-bundle it rewrites that path and breaks the fetch.
    exclude: ['zym-wasm'],
  },
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1400,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'src/**/__tests__/**/*.test.ts'],
    testTimeout: 60_000,
    hookTimeout: 60_000,
    pool: 'forks',
  },
});
