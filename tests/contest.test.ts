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
import { runStage } from '../src/contest.ts'
import { presets } from '../src/engine.ts'
test('each stage is attainable and hidden final uses three environments', () => {
  const solutions = [
    [70, 0],
    [0, 0],
    [50, 1],
    [25, 1],
    [50, 1],
    [15, 0],
    [100, 1],
    [25, 0],
  ]
  solutions.forEach(([audit, payout], stage) => {
    const result = runStage(stage, { ...presets[stage === 6 ? 2 : 0].rules, audit, payout })
    assert(result.passed, 'stage ' + stage)
    assert.equal(result.results.length, stage === 7 ? 3 : 1)
  })
  assert(!runStage(2, presets[1].rules).passed)
})
import { encodeSubnet, decodeSubnet } from '../src/share.ts'
test('shared rules reproduce Unicode subnet settings and reject malformed codes', () => {
  const rules = {
    ...standard,
    subnet: '星河 🪐',
    emblem: 3,
    reward: 830,
    requireAll: true,
    maxDelay: 350,
    dynamic: true,
  }
  assert.deepEqual(decodeSubnet(encodeSubnet(rules)), rules)
  assert.throws(() => decodeSubnet('SA2-abc'))
  assert.throws(() => decodeSubnet('SA1-' + btoa(JSON.stringify({ ...standard, emblem: 6 }))))
  assert.throws(() => decodeSubnet('SA1-' + btoa(JSON.stringify({ ...standard, unknown: 1 }))))
})
