import test from 'node:test'
import assert from 'node:assert/strict'
import {
  factorialExperiment,
  evaluateChallenge,
  adjust,
  pool,
  presets,
  rowFor,
  sameRules,
  simulate,
  standard,
  validRules,
} from '../src/engine.ts'

test('all presets and custom slider changes normalize exactly, including a single active factor', () => {
  for (const { rules } of presets) {
    assert(validRules(rules))
    for (let i = 0; i < 4; i++)
      for (let v = 0; v <= 100; v++) {
        const weights = adjust(rules.weights, i, v)
        assert.equal(weights[i], v)
        assert(validRules({ ...rules, weights }))
      }
  }
  assert.deepEqual(adjust([50, 20, 10, 20], 0, 40), [40, 24, 12, 24])
})
test('invalid or incomplete local presets are not accepted', () => {
  for (const bad of [
    { weights: [1, 2, 3, 4] },
    { weights: [100, -1, 1, 0] },
    { weights: [100] },
    { seed: NaN },
    { validators: 0 },
    { audit: 101 },
    { payout: 3 },
    { risk: 51 },
    { task: -1 },
  ])
    assert(!validRules({ ...standard, ...bad }))
  assert(sameRules(standard, structuredClone(standard)))
  assert(!sameRules(standard, presets[2].rules))
})
test('round one illustrates the accuracy loophole with 2/2 versus 9/10', () => {
  const f = simulate(presets[1].rules, 1)[0]
  const selective = rowFor(f, 3),
    honest = rowFor(f, 0)
  assert.deepEqual(
    [selective.answered, selective.correct, selective.coverage, selective.score],
    [2, 2, 20, 100],
  )
  assert.deepEqual([honest.answered, honest.correct, honest.coverage, honest.score], [10, 9, 100, 90])
  assert(selective.earned > honest.earned)
})
test('coverage and auditing change rewards without changing tasks or hiding the concentration trade-off', () => {
  const first = simulate(presets[1].rules)
  const second = simulate(presets[2].rules)
  for (let i = 0; i < 100; i++)
    for (const x of first[i].rows) {
      const y = rowFor(second[i], x.id)
      assert.deepEqual([x.ms, x.cost, x.correct, x.answered], [y.ms, y.cost, y.correct, y.answered])
    }
  const a = first.at(-1)!,
    b = second.at(-1)!
  assert.equal(a.rows[0].id, 3)
  assert.equal(b.rows[0].id, 0)
  assert.equal(a.riskShare, 49.38)
  assert.equal(b.riskShare, 3.53)
  assert(b.quality > a.quality && b.alignment > a.alignment)
  assert(b.concentration > a.concentration)
})
test('each payout method preserves the pool and every cumulative ranking at population extremes', () => {
  for (const payout of [0, 1, 2])
    for (const risk of [10, 50, 90])
      for (const seed of [1, 42, 9999]) {
        const totals = [0, 0, 0, 0, 0, 0]
        for (const f of simulate({ ...standard, payout, risk, seed })) {
          assert.equal(
            f.rows.reduce((n, x) => n + x.earned, 0),
            pool,
          )
          for (const [i, x] of f.rows.entries()) {
            totals[x.id] += x.earned
            assert.equal(x.total, totals[x.id])
            assert(Number.isInteger(x.earned) && x.earned >= 0)
            assert(i === 0 || x.total <= f.rows[i - 1].total)
            assert.equal(x.rank, i + 1)
            assert(x.score >= 0 && x.score <= 100)
          }
          for (const v of [f.quality, f.alignment, f.riskShare, f.efficiency, f.concentration])
            assert(v >= 0 && v <= 100)
        }
      }
})
test('fixed seed and prefix are reproducible, a new seed changes the observations', () => {
  assert.deepEqual(simulate(standard, 16), simulate(standard).slice(0, 16))
  assert.notDeepEqual(simulate(standard, 5), simulate({ ...standard, seed: 100 }, 5))
})
test('audit limits, detection penalty, and nested validator draws', () => {
  const off = simulate({ ...standard, audit: 0 }),
    all = simulate({ ...standard, audit: 100 })
  const low = simulate({ ...standard, validators: 1 }),
    high = simulate({ ...standard, auditBudget: 126, validators: 9 })
  for (const [i, f] of off.entries())
    for (const row of f.rows) {
      assert(!row.hit)
      const tested = rowFor(all[i], row.id)
      assert.equal(tested.hit, row.id >= 3)
      assert.equal(tested.score, row.score * (row.id >= 3 ? 0.1 : 1))
      if (rowFor(low[i], row.id).hit) assert(rowFor(high[i], row.id).hit)
    }
})
test('the first round metrics can be reconstructed from exported row data', () => {
  const f = simulate(standard, 1)[0]
  const sum = (fn: (x: (typeof f.rows)[number]) => number) => f.rows.reduce((s, x) => s + fn(x), 0)
  assert.equal(
    f.riskShare,
    sum((x) => (x.id < 3 ? 0 : x.earned)),
  )
  assert.equal(f.quality, sum((x) => x.quality * x.earned) / pool)
  assert.equal(rowFor(f, 4).quality, 0)
  assert.equal(f.concentration, f.rows[0].total)
  const total = sum((x) => x.quality)
  assert(
    Math.abs(f.alignment - (100 - 0.5 * sum((x) => Math.abs(x.earned - (100 * x.quality) / total)))) < 1e-8,
  )
})
test('specialized subnets penalize delay or cost and have different winners', () => {
  const base = rowFor(simulate(standard, 1)[0], 0)
  assert(rowFor(simulate({ ...standard, task: 1 }, 1)[0], 0).score < base.score)
  assert(rowFor(simulate({ ...standard, task: 2 }, 1)[0], 0).score < base.score)
  assert.equal(simulate(presets[3].rules).at(-1)!.rows[0].id, 1)
  assert.equal(simulate(presets[4].rules).at(-1)!.rows[0].id, 2)
})
test('learner competes as a seventh participant without minting extra points', () => {
  const p = { accuracy: 80, cost: 20, ms: 200 }
  const f = simulate(standard, 10, p).at(-1)!
  assert.equal(f.rows.length, 7)
  assert.equal(
    f.rows.reduce((s, x) => s + x.total, 0),
    1000,
  )
  assert.equal(rowFor(f, 6).accuracy, 80)
  assert(rowFor(simulate(standard, 10, { ...p, accuracy: 100 }).at(-1)!, 6).total > rowFor(f, 6).total)
})
test('payout weights do not change task production or unit costs', () => {
  const a = simulate(presets[1].rules).at(-1)!
  const b = simulate(presets[2].rules).at(-1)!
  assert.equal(a.outputRate, b.outputRate)
  assert.equal(a.perCost, b.perCost)
  assert.notEqual(a.quality, b.quality)
  const f = simulate(standard, 1)[0]
  assert.equal(f.outputRate, f.rows.reduce((s, r) => s + r.quality, 0) / 6)
  assert.equal(
    f.perCost,
    (100 * f.rows.reduce((s, r) => s + (r.id === 4 ? 0 : r.correct), 0)) /
      f.rows.reduce((s, r) => s + r.cost * r.answered, 0),
  )
})
test('challenge holds population, seed, task and validator count constant', () => {
  const base = presets[2].rules
  const results = evaluateChallenge(base)
  assert.equal(results.length, 3)
  assert(results.every((x) => x.passed))
  assert.deepEqual(results, evaluateChallenge({ ...base, risk: 10, seed: 1, task: 2, validators: 9 }))
  assert(!evaluateChallenge({ ...base, risk: 10, audit: 0 }).every((x) => x.passed))
})
test('factorial experiment isolates scoring and audit effects', () => {
  const results = factorialExperiment(standard, 1)
  assert.equal(results.length, 4)
  for (const evolve of [false, true]) {
    assert.deepEqual(factorialExperiment({ ...standard, dynamic: true, evolve }, 1), results)
  }
  assert.equal(results[0].risk, simulate(presets[1].rules).at(-1)!.riskShare)
  assert.equal(results[3].risk, simulate(presets[2].rules).at(-1)!.riskShare)
  assert(results[0].risk > results[1].risk && results[1].risk > results[2].risk)
})
test('audit funding caps checks and error rates affect penalties', () => {
  const r = { ...standard, audit: 100, miss: 100, falseAlarm: 100 }
  const zero = simulate({ ...r, auditBudget: 0 }, 1)[0]
  assert.equal(zero.auditSpend, 0)
  assert(zero.rows.every((row) => !row.hit))
  const full = simulate(r, 1)[0]
  assert.equal(full.falsePenalties, 3)
  assert(full.rows.every((row) => row.hit === row.id < 3))
  for (const f of simulate({ ...r, auditBudget: 7 })) {
    assert.equal(f.auditSpend, 6 * f.round)
    assert.equal(f.auditDelay, 15 * f.round)
  }
  assert(!validRules({ ...r, miss: -1 }))
})
test('migration uses per-capita rewards after every ten rounds and conserves population', () => {
  const fixed = simulate(presets[1].rules)
  const dynamic = simulate({ ...presets[1].rules, dynamic: true })
  assert.deepEqual(dynamic.slice(0, 10), fixed.slice(0, 10))
  assert(rowFor(dynamic[10], 3).population > 50)
  assert.notEqual(dynamic[99].outputRate, fixed[99].outputRate)
  for (const f of dynamic) {
    assert.equal(
      f.rows.reduce((n, row) => n + row.population, 0),
      300,
    )
    assert(f.rows.every((row) => row.population >= 1))
    assert.equal(
      f.rows.reduce((n, row) => n + row.earned, 0),
      100,
    )
  }
})
test('custom reward budgets conserve integer points under every payout method', () => {
  for (const reward of [10, 173, 1000])
    for (const payout of [0, 1, 2]) {
      for (const f of simulate({ ...standard, reward, payout, dynamic: true })) {
        assert.equal(
          f.rows.reduce((s, r) => s + r.total, 0),
          reward * f.round,
        )
        assert.equal(f.concentration, (f.rows[0].total * 100) / (reward * f.round))
      }
    }
  assert(!validRules({ ...standard, reward: 0 }))
})
test('admission is applied before winner selection and cannot exclude all miners', () => {
  assert(!validRules({ ...standard, maxDelay: 50 }))
  for (const payout of [0, 1, 2]) {
    const f = simulate({ ...presets[1].rules, requireAll: true, maxDelay: 100, payout })
    for (const frame of f) {
      assert.equal(rowFor(frame, 3).earned, 0)
      assert.equal(
        frame.rows.reduce((s, x) => s + x.earned, 0),
        100,
      )
      for (const x of frame.rows) if (x.ms > 100) assert.equal(x.earned, 0)
    }
  }
})
import { verifyRound } from '../src/verification.ts'
test('the check list distinguishes inspected miners from those actually penalized', () => {
  const ids = [0, 1, 2, 3, 4, 5]
  const r = { ...standard, audit: 100, miss: 100 }
  const scan = verifyRound(r, 1, ids)
  assert.deepEqual([...scan.checked], ids)
  assert.equal(scan.penalties.size, 0)
  assert.equal(verifyRound({ ...r, auditBudget: 0 }, 1, ids).checked.size, 0)
})
