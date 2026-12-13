import { presets, simulate, rowFor } from './engine.ts'
export const models = [
  { name: 'Swift', accuracy: 76, ms: 130, cost: 22, price: 120 },
  { name: 'Atlas', accuracy: 92, ms: 430, cost: 48, price: 300 },
  { name: 'Nova', accuracy: 86, ms: 260, cost: 30, price: 210 },
]
export type Plan = { model: number; gpu: boolean; parallel: boolean; research: boolean; hard: boolean }
export const seasonLength = 12
export function quote(plan: Plan, history: Plan[]) {
  const { model, gpu, parallel, research, hard } = plan
  const m = models[model]
  const owned = (key: 'gpu' | 'research' | 'parallel') => history.some((x) => x[key])
  const equipment =
    (history.some((x) => x.model === model) ? 0 : m.price) +
    (gpu && !owned('gpu') ? 300 : 0) +
    (research && !owned('research') ? 100 : 0) +
    (parallel && !owned('parallel') ? 180 : 0)
  const maintenance = (gpu ? 18 : 0) + (parallel ? 25 : 0)
  const batches = parallel ? 2 : 1
  const inference = Math.ceil(m.cost * (research ? 0.65 : 1) * (hard ? 1.5 : 1)) * batches
  const player = {
    accuracy: m.accuracy + (hard ? -18 : 5),
    ms: Math.round(m.ms * (gpu ? 0.45 : 1)),
    cost: inference / batches,
  }
  const task = history.length % 3
  const rules = { ...presets[[0, 3, 4][task]].rules, task }
  return {
    rules,
    equipment,
    maintenance,
    inference,
    batches,
    player,
    total: equipment + maintenance + inference,
  }
}
export function settle(history: Plan[]) {
  if (history.length > seasonLength) throw Error('赛季已结束')
  let balance = 1000
  return history.map((plan, i) => {
    if (
      !plan ||
      ![0, 1, 2].includes(plan.model) ||
      [plan.gpu, plan.research, plan.parallel, plan.hard].some((x) => typeof x !== 'boolean')
    )
      throw Error('无效配置')
    const q = quote(plan, history.slice(0, i))
    if (q.total > balance) throw Error('余额不足')
    let revenue = 0
    const ranks: number[] = []
    for (let b = 0; b < q.batches; b++) {
      const result = simulate({ ...q.rules, seed: 101 + i * 2 + b }, 10, q.player).at(-1)!
      const row = rowFor(result, 6)
      revenue += Math.round(row.total * (plan.hard ? 1.8 : 1))
      ranks.push(row.rank)
    }
    const net = revenue - q.total
    balance += net
    return { ...q, revenue, net, balance, ranks, plan }
  })
}
