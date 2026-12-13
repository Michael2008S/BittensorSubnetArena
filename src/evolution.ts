import type { Rules, Row } from './engine.ts'
import { assess } from './scoring.ts'
import { distribute } from './rewards.ts'

export type Strategy = 'base' | 'gpu' | 'compact' | 'complete'
export function evolve(
  rules: Rules,
  firstRound: number,
  history: Row[][],
  population: number[],
  strategies: Strategy[],
  losses: number[],
) {
  // Compare alternatives against the same opponents and audits from the last ten rounds.
  const reward = rules.reward ?? 100
  const rates = population.slice(0, 6).map((size, id) => {
    if (!size) return -Infinity
    const choices: Strategy[] =
      id === 3 ? ['base', 'complete'] : id < 3 ? ['base', 'gpu', 'compact'] : ['base']
    const observed = history.map((group) => group.find((row) => row.id === id)!)
    const earned = observed.reduce((sum, row) => sum + row.earned, 0) / size
    if (choices.length === 1) return earned
    let best = -Infinity
    for (const choice of choices) {
      let net = 0
      for (let i = 0; i < history.length; i++) {
        const row = assess(rules, firstRound + i, id, observed[i].hit, undefined, choice)
        const entries = history[i]
          .map((other) => (other.id === id ? row : other))
          .sort((a, b) => a.id - b.id)
        const points = distribute(rules, entries, population, reward)[id]
        net += points / size - (row.cost * row.answered) / 10000
      }
      if (net > best) {
        strategies[id] = choice
        best = net
      }
    }
    return earned
  })
  const average =
    history.reduce(
      (sum, group) => sum + group.reduce((n, row) => n + (row.id < 6 ? row.earned : 0), 0),
      0,
    ) / 300
  const target = rates.indexOf(Math.max(...rates))
  for (const [id, rate] of rates.entries()) {
    if (!population[id]) continue
    losses[id] = rate < average * 0.1 ? losses[id] + 1 : 0
    if (rate >= average || id === target) continue
    // Keep a fast fallback for strict admission limits.
    const exit = losses[id] >= 3 && (id !== 1 || (!rules.requireAll && (rules.maxDelay ?? 1000) >= 600))
    const moved = exit ? population[id] : Math.min(population[id] - 1, Math.ceil(population[id] * 0.1))
    population[id] -= moved
    population[target] += moved
  }
}
