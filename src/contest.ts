import { simulate, standard, validRules, type Rules } from './engine.ts'
export const contestVersion = 'challenge-v1'
export const todayHK = (now = new Date()) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Hong_Kong' }).format(now)
export function daily(day: string) {
  const days = Date.parse(day + 'T00:00:00Z') / 86400000
  if (!Number.isInteger(days) || days < 0 || new Date(days * 86400000).toISOString().slice(0, 10) !== day)
    throw Error('日期无效')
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
  if (!validRules(env) || !validRules(submission)) throw Error('无效机制')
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
