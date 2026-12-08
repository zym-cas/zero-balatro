import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CalendarDays,
  CircleHelp,
  Copy,
  Cpu,
  Infinity as InfinityIcon,
  Play,
  Repeat,
  Sparkles,
  TriangleAlert,
} from 'lucide-react';
import { FormulaStage } from './ui/FormulaStage';
import { HandBar } from './ui/HandBar';
import { JokerTray, JokerDetailSheet } from './ui/JokerTray';
import { ResultModal } from './ui/ResultModal';
import { HelpSheet } from './ui/HelpSheet';
import { ShopSheet } from './ui/ShopSheet';
import { TopBar } from './ui/TopBar';
import { gameStore, useGameSnapshot } from './game/store';
import { audio } from './engine/audio';
import { todayKey } from './engine/generator';

export default function App() {
  const { run, ui } = useGameSnapshot();

  useEffect(() => {
    void gameStore.boot();
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = ui.theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', ui.theme === 'neon' ? '#090B12' : '#FAF9F6');
  }, [ui.theme]);

  const battleVisible = run && (ui.phase === 'battle' || ui.phase === 'shop' || ui.phase === 'victory' || ui.phase === 'defeat');

  return (
    <div className="stage-shell">
      <div className="phone-frame">
        <div
          className="board"
          onPointerDown={() => {
            // iOS requires a synchronous gesture for audio; taps during the
            // cascade also fast-forward it (spec §4.3).
            audio.unlock();
            if (ui.cascading) gameStore.skipAnimation();
          }}
          data-phase={ui.phase}
        >
          {ui.phase === 'loading' ? (
            <BootScreen />
          ) : ui.phase === 'menu' || !run ? (
            <MenuScreen lastSeed={ui.lastSeed} theme={ui.theme} sound={ui.sound} error={ui.boot.state === 'error' ? ui.boot.message : null} />
          ) : (
            <>
              <TopBar run={run} ui={ui} />
              <JokerTray jokers={run.jokers} ui={ui} />
              <FormulaStage run={run} ui={ui} />
              <HandBar run={run} ui={ui} />
              <ShopSheet run={run} ui={ui} open={ui.phase === 'shop' && ui.shopOpen} />
              <JokerDetailSheet jokers={run.jokers} index={ui.jokerDetail} />
              <ResultModal run={run} ui={ui} />
            </>
          )}

          <HelpSheet open={ui.helpOpen} />
          <Toast text={ui.toast?.text ?? null} toastKey={ui.toast?.key ?? 0} phase={ui.phase} />
          {!battleVisible && <CornerToggles theme={ui.theme} sound={ui.sound} />}
        </div>
      </div>
    </div>
  );
}

function BootScreen() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 px-8">
      <div className="text-center">
        <div className="text-[11px] font-bold tracking-[0.42em] text-cyan">ZERO · BALATRO</div>
        <div className="mt-1 text-[26px] font-black tracking-tight">归零小丑牌</div>
      </div>
      <div className="load-bar relative h-[3px] w-40 overflow-hidden rounded-full bg-panel2">
        <div className="absolute inset-0" />
      </div>
      <div className="text-center text-[10px] leading-relaxed text-dim">
        正在编译符号演算板…
        <br />
        zym-wasm · 精确有理数域 · 无浮点近似
      </div>
    </div>
  );
}

function MenuScreen({
  lastSeed,
  error,
}: {
  lastSeed: string | null;
  theme: string;
  sound: boolean;
  error: string | null;
}) {
  const dailyDone = gameStore.hasDailyResult();
  return (
    <div className="sheet-scroll flex h-full flex-col px-4 pb-[calc(env(safe-area-inset-bottom,0px)+14px)] pt-[calc(env(safe-area-inset-top,0px)+36px)]">
      <div className="relative overflow-hidden rounded-2xl border border-line px-4 py-4" style={{ background: 'var(--panel)' }}>
        <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full" style={{ background: 'radial-gradient(circle, color-mix(in oklab, var(--c-cyan) 30%, transparent), transparent 70%)' }} />
        <div className="text-[9px] font-bold tracking-[0.4em] text-cyan">ZERO-BALATRO</div>
        <h1 className="mt-1 text-[27px] font-black leading-none tracking-tight">
          归零小丑牌
        </h1>
        <p className="mt-1.5 text-[11px] leading-relaxed text-dim">
          用 12 张真实数学算子牌拆解 <span className="text-ink">E(x)</span>，
          触发定理小丑牌连环弹跳乘算；把公式打成严格等价于 <span className="text-gold">0</span> 时引爆
          <span className="text-gold"> ZERO!</span>（×2 总分 · 返还 1 步 · 立刻刷新新公式连杀）。
        </p>
        <div className="mt-2 flex flex-wrap gap-1">
          <span className="badge badge-cyan">12 算子</span>
          <span className="badge badge-gold">10 定理小丑</span>
          <span className="badge badge-violet">5 步 / 3 换牌</span>
          <span className="badge badge-green">真实符号演算</span>
        </div>
      </div>

      <div className="mt-2 rounded-xl border border-line bg-panel/60 p-2.5">
        <div className="text-[9px] font-bold tracking-[0.2em] text-faint">玩法要点</div>
        <ul className="mt-1 space-y-1 text-[10px] leading-snug text-dim">
          <li>· 单击手牌预演新公式，再点一次或按「确认打出」正式演算。</li>
          <li>· 归零判定完全交给 Zym 的 <span className="text-ink">isZeroSymbolic</span>：sin²x+cos²x−1 也算 0。</li>
          <li>· 极点 / 发散会反噬扣步；0/0 可被「洛必达护身符」拦截。</li>
          <li>· 奇偶积分与无穷极限只在严格为 0 时斩杀，非零常数绝不写回公式。</li>
        </ul>
      </div>

      {error && (
        <div className="mt-2 flex items-start gap-2 rounded-xl border border-red/40 bg-red/10 p-2 text-[10px] leading-snug text-red">
          <TriangleAlert size={13} className="mt-[1px] shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="mt-auto space-y-1.5 pt-3">
        <button
          type="button"
          className="btn btn-primary h-12 w-full text-[15px]"
          data-testid="start-run"
          onClick={() => void gameStore.startRun({ daily: false })}
        >
          <Play size={17} />
          开始演算
        </button>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            className="btn h-11 justify-start px-2.5 text-[11px]"
            data-testid="start-daily"
            onClick={() => void gameStore.startRun({ daily: true })}
          >
            <CalendarDays size={14} className={dailyDone ? 'text-green' : 'text-gold'} />
            <span className="flex flex-col items-start leading-tight">
              <span>每日挑战</span>
              <span className="text-[8px] text-faint">
                #{todayKey()} {dailyDone ? '· 已完成' : ''}
              </span>
            </span>
          </button>
          <button
            type="button"
            className="btn h-11 justify-start px-2.5 text-[11px]"
            disabled={!lastSeed}
            data-testid="replay-seed"
            onClick={() => lastSeed && void gameStore.startRun({ daily: false, seed: lastSeed })}
          >
            <Repeat size={14} className="text-violet" />
            <span className="flex flex-col items-start leading-tight">
              <span>同种子重开</span>
              <span className="mono text-[8px] text-faint">{lastSeed ?? '暂无种子'}</span>
            </span>
            {lastSeed && (
              <span
                role="button"
                tabIndex={-1}
                aria-label="复制种子"
                className="ml-auto rounded p-[3px] text-faint"
                data-testid="copy-seed"
                onClick={(e) => {
                  e.stopPropagation();
                  void gameStore.copySeed();
                }}
              >
                <Copy size={10} />
              </span>
            )}
          </button>
        </div>
        <button
          type="button"
          className="btn h-8 w-full text-[10px] text-dim"
          data-testid="help-open-menu"
          onClick={() => gameStore.openHelp()}
        >
          <CircleHelp size={12} className="text-cyan" />
          游戏规则 · 怎么算分 / 怎么归零 / 卡牌说明
        </button>
        <div className="flex items-center justify-center gap-3 pt-1 text-[9px] text-faint">
          <span className="flex items-center gap-1">
            <Cpu size={10} />
            zym-wasm 精确演算
          </span>
          <span className="flex items-center gap-1">
            <Sparkles size={10} />
            单手点选 · 零键盘
          </span>
          <span className="flex items-center gap-1">
            <InfinityIcon size={10} />
            Ante 4+ 无尽
          </span>
        </div>
      </div>
    </div>
  );
}

function CornerToggles({ theme, sound }: { theme: string; sound: boolean }) {
  return (
    <div className="absolute right-3 top-[calc(env(safe-area-inset-top,0px)+8px)] z-30 flex gap-1">
      <button
        type="button"
        aria-label="切换主题"
        onClick={() => gameStore.toggleTheme()}
        className="btn h-7 w-7 rounded-lg p-0 text-[10px]"
        data-testid="theme-toggle-menu"
      >
        {theme === 'neon' ? '☀' : '☾'}
      </button>
      <button
        type="button"
        aria-label="音效开关"
        onClick={() => gameStore.toggleSound()}
        className="btn h-7 w-7 rounded-lg p-0 text-[10px]"
        data-testid="sound-toggle-menu"
      >
        {sound ? '🔊' : '🔇'}
      </button>
    </div>
  );
}

function Toast({ text, toastKey, phase }: { text: string | null; toastKey: number; phase: string }) {
  return (
    <AnimatePresence>
      {text && (
        <motion.div
          key={toastKey}
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          className={`pointer-events-none absolute left-1/2 z-[60] w-max max-w-[86%] -translate-x-1/2 rounded-full border border-line px-3 py-1 text-center text-[10px] font-bold shadow-lg ${
            phase === 'menu' ? 'top-1/2 -translate-y-1/2' : 'top-[calc(env(safe-area-inset-top,0px)+70px)]'
          }`}
          style={{ background: 'var(--panel-2)', color: 'var(--ink)' }}
          data-testid="toast"
        >
          {text}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
