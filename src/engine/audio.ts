/**
 * Pure WebAudio arcade synth — no audio files, no network.
 *
 * The pentatonic scale drives the joker cascade: each triggered joker pops one
 * step higher. iOS Safari only allows `AudioContext` creation/resume inside a
 * user gesture, so `unlock()` is called from the first tap handler.
 */

const PENTATONIC = [
  261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5,
];

export type SoundId = 'tick' | 'chime' | 'boom' | 'buzz' | 'buy' | 'error';

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  enabled = true;
  private unlocked = false;

  /** Must be called synchronously from a user gesture (iOS Safari). */
  unlock(): void {
    if (this.unlocked) {
      void this.ctx?.resume().catch(() => undefined);
      return;
    }
    try {
      const Ctor =
        typeof window !== 'undefined'
          ? window.AudioContext ?? window.webkitAudioContext
          : undefined;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this.noise = this.makeNoise(this.ctx);
      this.unlocked = true;
      void this.ctx.resume().catch(() => undefined);
    } catch {
      this.ctx = null;
    }
  }

  setEnabled(on: boolean): void {
    this.enabled = on;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(on ? 0.5 : 0, this.ctx.currentTime, 0.02);
    }
  }

  vibrate(pattern: number | number[]): void {
    try {
      navigator.vibrate?.(pattern);
    } catch {
      /* unsupported */
    }
  }

  private makeNoise(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 0.25);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      // Sparse, decaying clicks read as a paper flick rather than white noise.
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3);
    }
    return buffer;
  }

  private now(): number {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  private tone(
    freq: number,
    opts: {
      at?: number;
      dur?: number;
      type?: OscillatorType;
      gain?: number;
      glideTo?: number;
      detune?: number;
    } = {},
  ): void {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master || !this.enabled) return;
    const t0 = opts.at ?? this.now();
    const dur = opts.dur ?? 0.18;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = opts.type ?? 'sine';
    osc.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (opts.detune) osc.detune.setValueAtTime(opts.detune, t0);
    if (opts.glideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.glideTo), t0 + dur);
    const peak = Math.max(0.0001, opts.gain ?? 0.18);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  private paper(at = 0): void {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master || !this.noise || !this.enabled) return;
    const t0 = this.now() + at;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1800;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.32, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09);
    src.connect(hp).connect(gain).connect(master);
    src.start(t0);
    src.stop(t0 + 0.1);
  }

  /** Single card tap: a very light paper flick. */
  tick(): void {
    this.paper();
    this.tone(PENTATONIC[2], { dur: 0.06, gain: 0.045, type: 'triangle' });
  }

  /** Joker pop: one pentatonic step higher per index. */
  chime(index: number): void {
    const freq = PENTATONIC[Math.max(0, Math.min(PENTATONIC.length - 1, index))]!;
    this.tone(freq, { dur: 0.24, gain: 0.16, type: 'triangle' });
    this.tone(freq * 2, { dur: 0.16, gain: 0.05, type: 'sine' });
    this.vibrate(12);
  }

  /** ZERO!: bright two-interval chord plus a low impact wave. */
  boom(): void {
    const t = this.now();
    const chord = [PENTATONIC[5]!, PENTATONIC[7]!, PENTATONIC[10]!];
    chord.forEach((f, i) => {
      this.tone(f, { at: t + i * 0.035, dur: 0.5, gain: 0.15, type: 'triangle' });
      this.tone(f * 1.5, { at: t + i * 0.035, dur: 0.35, gain: 0.05, type: 'sine' });
    });
    this.tone(PENTATONIC[0]! / 2, { at: t, dur: 0.42, gain: 0.34, type: 'sine', glideTo: 55 });
    this.paper(0.02);
    this.vibrate([20, 30, 35]);
  }

  /** Singularity backlash / compute meltdown: descending distorted buzz. */
  buzz(): void {
    const t = this.now();
    this.tone(220, { at: t, dur: 0.34, gain: 0.22, type: 'sawtooth', glideTo: 58 });
    this.tone(110, { at: t + 0.03, dur: 0.3, gain: 0.18, type: 'square', glideTo: 40 });
    this.vibrate(45);
  }

  /** Shop purchase: a small rising pair. */
  buy(): void {
    const t = this.now();
    this.tone(PENTATONIC[4]!, { at: t, dur: 0.1, gain: 0.12, type: 'triangle' });
    this.tone(PENTATONIC[6]!, { at: t + 0.07, dur: 0.16, gain: 0.12, type: 'triangle' });
  }

  /** Soft refusal. */
  error(): void {
    const t = this.now();
    this.tone(180, { at: t, dur: 0.12, gain: 0.1, type: 'square', glideTo: 120 });
  }

  play(id: SoundId, arg?: number): void {
    if (!this.enabled) return;
    switch (id) {
      case 'tick':
        this.tick();
        break;
      case 'chime':
        this.chime(arg ?? 0);
        break;
      case 'boom':
        this.boom();
        break;
      case 'buzz':
        this.buzz();
        break;
      case 'buy':
        this.buy();
        break;
      case 'error':
        this.error();
        break;
    }
  }
}

export const audio = new AudioEngine();
