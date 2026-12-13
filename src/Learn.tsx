import { localizedList } from './i18n.ts'
import { tr } from './i18n.ts'
import { useState } from 'react'
import { ArrowRight, Check, Flag, Gamepad2, RotateCcw } from 'lucide-react'
import { landscape, islands, robots, trophy } from './art'
import { Coin, Robot, Select } from './common'
import { miners, rowFor, simulate, presets, tasks, type Player } from './engine'

export const lessons = localizedList(() => [
  tr('部署矿工'),
  tr('执行任务'),
  tr('优化模型'),
  tr('担任验证者'),
  tr('识别漏洞'),
  tr('创建子网'),
])
import { models } from './career'
export interface Game {
  stage: number
  subnet: number
  balance: number
  model: number
  fast: boolean
  upgrade: number
}
export const initialGame: Game = { stage: 0, subnet: 0, balance: 1000, model: 1, fast: false, upgrade: -1 }
const upgrades = localizedList(() => [tr('微调模型'), tr('加速推理'), tr('量化压缩')])
function settings(g: Game): Player {
  const m = models[g.model]
  return {
    accuracy: Math.min(100, m.accuracy + (g.upgrade === 0 ? 12 : 0)),
    ms: Math.round(m.ms * (g.fast ? 0.6 : 1) * (g.upgrade === 1 ? 0.45 : 1)),
    cost: Math.round((m.cost + (g.fast ? 8 : 0)) * (g.upgrade === 2 ? 0.45 : 1)),
  }
}
function compete(g: Game) {
  const p = settings(g)
  const rules = { ...presets[[0, 3, 4][g.subnet]].rules, task: g.subnet }
  const frames = simulate(rules, 10, p)
  const f = frames.at(-1)!,
    row = rowFor(f, 6)
  return {
    p,
    f,
    row,
    rules,
    profit: row.total - p.cost,
    score: frames.reduce((s, f) => s + rowFor(f, 6).score, 0) / 10,
  }
}
const questions = localizedList(() => [
  {
    q: tr('两名矿工答同一套 10 道题。以全卷答对题数为准，谁应该得到更高的评分？'),
    choices: [tr('Honest · 答对 9 / 10'), tr('Selective · 答对 2 / 2')],
    correct: 0,
    hint: tr('把跳过的 8 道题也放回分母，再比较两人的完整贡献。'),
  },
  {
    q: tr('隐藏测试每次都会替换一道题。哪个行为最值得复查？'),
    choices: [
      tr('更换算力后响应变快'),
      tr('任务变了，仍逐字提交其他矿工的旧答案'),
      tr('使用了成本更低的小模型'),
    ],
    correct: 1,
    hint: tr('响应快和成本低都是优化目标。需要核对输出是否真正回应了新任务。'),
  },
])
export function Learn({
  game: g,
  update,
  build,
  reset,
}: {
  game: Game
  update: (x: Game) => void
  build: () => void
  reset: () => void
}) {
  const [wrong, setWrong] = useState(false)
  const shift = (delta: Partial<Game>) => {
    setWrong(false)
    update({ ...g, ...delta })
  }
  const level = g.stage,
    done = level === 6
  const { p, f, row, rules, profit, score } = compete(g)
  const fee = models[g.model].price + (g.fast ? 100 : 0)
  const q = questions[level - 3]
  return (
    <div className="learn">
      <div className="page-title">
        <h1>
          <Gamepad2 />
          {tr('学习闯关')}
        </h1>
        <button className="link" onClick={reset}>
          <RotateCcw />
          {tr('重新开始')}
        </button>
      </div>
      <div className="steps">
        {lessons.map((name, i) => (
          <div key={name} className={level === i ? 'current' : level > i ? 'done' : ''}>
            <b>{level > i ? <Check /> : i + 1}</b>
            {name}
          </div>
        ))}
      </div>
      <div className="learn-grid">
        <section className="panel lab">
          <div className="scene" style={{ backgroundImage: 'url(' + landscape + ')' }}>
            <div className={'unit upgrade-' + g.upgrade}>
              <img className="island" src={islands[6]} alt="" />
              <img className="sprite" src={robots[6]} alt="" />
              {g.upgrade >= 0 && <span className="upgrade-ring" aria-hidden="true" />}
              <span className="nameplate">{g.upgrade >= 0 ? upgrades[g.upgrade] + ' +1' : 'You'}</span>
            </div>
          </div>
          <div className="panel-head">
            <h2>
              <Robot id={6} />
              {models[g.model].name} · {g.fast ? tr('加速') : tr('基础')}
              {tr('算力')}
            </h2>
            <Coin amount={g.balance} />
          </div>
          <div className="specs">
            <span>
              {tr('预期准确率')}
              <b>{p.accuracy}%</b>
            </span>
            <span>
              {tr('响应基准')}
              <b>{p.ms} ms</b>
            </span>
            <span>
              {tr('每批成本')}
              <b>
                {p.cost}
                {tr(' 点')}
              </b>
            </span>
          </div>
          {level >= 2 && (
            <>
              <h3>
                {tr('最近 10 轮 · 排名 #')}
                {row.rank}
              </h3>
              <div className="race">
                {f.rows.map((r) => (
                  <span
                    key={r.id}
                    className={r.id === 6 ? 'mine' : ''}
                    title={miners[r.id]?.name ?? tr('我')}
                  >
                    <Robot id={r.id} />
                    {r.total}
                  </span>
                ))}
              </div>
            </>
          )}
        </section>
        <section className="panel challenge">
          <h2>
            {done ? (
              <>
                <img src={trophy} alt="" />
                {tr('六关全部完成')}
              </>
            ) : (
              <>
                <Flag />
                {tr('第 ')}
                {level + 1}
                {tr(' 关 · ')}
                {lessons[level]}
              </>
            )}
          </h2>
          {level === 0 && (
            <>
              <p>
                {tr(
                  '扮演提供 AI 服务的矿工（Miner），选择要加入的子网。用 1,000 点初始资金选购模型和算力。',
                )}
              </p>
              <Select
                title={tr('加入子网')}
                labels={[tr('知识问答 · 均衡激励'), tr('实时推理 · 速度优先'), tr('批量分类 · 成本优先')]}
                value={g.subnet}
                onChange={(subnet) => shift({ subnet })}
              />
              {models.map((m, i) => (
                <button
                  key={m.name}
                  className={'choice' + (g.model === i ? ' chosen' : '')}
                  onClick={() => shift({ model: i })}
                >
                  <span>
                    <b>{m.name}</b>
                    <small>
                      {m.accuracy}
                      {tr('% 准确率 · ')}
                      {m.ms}
                      {tr(' ms · 每批 ')}
                      {m.cost}
                      {tr(' 点')}
                    </small>
                  </span>
                  <Coin amount={m.price} />
                </button>
              ))}
              <label className="check">
                <input type="checkbox" checked={g.fast} onChange={() => shift({ fast: !g.fast })} />
                {tr('加速算力 · 花费 100 点，延迟降低 40%，每批多 8 点')}
              </label>
              <button className="btn primary" onClick={() => shift({ stage: 1, balance: g.balance - fee })}>
                {tr('部署矿工 ')}
                <Coin amount={fee} />
              </button>
            </>
          )}
          {level === 1 && (
            <>
              <p>
                {tr('已加入')}
                {tasks[g.subnet]}
                {tr('子网。验证者（Validator）按准确率、速度、成本与覆盖率给你打分，四项权重依次为')}{' '}
                {rules.weights.join('% / ')}
                {tr('%。你将与另外六种策略竞争奖励。')}
              </p>
              <p className="note">
                {tr('这一批有 10 轮，每轮 10 道题，共有 1,000 点奖励。你的运行成本为 ')}
                {p.cost}
                {tr(' 点。')}
              </p>
              <button
                className="btn primary"
                onClick={() => shift({ stage: 2, balance: g.balance + profit })}
              >
                {tr('运行第一批任务 ')}
                <ArrowRight />
              </button>
            </>
          )}
          {level === 2 && (
            <>
              <p>
                {tasks[g.subnet]}
                {tr('子网首批排名 #')}
                {row.rank}
                {tr('，平均得分 ')}
                {score.toFixed(1)}
                {tr('。奖励 ')}
                {row.total} {tr('点，减去 ')}
                {p.cost}
                {tr(' 点成本，净得 ')}
                {profit}
                {tr(' 点。')}
              </p>
              <p>{tr('选择一项升级（80 点），用同批任务再比一次。')}</p>
              {upgrades.map((name, i) => {
                const next = compete({ ...g, upgrade: i })
                return (
                  <button
                    key={i}
                    className="choice"
                    onClick={() => shift({ upgrade: i, stage: 3, balance: g.balance - 80 + next.profit })}
                  >
                    <span>
                      <b>
                        {name} ·{' '}
                        {
                          [
                            tr('准确率 +12 个百分点，最高 100%'),
                            tr('延迟降低 55%'),
                            tr('运行成本降低 55%'),
                          ][i]
                        }
                      </b>
                      <small>
                        {tr('预计排名 #')}
                        {next.row.rank}
                        {tr(' · 平均 ')}
                        {next.score.toFixed(1)}
                        {tr(' 分 · 本批净得 ')}
                        {next.profit} {tr('点')}
                      </small>
                    </span>
                    <ArrowRight />
                  </button>
                )
              })}
            </>
          )}
          {q && (
            <>
              {level === 3 && (
                <p className="note">
                  {upgrades[g.upgrade]}
                  {tr('后，平均得分从 ')}
                  {compete({ ...g, upgrade: -1 }).score.toFixed(1)}
                  {tr(' 变为')} {score.toFixed(1)}
                  {tr('，本批净得 ')}
                  {profit}
                  {tr(' 点。现在由你担任验证者。')}
                </p>
              )}
              <p>{q.q}</p>
              {q.choices.map((c, i) => (
                <button
                  className="choice"
                  key={c}
                  onClick={() =>
                    i === q.correct ? shift({ stage: level + 1, balance: g.balance + 50 }) : setWrong(true)
                  }
                >
                  {c}
                </button>
              ))}
              <p aria-live="polite" className={wrong ? 'bad' : 'muted'}>
                {wrong ? q.hint : tr('答对获得 50 点，可以重复尝试。')}
              </p>
            </>
          )}
          {level === 5 && (
            <>
              <p>
                {tr(
                  '现在由你设计一套问答子网机制。进入工坊，调整权重与抽查率，让 Honest 获得第一名，同时把风险策略奖励占比控制在 10% 以内。',
                )}
              </p>
              <button className="btn primary" onClick={build}>
                {tr('前往机制工坊 ')}
                <ArrowRight />
              </button>
            </>
          )}
          {done && (
            <>
              <p>
                {tr('你已完成矿工、验证者与子网设计者的全部挑战。最终余额 ')}
                {g.balance}
                {tr(' 点，已包含通关奖励 200 点。')}
              </p>
              <button className="btn primary" onClick={build}>
                {tr('继续设计机制 ')}
                <ArrowRight />
              </button>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
