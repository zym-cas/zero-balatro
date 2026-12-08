import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Coins, RefreshCw, Trash2, X } from 'lucide-react';
import { CARD_DEFS, cardDef } from '../game/cards';
import { RARITY_LABEL, jokerDef } from '../game/jokers';
import type { CardId, RunState, ShopOffer } from '../game/types';
import type { UiState } from '../game/store';
import { gameStore } from '../game/store';

interface Props {
  run: RunState;
  ui: UiState;
  open: boolean;
}

export function ShopSheet({ run, ui, open }: Props) {
  const shop = run.shop;
  return (
    <AnimatePresence>
      {open && shop && (
        <motion.div
          className="absolute inset-0 z-40 flex flex-col justify-end"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-black/55 backdrop-blur-[2px]" onClick={() => gameStore.closeShop()} />
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
            className="relative flex max-h-[92%] flex-col rounded-t-2xl border-t border-line"
            style={{ background: 'var(--board-bg)' }}
            data-testid="shop-sheet"
          >
            <div className="flex items-center gap-2 px-3 pb-2 pt-2.5">
              <div className="mx-auto absolute left-1/2 top-1 h-1 w-10 -translate-x-1/2 rounded-full bg-line" />
              <div>
                <div className="text-[13px] font-extrabold tracking-wide">公理商店</div>
                <div className="text-[9px] text-dim">购买定理小丑牌 / 升级算子 / 扩充牌库</div>
              </div>
              <div className="ml-auto flex items-center gap-1 rounded-lg border border-line bg-panel px-2 py-[3px]">
                <Coins size={11} className="text-gold" />
                <span className="mono text-[13px] font-extrabold text-gold">${run.money}</span>
              </div>
              <button
                type="button"
                aria-label="关闭商店"
                className="btn h-7 w-7 rounded-lg p-0"
                onClick={() => gameStore.closeShop()}
              >
                <X size={14} />
              </button>
            </div>

            <div className="sheet-scroll min-h-0 flex-1 px-3 pb-2">
              <div className="grid gap-1.5">
                {shop.offers.map((offer, i) => (
                  <OfferRow key={`${offer.kind}-${i}`} offer={offer} money={run.money} index={i} levels={run.levels} jokersFull={run.jokers.length >= 5} />
                ))}
              </div>

              <div className="mt-2 grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => gameStore.openDeckPicker()}
                  className="btn h-10 justify-start px-2 text-[11px]"
                  data-testid="shop-remove"
                >
                  <Trash2 size={12} className="text-red" />
                  删牌服务
                  <span className="ml-auto text-[10px] text-gold">$4</span>
                </button>
                <button
                  type="button"
                  onClick={() => gameStore.refreshShop()}
                  className="btn h-10 justify-start px-2 text-[11px]"
                  data-testid="shop-refresh"
                >
                  <RefreshCw size={12} className="text-violet" />
                  刷新商店
                  <span className="ml-auto text-[10px] text-gold">$3</span>
                </button>
              </div>

              <div className="mt-2 rounded-lg border border-line bg-panel/60 p-2">
                <div className="text-[9px] font-bold tracking-widest text-faint">当前构筑</div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {run.jokers.length === 0 && <span className="text-[10px] text-faint">还没有小丑牌</span>}
                  {run.jokers.map((j, i) => {
                    const def = jokerDef(j.defId);
                    return (
                      <span key={`${j.defId}-${i}`} className="badge badge-gold">
                        {def.glyph} {def.name}
                      </span>
                    );
                  })}
                </div>
              </div>
              <div className="h-2" />
            </div>

            <div className="border-t border-line px-3 pb-[calc(env(safe-area-inset-bottom,0px)+8px)] pt-2">
              <button
                type="button"
                onClick={() => gameStore.leaveShop()}
                className="btn btn-primary h-11 w-full text-[13px]"
                data-testid="shop-leave"
              >
                进入下一场演算
                <ArrowRight size={15} />
              </button>
            </div>

            <DeckPicker run={run} open={ui.deckOpen} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function OfferRow({
  offer,
  money,
  index,
  levels,
  jokersFull,
}: {
  offer: ShopOffer;
  money: number;
  index: number;
  levels: Record<CardId, number>;
  jokersFull: boolean;
}) {
  const affordable = money >= offer.cost;
  const sold = offer.sold;

  let title = '';
  let subtitle = '';
  let glyph = '';
  let tone = 'badge-cyan';
  let tag = '手册';
  let blocked = false;

  if (offer.kind === 'joker') {
    const def = jokerDef(offer.jokerId);
    title = def.name;
    subtitle = def.desc;
    glyph = def.glyph;
    tone = def.rarity === 'rare' ? 'badge-gold' : def.rarity === 'uncommon' ? 'badge-violet' : 'badge-cyan';
    tag = RARITY_LABEL[def.rarity] ?? '普通';
    blocked = jokersFull;
  } else if (offer.kind === 'manual') {
    const def = cardDef(offer.cardId);
    const lv = levels[offer.cardId] ?? 1;
    title = `${def.name} 定理手册`;
    subtitle = lv >= 5 ? '已满级（Lv.5）' : `Lv.${lv} → Lv.${lv + 1}：+15 CHIPS / +1 MULT`;
    glyph = def.glyph;
    tone = 'badge-violet';
    blocked = lv >= 5;
  } else {
    const def = cardDef(offer.cardId);
    title = `${def.name} 算子牌`;
    subtitle = `加入牌库：${def.desc}`;
    glyph = def.glyph;
    tone = 'badge-green';
  }

  return (
    <div
      className={`flex items-center gap-2 rounded-xl border px-2 py-1.5 ${
        sold ? 'border-line/60 opacity-45' : 'border-line'
      }`}
      style={{ background: 'var(--panel)' }}
      data-testid={`shop-offer-${index}`}
    >
      <div
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line text-[15px] font-bold"
        style={{ background: 'var(--card-face)', color: 'var(--c-gold)' }}
      >
        {glyph}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1">
          <span className="truncate text-[12px] font-bold">{title}</span>
          {offer.kind !== 'card' && <span className={`badge ${tone}`}>{tag}</span>}
        </div>
        <div className="line-clamp-2 text-[9px] leading-tight text-dim">{subtitle}</div>
      </div>
      <button
        type="button"
        disabled={sold || !affordable || blocked}
        onClick={() => gameStore.buyOffer(index)}
        className={`btn h-8 min-w-[52px] shrink-0 px-2 text-[11px] ${
          affordable && !sold && !blocked ? 'btn-gold' : ''
        }`}
      >
        {sold ? '已售出' : `$${offer.cost}`}
      </button>
    </div>
  );
}

function DeckPicker({ run, open }: { run: RunState; open: boolean }) {
  const counts = new Map<CardId, number>();
  for (const id of run.deck) counts.set(id, (counts.get(id) ?? 0) + 1);
  const entries = [...counts.entries()].sort((a, b) => b[1] - a[1]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 z-50 flex items-end bg-black/60 px-3 pb-3 backdrop-blur-[2px]"
          onClick={() => gameStore.closeDeckPicker()}
        >
          <div
            className="panel max-h-[70%] w-full overflow-hidden p-2 anim-rise"
            onClick={(e) => e.stopPropagation()}
            data-testid="deck-picker"
          >
            <div className="mb-1 flex items-center justify-between px-1">
              <span className="text-[12px] font-bold">选择要删除的牌（$4）</span>
              <button type="button" className="btn h-6 w-6 p-0" onClick={() => gameStore.closeDeckPicker()}>
                <X size={12} />
              </button>
            </div>
            <div className="sheet-scroll max-h-[46vh]">
              <div className="grid grid-cols-2 gap-1.5">
                {entries.map(([id, count]) => {
                  const def = CARD_DEFS[id];
                  const inHand = run.hand.filter((c) => c === id).length;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => gameStore.removeCard(id)}
                      className="btn h-11 justify-start px-2 text-[11px]"
                    >
                      <span className="text-[13px] text-gold">{def.glyph}</span>
                      <span className="truncate">{def.name}</span>
                      <span className="ml-auto shrink-0 text-[10px] text-dim">
                        ×{count}
                        {inHand > 0 ? ' ·手' : ''}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
