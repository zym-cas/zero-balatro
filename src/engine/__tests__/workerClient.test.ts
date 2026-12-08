/**
 * WorkerClient circuit breaker + latest-preview-wins, exercised with an
 * injected fake worker so the 800 ms path is actually executed.
 */
import { describe, expect, it } from 'vitest';
import { TimeoutError, WorkerClient, type WorkerLike } from '../workerClient';
import { TIMEOUT_MS } from '../protocol';
import type { WorkerRequest, WorkerResponse } from '../protocol';

interface FakeOptions {
  /** Do not answer preview requests (simulates a hung symbolic computation). */
  hangPreview?: boolean;
  replyDelayMs?: number;
}

class FakeWorker implements WorkerLike {
  static instances: FakeWorker[] = [];
  sent: WorkerRequest[] = [];
  terminated = false;
  onmessage: ((ev: MessageEvent) => void) | null = null;
  onerror: ((ev: unknown) => void) | null = null;
  onmessageerror: ((ev: unknown) => void) | null = null;

  constructor(private readonly options: FakeOptions = {}) {
    FakeWorker.instances.push(this);
  }

  postMessage(message: unknown): void {
    const req = message as WorkerRequest;
    this.sent.push(req);
    setTimeout(() => this.reply(req), this.options.replyDelayMs ?? 1);
  }

  private reply(req: WorkerRequest): void {
    if (this.terminated) return;
    const base = { id: req.id };
    let res: WorkerResponse;
    switch (req.kind) {
      case 'boot':
        res = { ...base, kind: 'ready' };
        break;
      case 'setFormula':
        res = {
          ...base,
          kind: 'formula',
          result: {
            text: req.text,
            latex: req.text,
            complexity: 5,
            isZero: false,
            isConstant: false,
            parity: 'none',
            singularity: 'none',
          },
        };
        break;
      case 'preview':
      case 'play':
        if (this.options.hangPreview) return; // never answers
        res = {
          ...base,
          kind: 'op',
          result: {
            ok: true,
            text: `${req.req.card}:${req.req.params.point ?? ''}`,
            latex: '',
            oldText: '',
            oldLatex: '',
            oldComplexity: 5,
            complexity: 4,
            deltaC: 1,
            isZero: false,
            isConstant: false,
            hasTrig: false,
            trigCount: 0,
            trigRemoved: 0,
            hasVarDenom: false,
            denomCleared: false,
            parity: 'none',
            singularity: 'none',
            overload: false,
            changed: true,
            bonusMult: 1,
            bonusFlatMult: 0,
            tags: [],
            ms: 1,
          },
        };
        break;
      case 'validate':
        res = {
          ...base,
          kind: 'validate',
          result: { ok: true, text: req.text, latex: req.text, complexity: 10, isZero: false },
        };
        break;
      case 'reset':
        res = { ...base, kind: 'ready' };
        break;
      default:
        res = { ...base, kind: 'pong', stats: { baseNodes: 0, scratchNodes: 0, rebuilds: 0, ops: 0 } };
    }
    this.onmessage?.({ data: res } as MessageEvent);
  }

  terminate(): void {
    this.terminated = true;
  }
}

const cardReq = {
  card: 'cancel' as const,
  params: {},
  level: 1,
  positive: false,
  wantParity: false,
};

function makeClient(options: FakeOptions, timeoutMs = 120): WorkerClient {
  return new WorkerClient({
    createWorker: () => new FakeWorker(options),
    loadWasmBytes: async () => new ArrayBuffer(16),
    timeoutMs,
  });
}

const waitFor = async (predicate: () => boolean, timeoutMs = 3000): Promise<void> => {
  const started = Date.now();
  while (!predicate()) {
    if (Date.now() - started > timeoutMs) throw new Error('condition not reached');
    await new Promise((r) => setTimeout(r, 10));
  }
};

describe('WorkerClient', () => {
  it('ships an 800 ms production budget', () => {
    expect(TIMEOUT_MS).toBe(800);
  });

  it('boots, sets a formula and plays a card', async () => {
    FakeWorker.instances = [];
    const client = makeClient({});
    await client.init();
    await client.setFormula('x^2 - 1');
    const op = await client.play(cardReq);
    expect(op.text).toBe('cancel:');
    // A played card replaces the live formula with the returned text.
    expect(client.currentFormula).toBe('cancel:');
    expect(FakeWorker.instances).toHaveLength(1);
  });

  it('cuts a hung computation at the timeout, rebuilds and restores the formula', async () => {
    FakeWorker.instances = [];
    const client = makeClient({ hangPreview: true }, 120);
    await client.init();
    await client.setFormula('(x^2 - 1)/(x - 1)');

    const started = Date.now();
    const result = await client.preview(cardReq);
    const elapsed = Date.now() - started;

    // preview() turns the TimeoutError into "no result" for the UI…
    expect(result).toBeNull();
    expect(elapsed).toBeGreaterThanOrEqual(100);

    // …but the breaker killed the worker and booted a fresh one.
    await waitFor(() => FakeWorker.instances.length === 2);
    const [first, second] = FakeWorker.instances;
    expect(first!.terminated).toBe(true);

    // The new worker is booted and gets the live formula back.
    await waitFor(() => second!.sent.some((m) => m.kind === 'setFormula'));
    const restore = second!.sent.find((m) => m.kind === 'setFormula') as Extract<
      WorkerRequest,
      { kind: 'setFormula' }
    >;
    expect(restore.text).toBe('(x^2 - 1)/(x - 1)');

    // And the client is usable again.
    await waitFor(() => second!.sent.length >= 2);
    expect(client.currentFormula).toBe('(x^2 - 1)/(x - 1)');
    client.dispose();
  }, 10_000);

  it('keeps only the newest preview', async () => {
    FakeWorker.instances = [];
    const client = makeClient({ replyDelayMs: 40 });
    await client.init();
    const first = client.preview({ ...cardReq, card: 'diff' });
    const second = client.preview({ ...cardReq, card: 'fi' as never });
    // The stale preview resolves as "dropped" immediately…
    expect(await first).toBeNull();
    // …and the newest one still returns its own result.
    const latest = await second;
    expect(latest).not.toBeNull();
    expect(latest!.text).toBe('fi:');
    client.dispose();
  });

  it('surfaces a worker crash instead of hanging', async () => {
    FakeWorker.instances = [];
    const client = makeClient({ hangPreview: true }, 5000);
    await client.init();
    await client.setFormula('x');
    const pending = client.play(cardReq);
    FakeWorker.instances[0]!.onerror?.({ message: 'boom' });
    await expect(pending).rejects.toThrow(/boom/);
    client.dispose();
  });
});
