import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, Sigma, Sparkles, X } from 'lucide-react';
import { formatInt, formatMult } from '../engine/bigScore';
import type { RunState } from '../game/types';
import type { UiState } from '../game/store';
import { gameStore } from '../game/store';
import { Latex, LatexFit } from './Latex';

interface Props {
  run: RunState;
  ui: UiState;
}

function Badge({ tone, children }: { tone: 'cyan' | 'gold' | 'green' | 'red' | 'violet' | 'muted'; children: React.ReactNode }) {
  const cls =
    tone === 'cyan'
      ? 'badge-cyan'
      : tone === 'gold'
        ? 'badge-gold'
        : tone === 'green'
          ? 'badge-green'
          : tone === 'red'
            ? 'badge-red'
            : tone === 'violet'
              ? 'badge-violet'
              : '';
  return <span className={`badge ${cls}`}>{children}</span>;
}

function ghostTone(kind: 'safe' | 'warn' | 'fatal' | 'inert'): string {
  switch (kind) {
    case 'fatal':
      return 'border-red/50 bg-red/10';
    case 'warn':
      return 'border-gold/40 bg-gold/10';
    case 'inert':
      return 'border-line bg-panel2/70';
    default:
      return 'border-cyan/35 bg-cyan/5';
  }
}

export function FormulaStage({ run, ui }: Props) {
  const preview = ui.preview;
  const selectedCard = ui.selected !== null ? run.hand[ui.selected] : undefined;

  const ghost = useMemo(() => {
    if (!preview) return null;
    const fatal =
      preview.singularity === 'pole' ||
      preview.singularity === 'indeterminate' ||
      preview.singularity === 'divergent' ||
      preview.overload;
    const lazy = preview.singularity === 'non_elementary';
    const whiff = !preview.changed && !preview.isZero && !fatal && !lazy;
    const kind = fatal ? 'fatal' : lazy ? 'inert' : whiff ? 'warn' : 'safe';
    const channels = gameStore.previewChannels();
    return { fatal, lazy, whiff, kind, channels } as const;
  }, [preview, ui.param, ui.selected]);

  const singularityBadge = (): { tone: 'red' | 'muted'; text: string } | null => {
    if (run.complexity === 0) return null;
    if (!preview) return null;
    if (preview.singularity === 'non_elementary') return { tone: 'muted', text: '惰性' };
    if (preview.singularity === 'pole') return { tone: 'red', text: '极点' };
    if (preview.singularity === 'indeterminate') return { tone: 'red', text: '0/0' };
    if (preview.singularity === 'divergent') return { tone: 'red', text: '发散' };
    return null;
  };

  const onStageClick = () => {
    // Spec §4.3: tapping the screen fast-forwards the cascade.
    if (ui.cascading) {
      gameStore.skipAnimation();
      return;
    }
    // Spec §4.1: tapping empty space cancels the current selection.
    if (ui.selected !== null) gameStore.selectHand(null);
  };

  return (
    <section
      className="relative mt-1 flex min-h-0 flex-1 flex-col justify-center px-3"
      onClick={onStageClick}
      data-testid="stage"
    >
      <div className="flex items-center justify-center gap-1.5">
        <span className="text-[10px] font-bold tracking-[0.22em] text-faint">E(x)</span>
        <Badge tone={run.complexity === 0 ? 'gold' : 'cyan'}>C {run.complexity}</Badge>
        {preview?.parity === 'even' && <Badge tone="violet">EVEN</Badge>}
        {preview?.parity === 'odd' && <Badge tone="violet">ODD</Badge>}
        {singularityBadge() && (
          <Badge tone={singularityBadge()!.tone === 'red' ? 'red' : 'muted'}>{singularityBadge()!.text}</Badge>
        )}
        {run.complexity > 0 && run.complexity <= 3 && <Badge tone="gold">常数值</Badge>}
      </div>

      <div
        className="mt-2 flex min-h-[74px] items-center justify-center"
        style={{ fontSize: 'clamp(20px, 7.2vw, 31px)' }}
        data-testid="formula"
      >
        <LatexFit tex={run.formulaLatex || run.formula} minScale={0.32} />
      </div>

      {/* Ghost preview */}
      <div className="min-h-[70px]">
        <AnimatePresence mode="wait" initial={false}>
          {ui.previewPending && (
            <motion.div
              key="pending"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-center justify-center gap-1.5 text-[10px] text-dim"
            >
              <Sigma size={11} className="animate-pulse" />
              演算中…
            </motion.div>
          )}
          {!ui.previewPending && preview && ghost && (
            <motion.div
              key={`ghost-${preview.text}-${preview.singularity}-${ui.param ?? ''}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              data-testid="ghost-preview"
              className={`mx-auto w-full max-w-[404px] rounded-lg border px-2 py-1.5 ${ghostTone(ghost.kind)}`}
            >
              {ghost.fatal ? (
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-red">
                  <AlertTriangle size={12} />
                  {preview.overload ? '算力熔毁 · 拒绝执行' : preview.note ?? '奇点反噬：公式回滚并 −1 步'}
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-1 text-[10px] text-dim">
                    <span className="shrink-0 text-faint">→</span>
                    <span className="min-w-0 flex-1 overflow-hidden" style={{ fontSize: 13 }}>
                      <Latex tex={preview.latex || preview.text} />
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1">
                    {preview.deltaC > 0 && <Badge tone="green">ΔC +{preview.deltaC}</Badge>}
                    {preview.deltaC < 0 && <Badge tone="muted">ΔC {preview.deltaC}</Badge>}
                    {preview.deltaC === 0 && <Badge tone="muted">ΔC 0</Badge>}
                    {preview.isZero && <Badge tone="gold">ZERO! ×2 · +1 步</Badge>}
                    {preview.denomCleared && <Badge tone="violet">分母消除</Badge>}
                    {preview.trigRemoved > 0 && <Badge tone="green">三角 −{preview.trigRemoved}</Badge>}
                    {preview.bonusMult > 1 && <Badge tone="gold">×{preview.bonusMult} MULT</Badge>}
                    {preview.bonusFlatMult > 0 && <Badge tone="gold">+{preview.bonusFlatMult} MULT</Badge>}
                    {ghost.lazy && <Badge tone="muted">惰性：无初等闭式解</Badge>}
                    {ghost.channels && !ghost.lazy && (
                      <span className="ml-auto flex items-baseline gap-1 text-[10px] font-extrabold">
                        <span className="text-cyan">{formatInt(ghost.channels.chips)}</span>
                        <X size={8} className="text-faint" />
                        <span className="text-gold">{formatMult(ghost.channels.mult)}</span>
                      </span>
                    )}
                    {ghost.channels?.free && <Badge tone="green">免费 0 步</Badge>}
                  </div>
                  {preview.note && !preview.isZero && (
                    <div className="mt-1 flex items-start gap-1 text-[9px] leading-tight text-dim">
                      {ghost.lazy ? <Sparkles size={9} className="mt-[1px] shrink-0" /> : <AlertTriangle size={9} className="mt-[1px] shrink-0" />}
                      <span>{preview.note}</span>
                    </div>
                  )}
                </>
              )}
            </motion.div>
          )}
          {!ui.previewPending && !preview && selectedCard && (
            <motion.div
              key="hint"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-center text-[10px] text-faint"
            >
              再点一次卡牌或按「确认打出」
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {ui.cascading && (
        <div
          className="pointer-events-none absolute right-3 top-0 rounded-full border border-line px-2 py-[1px] text-[8px] font-bold text-faint anim-pulse-slow"
          style={{ background: 'var(--panel)' }}
          data-testid="skip-hint"
        >
          点击快进 ››
        </div>
      )}
      <ScoreStrip ui={ui} />
      <ZeroBurst ui={ui} />
    </section>
  );
}

function ScoreStrip({ ui }: { ui: UiState }) {
  const { chips, mult, total } = ui.scoreboard;
  return (
    <div
      className="mt-1 flex items-center justify-center gap-2"
      data-testid="score-strip"
      role="button"
      tabIndex={-1}
      aria-label="点击快进结算"
      onClick={(e) => {
        e.stopPropagation();
        gameStore.skipAnimation();
      }}
    >
      <div
        key={`c-${ui.scoreFlash}`}
        className="flex min-w-[92px] flex-col items-center rounded-lg border border-cyan/30 px-2 py-[3px]"
        style={{ background: 'color-mix(in oklab, var(--c-cyan) 8%, transparent)' }}
      >
        <span className="text-[8px] font-bold tracking-[0.18em] text-cyan/80">CHIPS</span>
        <span className={`mono text-[16px] font-extrabold leading-none text-cyan ${ui.scoreFlash ? 'anim-pop' : ''}`}>
          {formatInt(chips)}
        </span>
      </div>
      <span className="text-[14px] font-black text-faint">×</span>
      <div
        key={`m-${ui.scoreFlash}`}
        className="flex min-w-[82px] flex-col items-center rounded-lg border border-gold/30 px-2 py-[3px]"
        style={{ background: 'color-mix(in oklab, var(--c-gold) 8%, transparent)' }}
      >
        <span className="text-[8px] font-bold tracking-[0.18em] text-gold/80">MULT</span>
        <span className={`mono text-[16px] font-extrabold leading-none text-gold ${ui.scoreFlash ? 'anim-pop' : ''}`}>
          {formatMult(mult)}
        </span>
      </div>
      <span className="text-[12px] font-black text-faint">=</span>
      <div className="flex min-w-[74px] flex-col items-end">
        <span className="text-[8px] font-bold tracking-[0.14em] text-faint">本步</span>
        <span className="mono text-[15px] font-extrabold leading-none">
          {formatInt(total)}
        </span>
      </div>
    </div>
  );
}

function ZeroBurst({ ui }: { ui: UiState }) {
  const burst = ui.burst;
  const [visible, setVisible] = useState(0);

  useEffect(() => {
    if (!burst) return;
    setVisible(burst.key);
    const timer = setTimeout(() => {
      setVisible(0);
      gameStore.clearBurst();
    }, burst.kind === 'zero' ? 950 : 520);
    return () => clearTimeout(timer);
  }, [burst]);

  const particles = useMemo(() => {
    if (!burst || burst.kind !== 'zero') return [];
    return Array.from({ length: 16 }).map((_, i) => {
      const angle = (Math.PI * 2 * i) / 16 + Math.random() * 0.4;
      const dist = 70 + Math.random() * 90;
      return {
        dx: `${Math.cos(angle) * dist}px`,
        dy: `${Math.sin(angle) * dist - 20}px`,
        rot: `${Math.random() * 720 - 360}deg`,
        sc: (0.6 + Math.random() * 0.9).toFixed(2),
        dur: `${(0.55 + Math.random() * 0.4).toFixed(2)}s`,
        delay: `${Math.random() * 0.08}s`,
      };
    });
  }, [burst?.key]);

  if (!burst || !visible) return null;
  if (burst.kind === 'buzz') {
    return (
      <div className="zero-overlay">
        <div
          className="absolute inset-0 anim-shake"
          style={{ boxShadow: 'inset 0 0 90px rgba(255, 84, 112, 0.55)' }}
        />
      </div>
    );
  }
  return (
    <div className="zero-overlay" data-testid="zero-burst">
      <div className="zero-flash" />
      <div className="zero-ring" />
      {particles.map((p, i) => (
        <span
          key={i}
          className="zero-particle"
          style={{
            ['--dx' as string]: p.dx,
            ['--dy' as string]: p.dy,
            ['--rot' as string]: p.rot,
            ['--sc' as string]: p.sc,
            ['--dur' as string]: p.dur,
            animationDelay: p.delay,
          }}
        />
      ))}
      <div
        className="absolute left-1/2 top-[38%] -translate-x-1/2 text-center"
        style={{ animation: 'zb-rise 0.2s ease-out both' }}
      >
        <div
          className="text-[38px] font-black leading-none tracking-tight"
          style={{
            color: '#fff3c4',
            textShadow: '0 0 24px rgba(255, 209, 102, 0.95), 0 4px 0 rgba(120, 60, 0, 0.35)',
          }}
        >
          ZERO!
        </div>
        <div className="mt-1 text-[11px] font-bold tracking-[0.3em] text-[#ffe9a8]">×2 · +1 步</div>
      </div>
    </div>
  );
}
