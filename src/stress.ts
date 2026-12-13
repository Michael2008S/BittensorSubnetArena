import { simulate, rounds, type Rules } from './engine.ts'

export function stressTest(rules: Rules) {
  const scenarios = [
    { scenario: 'baseline', rules },
    { scenario: 'risk', rules: { ...rules, risk: 90 } },
    { scenario: 'budget', rules: { ...rules, auditBudget: 6 } },
    { scenario: 'errors', rules: { ...rules, miss: 30, falseAlarm: 5 } },
    { scenario: 'evolution', rules: { ...rules, dynamic: true, evolve: true } },
  ]
  const seeds = Array.from({ length: 20 }, (_, i) => ((rules.seed - 1 + i) % 9999) + 1)
  return {
    version: 'stress-v1',
    rounds,
    seeds,
    scenarios: scenarios.map((s) => {
      const runs = seeds.map((seed) => {
        const f = simulate({ ...s.rules, seed }).at(-1)!
        return {
          seed,
          winner: f.rows[0].id,
          risk: f.riskShare,
          alignment: f.alignment,
          output: f.outputRate,
          concentration: f.concentration,
          auditSpend: f.auditSpend,
        }
      })
      const mean = (key: 'risk' | 'output' | 'alignment') =>
        runs.reduce((sum, row) => sum + row[key], 0) / runs.length
      return {
        ...s,
        runs,
        meanRisk: mean('risk'),
        meanOutput: mean('output'),
        meanAlignment: mean('alignment'),
        worstRisk: Math.max(...runs.map((x) => x.risk)),
      }
    }),
  }
}
