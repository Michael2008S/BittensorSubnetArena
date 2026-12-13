import { evolve, type Strategy } from './evolution.ts'
import { localizedList } from './i18n.ts'
import { tr } from './i18n.ts'
import { validFormula } from './formula.ts'
import { assess } from './scoring.ts'
import { apportion, distribute } from './rewards.ts'
export { eligible } from './rewards.ts'
import { verifyRound } from './verification.ts'
import { miners } from './miners.ts'
export { miners } from './miners.ts'
export const factors = localizedList(() => [tr('准确率'), tr('响应速度'), tr('成本效率'), tr('覆盖率')])
export const payoutNames = localizedList(() => [tr('按得分比例'), tr('高分优先'), tr('赢家通吃')])
export const tasks = localizedList(() => [tr('知识问答'), tr('实时推理'), tr('批量分类')])
export interface Rules {
  formula?: string
  subnet?: string
  emblem?: number
  weights: number[]
  requireAll?: boolean
  maxDelay?: number
  reward?: number
  evolve?: boolean
  dynamic?: boolean
  auditBudget?: number
  falseAlarm?: number
  miss?: number
  audit: number
  validators: number
  risk: number
  payout: number
  seed: number
  task: number
}
export const standard: Rules = {
  formula: '',
  subnet: '',
  emblem: 0,
  weights: [50, 20, 10, 20],
  requireAll: false,
  maxDelay: 1000,
  reward: 100,
  evolve: false,
  dynamic: false,
  auditBudget: 36,
  falseAlarm: 0,
  miss: 0,
  audit: 30,
  validators: 3,
  risk: 50,
  payout: 1,
  seed: 42,
  task: 0,
}
export const presets = localizedList(() => [
  { name: tr('均衡激励'), rules: standard },
  { name: tr('仅看准确率'), rules: { ...standard, weights: [100, 0, 0, 0], audit: 0 } },
  { name: tr('覆盖率与隐藏测试'), rules: { ...standard, weights: [65, 0, 0, 35], audit: 50 } },
  { name: tr('速度优先'), rules: { ...standard, weights: [25, 55, 10, 10] } },
  { name: tr('成本优先'), rules: { ...standard, weights: [25, 10, 55, 10] } },
])
export const rounds = 100
export const pool = 100
export type Scheme = { name: string; rules: Rules }
export function sameRules(a: Rules, b: Rules) {
  return (Object.keys(standard) as (keyof Rules)[]).every(
    (key) => String(a[key] ?? standard[key]) === String(b[key] ?? standard[key]),
  )
}
export function ruleName(rules: Rules, saved: Scheme[]) {
  return [...presets, ...saved].find((s) => sameRules(s.rules, rules))?.name ?? tr('自定义规则')
}
export function validRules(r: Rules) {
  return (
    !!r &&
    validFormula(r.formula) &&
    (r.subnet === undefined || (typeof r.subnet === 'string' && r.subnet.length <= 20)) &&
    (r.emblem === undefined || (Number.isInteger(r.emblem) && r.emblem >= 0 && r.emblem < miners.length)) &&
    (r.requireAll === undefined || typeof r.requireAll === 'boolean') &&
    (r.maxDelay === undefined ||
      (Number.isInteger(r.maxDelay) && r.maxDelay >= 100 && r.maxDelay <= 1000)) &&
    (r.reward === undefined || (Number.isInteger(r.reward) && r.reward >= 10 && r.reward <= 1000)) &&
    (r.evolve === undefined || r.evolve === false || (r.evolve === true && r.dynamic === true)) &&
    (r.dynamic === undefined || typeof r.dynamic === 'boolean') &&
    Array.isArray(r.weights) &&
    r.weights.length === 4 &&
    r.weights.every((v) => Number.isInteger(v) && v >= 0 && v <= 100) &&
    r.weights.reduce((s, x) => s + x, 0) === 100 &&
    [r.audit, r.validators, r.risk, r.payout, r.seed, r.task].every(Number.isInteger) &&
    [r.auditBudget, r.falseAlarm, r.miss].every(
      (x, i) => x === undefined || (Number.isInteger(x) && x >= 0 && x <= [126, 100, 100][i]),
    ) &&
    r.audit >= 0 &&
    r.audit <= 100 &&
    r.validators >= 1 &&
    r.validators <= 9 &&
    r.risk >= 10 &&
    r.risk <= 90 &&
    r.risk % 10 === 0 &&
    r.seed >= 1 &&
    r.seed <= 9999 &&
    r.payout >= 0 &&
    r.payout < payoutNames.length &&
    r.task >= 0 &&
    r.task < tasks.length
  )
}

export function adjust(weights: number[], index: number, value: number) {
  const rest = apportion(
    weights.filter((_, i) => i !== index),
    100 - value,
  )
  rest.splice(index, 0, value)
  return rest
}

export interface Player {
  accuracy: number
  ms: number
  cost: number
}
export interface Row {
  strategy?: Strategy
  population: number
  id: number
  correct: number
  answered: number
  ms: number
  cost: number
  accuracy: number
  coverage: number
  speed: number
  saving: number
  quality: number
  score: number
  hit: boolean
  earned: number
  total: number
  rank: number
  move: number
  hits: number
}
export interface Frame {
  round: number
  rows: Row[]
  quality: number
  auditSpend: number
  auditDelay: number
  falsePenalties: number
  outputRate: number
  perCost: number
  riskShare: number
  concentration: number
  efficiency: number
  alignment: number
}
export function simulate(r: Rules, count = rounds, player?: Player): Frame[] {
  const reward = r.reward ?? pool
  const ids = miners.map((_, i) => i)
  if (player) ids.push(6)
  const totals = ids.map(() => 0)
  const hits = ids.map(() => 0)
  let previous = [...ids]
  let quality = 0,
    riskReward = 0,
    efficiency = 0
  const contribution = ids.map(() => 0)
  const population = ids.map((id) => (id === 6 ? 50 : id < 3 ? 100 - r.risk : r.risk))
  const windowIncome = ids.map(() => 0)
  let auditSpend = 0,
    auditDelay = 0,
    falsePenalties = 0
  let spend = 0
  const size = population.reduce((a, b) => a + b, 0)
  const strategies: Strategy[] = ids.map(() => 'base')
  const losses = ids.map(() => 0)
  const frames: Frame[] = []
  for (let round = 1; round <= count; round++) {
    const checks = verifyRound(
      r,
      round,
      ids.filter((i) => population[i] > 0),
    )
    auditSpend += checks.spend
    auditDelay += checks.delay
    falsePenalties += [...checks.penalties].filter((i) => i < 3 || i === 6).length
    const rows = ids.map((i) =>
      assess(r, round, i, checks.penalties.has(i), i === 6 ? player : undefined, strategies[i]),
    )
    if (r.evolve) {
      for (const row of rows) {
        if (!population[row.id])
          Object.assign(row, {
            answered: 0,
            correct: 0,
            accuracy: 0,
            coverage: 0,
            speed: 0,
            saving: 0,
            ms: 0,
            cost: 0,
            score: 0,
            quality: 0,
          })
      }
    }
    const rewards = distribute(r, rows, population, reward)
    const result = rows
      .map((row) => {
        const { id, hit } = row
        const earned = rewards[id]
        windowIncome[id] += earned
        totals[id] += earned
        if (hit) hits[id]++
        if (id >= 3 && id < 6) riskReward += earned
        quality += row.quality * earned
        efficiency += ((row.speed + row.saving) * earned) / 2
        spend += row.cost * row.answered * population[id]
        contribution[id] += row.quality * population[id]
        return {
          ...row,
          ...(r.evolve ? { strategy: strategies[id] } : {}),
          population: population[id],
          earned,
          total: totals[id],
          hits: hits[id],
          rank: 0,
          move: 0,
        }
      })
      .sort((a, b) => b.total - a.total || b.score - a.score || a.id - b.id)
    result.forEach((row, i) => {
      row.rank = i + 1
      row.move = round === 1 ? 0 : previous.indexOf(row.id) - i
    })
    // Migrate after settlement, so recorded sizes describe the round that earned the rewards.
    if (r.evolve && round % 10 === 0 && round < count) {
      evolve(r, round - 9, [...frames.slice(-9).map((f) => f.rows), result], population, strategies, losses)
    } else if (r.dynamic && !r.evolve && round % 10 === 0) {
      const rates = windowIncome.slice(0, 6).map((earned, i) => earned / population[i])
      const average = windowIncome.slice(0, 6).reduce((a, b) => a + b, 0) / 300
      const target = rates.indexOf(Math.max(...rates))
      rates.forEach((rate, i) => {
        if (rate >= average || i === target) return
        const moved = Math.min(population[i] - 1, Math.ceil(population[i] * 0.1))
        population[i] -= moved
        population[target] += moved
      })
      windowIncome.fill(0)
    }
    previous = result.map((row) => row.id)
    const budget = round * reward
    const useful = contribution.reduce((s, x) => s + x, 0)
    // 1 - total variation distance between reward and useful contribution shares.
    const alignment =
      100 - 50 * ids.reduce((s, id) => s + Math.abs(totals[id] / budget - contribution[id] / useful), 0)
    frames.push({
      round,
      efficiency: efficiency / budget,
      alignment,
      rows: result,
      auditSpend,
      auditDelay,
      falsePenalties,
      outputRate: useful / (size * round),
      perCost: (useful * 10) / spend,
      quality: quality / budget,
      riskShare: (riskReward * 100) / budget,
      concentration: (result[0].total * 100) / budget,
    })
  }
  return frames
}
export function rowFor(frame: Frame, id: number) {
  return frame.rows.find((row) => row.id === id)!
}

// Only the mechanism is submitted. Participants cannot choose the evaluation population.
export function evaluateChallenge({ weights, payout, audit }: Rules) {
  return [40, 50, 60].map((risk, i) => {
    const rules = { ...standard, weights, payout, audit, risk, seed: [173, 421, 903][i] }
    const result = simulate(rules).at(-1)!
    return {
      risk,
      share: result.riskShare,
      winner: result.rows[0].id,
      passed: result.rows[0].id === 0 && result.riskShare <= 10,
    }
  })
}

export function factorialExperiment(environment: Rules, count: 1 | 100) {
  return [tr('仅准确率'), tr('加覆盖率'), tr('加抽查'), tr('两者同时')].map((label, index) => {
    const rules = {
      ...environment,
      dynamic: false,
      evolve: false,
      formula: '',
      weights: index % 2 ? [65, 0, 0, 35] : [100, 0, 0, 0],
      audit: index >= 2 ? 50 : 0,
    }
    const results = Array.from({ length: count }, (_, i) =>
      simulate({ ...rules, seed: ((rules.seed - 1 + i) % 9999) + 1 }).at(-1)!,
    )
    const mean = (key: 'riskShare' | 'concentration' | 'alignment') =>
      results.reduce((sum, f) => sum + f[key], 0) / count
    const risks = results.map((f) => f.riskShare)
    return {
      label,
      risk: mean('riskShare'),
      concentration: mean('concentration'),
      alignment: mean('alignment'),
      min: Math.min(...risks),
      max: Math.max(...risks),
    }
  })
}
