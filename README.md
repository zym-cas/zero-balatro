# 归零小丑牌 · Zero-Balatro

移动端优先（Mobile-First）的数学肉鸽网页游戏：**《小丑牌》式 `CHIPS × MULT` 数值雪球** ×
**Zym 真实符号演算**。

屏幕中央是一条一元表达式 $E(x)$。鼠标 / 拇指点选 12 张**真实数学算子牌**去拆解它，
顶部 5 张**定理小丑牌**从左到右连环弹跳乘算；把公式打成**严格等价于 `0`** 时引爆
**【ZERO!】**（本步 ×2、返还 1 步、立刻刷新下一条公式继续连杀），在 5 步内炸穿盲注目标分。

纯静态站点，零后端，可直接发布到 GitHub Pages。

---

## 快速开始

```bash
npm ci
npm run dev            # http://localhost:5173
```

首次运行前若 `vendor/zym-wasm/` 为空，需要重建浏览器端 wasm 产物：

```bash
# 默认读取 ../zym/crates/zym-wasm，可用 ZYM_WASM_DIR 覆盖
ZYM_WASM_DIR=/path/to/zym/crates/zym-wasm npm run build:wasm
```

`vendor/zym-wasm/` **已提交**，所以从 GitHub 克隆后直接 `npm ci && npm run build` 即可，
不需要 Rust 工具链，也不需要访问私有 `zym` 仓库。

```bash
npm run build          # 产出 dist/（相对路径，适配 Pages 子路径）
npm run preview        # 本地预览 dist/
npm test               # 88 个测试（含直接加载真实 zym-wasm 的集成测试 + 800ms 熔断测试）
npm run typecheck      # tsc --noEmit
```

调试入口：访问 `?debug=1` 会把 `window.__ZB__ = { store, client }` 暴露出来，
供端到端冒烟测试直接注入公式/手牌。正常访问时完全不存在。

---

## 玩法

| 概念 | 规则 |
| --- | --- |
| 初始金币 | `$6` |
| 小丑槽位 | 5（点小丑牌可左移 / 右移 / 出售） |
| 初始牌库 | 14 张：一阶求导 ×3、代数约分 ×2、通分合流 ×2、零点狙击 ×2、富氏坍缩 ×2、三角配对 ×1、二阶重导 ×1、指数中和 ×1 |
| 单关 | 5 步、3 次换牌、手牌上限 5（每次出牌 / 换牌自动补满；抽空自动洗回弃牌堆） |
| 每步计分 | `CHIPS = 牌面 + ΔC × 25`，`MULT = 牌面`；ΔC ≤ 0 的空转步按 `10 × 1` 结算 |
| 点牌交互 | 单击抬起并预演（Ghost Preview），再点同一张或按「确认打出」；**点公式舞台空白处取消选中**；结算弹跳期间**点屏幕任意处快进** |
| 内置规则 | 标题页「游戏规则」/ 战斗顶栏 `?` 打开规则面板：算分公式、ZERO、三种反噬、12 张牌一句话、商店 |
| ZERO! | 本步总分 ×2、返还 1 步、`zeroStreak + 1`、立刻生成新公式 |
| 过关奖励 | 小盲 `$4` / 大盲 `$5` / Boss `$7`，每剩 1 步额外 `+$1` |

盲注曲线：Ante 1 `300 / 500 / 800`、Ante 2 `1400 / 2400 / 4000`、Ante 3 `7500 / 13000 / 22000`，
通关 Ante 3 后可进入 Ante 4+ 无尽模式（×2.6 / Ante 递增）。

三张 Boss：

* **指数迷雾**：公式必含 $e^x$ 结构（纯求导打不干净）。
* **奇点雷区**：公式必带 $(x-1)$ 或 $(x+1)$ 可去分母，一阶求导基础倍率减半。
* **泰勒逆风**：每走 1 步未归零，公式末尾被追加 $+\sin^2x+\cos^2x$（等价 +1，复杂度飙升）。

---

## 技术栈

Vite 8 · React 19 · TypeScript 7 · Tailwind CSS v4 · `motion/react` · `lucide-react` ·
KaTeX · Vitest 5 · 自建 `zym-wasm`（`wasm32-unknown-unknown` + `--target web`）。

### 目录

```
.github/workflows/deploy.yml   GitHub Pages 自动构建发布
scripts/build-wasm.mjs         从 $ZYM_WASM_DIR 构建 --target web 到 ./vendor/zym-wasm
vendor/zym-wasm/               可提交的浏览器 wasm 产物（含 BUILD-INFO.json）
src/engine/
  protocol.ts                  主线程 <-> Worker 消息协议
  zymAdapter.ts                Zym 真实导出适配 + 结构化复杂度解析器
  zym.worker.ts                唯一持有 ZymContext 的 Worker
  workerClient.ts              preview 最新覆盖 + 800ms 熔断 + 静默重启
  generator.ts                 mulberry32 确定性 PRNG + 逆向加壳构造器 + 模板池
  bigScore.ts                  大数格式化
  audio.ts                     WebAudio 五声音阶合成器
src/game/
  types.ts cards.ts jokers.ts blinds.ts scoring.ts store.ts
src/ui/
  TopBar JokerTray FormulaStage HandBar ShopSheet ResultModal Latex
src/styles/theme.css           双主题 tokens + KaTeX 自适应 + 关键帧
```

---

## zym-wasm 集成说明（API 审计与适配，全部为真实导出）

审计对象：`$ZYM_WASM_DIR/src/{lib,context,expr,error}.rs` 与产出的 `zym_wasm.d.ts`。

**实际使用到的真实导出**

* `ZymContext`: `new(shards)`、`symbols`、`parse`、`integer`、`assumePositive`、
  `clearAssumptions`、`stats`
* `ZymExpr`: `add/sub/mul/div/pow/neg`、`diff`、`seriesTerms`、`integrate`、`limit`、
  `subs`、`xreplace`、`cancel`、`ratNormal`、`together`、`factor`、`factorList`、
  `asNumerDenomFlat`、`fu`、`trigsimp`、`simplify`、`simplifyFast`、`expand`、`powsimp`、
  `refine`、`solve`、`polyCoeffs`、`evalfMp`、`asRealImag`、`isZeroSymbolic`、
  `toInfix`、`toLatex`、`freeSymbols`、`free()`

**适配清单（`src/engine/zymAdapter.ts` 中以 `ADAPTATION:` 标注）**

1. **判零**：`isZeroSymbolic()` 只做结构零 + `ratNormal` 零，**不**做三角归一。
   因此 `sin²x+cos²x−1` 需要先经过一次 Zym 归一化（`simplify` / `fu` / `trigsimp` /
   `expand`），再对归一化结果调用 `isZeroSymbolic` 作为**唯一裁判**。
   全程没有 `toString() === "0"` 这种判定。
2. **奇偶性**：无专用导出。用 `E(x) − E(−x) ≡ 0 ⇒ even`、`E(x) + E(−x) ≡ 0 ⇒ odd`，
   且**强制在未挂载 `x>0` 的普通上下文里计算**（否则 `−x` 与正数假设冲突）。
3. **`x > 0` 动态假设层**：`assumePositive` 必须在符号创建前调用，且符号属性不可变、
   `clearAssumptions` 不会回收已 intern 的符号。因此适配层维护**两个上下文**
   （普通 / `x>0`），购买「正实数公理」时切到正数上下文，出售时切回，天然实现挂载/卸载。
4. **`Factor` 的分母保全**：`factorList` 只接受多项式，因此先 `cancel` + `asNumerDenomFlat`
   拆出分子/分母，只对分子因式分解，最后把结果除以原分母。
5. **泰勒截断**：`seriesTerms` 不带 `O(...)`；若结果不是多项式（`polyCoeffs` 抛错，
   例如 `1/x`、`√x`、`ln x`），或 `E(0)` 非有限，则判定为极点/支点并拒绝。
6. **指数中和**：Zym 的 `simplify` 不会合并带加法指数的 `exp`。适配层把每个 `exp(u)`
   子式 `xreplace` 成恒等的 `e^u` 后再 `powsimp(true)`，从而精确消去 `e^x·e^{-x}`。
7. **积分极点守卫**：先 `cancel` 并求分母根；若根落在 `[-1,1]` 内即判 `pole`，
   绝不因为被积函数是奇函数就抄近路判 0（`∫₋₁¹ dx/x` 黎曼意义下发散）。
8. **`subs` 的容器身份**：zym-wasm 的 Rust 侧通过 `constructor.name === "ZymExpr"`
   识别 wrapper。打包器压缩类名会让 `subs()` 等数组接口静默失效，因此
   `build-wasm.mjs` 在产物末尾固定 `Object.defineProperty(ZymExpr, "name", …)`。

**构建 profile**：`--no-default-features --features calculus`。
`--no-default-features` 会同时编译掉 `series/limit/integrate`（三张审判类算子牌依赖它们），
所以只把 `calculus` 打开，Gröbner 与默认特性仍然关闭。可用 `ZYM_WASM_FEATURES` 覆盖。

**复杂度标定**：$C(E)$ 严格按 $N_x + N_{alg} + 3N_{trans} + 3·\mathbb{I}(\text{hasVarDenom})$
计算（Zym 未向 JS 暴露 AST，故用引擎自己打印的中缀文本做递归下降解析，而非正则计数）。
规格书中的三角恒等壳 $\sin^2x+\cos^2x-1$ 单项权重就是 25，会被 `[5,22]` 的窗口直接拒掉，
所以生成器的 Ante 区间标定为 `6–14 / 10–20 / 14–30`，硬上限 34；运行时熔断阈值仍是 `C>80`
或文本 > 600 字符。

**内存**：Worker 每 120 次演算重建一次 `ZymContext`（arena 是 hash-consed、只增不减），
所有中间 `ZymExpr` 句柄都在 `finally` 中 `free()`；`npm test` 里有 200 次连续演算的
零泄漏审计。

---

## 800 ms 熔断 & 最新覆盖

* `preview` 请求带世代号：新预览一发，旧预览立即作废（既不闪旧数据，也不会误触发熔断）。
* 任意计算超过 800 ms → `terminate()` Worker，用缓存好的 wasm 字节重建，
  再把主线程保存的公式 `setFormula` 回去；本次请求返回 `status: 'timeout'`。
* wasm 字节只在主线程下载一次（5.2 MB），重启不重复下载。
* `src/engine/__tests__/workerClient.test.ts` 用一个注入的假 Worker **真实跑通**这条路径：
  预览挂起 → 超时 → 旧 Worker 被 `terminate` → 起新 Worker → 自动 `setFormula` 恢复现场；
  同时断言生产预算常量就是 `800`。

---

## 体积（最近一次构建）

| 产物 | 原始 | gzip |
| --- | --- | --- |
| `zym_wasm_bg.wasm` | 5,491,416 B (5.24 MiB) | 2,286,539 B (2.18 MiB) |
| 主 JS chunk | 673,359 B | 211,204 B |
| Worker chunk | 18,935 B | 6,545 B |
| zym-wasm glue | 60,318 B | 10,376 B |
| CSS | 61,895 B | 11,962 B |
| `dist/` 合计 | 7.3 MB | — |

---

## 部署到 GitHub Pages

推送到 `main` 即触发 `.github/workflows/deploy.yml`：

```
npm ci → tsc --noEmit → npm test → npm run build → upload-pages-artifact@v3 → deploy-pages@v4
```

`vite.config.ts` 使用 `base: './'`，因此 `/`、`/<repo>/` 甚至本地文件目录都能直接跑
（已用 `http://127.0.0.1:4177/my-repo/` 子路径实测）。
