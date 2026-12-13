import { localizedList } from './i18n.ts'
import { tr } from './i18n.ts'
import { simulate, standard, validRules, type Rules } from './engine.ts'
export const contestVersion = 'challenge-v1'
export const todayHK = (now = new Date()) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Hong_Kong' }).format(now)
export function daily(day: string) {
  const days = Date.parse(day + 'T00:00:00Z') / 86400000
  if (!Number.isInteger(days) || days < 0 || new Date(days * 86400000).toISOString().slice(0, 10) !== day)
    throw Error(tr('日期无效'))
  return {
    ...standard,
    seed: ((days * 317) % 9999) + 1,
    task: days % 3,
    risk: 30 + (days % 5) * 10,
    auditBudget: 12 + (days % 4) * 4,
    miss: 5,
    falseAlarm: 2,
    dynamic: days % 2 === 0,
  }
}
export function scoreMechanism(env: Rules, submission: Rules) {
  if (!validRules(env) || !validRules(submission)) throw Error(tr('无效机制'))
  const { weights, audit, payout } = submission
  const rules = { ...env, weights, audit, payout }
  const f = simulate(rules).at(-1)!
  const quality = f.quality
  const fairness = f.alignment
  const efficiency = f.efficiency * (1 - f.auditSpend / 7200)
  const score = Math.round((quality * 0.4 + fairness * 0.35 + efficiency * 0.25) * 100) / 100
  return {
    score,
    quality,
    fairness,
    efficiency,
    rules,
    concentration: f.concentration,
    risk: f.riskShare,
    output: f.outputRate,
    champion: f.rows[0].id,
    spend: f.auditSpend,
  }
}

export const challenges = localizedList(() => [
  tr('知识问答 · 奖励加权质量 ≥ 75'),
  tr('实时响应 · 效率 ≥ 60'),
  tr('完整作答 · 风险奖励 ≤ 10%'),
  tr('有限验证 · 支出 ≤ 750 且风险奖励 ≤ 25%'),
  tr('高风险人口 · 风险奖励 ≤ 20%'),
  tr('避免垄断 · 冠军份额 ≤ 30% 且公平 ≥ 80'),
  tr('动态迁移 · 原创答对率 ≥ 62%'),
  tr('综合测试 · 三组均分 ≥ 70，单场不低于 60'),
])
export function runStage(stage: number, submission: Rules) {
  const cases: Partial<Rules>[][] = [
    [{}],
    [{ task: 1 }],
    [{ risk: 60 }],
    [{ auditBudget: 8 }],
    [{ risk: 80 }],
    [{ risk: 40 }],
    [{ dynamic: true, risk: 50 }],
    [
      { task: 2, seed: 357, risk: 40, miss: 10 },
      { task: 1, seed: 216, risk: 50, dynamic: true },
      { task: 0, seed: 98, risk: 60, auditBudget: 16 },
    ],
  ]
  if (!cases[stage]) throw Error(tr('未知关卡'))
  const results = cases[stage].map((x) =>
    scoreMechanism({ ...standard, seed: 581 + stage, ...x }, submission),
  )
  const r = results[0]
  const mean = results.reduce((sum, x) => sum + x.score, 0) / results.length
  const passed = [
    r.quality >= 75,
    r.efficiency >= 60,
    r.risk <= 10,
    r.spend <= 750 && r.risk <= 25,
    r.risk <= 20,
    r.concentration <= 30 && r.fairness >= 80,
    r.output >= 62,
    mean >= 70 && results.every((x) => x.score >= 60),
  ][stage]
  return { passed, mean, results }
}
