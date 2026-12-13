import { Community, connected } from './Community'
import { tr } from './i18n.ts'
import { useState, useEffect } from 'react'
import { Config, Select } from './common'
import { challenges, runStage, contestVersion, daily, scoreMechanism, todayHK } from './contest'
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
        <h1>{tr('每日挑战')}</h1>
        <b>
          {day}
          {tr(' · 香港时间')}
        </b>
      </div>
      <p className="note">
        {tasks[env.task]}
        {tr(' · 初始风险人口 ')}
        {env.risk}% · {env.dynamic ? tr('动态迁移') : tr('固定人口')}
        {tr(' · 每轮验证预算 ')}
        {env.auditBudget}
        {tr(' 点 · 误判 2% · 漏判 5% · 种子 ')}
        {env.seed}
        {tr('。每日零点换题，所有人使用相同的环境和 3 位验证者。')}
      </p>
      <div className="build-grid">
        <Config
          rules={rules}
          saved={saved.filter((x) => !x.rules.formula)}
          help={() => guide({ ...env, weights: rules.weights, audit: rules.audit, payout: rules.payout })}
          change={(x) => {
            set(x)
            show(null)
          }}
        >
          <label>
            {tr('每位验证者抽查率 ')}
            {rules.audit}%
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={rules.audit}
              aria-label={tr('挑战抽查率')}
              onChange={(e) => {
                set({ ...rules, audit: +e.target.value })
                show(null)
              }}
            />
          </label>
          <Select
            title={tr('挑战奖励分配')}
            labels={payoutNames}
            value={rules.payout}
            onChange={(payout) => {
              set({ ...rules, payout })
              show(null)
            }}
          />
          <button className="btn primary" onClick={submit}>
            {tr('提交机制 · 100 轮')}
          </button>
        </Config>
        <section className="panel score-card">
          <h2>
            {tr('今日个人最佳 · ')}
            {best?.score ?? '—'}
          </h2>
          {best && (
            <button
              className="btn small"
              onClick={() => {
                set(best.rules)
                show(best)
              }}
            >
              {tr('载入最佳方案')}
            </button>
          )}
          {error && <p role="alert">{tr('浏览器未能保存成绩。')}</p>}
          {result && (
            <article role="status">
              <h2>
                {tr('本次 ')}
                {result.score}
                {tr(' 分')}
              </h2>
              <p>
                {tr('质量 ')}
                {result.quality.toFixed(2)}
                {tr(' · 公平 ')}
                {result.fairness.toFixed(2)}
                {tr(' · 效率')} {result.efficiency.toFixed(2)}
              </p>
              <p>
                {tr('冠军 ')}
                {miners[result.champion].name}
                {tr(' · 风险奖励 ')}
                {result.risk.toFixed(2)}
                {tr('% · 冠军份额')} {result.concentration.toFixed(2)}%
              </p>
              <p>
                {tr('验证消耗 ')}
                {result.spend}
                {tr(' 点 · 原创答对率 ')}
                {result.output.toFixed(2)}%
              </p>
            </article>
          )}
          <h3>{tr('评分规则')}</h3>
          <p>{tr('质量 × 40% ＋ 公平 × 35% ＋ 效率 × 25%')}</p>
          <p className="muted">
            {tr(
              '质量取奖励加权质量，公平取贡献匹配度。效率为运行效率乘以（1 − 验证支出 ÷ 7,200）。3 位验证者检查 6 组策略 100 轮最多消耗 3,600 点，最多扣去一半效率分。',
            )}
          </p>
          <p className="muted">
            {tr('只提交评分权重、抽查率和奖励分配方式。今日成绩保存在本机，版本 ')}
            {contestVersion}。
          </p>
        </section>
        <Stages rules={rules} />
      </div>
      {connected && <Community rules={result?.rules} day={day} />}
    </div>
  )
}

function Stages({ rules }: { rules: Rules }) {
  const key = contestVersion + '-stages'
  const [stage, choose] = useState(0)
  const [passed, save] = useState<number[]>(() => {
    try {
      const ids = JSON.parse(localStorage.getItem(key) ?? '[]')
      if (Array.isArray(ids)) return challenges.flatMap((_, i) => (ids.includes(i) ? [i] : []))
    } catch {}
    return []
  })
  const [error, warn] = useState(false)
  const [report, setReport] = useState<ReturnType<typeof runStage> | null>(null)
  useEffect(() => setReport(null), [rules, stage])
  function attempt() {
    const result = runStage(stage, rules)
    setReport(result)
    if (result.passed && !passed.includes(stage)) {
      const next = [...passed, stage]
      save(next)
      try {
        localStorage.setItem(key, JSON.stringify(next))
      } catch {
        warn(true)
      }
    }
  }
  return (
    <section className="panel score-card">
      <h2>
        {tr('机制训练 · ')}
        {passed.length} / 8
      </h2>
      <p className="muted">
        {tr('使用上面的激励配置，独立挑战固定场景。与每日成绩分开记录。最后一关提交后揭晓三组测试条件。')}
      </p>
      <Select
        title={tr('机制训练关卡')}
        value={stage}
        labels={challenges.map(
          (c, i) => (passed.includes(i) ? '✓ ' : '') + (i + 1) + ' · ' + c.split(' · ')[0],
        )}
        onChange={choose}
      />
      <b>{challenges[stage]}</b>
      <button className="btn small" onClick={attempt}>
        {tr('挑战第 ')}
        {stage + 1}
        {tr(' 关')}
      </button>
      {error && <p role="alert">{tr('进度未保存。')}</p>}
      {report && (
        <article role="status">
          <h3>
            {report.passed ? tr('已过关') : tr('继续调整')}
            {tr(' · 均分 ')}
            {report.mean.toFixed(2)}
          </h3>
          {report.results.map((x) => (
            <div className="trial" key={x.rules.seed}>
              <b>
                {tasks[x.rules.task]} · {x.score}
                {tr(' 分')}
              </b>
              <p>
                {tr('种子 ')}
                {x.rules.seed}
                {tr(' · 风险人口 ')}
                {x.rules.risk}% · {x.rules.dynamic ? tr('动态') : tr('固定')}
                {tr(' · 预算')} {x.rules.auditBudget}
                {tr(' · 漏判 ')}
                {x.rules.miss}%
              </p>
              <p>
                {tr('质量 ')}
                {x.quality.toFixed(2)}
                {tr(' · 公平 ')}
                {x.fairness.toFixed(2)}
                {tr(' · 效率 ')}
                {x.efficiency.toFixed(2)}
              </p>
              <p>
                {tr('风险奖励 ')}
                {x.risk.toFixed(2)}
                {tr('% · 冠军份额 ')}
                {x.concentration.toFixed(2)}
                {tr('% · 支出 ')}
                {x.spend}
                {tr(' · 原创答对率 ')}
                {x.output.toFixed(2)}%
              </p>
            </div>
          ))}
          {stage < 7 && report.passed && (
            <button className="btn small" onClick={() => choose(stage + 1)}>
              {tr('下一关')}
            </button>
          )}
        </article>
      )}
    </section>
  )
}
