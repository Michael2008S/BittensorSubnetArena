import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { community } from './community.mjs'
import { contestVersion as version, todayHK, daily, scoreMechanism } from '../src/contest.ts'
import { standard } from '../src/engine.ts'
test('two players, server-side scoring, daily uniqueness and account recovery', async (t) => {
  const server = community(':memory:')
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const base = 'http://127.0.0.1:' + server.address().port + '/api/'
  function client() {
    let cookie = ''
    return async (path, data, status = 200) => {
      const response = await fetch(
        base + path,
        data
          ? {
              method: 'POST',
              headers: { 'content-type': 'application/json', cookie },
              body: JSON.stringify(data),
            }
          : { headers: { cookie } },
      )
      assert.equal(response.status, status, path)
      cookie = response.headers.get('set-cookie')?.split(';')[0] ?? cookie
      return response.json()
    }
  }
  const a = client(),
    b = client()
  const day = todayHK()
  const entry = { day, version, weights: standard.weights, payout: 1, audit: 30 }
  await a('compete', entry, 401)
  const player = await a('register', { name: '玩家甲' })
  await b('register', { name: '玩家甲' }, 409)
  await b('register', { name: '玩家乙' })
  await a('compete', { ...entry, score: 100 }, 400)
  await a('compete', { ...entry, version: 'old' }, 409)
  await a('compete', { ...entry, day: '2001-01-01' }, 409)
  await a('compete', { ...entry, weights: [0] }, 400)
  const first = await a('compete', entry)
  assert.equal(first.score, scoreMechanism(daily(day), standard).score)
  assert.equal((await a('compete', entry)).improved, false)
  await b('compete', { ...entry, audit: 0 })
  const board = await a('rankings')
  for (const list of [board.daily, board.season, board.global]) {
    assert.equal(list.length, 2)
    assert(list[0].score >= list[1].score)
    assert(list.every((r) => r.days === 1 && r.stars === Number(r.score >= 70)))
  }
  const rules = {
    ...standard,
    subnet: 'Trial',
    reward: 220,
    requireAll: true,
    formula: 'acc * cover / 100',
  }
  await a('publish', { version, rules: { ...rules, formula: 'unknown' } }, 400)
  await a('publish', { version, rules })
  assert.equal((await a('publish', { version, rules })).published, false)
  const [subnet] = await b('subnets')
  assert.deepEqual(subnet.rules, rules)
  const choice = { version, id: subnet.id, model: 2 }
  await b('enter', { ...choice, points: 999 }, 400)
  const trial = await b('enter', choice)
  assert.deepEqual(await a('enter', choice), trial)
  await b('enter', choice)
  const entries = await b('subnets/' + subnet.id)
  assert.equal(entries.length, 2)
  assert(entries.every((row) => row.points === trial.points))
  await a('logout', {})
  await a('compete', entry, 401)
  await a('login', { recovery: 'x' }, 401)
  assert.deepEqual((await a('login', { recovery: player.recovery })).user, player.user)
})
