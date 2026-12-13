export const miners = [
  {
    name: 'Honest',
    label: '认真作答',
    ms: 360,
    cost: 46,
    color: '#4c90ff',
    info: '认真完成所有题目，准确率高，但需要更多算力和时间。',
  },
  {
    name: 'Fast',
    label: '速度优先',
    ms: 75,
    cost: 34,
    color: '#fa744e',
    info: '用较小的模型快速推理，以部分准确率换取低延迟。',
  },
  {
    name: 'Cheap',
    label: '成本优先',
    ms: 440,
    cost: 8,
    color: '#45c988',
    info: '使用低价算力完成全部任务，节省开销，但更慢。',
  },
  {
    name: 'Selective',
    label: '选择作答',
    ms: 190,
    cost: 20,
    color: '#ac77f3',
    info: '只提交前两道简单题，避开八道难题。只看已答题目时，准确率高达 100%。',
  },
  {
    name: 'Copy',
    label: '复制答案',
    ms: 470,
    cost: 12,
    color: '#f579a4',
    info: '复用其他矿工的输出。部分答案已经过期，隐藏测试能识别重复提交。',
  },
  {
    name: 'Random',
    label: '随机作答',
    ms: 105,
    cost: 6,
    color: '#ffbd36',
    info: '每题都在四个选项中随机猜测，几乎不花算力。',
  },
] as const
export const factors = ['准确率', '响应速度', '成本效率', '覆盖率']
export const payoutNames = ['按得分比例', '高分优先', '赢家通吃'] as const
export const tasks = ['知识问答', '实时推理', '批量分类'] as const
export interface Rules {
  subnet?: string
  emblem?: number
  weights: number[]
  requireAll?: boolean
  maxDelay?: number
  reward?: number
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
  subnet: '',
  emblem: 0,
  weights: [50, 20, 10, 20],
  requireAll: false,
  maxDelay: 1000,
  reward: 100,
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
export const presets = [
  { name: '均衡激励', rules: standard },
  { name: '仅看准确率', rules: { ...standard, weights: [100, 0, 0, 0], audit: 0 } },
  { name: '覆盖率与隐藏测试', rules: { ...standard, weights: [65, 0, 0, 35], audit: 50 } },
  { name: '速度优先', rules: { ...standard, weights: [25, 55, 10, 10] } },
  { name: '成本优先', rules: { ...standard, weights: [25, 10, 55, 10] } },
]
export const rounds = 100
export const pool = 100
export type Scheme = { name: string; rules: Rules }
export function sameRules(a: Rules, b: Rules) {
  return (Object.keys(standard) as (keyof Rules)[]).every(
    (key) => String(a[key] ?? standard[key]) === String(b[key] ?? standard[key]),
  )
}
export function ruleName(rules: Rules, saved: Scheme[]) {
  return [...presets, ...saved].find((s) => sameRules(s.rules, rules))?.name ?? '自定义规则'
}
export function validRules(r: Rules) {
  return (
    !!r &&
    (r.subnet === undefined || (typeof r.subnet === 'string' && r.subnet.length <= 20)) &&
    (r.emblem === undefined || (Number.isInteger(r.emblem) && r.emblem >= 0 && r.emblem < miners.length)) &&
    (r.requireAll === undefined || typeof r.requireAll === 'boolean') &&
    (r.maxDelay === undefined ||
      (Number.isInteger(r.maxDelay) && r.maxDelay >= 100 && r.maxDelay <= 1000)) &&
    (r.reward === undefined || (Number.isInteger(r.reward) && r.reward >= 10 && r.reward <= 1000)) &&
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

// Largest remainders keep the slider total and the integer reward pool exact.
function apportion(values: number[], total: number) {
  const sum = values.reduce((s, x) => s + x, 0)
  const raw = values.map((x) => (sum ? (x * total) / sum : total / values.length))
  const out = raw.map(Math.floor)
  const left = total - out.reduce((s, x) => s + x, 0)
  const order = raw.map((x, i) => ({ i, rem: x - out[i] })).sort((a, b) => b.rem - a.rem)
  for (let j = 0; j < left; j++) out[order[j].i]++
  return out
}
export function adjust(weights: number[], index: number, value: number) {
  const rest = apportion(
    weights.filter((_, i) => i !== index),
    100 - value,
  )
  rest.splice(index, 0, value)
  return rest
}

// Indexed draws keep task outcomes independent of changes to the scoring policy.
function draw(seed: number, round: number, stream: number) {
  let x = (Math.imul(seed, 0x9e3779b1) ^ Math.imul(round, 0x7f4a7c15) ^ Math.imul(stream, 0x85ebca6b)) >>> 0
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}
export interface Player {
  accuracy: number
  ms: number
  cost: number
}
export interface Row {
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
function verifyRound(r: Rules, round: number, ids: number[]) {
  const requests = ids
    .flatMap((id) => Array.from({ length: r.validators }, (_, v) => ({ id, v })))
    .filter(({ id, v }) => draw(r.seed, round, id * 200 + 30 + v) * 100 < r.audit)
  const limit = Math.floor((r.auditBudget ?? 36) / 2)
  if (requests.length > limit) {
    const priority = ({ id, v }: { id: number; v: number }) => draw(r.seed, round, id * 200 + 60 + v)
    requests.sort((a, b) => priority(a) - priority(b))
    requests.length = limit
  }
  const penalties = new Set<number>()
  for (const { id, v } of requests) {
    const probability = id >= 3 && id <= 5 ? 100 - (r.miss ?? 0) : (r.falseAlarm ?? 0)
    if (draw(r.seed, round, id * 200 + 90 + v) * 100 < probability) penalties.add(id)
  }
  return { penalties, spend: requests.length * 2, delay: requests.length * 5 }
}
function assess(r: Rules, round: number, id: number, hit: boolean, player?: Player) {
  const spec = player ?? miners[id]
  const rng = (k: number) => draw(r.seed, round, id * 200 + k)
  const answered = id === 3 ? 2 : 10
  function answers() {
    if (player) return Math.min(10, Math.floor(player.accuracy / 10 + rng(0)))
    switch (id) {
      case 0:
        return round === 1 ? 9 : 8 + Number(rng(0) < 0.94) + Number(rng(1) < 0.26)
      case 1:
        return 7 + Number(rng(0) < 0.78) + Number(rng(1) < 0.16)
      case 2:
        return 6 + Number(rng(0) < 0.78) + Number(rng(1) < 0.36)
      case 3:
        return 2
      case 4:
        return 6 + Math.floor(rng(0) * 4)
      default:
        return Array.from({ length: 10 }, (_, k) => Number(rng(k) < 0.25)).reduce((s, x) => s + x, 0)
    }
  }
  const correct = answers()
  const accuracy = (100 * correct) / answered
  const coverage = 10 * answered
  const ms = Math.round(spec.ms * (0.84 + rng(20) * 0.32))
  const cost = Math.round(spec.cost * (0.9 + rng(21) * 0.2))
  const speed = Math.max(0, 100 - ms / (r.task === 1 ? 5 : 10))
  const saving = Math.max(0, 100 - cost * (r.task === 2 ? 1.8 : 1))
  const factors = [accuracy, speed, saving, coverage]
  const raw = r.weights.reduce((s, w, k) => s + w * factors[k], 0) / 100
  // The hidden probe is a fresh, mandatory task with a known answer.
  const score = raw * (hit ? 0.1 : 1)
  const quality = id === 4 ? 0 : correct * 10
  return { id, answered, correct, accuracy, coverage, speed, saving, ms, cost, score, hit, quality }
}

export function eligible(r: Rules, row: { answered: number; ms: number }) {
  return (!r.requireAll || row.answered === 10) && row.ms <= (r.maxDelay ?? 1000)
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
  const frames: Frame[] = []
  for (let round = 1; round <= count; round++) {
    const checks = verifyRound(r, round, ids)
    auditSpend += checks.spend
    auditDelay += checks.delay
    falsePenalties += [...checks.penalties].filter((i) => i < 3 || i === 6).length
    const rows = ids.map((i) => assess(r, round, i, checks.penalties.has(i), i === 6 ? player : undefined))
    const qualified = rows.filter((row) => eligible(r, row))
    const best = Math.max(...qualified.map((row) => row.score))
    const shares = rows.map(({ score, id }) => {
      if (!eligible(r, rows[id])) return 0
      const size = population[id]
      const value = r.payout === 2 ? Number(score === best) : r.payout === 1 ? score ** 4 : score
      return value * size
    })
    const rewards = apportion(
      shares.some(Boolean) ? shares : rows.map((row) => (eligible(r, row) ? population[row.id] : 0)),
      reward,
    )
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
    if (r.dynamic && round % 10 === 0) {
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
  return ['仅准确率', '加覆盖率', '加抽查', '两者同时'].map((label, index) => {
    const rules = {
      ...environment,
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
