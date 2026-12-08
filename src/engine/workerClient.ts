/**
 * Worker client: latest-preview-wins, an 800 ms circuit breaker and silent
 * recovery.
 *
 * A timeout terminates the worker and boots a fresh one from the cached wasm
 * bytes, then restores the current formula — the UI keeps running and simply
 * reports `status: 'timeout'` for the cancelled computation.
 */
import wasmAssetUrl from '../../vendor/zym-wasm/zym_wasm_bg.wasm?url';
import { BOOT_TIMEOUT_MS, TIMEOUT_MS } from './protocol';
import type {
  CardRequest,
  FormulaInfo,
  OpOutcome,
  ValidateResult,
  WorkerRequest,
  WorkerResponse,
  WorkerStats,
} from './protocol';

/** Distributes `Omit` over the request union so each variant keeps its fields. */
type RequestBody = WorkerRequest extends infer R
  ? R extends WorkerRequest
    ? Omit<R, 'id'>
    : never
  : never;

/** The subset of the Worker API the client depends on (injectable for tests). */
export interface WorkerLike {
  onmessage: ((ev: MessageEvent) => void) | null;
  onerror: ((ev: unknown) => void) | null;
  onmessageerror: ((ev: unknown) => void) | null;
  postMessage(message: unknown, transfer?: Transferable[]): void;
  terminate(): void;
}

export interface WorkerClientDeps {
  createWorker?: () => WorkerLike;
  loadWasmBytes?: () => Promise<ArrayBuffer>;
  /** Override the circuit-breaker budget (tests); production uses 800 ms. */
  timeoutMs?: number;
}

export class TimeoutError extends Error {
  readonly status = 'timeout' as const;
  constructor(message = 'computation timed out') {
    super(message);
    this.name = 'TimeoutError';
  }
}

export class WorkerCrashError extends Error {
  readonly status = 'crash' as const;
  constructor(message: string) {
    super(message);
    this.name = 'WorkerCrashError';
  }
}

interface Pending {
  kind: WorkerRequest['kind'];
  /** Hands the worker reply to the request's unwrapper. */
  settle: (res: WorkerResponse) => void;
  /** Latest-preview-wins: resolve with a neutral "dropped" value. */
  supersede: () => void;
  reject: (err: Error) => void;
  timer: ReturnType<typeof setTimeout>;
  /** Preview generations older than the newest one are dropped. */
  previewSeq?: number;
}

export class WorkerClient {
  private worker: WorkerLike | null = null;
  private pending = new Map<number, Pending>();
  private seq = 0;
  private previewSeq = 0;
  private latestPreview = 0;
  private restarting: Promise<void> | null = null;
  private wasmBytes: ArrayBuffer | null = null;
  private bootPromise: Promise<void> | null = null;
  private formula = '';
  private disposed = false;

  constructor(private readonly deps: WorkerClientDeps = {}) {}

  private get timeout(): number {
    return this.deps.timeoutMs ?? TIMEOUT_MS;
  }

  get currentFormula(): string {
    return this.formula;
  }

  /** Downloads (once) and instantiates the wasm worker. */
  async init(): Promise<void> {
    if (this.bootPromise) return this.bootPromise;
    this.bootPromise = this.doBoot();
    try {
      await this.bootPromise;
    } catch (err) {
      this.bootPromise = null;
      throw err;
    }
    return;
  }

  private async loadWasm(): Promise<ArrayBuffer> {
    if (this.wasmBytes) return this.wasmBytes;
    if (this.deps.loadWasmBytes) {
      this.wasmBytes = await this.deps.loadWasmBytes();
      return this.wasmBytes;
    }
    const res = await fetch(wasmAssetUrl);
    if (!res.ok) throw new WorkerCrashError(`cannot fetch zym wasm (${res.status})`);
    this.wasmBytes = await res.arrayBuffer();
    return this.wasmBytes;
  }

  private async doBoot(): Promise<void> {
    const bytes = await this.loadWasm();
    this.spawn();
    // A fresh copy is transferred so the cached buffer stays usable for the
    // next restart.
    const copy = bytes.slice(0);
    await this.send<void>(
      { kind: 'boot', wasm: copy },
      BOOT_TIMEOUT_MS,
      (res) => {
        if (res.kind === 'ready') return undefined;
        throw new WorkerCrashError('worker boot failed');
      },
      [copy],
      /* isBoot */ true,
    );
  }

  private spawn(): void {
    this.terminate();
    const created: WorkerLike = this.deps.createWorker
      ? this.deps.createWorker()
      : (new Worker(new URL('./zym.worker.ts', import.meta.url), {
          type: 'module',
          name: 'zym-worker',
        }) as unknown as WorkerLike);
    created.onmessage = (ev: MessageEvent<WorkerResponse>) => this.onMessage(ev.data);
    created.onerror = (ev) => {
      const message = String((ev as ErrorEvent)?.message || 'worker crashed');
      this.failAll(new WorkerCrashError(message));
      void this.restart();
    };
    created.onmessageerror = () => {
      this.failAll(new WorkerCrashError('worker message could not be deserialized'));
      void this.restart();
    };
    this.worker = created;
  }

  private terminate(): void {
    if (!this.worker) return;
    try {
      this.worker.terminate();
    } catch {
      /* ignore */
    }
    this.worker = null;
  }

  private onMessage(msg: WorkerResponse): void {
    const entry = this.pending.get(msg.id);
    if (!entry) return;
    this.pending.delete(msg.id);
    clearTimeout(entry.timer);
    // Latest-preview-wins: an obsolete preview resolves as "dropped".
    if (entry.kind === 'preview' && entry.previewSeq !== undefined && entry.previewSeq < this.latestPreview) {
      entry.supersede();
      return;
    }
    entry.settle(msg);
  }

  private failAll(err: Error): void {
    for (const [, entry] of this.pending) {
      clearTimeout(entry.timer);
      entry.reject(err);
    }
    this.pending.clear();
  }

  private send<T>(
    msg: RequestBody & { id?: number },
    timeoutMs: number,
    unwrap: (res: WorkerResponse) => T,
    transfer: Transferable[] = [],
    isBoot = false,
  ): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      if (this.disposed) {
        reject(new WorkerCrashError('worker client disposed'));
        return;
      }
      if (!this.worker) {
        reject(new WorkerCrashError('worker is not running'));
        return;
      }
      const id = ++this.seq;
      const full = { ...msg, id } as WorkerRequest;
      const previewSeq = full.kind === 'preview' ? ++this.previewSeq : undefined;
      if (previewSeq !== undefined) {
        // Latest wins: retire every older preview immediately so a slow reply
        // can neither flash stale numbers nor trip the breaker.
        this.latestPreview = previewSeq;
        for (const [oldId, old] of this.pending) {
          if (old.kind !== 'preview' || old.previewSeq === undefined) continue;
          clearTimeout(old.timer);
          this.pending.delete(oldId);
          old.supersede();
        }
      }
      const timer = setTimeout(() => {
        if (!this.pending.has(id)) return;
        this.pending.delete(id);
        reject(new TimeoutError());
        if (!isBoot) {
          // Circuit breaker: kill and rebuild; the next request finds a warm
          // worker with the same formula already restored.
          void this.restart();
        }
      }, timeoutMs);
      this.pending.set(id, {
        kind: full.kind,
        settle: (res) => {
          if (res.kind === 'error') {
            reject(new WorkerCrashError(res.message));
            return;
          }
          try {
            resolve(unwrap(res));
          } catch (err) {
            reject(err as Error);
          }
        },
        supersede: () => resolve(null as unknown as T),
        reject,
        timer,
        previewSeq,
      });
      try {
        this.worker.postMessage(full, transfer);
      } catch (err) {
        clearTimeout(timer);
        this.pending.delete(id);
        reject(err as Error);
      }
    });
  }

  private async restart(): Promise<void> {
    if (this.disposed) return;
    if (this.restarting) return this.restarting;
    this.restarting = (async () => {
      this.terminate();
      this.bootPromise = null;
      try {
        await this.init();
        if (this.formula) await this.restoreFormula();
      } catch {
        /* the next explicit init() retries */
      } finally {
        this.restarting = null;
      }
    })();
    return this.restarting;
  }

  private async restoreFormula(): Promise<void> {
    try {
      await this.send<FormulaInfo>(
        { kind: 'setFormula', text: this.formula },
        Math.max(3000, this.timeout),
        (res) => (res.kind === 'formula' ? res.result : ({} as FormulaInfo)),
      );
    } catch {
      /* recovery is best effort */
    }
  }

  /* ------------------------------ public API ------------------------------ */

  async setFormula(text: string): Promise<FormulaInfo> {
    const info = await this.send<FormulaInfo>(
      { kind: 'setFormula', text },
      this.timeout,
      (res) => {
        if (res.kind !== 'formula') throw new WorkerCrashError('unexpected worker reply');
        return res.result;
      },
    );
    this.formula = info.text;
    return info;
  }

  /** Returns null when a newer preview superseded this one. */
  async preview(req: CardRequest): Promise<OpOutcome | null> {
    try {
      return await this.send<OpOutcome | null>(
        { kind: 'preview', req },
        this.timeout,
        (res) => {
          if (res.kind === 'error' && res.message === 'superseded') return null;
          if (res.kind !== 'op') throw new WorkerCrashError('unexpected worker reply');
          return res.result;
        },
      );
    } catch (err) {
      if (err instanceof TimeoutError) return null;
      throw err;
    }
  }

  async play(req: CardRequest): Promise<OpOutcome> {
    const outcome = await this.send<OpOutcome>(
      { kind: 'play', req },
      this.timeout,
      (res) => {
        if (res.kind !== 'op') throw new WorkerCrashError('unexpected worker reply');
        return res.result;
      },
    );
    this.formula = outcome.text;
    return outcome;
  }

  async validate(text: string, minComplexity: number, maxComplexity: number): Promise<ValidateResult> {
    return this.send<ValidateResult>(
      { kind: 'validate', text, minComplexity, maxComplexity },
      this.timeout,
      (res) => {
        if (res.kind !== 'validate') throw new WorkerCrashError('unexpected worker reply');
        return res.result;
      },
    );
  }

  async ping(): Promise<WorkerStats> {
    return this.send<WorkerStats>({ kind: 'ping' }, this.timeout, (res) => {
      if (res.kind !== 'pong') throw new WorkerCrashError('unexpected worker reply');
      return res.stats;
    });
  }

  async reset(): Promise<void> {
    await this.send<undefined>({ kind: 'reset' }, this.timeout, () => undefined);
  }

  dispose(): void {
    this.disposed = true;
    this.failAll(new WorkerCrashError('worker client disposed'));
    this.terminate();
  }
}

/** Single shared instance for the app. */
export const zymClient = new WorkerClient();
