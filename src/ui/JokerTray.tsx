import { JOKER_SLOTS, RARITY_LABEL, jokerDef } from '../game/jokers';
import type { JokerState } from '../game/types';
import type { UiState } from '../game/store';
import { gameStore } from '../game/store';

interface Props {
  jokers: JokerState[];
  ui: UiState;
}

export function JokerTray({ jokers, ui }: Props) {
  return (
    <div className="mt-1.5 shrink-0 px-3">
      <div className="flex items-stretch gap-1.5" data-testid="joker-tray">
        {Array.from({ length: JOKER_SLOTS }).map((_, i) => {
          const joker = jokers[i];
          if (!joker) {
            return (
              <div
                key={`empty-${i}`}
                data-empty="true"
                className="joker-slot h-[50px] min-w-0 flex-1"
              >
                <span className="text-[15px] leading-none text-faint opacity-60">+</span>
              </div>
            );
          }
          const def = jokerDef(joker.defId);
          const active = ui.activeJoker === i;
          return (
            <button
              key={`${joker.defId}-${i}`}
              type="button"
              onClick={() => gameStore.openJokerDetail(i)}
              data-pop={active ? 'true' : 'false'}
              className="joker-slot tap h-[50px] min-w-0 flex-1"
              aria-label={def.name}
            >
              <span
                key={active ? `pop-${ui.scoreFlash}` : 'idle'}
                className={`joker-glyph ${active ? 'anim-pop' : ''}`}
                style={{ color: def.rarity === 'rare' ? 'var(--c-gold)' : def.rarity === 'uncommon' ? 'var(--c-violet)' : 'var(--c-cyan)' }}
              >
                {def.glyph}
              </span>
              <span className="joker-name mt-[2px] line-clamp-2 leading-[1.05]">{def.name}</span>
              {joker.growth > 0 && (
                <span className="absolute right-[2px] top-[1px] rounded bg-black/30 px-[3px] text-[7px] font-bold text-gold">
                  +{joker.growth}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function JokerDetailSheet({
  jokers,
  index,
}: {
  jokers: JokerState[];
  index: number | null;
}) {
  if (index === null) return null;
  const joker = jokers[index];
  if (!joker) return null;
  const def = jokerDef(joker.defId);
  return (
    <div
      className="absolute inset-0 z-50 flex items-end justify-center bg-black/55 px-3 pb-4 backdrop-blur-[2px]"
      onClick={() => gameStore.closeJokerDetail()}
      role="presentation"
    >
      <div
        className="panel w-full max-w-[404px] p-3 anim-rise"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={def.name}
      >
        <div className="flex items-start gap-2">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line text-[18px]"
            style={{ background: 'var(--joker-face)', color: 'var(--c-gold)' }}
          >
            {def.glyph}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="text-[13px] font-extrabold">{def.name}</span>
              <span className={`badge ${def.rarity === 'rare' ? 'badge-gold' : def.rarity === 'uncommon' ? 'badge-violet' : 'badge-cyan'}`}>
                {RARITY_LABEL[def.rarity]}
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-snug text-dim">{def.desc}</p>
            {joker.growth > 0 && (
              <p className="mt-1 text-[10px] text-gold">当前成长 +{joker.growth}</p>
            )}
          </div>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-1.5">
          <button
            type="button"
            className="btn h-9 text-[11px]"
            onClick={() => gameStore.moveJoker(index, -1)}
            disabled={index === 0}
          >
            ← 左移
          </button>
          <button
            type="button"
            className="btn h-9 text-[11px]"
            onClick={() => gameStore.moveJoker(index, 1)}
            disabled={index >= jokers.length - 1}
          >
            右移 →
          </button>
          <button
            type="button"
            className="btn h-9 border-red/40 text-[11px] text-red"
            onClick={() => gameStore.sellJoker(index)}
          >
            出售 ${Math.max(1, Math.floor(def.cost / 2))}
          </button>
        </div>
        <button
          type="button"
          className="btn mt-1.5 h-8 w-full text-[11px] text-dim"
          onClick={() => gameStore.closeJokerDetail()}
        >
          关闭
        </button>
      </div>
    </div>
  );
}
