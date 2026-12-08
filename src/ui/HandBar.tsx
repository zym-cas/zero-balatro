import { AnimatePresence, motion } from 'motion/react';
import { RefreshCw, Play, Target } from 'lucide-react';
import { cardCategoryLabel, cardDef, cardStats } from '../game/cards';
import type { CardId, PointParam, RunState, TrigParam } from '../game/types';
import type { UiState } from '../game/store';
import { gameStore } from '../game/store';
import { Latex } from './Latex';

interface Props {
  run: RunState;
  ui: UiState;
}

const POINTS: PointParam[] = [-1, 0, 1, 2];

export function HandBar({ run, ui }: Props) {
  const selectedId = ui.selected !== null ? run.hand[ui.selected] : undefined;
  const def = selectedId ? cardDef(selectedId) : null;
  const needsPoint = def?.param === 'point';
  const needsTrig = def?.param === 'trig';
  const paramReady = !def?.param || ui.param !== null;
  const imaginaryHeld = run.jokers.some((j) => j.defId === 'imaginaryPass');
  const freeTrig = def?.freeUses ? Math.max(0, def.freeUses - run.freeTrigUses) : 0;
  const deckLeft = run.drawPile.length + run.discardPile.length;

  return (
    <div className="mt-1 shrink-0 px-3 pb-[calc(env(safe-area-inset-bottom,0px)+6px)]">
      {/* Steps + discards */}
      <div className="flex items-center gap-2 text-[9px] font-bold tracking-wide text-dim">
        <div className="flex items-center gap-1">
          <span className="text-faint">步数</span>
          <div className="flex items-center gap-[3px]">
            {Array.from({ length: run.maxSteps }).map((_, i) => (
              <span
                key={i}
                className="h-[6px] w-[6px] rounded-full"
                style={{
                  background: i < run.steps ? 'var(--c-cyan)' : 'var(--line)',
                  boxShadow: i < run.steps ? '0 0 6px color-mix(in oklab, var(--c-cyan) 60%, transparent)' : 'none',
                }}
              />
            ))}
          </div>
          <span className="mono text-cyan">{run.steps}</span>
        </div>
        <span className="flex items-center gap-1">
          <RefreshCw size={9} className="text-violet" />
          <span className="text-faint">换牌</span>
          <span className="mono text-violet">{run.discards}</span>
        </span>
        <span className="ml-auto flex items-center gap-1">
          <span className="text-faint">牌库</span>
          <span className="mono">{deckLeft}</span>
        </span>
      </div>

      {/* Parameter strip */}
      <AnimatePresence initial={false}>
        {(needsPoint || needsTrig) && (
          <motion.div
            key="param-strip"
            initial={{ opacity: 0, height: 0, marginTop: 0 }}
            animate={{ opacity: 1, height: 30, marginTop: 5 }}
            exit={{ opacity: 0, height: 0, marginTop: 0 }}
            className="overflow-hidden"
            data-testid="param-strip"
          >
            <div className="flex h-[30px] items-center gap-1">
              <span className="shrink-0 pl-0.5 text-[9px] font-bold text-faint">
                {needsPoint ? '狙击点 c' : '叠加项'}
              </span>
              {needsPoint &&
                POINTS.map((p) => (
                  <button
                    key={String(p)}
                    type="button"
                    onClick={() => gameStore.selectParam(p)}
                    className={`btn h-[24px] min-w-[38px] flex-1 px-1 text-[11px] ${
                      ui.param === p ? 'border-cyan text-cyan' : 'text-dim'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              {needsPoint && (
                <button
                  type="button"
                  disabled={!imaginaryHeld}
                  onClick={() => gameStore.selectParam('i')}
                  className={`btn h-[24px] min-w-[38px] flex-1 px-1 text-[11px] ${
                    ui.param === 'i' ? 'border-violet text-violet' : 'text-dim'
                  } ${imaginaryHeld ? '' : 'opacity-40'}`}
                  title={imaginaryHeld ? '虚数通行证：剥离 x²+1' : '需要「虚数通行证」'}
                >
                  i
                </button>
              )}
              {needsTrig &&
                (['cos', 'sin'] as TrigParam[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => gameStore.selectParam(t)}
                    className={`btn h-[24px] flex-1 px-1 text-[11px] ${
                      ui.param === t ? 'border-green text-green' : 'text-dim'
                    }`}
                  >
                    +{t}²x
                  </button>
                ))}
              {needsTrig && freeTrig > 0 && (
                <span className="badge badge-green shrink-0">免费 {freeTrig}</span>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hand */}
      <div className="mt-1.5 grid grid-cols-5 gap-1.5" data-testid="hand">
        {Array.from({ length: 5 }).map((_, i) => {
          const cardId = run.hand[i];
          if (!cardId) {
            return <div key={`slot-${i}`} className="op-card h-[104px] opacity-30" />;
          }
          return (
            <OpCard
              key={`${cardId}-${i}`}
              cardId={cardId}
              index={i}
              level={run.levels[cardId] ?? 1}
              selected={ui.selected === i}
              disabled={ui.busy}
              free={cardId === 'trigPair' && freeTrig > 0}
            />
          );
        })}
      </div>

      {/* Actions */}
      <div className="mt-1.5 grid grid-cols-[1fr_1.7fr] gap-1.5">
        <button
          type="button"
          onClick={() => gameStore.discardSelected()}
          disabled={ui.busy || ui.selected === null || run.discards <= 0}
          className="btn h-10 text-[12px] text-dim"
          data-testid="discard"
        >
          <RefreshCw size={13} />
          换牌 {run.discards}
        </button>
        <button
          type="button"
          onClick={() => void gameStore.play()}
          disabled={ui.busy || ui.selected === null || !paramReady}
          className="btn btn-primary h-10 text-[13px]"
          data-testid="play"
        >
          {ui.selected === null ? (
            <>
              <Target size={14} />
              选择一张算子牌
            </>
          ) : (
            <>
              <Play size={14} />
              确认打出 {def?.name ?? ''}
            </>
          )}
        </button>
      </div>
    </div>
  );
}

function OpCard({
  cardId,
  index,
  level,
  selected,
  disabled,
  free,
}: {
  cardId: CardId;
  index: number;
  level: number;
  selected: boolean;
  disabled: boolean;
  free: boolean;
}) {
  const def = cardDef(cardId);
  const stats = cardStats(cardId, level);
  return (
    <button
      type="button"
      onClick={() => gameStore.selectHand(index)}
      data-selected={selected ? 'true' : 'false'}
      data-disabled={disabled ? 'true' : 'false'}
      data-cat={def.category}
      data-testid={`op-card-${def.id}`}
      className="op-card h-[104px] min-w-0 flex-1"
      aria-label={`${def.name} ${stats.chips} × ${stats.mult}`}
      aria-pressed={selected}
    >
      <span className="cat-strip" />
      <span className="absolute left-[3px] top-[5px] text-[7px] font-bold text-faint">Lv{level}</span>
      {free && (
        <span className="absolute right-[2px] top-[4px] rounded bg-green/20 px-[3px] text-[7px] font-bold text-green">
          免费
        </span>
      )}
      <span className="op-latex mt-[8px]">
        <Latex tex={def.latex} />
      </span>
      <span className="op-name">{def.name}</span>
      <span className="op-stats">
        <span className="text-cyan">{stats.chips}</span>
        <span className="text-faint">×</span>
        <span className="text-gold">{stats.mult}</span>
      </span>
      <span className="sr-only">{cardCategoryLabel(cardId)}</span>
    </button>
  );
}
