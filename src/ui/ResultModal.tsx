import { motion } from 'motion/react';
import { ClipboardCheck, Copy, Infinity as InfinityIcon, RotateCcw, Trophy, Skull, Home, Play } from 'lucide-react';
import { formatInt } from '../engine/bigScore';
import type { RunState } from '../game/types';
import type { UiState } from '../game/store';
import { gameStore } from '../game/store';

interface Props {
  run: RunState | null;
  ui: UiState;
}

export function ResultModal({ run, ui }: Props) {
  const result = ui.result;
  const show = (ui.phase === 'victory' || ui.phase === 'defeat') && Boolean(result);
  if (!show || !result) return null;
  const victory = result.victory;

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/65 px-4 backdrop-blur-[3px]">
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 280, damping: 26 }}
        className="panel w-full max-w-[380px] overflow-hidden"
        data-testid="result-modal"
      >
        <div
          className="relative px-4 pb-3 pt-4 text-center"
          style={{
            background: victory
              ? 'radial-gradient(circle at 50% 0%, color-mix(in oklab, var(--c-gold) 26%, transparent), transparent 70%)'
              : 'radial-gradient(circle at 50% 0%, color-mix(in oklab, var(--c-red) 22%, transparent), transparent 70%)',
          }}
        >
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-line" style={{ background: 'var(--panel-2)' }}>
            {victory ? (
              <Trophy size={22} className="text-gold" />
            ) : (
              <Skull size={22} className="text-red" />
            )}
          </div>
          <h2 className="mt-2 text-[17px] font-black tracking-wide">
            {victory ? (result.endless ? '无尽征程继续' : 'Ante 3 通关！') : '演算崩盘'}
          </h2>
          <p className="mt-0.5 text-[10px] text-dim">
            {victory
              ? '你把三条盲注全部打成了 0。'
              : `目标 ${formatInt(result.target)} 分未达成，公式吞掉了最后一步。`}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-1.5 px-3">
          <Stat label="得分" value={formatInt(result.score)} />
          <Stat label="最高单步" value={formatInt(result.maxSingleStep)} tone="gold" />
          <Stat label="归零连杀" value={`×${result.bestZeroStreak}`} tone="cyan" />
        </div>

        <div className="px-3 pt-2">
          <div className="text-[9px] font-bold tracking-widest text-faint">构筑</div>
          <div className="mt-1 flex flex-wrap gap-1">
            {result.jokerNames.length === 0 && <span className="text-[10px] text-faint">无小丑牌（纯算子通关尝试）</span>}
            {result.jokerNames.map((n, i) => (
              <span key={`${n}-${i}`} className="badge badge-gold">
                {n}
              </span>
            ))}
          </div>
        </div>

        <div className="px-3 pt-2">
          <div className="rounded-lg border border-line bg-panel2/70 p-2">
            <pre className="mono whitespace-pre-wrap break-words text-[10px] leading-relaxed text-dim" data-testid="result-card-text">
              {result.cardText}
            </pre>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5 p-3">
          <button
            type="button"
            onClick={() => void gameStore.copyResultCard()}
            className="btn h-10 text-[11px]"
            data-testid="copy-result"
          >
            {ui.copied ? <ClipboardCheck size={13} className="text-green" /> : <Copy size={13} />}
            {ui.copied ? '已复制' : '复制战绩卡'}
          </button>
          {victory ? (
            <button
              type="button"
              onClick={() => void gameStore.continueEndless()}
              className="btn btn-gold h-10 text-[11px]"
              data-testid="continue-endless"
            >
              <InfinityIcon size={14} />
              进入无尽模式
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void gameStore.startRun({ daily: result.daily, seed: result.seed })}
              className="btn btn-primary h-10 text-[11px]"
              data-testid="retry-seed"
            >
              <RotateCcw size={13} />
              同种子重开
            </button>
          )}
          <button
            type="button"
            onClick={() => void gameStore.startRun({ daily: false })}
            className="btn h-10 text-[11px]"
          >
            <Play size={13} />
            新一局
          </button>
          <button
            type="button"
            onClick={() => gameStore.abandonRun()}
            className="btn h-10 text-[11px] text-dim"
          >
            <Home size={13} />
            返回标题
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: 'gold' | 'cyan' }) {
  const color = tone === 'gold' ? 'text-gold' : tone === 'cyan' ? 'text-cyan' : 'text-ink';
  return (
    <div className="rounded-lg border border-line bg-panel/70 px-1.5 py-1.5 text-center">
      <div className="text-[8px] font-bold tracking-widest text-faint">{label}</div>
      <div className={`mono mt-0.5 truncate text-[13px] font-extrabold ${color}`}>{value}</div>
    </div>
  );
}
