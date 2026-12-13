import { capture } from '../src/chain.ts'
import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { createHash, randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { models } from '../src/career.ts'
import { simulate, rowFor, standard, validRules } from '../src/engine.ts'
import { contestVersion, todayHK, daily, scoreMechanism } from '../src/contest.ts'

const token = () => randomBytes(32).toString('hex')
const hash = (value) => createHash('sha256').update(value).digest('hex')
function requireInput(condition, status = 400) {
  if (!condition) throw Object.assign(new Error('Invalid request'), { status })
}
async function readJSON(req) {
  requireInput(req.headers['content-type'] === 'application/json', 415)
  let size = 0
  const chunks = []
  for await (const chunk of req) {
    size += chunk.length
    requireInput(size <= 8192, 413)
    chunks.push(chunk)
  }
  const body = JSON.parse(Buffer.concat(chunks).toString())
  requireInput(body && typeof body === 'object' && !Array.isArray(body))
  return body
}

export function community(filename) {
  const db = new DatabaseSync(filename)
  db.exec(`
 PRAGMA busy_timeout=3000;
 CREATE TABLE IF NOT EXISTS players(id INTEGER PRIMARY KEY,name TEXT UNIQUE COLLATE NOCASE, recovery TEXT UNIQUE);
 CREATE TABLE IF NOT EXISTS subnets(id INTEGER PRIMARY KEY, owner INTEGER REFERENCES players(id),version TEXT, rules TEXT, UNIQUE(owner,version,rules));
 CREATE TABLE IF NOT EXISTS matches(subnet INTEGER REFERENCES subnets(id),player INTEGER REFERENCES players(id),model INTEGER,points INTEGER,PRIMARY KEY(subnet,player));
 CREATE TABLE IF NOT EXISTS results (
 player INTEGER REFERENCES players(id), version TEXT, day TEXT, score INTEGER, policy TEXT,
 PRIMARY KEY(player,version,day));
 CREATE INDEX IF NOT EXISTS by_day ON results(version,day);
 CREATE TABLE IF NOT EXISTS sessions(digest TEXT PRIMARY KEY, player INTEGER REFERENCES players(id),expires INTEGER);
 `)
  const game = readFileSync(new URL('../Subnet-Arena.html', import.meta.url), 'utf8').replace(
    '<head>',
    '<head><meta name="arena-community" content="1">',
  )
  const inFlight = new Map()
  const server = createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    const reply = (data) => res.end(JSON.stringify(data))
    try {
      const path = req.url.split('?')[0]
      if (req.method === 'GET' && path === '/') {
        res.setHeader('Content-Type', 'text/html; charset=utf-8')
        return res.end(game)
      }
      if (req.method === 'GET' && path === '/api/observe') {
        const query = new URL(req.url, 'http://localhost').searchParams
        const network = query.get('network')
        const netuid = Number(query.get('netuid'))
        const height = query.get('height') ? Number(query.get('height')) : undefined
        requireInput(
          ['finney', 'test'].includes(network) &&
            Number.isInteger(netuid) &&
            netuid >= 1 &&
            netuid <= 65535,
        )
        requireInput(height === undefined || (Number.isSafeInteger(height) && height > 0))
        const key = [network, netuid, height].join('/')
        if (!inFlight.has(key)) {
          requireInput(inFlight.size < 4, 429)
          inFlight.set(
            key,
            capture(network, netuid, height).finally(() => inFlight.delete(key)),
          )
        }
        try {
          return reply(await inFlight.get(key))
        } catch {
          res.statusCode = 502
          return reply({ error: 'RPC unavailable' })
        }
      }
      const session = hash(req.headers.cookie?.match(/(?:^|; *)arena_sid=([a-f0-9]{64})(?:;|$)/)?.[1] ?? '')
      const user = db
        .prepare(
          'SELECT id,name FROM players JOIN sessions ON players.id=sessions.player WHERE digest=? AND expires>?',
        )
        .get(session, Date.now())
      const day = todayHK()
      if (req.method === 'GET' && path === '/api/subnets') {
        const rows = db
          .prepare(
            'SELECT s.id,name,rules FROM subnets s JOIN players p ON p.id=s.owner WHERE version=? ORDER BY s.id DESC LIMIT 50',
          )
          .all(contestVersion)
        return reply(rows.map((row) => ({ ...row, rules: JSON.parse(row.rules) })))
      }
      const match = path.match(/^\/api\/subnets\/(\d+)$/)
      if (req.method === 'GET' && match) {
        return reply(
          db
            .prepare(
              `SELECT p.name,m.model,m.points FROM matches m JOIN players p ON p.id=m.player
          JOIN subnets s ON s.id=m.subnet WHERE s.version=? AND s.id=? ORDER BY points DESC,name LIMIT 100`,
            )
            .all(contestVersion, Number(match[1])),
        )
      }
      if (req.method === 'GET' && path === '/api/rankings') {
        const rank = (prefix) =>
          db
            .prepare(
              `
         SELECT name, SUM(score)/100.0 AS score, COUNT(*) AS days,
         SUM(CASE WHEN score>=7000 THEN 1 ELSE 0 END) AS stars
         FROM results JOIN players ON players.id=results.player
         WHERE version=? AND day LIKE ?
         GROUP BY player ORDER BY score DESC,name ASC LIMIT 100
        `,
            )
            .all(contestVersion, prefix + '%')
        return reply({
          day,
          version: contestVersion,
          daily: rank(day),
          season: rank(day.slice(0, 7)),
          global: rank(''),
        })
      }
      if (req.method === 'GET' && path === '/api/me')
        return reply({ user: user ?? null, day, version: contestVersion })
      requireInput(req.method === 'POST', 404)
      const body = await readJSON(req)
      const cookie = (value, age) =>
        res.setHeader(
          'Set-Cookie',
          'arena_sid=' +
            value +
            '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' +
            age +
            (process.env.ARENA_SECURE === '1' ? '; Secure' : ''),
        )
      if (path === '/api/logout') {
        db.prepare('DELETE FROM sessions WHERE digest=?').run(session)
        cookie('', 0)
        return reply({ user: null })
      }
      if (path === '/api/register' || path === '/api/login') {
        let player, recovery
        if (path === '/api/register') {
          requireInput(typeof body.name === 'string' && /^[\p{L}\p{N}_-]{2,20}$/u.test(body.name))
          recovery = token()
          player = db
            .prepare(
              'INSERT INTO players(name,recovery) VALUES(?,?) ON CONFLICT DO NOTHING RETURNING id,name',
            )
            .get(body.name, hash(recovery))
          requireInput(player, 409)
        } else {
          requireInput(typeof body.recovery === 'string' && /^[0-9a-f]{64}$/.test(body.recovery), 401)
          player = db.prepare('SELECT id,name FROM players WHERE recovery=?').get(hash(body.recovery))
          requireInput(player, 401)
        }
        const sid = token()
        db.prepare('DELETE FROM sessions WHERE expires<=? OR digest=?').run(Date.now(), session)
        db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(hash(sid), player.id, Date.now() + 604800000)
        cookie(sid, 604800)
        return reply({ user: player, recovery })
      }
      requireInput(user, 401)
      requireInput(body.version === contestVersion, 409)
      if (path === '/api/publish') {
        const rules = body.rules
        requireInput(
          validRules(rules) &&
            rules.subnet?.trim() &&
            Object.keys(rules).every((k) => Object.hasOwn(standard, k)),
        )
        const encoded = JSON.stringify({ ...standard, ...rules })
        const published = db
          .prepare('INSERT INTO subnets(owner,version,rules) VALUES(?,?,?) ON CONFLICT DO NOTHING')
          .run(user.id, contestVersion, encoded)
        return reply({ published: !!published.changes })
      }
      if (path === '/api/enter') {
        const { id, model } = body
        requireInput(
          Object.keys(body).length === 3 &&
            Number.isSafeInteger(id) &&
            Number.isInteger(model) &&
            models[model],
        )
        const subnet = db
          .prepare('SELECT rules FROM subnets WHERE version=? AND id=?')
          .get(contestVersion, id)
        requireInput(subnet, 404)
        const frames = simulate(JSON.parse(subnet.rules), 100, models[model])
        const points = rowFor(frames.at(-1), 6).total
        db.prepare(
          `INSERT INTO matches(subnet,player,model,points) VALUES(?,?,?,?)
          ON CONFLICT(subnet,player) DO UPDATE SET model=excluded.model,points=excluded.points WHERE excluded.points>matches.points`,
        ).run(id, user.id, model, points)
        return reply({ points })
      }
      if (path === '/api/compete') {
        requireInput(body.day === day, 409)
        requireInput(
          Object.keys(body).every((k) => ['version', 'day', 'weights', 'payout', 'audit'].includes(k)),
        )
        const { weights, payout, audit } = body
        const policy = { weights, payout, audit }
        const rules = { ...standard, ...policy }
        requireInput(validRules(rules))
        const result = scoreMechanism(daily(day), rules)
        const saved = db
          .prepare(
            `
          INSERT INTO results(player,version,day,score,policy) VALUES(?,?,?,?,?)
          ON CONFLICT(player,version,day) DO UPDATE SET score=excluded.score,policy=excluded.policy
          WHERE excluded.score>results.score
        `,
          )
          .run(user.id, contestVersion, day, Math.round(result.score * 100), JSON.stringify(policy))
        const best = db
          .prepare('SELECT score FROM results WHERE player=? AND day=? AND version=?')
          .get(user.id, day, contestVersion)
        return reply({ score: result.score, best: best.score / 100, improved: !!saved.changes })
      }
      requireInput(false, 404)
    } catch (err) {
      res.statusCode = err.status ?? (err instanceof SyntaxError ? 400 : 500)
      if (res.statusCode === 500) console.error(err.message)
      reply({ error: res.statusCode })
    }
  })
  server.on('close', () => db.close())
  return server
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.ARENA_PORT || 4190)
  const host = process.env.ARENA_HOST || '127.0.0.1'
  community(process.env.ARENA_DATABASE || 'community.sqlite').listen(port, host, () =>
    console.log('http://' + host + ':' + port),
  )
}
