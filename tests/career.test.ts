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
import { grade, reviewTasks } from '../src/review.ts'
test('reviewer has two checks, pays for evidence and can distinguish missed risks and false penalties', () => {
  for (let day = 1; day <= 5; day++) {
    const risks = reviewTasks(day).flatMap((x, i) => (x.id >= 3 ? [i] : []))
    assert.equal(grade(day, [0, 1], risks).score, 96)
    assert.equal(grade(day, [], []).missed, 3)
    assert.equal(grade(day, [], [0, 1, 2, 3, 4, 5]).falseAlarms, 3)
    assert.throws(() => grade(day, [0, 1, 2], []))
  }
})
import { milestones } from '../src/career.ts'
test('career badges are unique, cumulative and survive a new season', () => {
  const first = milestones(settle(Array(12).fill({ ...base, gpu: true, research: true })))
  assert(first.badges.includes(1) && first.badges.includes(3))
  const second = milestones(
    settle([
      { ...base, research: true },
      { ...base, research: true },
      { ...base, model: 1 },
      { ...base, model: 2 },
    ]),
    first,
  )
  assert.deepEqual(second.badges, [0, 1, 2, 3, 4])
  assert.deepEqual(milestones([], second), second)
})
