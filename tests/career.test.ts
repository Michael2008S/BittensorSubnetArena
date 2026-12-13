import test from 'node:test'
import assert from 'node:assert/strict'
import { settle, quote } from '../src/career.ts'
const base = { model: 0, gpu: false, parallel: false, research: false, hard: false }
test('capital costs are paid once, maintenance per period and concurrent batches settle independently', () => {
  const plan = { ...base, gpu: true, parallel: true, research: true }
  const [a, b] = settle([plan, plan])
  assert.equal(a.equipment, 700)
  assert.equal(b.equipment, 0)
  assert.equal(b.maintenance, 43)
  assert.equal(b.ranks.length, 2)
  assert.equal(b.balance, 1000 + a.net + b.net)
  assert.equal(quote({ ...base, hard: true }, []).player.accuracy, 58)
  assert.throws(() => settle(Array(13).fill(base)))
  assert.throws(() => settle([{ ...plan, model: 1, hard: true }]), /余额不足/)
})
