import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { createHash, randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { standard, validRules } from '../src/engine.ts'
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
      const session = hash(req.headers.cookie?.match(/(?:^|; *)arena_sid=([a-f0-9]{64})(?:;|$)/)?.[1] ?? '')
      const user = db
        .prepare(
          'SELECT id,name FROM players JOIN sessions ON players.id=sessions.player WHERE digest=? AND expires>?',
        )
        .get(session, Date.now())
      const day = todayHK()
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
