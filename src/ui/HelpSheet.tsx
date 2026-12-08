import { motion } from 'motion/react';
import { X } from 'lucide-react';
import { gameStore } from '../game/store';
import { Latex } from './Latex';

interface Props {
  open: boolean;
}

export function HelpSheet({ open }: Props) {
  if (!open) return null;
  return (
    <div
      className="absolute inset-0 z-[70] flex items-end justify-center bg-black/60 backdrop-blur-[2px]"
      onClick={() => gameStore.closeHelp()}
      role="presentation"
      data-testid="help-sheet"
    >
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 34 }}
        className="flex max-h-[90%] w-full flex-col overflow-hidden rounded-t-2xl border-t border-line"
        style={{ background: 'var(--board-bg)' }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="游戏规则"
      >
        <div className="flex items-center gap-2 px-3 pb-2 pt-3">
          <div>
            <div className="text-[14px] font-black tracking-wide">游戏规则</div>
            <div className="text-[9px] text-dim">30 秒看懂：怎么算分、怎么归零、怎么过关</div>
          </div>
          <button
            type="button"
            aria-label="关闭规则"
            className="btn ml-auto h-7 w-7 rounded-lg p-0"
            onClick={() => gameStore.closeHelp()}
            data-testid="help-close"
          >
            <X size={14} />
          </button>
        </div>

        <div className="sheet-scroll min-h-0 flex-1 px-3 pb-[calc(env(safe-area-inset-bottom,0px)+12px)]">
          <Section n="1" title="目标">
            屏幕中央是一条公式 <Latex tex="E(x)" />。用底部 5 张<strong>算子牌</strong>改写它，
            在 <strong>5 步</strong>内把本关分数打到顶部进度条的目标分。牌用光/步数用光就失败。
          </Section>

          <Section n="2" title="每步怎么算分">
            每打出一张牌，Zym 会精确地改写公式，并算出<strong>复杂度 C</strong>（越乱越大）。
            <ul className="mt-1 space-y-1">
              <li>
                ① <span className="text-cyan">CHIPS</span> = 牌面 CHIPS{' '}
                <span className="text-faint">＋</span> <strong>ΔC × 25</strong>
                （ΔC = 旧 C − 新 C，化简越多加得越多）
              </li>
              <li>
                ② <span className="text-gold">MULT</span> = 牌面 MULT
              </li>
              <li>
                ③ 本步得分 = <span className="text-cyan">CHIPS</span> ×{' '}
                <span className="text-gold">MULT</span>
              </li>
              <li>
                ④ 若这步<strong>没有任何化简</strong>（ΔC ≤ 0 且没归零），只按 <strong>10 × 1</strong>{' '}
                结算 —— 铺垫步不亏光，但也别指望它。
              </li>
            </ul>
            <div className="mt-1.5 rounded-lg border border-line bg-panel/60 p-2 text-[10px] leading-snug">
              <div className="mb-1 text-[9px] font-bold tracking-widest text-faint">算例</div>
              <div className="flex items-center gap-1 text-[11px]">
                <Latex tex="\frac{x^{2}-1}{x-1}" />
                <span className="text-faint">— Cancel →</span>
                <Latex tex="x+1" />
              </div>
              <div className="mt-1 text-dim">
                C 9 → 2，ΔC = 7；CHIPS = 45 + 7×25 = 220；MULT = 3；本步 <strong className="text-ink">660</strong> 分。
              </div>
            </div>
          </Section>

          <Section n="3" title="ZERO!（核心爽点）">
            把公式化成<strong>严格等于 0</strong>（Zym 精确判定，不是近似）：
            <ul className="mt-1 space-y-0.5">
              <li>· 本步分数 <strong>×2</strong>；</li>
              <li>· <strong>返还这一步</strong>（步数不减），可以一直连杀；</li>
              <li>· 立刻换成下一条新公式继续打。</li>
            </ul>
          </Section>

          <Section n="4" title="会反噬的三种情况">
            <ul className="space-y-1">
              <li>
                · <strong className="text-red">极点 / 发散</strong>（如 1/x 在 x=0、x² 的极限）：
                公式回滚、扣 1 步、本步 0 分。
              </li>
              <li>
                · <strong className="text-red">0/0 可去奇点</strong>（如未约分就狙击 (x²−1)/(x−1) 的 x=1）：
                有「洛必达护身符」时免扣步、免费约分并 +15 MULT；没有就同样反噬。
              </li>
              <li>
                · <strong className="text-dim">非初等积分</strong>（如 e^(−x²)）：不扣分也不改写，
                只算一次空转步（10 × 1）。
              </li>
            </ul>
          </Section>

          <Section n="5" title="12 张算子牌一句话">
            <div className="grid gap-1">
              {CARD_HINTS.map(([glyph, name, text]) => (
                <div key={name} className="flex gap-1.5 rounded-md border border-line/70 px-1.5 py-1">
                  <span className="w-[52px] shrink-0 text-[10px] font-bold text-gold">{glyph}</span>
                  <span className="w-[62px] shrink-0 text-[10px] font-bold">{name}</span>
                  <span className="min-w-0 flex-1 text-[9px] leading-tight text-dim">{text}</span>
                </div>
              ))}
            </div>
          </Section>

          <Section n="6" title="小丑牌与商店">
            <ul className="space-y-0.5">
              <li>· 顶部 5 个槽位是<strong>定理小丑牌</strong>，每步<strong>从左往右</strong>依次触发（点它可看详情/换序/出售）。</li>
              <li>· 过关进商店：买小丑牌（$5–8）、买算子手册（$4，+15 CHIPS / +1 MULT）、买新算子牌（$3）。</li>
              <li>· 每剩 1 步额外奖励 $1；换牌 3 次，用来把没用的牌换掉。</li>
              <li>· 打不过可以先铺垫：把公式改成奇函数（等积分斩杀）、纯常数（等求导归零）、或凑 sin²+cos² 再 Fu。</li>
            </ul>
          </Section>

          <div className="mt-2 rounded-lg border border-cyan/30 bg-cyan/5 p-2 text-[10px] leading-snug text-dim">
            <strong className="text-cyan">看不懂某张牌？</strong>{' '}
            卡面左下是 CHIPS、右下是 MULT；在商店里点手册能看到完整说明。
            归零判定、求导、积分全部由 zym-wasm 真实符号引擎计算，没有查表或近似。
          </div>
          <div className="h-2" />
        </div>
      </motion.div>
    </div>
  );
}

function Section({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <section className="mt-2 rounded-xl border border-line bg-panel/50 p-2.5">
      <div className="mb-1 flex items-center gap-1.5">
        <span className="flex h-[15px] w-[15px] items-center justify-center rounded-full bg-cyan/15 text-[9px] font-black text-cyan">
          {n}
        </span>
        <span className="text-[11px] font-extrabold tracking-wide">{title}</span>
      </div>
      <div className="text-[10px] leading-relaxed text-dim">{children}</div>
    </section>
  );
}

const CARD_HINTS: Array<[string, string, string]> = [
  ['d/dx', '一阶求导', '降一次；纯常数直接变 0（额外 ×1.5）'],
  ['d²/dx²', '二阶重导', '再降一次；若因此归零 +10 MULT'],
  ['O(x⁴)', '泰勒截断', '在 0 处截到 3 阶，专剥 eˣ / sin / ln 外壳'],
  ['e⁻ˣ', '指数中和', '乘 e⁻ˣ 并精确合并，消掉 eˣ 因子'],
  ['Cancel', '代数约分', '约掉分子分母公因式，破分母护甲'],
  ['Together', '通分合流', '先通分再约分，多段分式一步坍缩'],
  ['Factor', '零积坍缩', '因式分解后只留最简的一个因式（分母保留）'],
  ['x=c', '零点狙击', '选 c：E(c)=0 就剥掉 (x−c)，+4 MULT；i 需通行证'],
  ['+cos²', '三角配对', '白送 +cos²x 或 +sin²x；每条公式前 2 次不耗步'],
  ['Fu', '富氏坍缩', '三角恒等式整体重写，常一步归零'],
  ['∫₋₁¹', '奇偶积分', '奇函数积分为 0 → ZERO；跨极点会反噬'],
  ['lim∞', '无穷极限', '极限为 0 → ZERO；非零则减去渐近线'],
];
