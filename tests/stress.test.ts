import test from 'node:test'
import assert from 'node:assert/strict'
import { stressTest } from '../src/stress.ts'
import { standard, simulate } from '../src/engine.ts'
test('stress report reproduces custom rules, matching seeds and worst cases', () => {
  const report = stressTest({ ...standard, seed: 9999, formula: 'acc * cover / 100' })
  assert.deepEqual(report.seeds.slice(0, 2), [9999, 1])
  assert.equal(report.scenarios.length, 5)
  for (const scenario of report.scenarios) {
    assert.deepEqual(
      scenario.runs.map((x) => x.seed),
      report.seeds,
    )
    assert.equal(scenario.worstRisk, Math.max(...scenario.runs.map((x) => x.risk)))
    assert.equal(scenario.runs[0].risk, simulate(scenario.rules).at(-1)!.riskShare)
  }
})
