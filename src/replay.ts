import { type Observation, decodeObservation } from './chain.ts'
import { apportion } from './rewards.ts'
export function replay(observation: Observation, method: number, pool: number) {
  if (![0, 1, 2].includes(method) || !Number.isSafeInteger(pool) || pool < 1 || pool > 1000000)
    throw Error('Invalid replay parameters')
  const { incentive } = decodeObservation(observation)
  const sum = incentive.reduce((a, b) => a + b, 0)
  if (!sum) return []
  const highest = incentive.reduce((a, b) => Math.max(a, b), 0)
  const weights = incentive.map((x) =>
    method === 2 ? Number(x === highest) : method === 1 ? (x / highest) ** 4 : x,
  )
  const allocations = apportion(weights, pool)
  return incentive
    .map((weight, uid) => ({
      uid,
      weight,
      observedPercent: (100 * weight) / sum,
      points: allocations[uid],
    }))
    .filter((row) => row.weight > 0)
    .sort((a, b) => b.weight - a.weight || a.uid - b.uid)
}
