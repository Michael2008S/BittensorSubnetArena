import test from 'node:test'
import assert from 'node:assert/strict'
import { scoreMechanism, daily, todayHK } from '../src/contest.ts'
import { standard, validRules } from '../src/engine.ts'
test('daily changes at Hong Kong midnight; submissions cannot replace the environment', () => {
  const day = todayHK(new Date('2026-12-13T15:59:59Z'))
  assert.equal(day, '2026-12-13')
  assert.equal(todayHK(new Date('2026-12-13T16:00:00Z')), '2026-12-14')
  assert.throws(() => daily('2026-02-31'))
  const env = daily(day)
  assert(validRules(env))
  const a = scoreMechanism(env, standard)
  assert.deepEqual(
    a,
    scoreMechanism(env, { ...standard, risk: 10, seed: 3, validators: 8, auditBudget: 0 }),
  )
  assert.equal(a.score, Math.round((0.4 * a.quality + 0.35 * a.fairness + 0.25 * a.efficiency) * 100) / 100)
  assert(a.spend <= env.auditBudget * 100)
})
