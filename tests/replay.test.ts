import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { decodeObservation, type Observation } from '../src/chain.ts'
import { replay } from '../src/replay.ts'
const read = (name: string): Observation =>
  JSON.parse(readFileSync(new URL('../src/observations/' + name + '.json', import.meta.url), 'utf8'))
const current = read('finney-sn1-9712634')
const earlier = read('finney-sn1-9705434')
const testnet = read('test-sn1-8650975')
test('captured mainnet blocks are one day apart and testnet has zero incentives', () => {
  const d = decodeObservation(current)
  assert.equal(d.time - decodeObservation(earlier).time, 86400000)
  assert.equal(d.permits, 10)
  assert.equal(d.incentive.length, 256)
  assert.equal(d.height, 9712634)
  assert.equal(decodeObservation(testnet).permits, 129)
  assert.deepEqual(replay(testnet, 1, 10000), [])
  assert.throws(() => decodeObservation({ ...current, network: 'test' }))
  assert.throws(() =>
    decodeObservation({ ...current, storage: { ...current.storage, Incentive: '0x0104' } }),
  )
})
test('counterfactual payout preserves the pool and raw weights', () => {
  for (const method of [0, 1, 2]) {
    const rows = replay(current, method, 10000)
    assert.equal(rows.length, 4)
    assert.equal(rows[0].weight, 34979)
    assert.equal(
      rows.reduce((sum, x) => sum + x.points, 0),
      10000,
    )
  }
  assert.equal(replay(current, 2, 10000)[0].points, 10000)
  assert.equal(replay(earlier, 0, 10000)[0].weight, 34680)
})
