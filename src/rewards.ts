import type { Rules, Row } from './engine.ts'
// Largest remainders keep the slider total and the integer reward pool exact.
export function apportion(values: number[], total: number) {
  const sum = values.reduce((s, x) => s + x, 0)
  const raw = values.map((x) => (sum ? (x * total) / sum : total / values.length))
  const out = raw.map(Math.floor)
  const left = total - out.reduce((s, x) => s + x, 0)
  const order = raw.map((x, i) => ({ i, rem: x - out[i] })).sort((a, b) => b.rem - a.rem)
  for (let j = 0; j < left; j++) out[order[j].i]++
  return out
}
export function eligible(r: Rules, row: { answered: number; ms: number }) {
  return (!r.requireAll || row.answered === 10) && row.ms <= (r.maxDelay ?? 1000)
}

export function distribute(
  r: Rules,
  rows: Pick<Row, 'score' | 'id' | 'answered' | 'ms'>[],
  population: number[],
  reward: number,
) {
  const qualified = rows.filter((row) => population[row.id] > 0 && eligible(r, row))
  const best = Math.max(...qualified.map((row) => row.score))
  const shares = rows.map((row) => {
    const { score, id } = row
    if (!eligible(r, row)) return 0
    const size = population[id]
    const value = r.payout === 2 ? Number(score === best) : r.payout === 1 ? score ** 4 : score
    return value * size
  })
  return apportion(
    shares.some(Boolean) ? shares : rows.map((row) => (eligible(r, row) ? population[row.id] : 0)),
    reward,
  )
}
