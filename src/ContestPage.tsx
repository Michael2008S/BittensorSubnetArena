import { useState, useEffect } from 'react'
import { Config, Select } from './common'
import { contestVersion, daily, scoreMechanism, todayHK } from './contest'
import { miners, payoutNames, standard, tasks, validRules, type Rules, type Scheme } from './engine'
type Props = { saved: Scheme[]; guide: (rules: Rules) => void }
export function ContestPage(props: Props) {
  const [day, setDay] = useState(todayHK())
  useEffect(() => {
    const timer = setInterval(() => setDay(todayHK()), 10000)
    return () => clearInterval(timer)
  }, [])
  return <Daily key={day} day={day} {...props} />
}
function Daily({ day, guide, saved }: Props & { day: string }) {
  const env = daily(day)
  const [rules, set] = useState(standard)
  const key = contestVersion + '-' + day
  const [best, record] = useState(() => {
    try {
      const old = JSON.parse(localStorage.getItem(key) ?? 'null')
      if (validRules(old)) return scoreMechanism(env, old)
    } catch {}
    return null
  })
  const [result, show] = useState<ReturnType<typeof scoreMechanism> | null>(null)
  const [error, warn] = useState(false)
  function submit() {
    if (day !== todayHK()) return
    const next = scoreMechanism(env, rules)
    show(next)
    if (!best || next.score > best.score) {
      record(next)
      try {
        localStorage.setItem(key, JSON.stringify(next.rules))
        warn(false)
      } catch {
        warn(true)
      }
    }
  }
  return (
    <div className="workshop contest">
      <div className="page-title">
        <h1>每日挑战</h1>
        <b>{day} · 香港时间</b>
      </div>
      <p className="note">
        {tasks[env.task]} · 初始风险人口 {env.risk}% · {env.dynamic ? '动态迁移' : '固定人口'} ·
        每轮验证预算 {env.auditBudget} 点 · 误判 2% · 漏判 5% · 种子 {env.seed}
        。每日零点换题，所有人使用相同的环境和 3 位验证者。
      </p>
      <div className="build-grid">
        <Config
          rules={rules}
          saved={saved}
          help={() => guide({ ...env, weights: rules.weights, audit: rules.audit, payout: rules.payout })}
          change={(x) => {
            set(x)
            show(null)
          }}
        >
          <label>
            每位验证者抽查率 {rules.audit}%
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={rules.audit}
              aria-label="挑战抽查率"
              onChange={(e) => {
                set({ ...rules, audit: +e.target.value })
                show(null)
              }}
            />
          </label>
          <Select
            title="挑战奖励分配"
            labels={payoutNames}
            value={rules.payout}
            onChange={(payout) => {
              set({ ...rules, payout })
              show(null)
            }}
          />
          <button className="btn primary" onClick={submit}>
            提交机制 · 100 轮
          </button>
        </Config>
        <section className="panel score-card">
          <h2>今日个人最佳 · {best?.score ?? '—'}</h2>
          {best && (
            <button
              className="btn small"
              onClick={() => {
                set(best.rules)
                show(best)
              }}
            >
              载入最佳方案
            </button>
          )}
          {error && <p role="alert">浏览器未能保存成绩。</p>}
          {result && (
            <article role="status">
              <h2>本次 {result.score} 分</h2>
              <p>
                质量 {result.quality.toFixed(2)} · 公平 {result.fairness.toFixed(2)} · 效率{' '}
                {result.efficiency.toFixed(2)}
              </p>
              <p>
                冠军 {miners[result.champion].name} · 风险奖励 {result.risk.toFixed(2)}% · 冠军份额{' '}
                {result.concentration.toFixed(2)}%
              </p>
              <p>
                验证消耗 {result.spend} 点 · 原创答对率 {result.output.toFixed(2)}%
              </p>
            </article>
          )}
          <h3>评分规则</h3>
          <p>质量 × 40% ＋ 公平 × 35% ＋ 效率 × 25%</p>
          <p className="muted">
            质量取奖励加权质量，公平取贡献匹配度。效率为运行效率乘以（1 − 验证支出 ÷ 7,200）。3 位验证者检查
            6 组策略 100 轮最多消耗 3,600 点，最多扣去一半效率分。
          </p>
          <p className="muted">
            只提交评分权重、抽查率和奖励分配方式。今日成绩保存在本机，版本 {contestVersion}。
          </p>
        </section>
      </div>
    </div>
  )
}
