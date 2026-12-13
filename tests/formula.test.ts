import test from 'node:test'
import assert from 'node:assert/strict'
import { compileFormula } from '../src/formula.ts'
import { simulate, standard, validRules, rowFor, factorialExperiment } from '../src/engine.ts'
test('custom arithmetic respects precedence, clamping and audit penalties', () => {
  const f = [90, 40, 50, 20]
  assert.equal(compileFormula('acc * cover / 100 + (speed + saving) / 2')(f), 63)
  assert.equal(compileFormula('acc - 100')(f), 0)
  assert.equal(compileFormula('acc * acc')(f), 100)
  const rules = { ...standard, formula: 'acc * cover / 100', audit: 100 }
  assert.equal(rowFor(simulate(rules, 1)[0], 3).score, 2)
  assert.deepEqual(factorialExperiment(rules, 1), factorialExperiment(standard, 1))
})
test('invalid formulas are rejected before replay or import', () => {
  for (const formula of [
    'acc / 0',
    'acc / speed',
    'acc +',
    'acc * (speed',
    'a()',
    'acc; 0',
    '1e99',
    '0'.repeat(121),
    '1001',
    'acc / 0.0001',
  ])
    assert(!validRules({ ...standard, formula }), formula)
})
