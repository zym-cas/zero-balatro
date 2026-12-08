/// <reference lib="webworker" />
/**
 * The only place a `ZymContext` lives.
 *
 * Main thread -> worker: plain JSON, plus one `ArrayBuffer` at boot.
 * Worker -> main thread: plain JSON. `ZymExpr` handles never cross the
 * boundary, so a stale context can never be dereferenced from the UI.
 */
import { initZym, SymbolicSession } from './zymAdapter';
import type { WorkerRequest, WorkerResponse } from './protocol';

declare const self: DedicatedWorkerGlobalScope;

let session: SymbolicSession | null = null;
let bootError: string | null = null;

function post(msg: WorkerResponse): void {
  self.postMessage(msg);
}

function fail(id: number, err: unknown, category: 'parse' | 'engine' = 'engine'): void {
  post({
    id,
    kind: 'error',
    message: String((err as Error)?.message ?? err),
    category,
  });
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const req = event.data;
  if (!req || typeof req.id !== 'number') return;

  try {
    switch (req.kind) {
      case 'boot': {
        if (session) {
          post({ id: req.id, kind: 'ready' });
          return;
        }
        try {
          const mod = await initZym(req.wasm);
          session = new SymbolicSession(mod);
          bootError = null;
          post({ id: req.id, kind: 'ready' });
        } catch (err) {
          bootError = String((err as Error)?.message ?? err);
          fail(req.id, err);
        }
        return;
      }
      case 'ping': {
        if (!session) {
          fail(req.id, bootError ?? 'worker is not booted');
          return;
        }
        post({ id: req.id, kind: 'pong', stats: session.stats() });
        return;
      }
      case 'reset': {
        session?.reset();
        post({ id: req.id, kind: 'ready' });
        return;
      }
      case 'setFormula': {
        if (!session) {
          fail(req.id, bootError ?? 'worker is not booted');
          return;
        }
        const info = session.setFormula(req.text);
        if (!info.ok) {
          fail(req.id, info.reason ?? 'parse error', 'parse');
          return;
        }
        post({
          id: req.id,
          kind: 'formula',
          result: {
            text: info.text,
            latex: info.latex,
            complexity: info.complexity,
            isZero: info.isZero,
            isConstant: info.isConstant,
            parity: 'none',
            singularity: 'none',
          },
        });
        return;
      }
      case 'preview':
      case 'play': {
        if (!session) {
          fail(req.id, bootError ?? 'worker is not booted');
          return;
        }
        const result = session.apply(req.req.card, req.req.params, {
          positive: req.req.positive,
          wantParity: req.req.wantParity,
          lhopital: req.req.lhopital ?? false,
          commit: req.kind === 'play',
        });
        post({ id: req.id, kind: 'op', result });
        return;
      }
      case 'validate': {
        if (!session) {
          fail(req.id, bootError ?? 'worker is not booted');
          return;
        }
        post({
          id: req.id,
          kind: 'validate',
          result: session.validate(req.text, req.minComplexity, req.maxComplexity),
        });
        return;
      }
      default: {
        const unknown = req as unknown as { id: number; kind?: string };
        fail(unknown.id, `unknown request ${unknown.kind}`);
      }
    }
  } catch (err) {
    fail(req.id, err);
  }
};
