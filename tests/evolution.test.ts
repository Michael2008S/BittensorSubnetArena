import test from 'node:test'
import assert from 'node:assert/strict'
import { simulate, standard, presets, rowFor, validRules } from '../src/engine.ts'
const evolving = { ...standard, evolve: true, dynamic: true }
test('prior rounds determine investment and full coverage without looking ahead', () => {
  const speed = simulate({ ...evolving, weights: [0, 100, 0, 0] })
  const cost = simulate({ ...evolving, weights: [0, 0, 100, 0] })
  const coverage = simulate({ ...evolving, weights: [0, 0, 0, 100], audit: 0 })
  assert(speed[10].rows.some((row) => row.strategy === 'gpu'))
  assert(cost[10].rows.some((row) => row.strategy === 'compact'))
  assert.equal(rowFor(coverage[9], 3).answered, 2)
  assert.equal(rowFor(coverage[10], 3).answered, 10)
  assert.deepEqual(simulate(evolving, 31), simulate(evolving).slice(0, 31))
  assert(!validRules({ ...evolving, dynamic: false }))
})
test('exited groups receive no rewards or audits under every payout curve', () => {
  const result = simulate({ ...presets[2].rules, evolve: true, dynamic: true })
  assert(result.at(-1)!.rows.some((row) => !row.population))
  for (const payout of [0, 1, 2])
    for (const maxDelay of [100, 1000])
      for (const requireAll of [true, false]) {
        const frames = simulate({ ...evolving, maxDelay, requireAll, payout, audit: 100, auditBudget: 126 })
        for (const f of frames) {
          assert.equal(
            f.rows.reduce((sum, row) => sum + row.population, 0),
            300,
          )
          assert.equal(
            f.rows.reduce((sum, row) => sum + row.earned, 0),
            100,
          )
          assert.equal(
            f.auditSpend - (frames[f.round - 2]?.auditSpend ?? 0),
            f.rows.filter((row) => row.population).length * 6,
          )
          for (const row of f.rows)
            if (!row.population) assert.equal(row.earned + row.answered + row.score + Number(row.hit), 0)
        }
      }
})
