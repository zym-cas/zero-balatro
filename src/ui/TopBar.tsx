import { CircleHelp, Coins, Moon, Sun, Volume2, VolumeX, Zap } from 'lucide-react';
import { formatScoreParts } from '../engine/bigScore';
import { blindFor, blindKind } from '../game/blinds';
import type { RunState } from '../game/types';
import { gameStore } from '../game/store';
import type { UiState } from '../game/store';

export function ScoreText({ value, className }: { value: number; className?: string }) {
  const parts = formatScoreParts(value);
  if (parts.kind === 'plain') return <span className={`score-tick ${className ?? ''}`}>{parts.text}</span>;
  if (parts.kind === 'sci') {
    return (
      <span className={`score-tick inline-flex items-baseline ${className ?? ''}`}>
        <span>{parts.mantissa}</span>
        <span className="mx-[1px] text-[0.72em] opacity-80">×10</span>
        <span className="text-[0.66em] font-extrabold" style={{ verticalAlign: 'super' }}>
          {parts.exponent}
        </span>
      </span>
    );
  }
  return <span className={`score-tick ${className ?? ''}`}>{parts.text}</span>;
}

interface Props {
  run: RunState;
  ui: UiState;
}

export function TopBar({ run, ui }: Props) {
  const blind = blindFor(run.ante, run.blindIndex);
  const kind = blindKind(run.blindIndex);
  const progress = run.target > 0 ? Math.min(1, run.score / run.target) : 0;
  const cleared = run.score >= run.target;

  return (
    <header className="shrink-0 px-3 pt-2">
      <div className="flex items-center gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[9px] font-bold tracking-[0.16em] text-dim">
            <span>ANTE {run.ante}</span>
            <span className="opacity-40">/</span>
            <span className={kind === 'boss' ? 'text-red' : 'text-cyan'}>
              {kind === 'boss' ? 'BOSS' : kind === 'big' ? 'BIG' : 'SMALL'}
            </span>
            {run.daily && <span className="badge badge-gold">每日</span>}
            {run.endless && <span className="badge badge-violet">无尽</span>}
          </div>
          <div className="mt-[1px] flex items-baseline gap-1.5">
            <span className="text-[13px] font-extrabold tracking-wide">{blind.name}</span>
            <span className="truncate text-[10px] text-dim">{blind.subtitle}</span>
          </div>
        </div>

        <div className="ml-auto flex items-center gap-1">
          <div className="flex items-center gap-1 rounded-lg border border-line bg-panel px-2 py-[3px]">
            <Coins size={11} className="text-gold" />
            <span className="mono text-[13px] font-extrabold text-gold">${run.money}</span>
          </div>
          <button
            type="button"
            aria-label="游戏规则"
            data-testid="help-open"
            onClick={() => gameStore.openHelp()}
            className="btn h-[28px] w-[28px] rounded-lg border-line bg-panel p-0"
          >
            <CircleHelp size={13} />
          </button>
          <button
            type="button"
            aria-label="切换主题"
            data-testid="theme-toggle"
            onClick={() => gameStore.toggleTheme()}
            className="btn h-[28px] w-[28px] rounded-lg border-line bg-panel p-0"
          >
            {ui.theme === 'neon' ? <Sun size={13} /> : <Moon size={13} />}
          </button>
          <button
            type="button"
            aria-label="音效开关"
            data-testid="sound-toggle"
            onClick={() => gameStore.toggleSound()}
            className="btn h-[28px] w-[28px] rounded-lg border-line bg-panel p-0"
          >
            {ui.sound ? <Volume2 size={13} /> : <VolumeX size={13} className="text-faint" />}
          </button>
        </div>
      </div>

      <div className="mt-1.5 flex items-center gap-2">
        <div className="relative h-[5px] flex-1 overflow-hidden rounded-full bg-panel2">
          <div
            className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-300"
            style={{
              width: `${progress * 100}%`,
              background: cleared
                ? 'linear-gradient(90deg, var(--c-green), var(--c-cyan))'
                : 'linear-gradient(90deg, var(--c-cyan), var(--c-gold))',
              boxShadow: '0 0 10px color-mix(in oklab, var(--c-cyan) 55%, transparent)',
            }}
          />
          <div className="shimmer absolute inset-0 opacity-40" />
        </div>
        <div className="mono flex items-baseline gap-0.5 text-[11px] font-extrabold">
          <ScoreText value={run.score} className="text-ink" />
          <span className="text-faint">/</span>
          <ScoreText value={run.target} className="text-dim" />
          {cleared && <Zap size={10} className="ml-0.5 text-green" />}
        </div>
      </div>
    </header>
  );
}
