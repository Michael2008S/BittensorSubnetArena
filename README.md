# Subnet Arena

**muShenZhen Ideathon** · [Watch the pitch · 3:02](https://subnet-arena.vercel.app/subnet-arena-roadshow-demo.mp4) · [Play online](https://subnet-arena.vercel.app/) · [60-second demo](#60-second-demo) · [中文介绍](#中文介绍)

[![Watch the Subnet Arena pitch · 3:02 ｜ 点击观看路演视频](docs/roadshow-cover.png)](https://subnet-arena.vercel.app/subnet-arena-roadshow-demo.mp4)

Who should win a ten-question contest? One miner gets nine right. Another answers only the two easiest questions and gets both right. **If you reward accuracy alone, the second miner wins.**

Subnet Arena is a browser game about incentive design in Bittensor subnets. Play as a miner, a validator or a subnet creator. Change how answers are scored, rerun the same tasks and see who gets paid. No account, wallet or GPU is required.

## 60-second demo

1. [Open the arena](https://subnet-arena.vercel.app/#simulate). Select **EN** if the interface opens in Chinese. Under **Preset**, choose **Accuracy only**. Click **Next round** once and click the purple **Selective** miner. Its score is 100 because the eight skipped questions never enter the denominator.
2. Open **Compare**. Set A to **Accuracy only** and B to **Coverage + audits**. Keep the default seed of **42**. Both simulations run for 100 rounds without waiting for playback.
3. Check the winner and the share of rewards going to **Selective**, **Copy** and **Random**. Expand **Four-way test** to try coverage and audits separately.

| 100 rounds · seed 42 | Accuracy only | Coverage + audits |
| --- | ---: | ---: |
| Winner | Selective | Honest |
| Selective rewards | 3,605 | 124 |
| Honest rewards | 2,595 | 4,255 |
| Share earned by risky strategies | 49.38% | 3.53% |
| Original correct answers as a share of all assigned questions | 48.17% | 48.17% |
| Reward-weighted quality | 50.73% | 81.31% |
| Winner’s share | 36.05% | 42.55% |
| Reward–contribution alignment | 58.03% | 85.00% |
| Efficiency | 72.86% | 69.42% |

**What changed?** Giving coverage 35% of the score and each validator a 50% audit probability shifted rewards toward original work. With the miners’ behavior fixed, they produced exactly the same number of correct answers. The winner took a larger share and efficiency fell. Try **Proportional** payouts to see whether that trade-off changes.

![Six mining strategies competing for rewards in Subnet Arena](docs/arena.png)

## Explore the game

| Mode | What to try |
| --- | --- |
| [Learn](https://subnet-arena.vercel.app/#learn) | Start with 1,000 credits, deploy a model, spot copied answers and design a reward rule. |
| [Free play](https://subnet-arena.vercel.app/#simulate) | Inspect scores, play at 1×–8× or step through the log. The initial 24-round sample resets to round one on first play or step. |
| [Workshop](https://subnet-arena.vercel.app/#build) | Tune weights, eligibility, audit budgets and payouts. Save a preset or try a custom scoring formula. |
| [Miner career](https://subnet-arena.vercel.app/#miner) | Choose models, hardware, concurrency and difficulty over 12 contracts. Compare net income with rank. |
| [Validator shift](https://subnet-arena.vercel.app/#validator) | Spend four credits on two reviews. Check what you missed and who you penalized by mistake. |
| [Daily challenge](https://subnet-arena.vercel.app/#daily) | Try the eight training challenges or solve the daily task, which changes at midnight Hong Kong time. |
| [Subnet replay](https://subnet-arena.vercel.app/#chain) | Compare recorded Finney or testnet incentive weights with three simulated payout rules. |

### Run your own experiment

- In the workshop, enable strategy evolution to let miners adapt every ten rounds. Stress-test a rule across five scenarios with the same 20 seeds each. Export the 100 results as JSON.
- Download the round log next to the leaderboard. Each row’s `id` indexes the `miners` array. In **History**, favorite a run, replay a round or import a file. The simulator recomputes imported rounds to check the results.
- Progress, presets, favorites, the last 12 experiments and two recent completed rules stay in browser storage. Changing browsers, origins or file paths can give you a separate history.

## Run locally

**Offline game:** Download [Subnet-Arena.html](Subnet-Arena.html) using GitHub’s **Download raw file** button and open it in Chrome. The [Chinese demo deck](Demo-Deck.html) is a separate, self-contained presentation.

**Local league and live queries:** The public demo includes bundled snapshots. For player accounts, server-verified rankings, player-created competitions and read-only block queries, run the local service with Node.js 26.7 and npm.

```sh
npm ci
npm run build
npm run community
```

Open [the local league](http://127.0.0.1:4190/#daily), create a player and save the login code. Use two browser profiles to compete. Fetching new blocks requires internet access.

### Development and tests

The frontend uses React, TypeScript and Vite. Use Node.js 22.18+ and npm. Run these commands from the repository root.

```sh
npm ci
npm run dev -- --port 5186 --strictPort
```

Open [the development server](http://127.0.0.1:5186/). In a second terminal, run the checks below. Browser tests use Playwright Core and a local Chrome installation.

```sh
npm test
npm run build
npm run test:browser -- --offline
npm run test:browser -- --motion
```

The build type-checks the source and produces `dist/` for static hosting and `Subnet-Arena.html` for offline use. Rebuild after editing the source. Test screenshots go to `test-results/`. Pixel art is drawn in [src/art.ts](src/art.ts). The build includes third-party licenses.

### Scope and references

The roles follow the [Bittensor documentation](https://www.bittensor.com/docs). Tasks, costs, detection probabilities and rewards are teaching assumptions. Replay uses recorded observations. All alternative payouts are simulated. The game performs no real mining, model inference, token transfers or consensus operations.

Further reading in Chinese: [Scoring](docs/design.md) · [Demo script](docs/demo.md) · [Mobile view](docs/phone.png) · [League setup](docs/社区联赛.md) · [Snapshot sources](docs/子网观测与回放.md) · [Roadmap and checks](docs/优化方案.md)

---

## 中文介绍

**muShenZhen Ideathon** · [观看路演视频 · 3:02](https://subnet-arena.vercel.app/subnet-arena-roadshow-demo.mp4) · [在线试玩](https://subnet-arena.vercel.app/) · [一分钟复现实验](#一分钟复现实验) · [English](#subnet-arena)

十道题，一名矿工答对九道，另一名只挑最简单的两道，全部答对。谁该赢？**只看已答题目的准确率，只答两题的矿工就赢了。**

Subnet Arena 是一款模拟 Bittensor 子网激励机制的策略游戏。你可以扮演矿工、验证者或子网创建者，调整评分规则，用同一批任务观察奖励流向。在线试玩无需账户、钱包或 GPU。

### 一分钟复现实验

1. [打开竞技场](https://subnet-arena.vercel.app/#simulate)，选择「仅看准确率」，点击「下一轮」。点开紫色的 Selective，看看它为什么能拿到 100 分。它跳过的八道题没有计入分母。
2. 打开「对比实验」，A 选「仅看准确率」，B 选「覆盖率与隐藏测试」。保持默认种子 **42**，可直接查看两场各 100 轮的结果，无需等待动画。
3. 对照冠军和 Selective、Copy、Random 三类策略合计获得的奖励占比。展开「四组对照」，分别检验覆盖率和抽查的作用。

| 100 轮汇总 | 仅看准确率 | 覆盖率与隐藏测试 |
| --- | ---: | ---: |
| 冠军 | Selective | Honest |
| Selective 奖励 | 3,605 | 124 |
| Honest 奖励 | 2,595 | 4,255 |
| 原创答对率 | 48.17% | 48.17% |
| 奖励加权质量 | 50.73% | 81.31% |
| 风险奖励占比 | 49.38% | 3.53% |
| 奖励集中度 | 36.05% | 42.55% |
| 贡献匹配度 | 58.03% | 85.00% |
| 运行效率 | 72.86% | 69.42% |

**发生了什么变化？** 覆盖率占评分的 35%，每位验证者有 50% 的概率抽查。奖励更贴近原创贡献，但矿工行为固定，原创答对率仍为 48.17%。冠军份额增加，运行效率下降。试试把奖励分配改为「按得分比例」，观察这两项指标如何变化。以上结果仅适用于这组模拟条件。

### 玩法导览

| 模式 | 可以做什么 |
| --- | --- |
| 学习闯关 | 用 1,000 点预算选择子网、模型与算力。运行任务、升级策略、评估提交、识别复制行为，最后在工坊完成激励设计挑战。 |
| 模拟竞技场 | 观察六类矿工在 100 轮中的表现。支持单步、暂停、1× 至 8× 播放和大屏展示。点角色看本轮算分，点日志的「全部记录」可逐轮展开。 |
| 机制工坊 | 设置任务场景、四项权重、抽查率、验证者数量、风险策略占比、随机种子和奖励分配方式。即时预演，命名后保存为本地预设，或直接应用到竞技场。 |
| 矿工经营 | 经营 12 期，选择模型、算力、并发和任务难度，查看净收益、成就、模型图鉴和赛季余额。 |
| 验证者值班 | 用 4 点预算复核两份答卷，提交判定后查看误判、漏判与支出。 |
| 每日挑战 | 香港时间每天零点更换任务，可参加八关机制训练。本机联赛支持玩家账户、每日榜、月榜和总榜。 |
| 子网观测 | 读取 Finney 或测试网指定区块，并用三种游戏分配规则回放 Incentive 权重。 |

从角色首页点击「自由模拟」进入 24 轮预演。「开始模拟」和首次单步均从第 1 轮开始。编辑参数会暂停播放并按新规则重算预演，完成第 100 轮后改参数将回到 24 轮预演。预设下拉菜单会载入整套参数。滑动某一权重时，其余权重按比例调整，总和保持 100%。

排行榜旁的下载按钮可导出当前规则、矿工顺序和逐轮 JSON。每行的 `id` 对应 `miners` 数组下标。

[查看设计与评分说明](docs/design.md) · [查看 3 分半演示流程](docs/demo.md) · [查看手机界面](docs/phone.png)

### 本机部署与进阶玩法

在 GitHub 下载 [Subnet-Arena.html](Subnet-Arena.html) 原始文件，用 Chrome 打开即可离线游玩。另有独立的[中文路演 Demo Deck](Demo-Deck.html)，同样可下载后打开。

公网版内置历史快照。账户、服务端复算排名、玩家自建赛和实时区块查询需要启动本机服务。

1. 使用 Node.js 26.7 和 npm，在项目目录运行 `npm ci`、`npm run build`、`npm run community`。服务默认绑定本机 127.0.0.1，打开[联赛首页](http://127.0.0.1:4190/)。
2. 在「每日挑战」创建玩家账户并保存登录码。可使用两个浏览器配置文件在本机联赛中分别参赛。具体步骤见[联赛部署与数据管理](docs/社区联赛.md)。
3. 「机制工坊」中选择「策略进化」，再应用到竞技场。每十轮按上期结果重算策略选择。比赛结束后展开「每十轮策略变化」。
4. 在「快速对比」里运行「当前机制压力测试」，以相同 20 个种子分别测试原方案、高风险人口、低预算、检测误差与策略进化，导出 JSON 查看 100 场结果。
5. 在「实验历史」收藏记录，可在刷新后按指定轮次回放。导出文件包含所有已完成轮次。导入时游戏逐轮重新计算并核对结果。
6. 查看[主网与测试网快照](docs/子网观测与回放.md)和[优化方案](docs/优化方案.md)。点击顶部 EN 或中文切换界面。

### 本地开发

使用 Node.js 22.18+ 和 npm，项目使用 React、TypeScript 与 Vite。

```sh
npm ci
npm run dev -- --port 5186 --strictPort
```

访问 [本地竞技场](http://127.0.0.1:5186/)。开发服务仅监听 127.0.0.1。

```sh
npm test
npm run build
npm run test:browser -- --offline
```

- 构建先执行类型检查，再生成可静态托管的 dist 目录和可双击打开的 Subnet-Arena.html。修改源码后请重新构建单文件。
- 浏览器回归测试使用已安装的 Google Chrome 和 playwright-core，在临时浏览器环境中运行。离线参数会切断测试页面的网络连接。启动开发服务后，使用 `npm run test:browser -- --motion` 可验证开发版和正常动画。测试截图写入 test-results。
- 学习进度、命名预设、最近 12 条实验、收藏记录与近期两套已完成规则保存在当前浏览器的 localStorage。切换浏览器、网址或文件路径可能会看到独立进度。学习余额与竞技场奖励分别计算。浏览器若限制存储，页面会提示。
- 查询实时区块和打开外部文档需要联网。构建包附带第三方许可，场景和角色由 src/art.ts 在像素网格上绘制。

### 适用范围

项目借用 [Bittensor 官方文档](https://www.bittensor.com/docs) 中矿工提供服务、验证者评分、子网开发者设计激励的分工。具体题量、策略、检测概率、算力、成本、积分和分配公式均为教学假设。没有调用真实模型或执行真实挖矿，没有实现链上共识、代币结算或生产环境的作弊检测。验证报告只能说明模拟实现与设定一致。
