import { useEffect, useState } from 'react'
import { locale } from './i18n'
import { contestVersion } from './contest'
import type { Rules } from './engine'

export const connected = !!document.querySelector('meta[name="arena-community"]')
type User = { id: number; name: string }
type Account = { user: User | null; recovery?: string }
type Standing = { name: string; score: number; days: number; stars: number }
type Rankings = { day: string; version: string; daily: Standing[]; season: Standing[]; global: Standing[] }
const text = (zh: string, en: string) => (locale === 'en' ? en : zh)
export async function request<T>(path: string, data?: object): Promise<T> {
  const response = await fetch('/api/' + path, {
    signal: AbortSignal.timeout(10000),
    ...(data
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }
      : {}),
  })
  if (!response.ok) throw response.status
  return response.json()
}
export function Community({ rules, day }: { rules?: Rules; day: string }) {
  const [player, setPlayer] = useState<User | null>(null)
  const [name, setName] = useState('')
  const [recovery, setRecovery] = useState('')
  const [secret, setSecret] = useState('')
  const [message, setMessage] = useState('')
  const [busy, lock] = useState(false)
  const [board, update] = useState<Rankings>()
  const [tab, select] = useState<'daily' | 'season' | 'global'>('daily')
  async function action(work: () => Promise<void>) {
    if (busy) return
    lock(true)
    setMessage('')
    try {
      await work()
    } catch (e) {
      setMessage(
        e === 401
          ? text('请检查登录码并重新登录。', 'Check your recovery code and sign in again.')
          : e === 409
            ? text('昵称已使用或赛题已更新，请刷新。', 'Name taken or challenge updated. Refresh to retry.')
            : e === 400
              ? text(
                  '昵称限 2 至 20 个文字、数字、下划线或短横线。',
                  'Use 2–20 letters, numbers, underscores or hyphens.',
                )
              : text('连接失败，请刷新榜单重试。', 'Connection failed. Refresh to retry.'),
      )
    } finally {
      lock(false)
    }
  }
  async function refresh() {
    const [account, ranking] = await Promise.all([request<Account>('me'), request<Rankings>('rankings')])
    setPlayer(account.user)
    update(ranking)
  }
  useEffect(() => {
    void action(refresh)
  }, [])
  function account(path: 'login' | 'logout' | 'register') {
    void action(async () => {
      const result = await request<Account>(path, { name, recovery })
      setPlayer(result.user)
      setSecret(result.recovery ?? '')
      setRecovery('')
      setName('')
    })
  }
  function compete() {
    if (!rules) return
    const { weights, payout, audit } = rules
    void action(async () => {
      const result = await request<{ score: number; best: number }>('compete', {
        version: contestVersion,
        day,
        weights,
        payout,
        audit,
      })
      setMessage(
        text('服务器复算 ', 'Verified score ') +
          result.score +
          text(' · 今日最佳 ', ' · Best ') +
          result.best,
      )
      await refresh()
    })
  }
  return (
    <section className="panel league">
      <div className="panel-head">
        <h2>{text('社区联赛', 'Community league')}</h2>
        <button disabled={busy} className="link" onClick={() => action(refresh)}>
          {text('刷新榜单', 'Refresh')}
        </button>
      </div>
      <p className="muted">
        {text(
          '公开参赛后，榜单展示昵称和成绩。每日取最高分，满 70 分得一星。月度和总榜累加每日最高分。',
          'Entering publishes your name and score. Each daily best counts once toward monthly and overall standings. Earn one star per day at 70 points.',
        )}
      </p>
      {player ? (
        <div className="league-line">
          <b>{player.name}</b>
          <button className="link" disabled={busy} onClick={() => account('logout')}>
            {text('退出登录', 'Sign out')}
          </button>
          {rules ? (
            <button disabled={busy} className="btn primary" onClick={compete}>
              {text('用本次方案公开参赛', 'Enter with this policy')}
            </button>
          ) : (
            <span>{text('先提交机制或载入最佳方案。', 'Submit a mechanism or load your best first.')}</span>
          )}
        </div>
      ) : (
        <div className="league-line">
          <input
            maxLength={20}
            aria-label={text('玩家昵称', 'Player name')}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={text('玩家昵称', 'Player name')}
          />
          <button disabled={busy || !name} className="btn small" onClick={() => account('register')}>
            {text('创建账户', 'Register')}
          </button>
          <input
            type="password"
            autoComplete="off"
            aria-label={text('登录码', 'Recovery code')}
            placeholder={text('登录码', 'Recovery code')}
            value={recovery}
            onChange={(e) => setRecovery(e.target.value)}
          />
          <button disabled={busy || !recovery} className="btn small" onClick={() => account('login')}>
            {text('登录', 'Sign in')}
          </button>
        </div>
      )}
      {secret && (
        <div className="note">
          {text(
            '请私下保存一次性展示的登录码，凭此码可在其他设备登录。',
            'Save this private recovery code now to sign in on another device.',
          )}
          <input
            readOnly
            aria-label={text('新账户登录码', 'New recovery code')}
            value={secret}
            onFocus={(e) => e.target.select()}
          />
          <button className="link" onClick={() => setSecret('')}>
            {text('已保存，隐藏', 'Saved, hide')}
          </button>
        </div>
      )}
      <p role="status">{message}</p>
      <div className="league-line">
        {(['daily', 'season', 'global'] as const).map((key, i) => (
          <button
            key={key}
            className={'btn small ' + (key === tab ? 'primary' : '')}
            aria-pressed={tab === key}
            onClick={() => select(key)}
          >
            {[text('今日榜', 'Daily'), text('月度赛季', 'Monthly'), text('总榜', 'Overall')][i]}
          </button>
        ))}
        <small>
          {board?.day} · {board?.version}
        </small>
      </div>
      {board && (
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>{text('玩家', 'Player')}</th>
              <th>{text('参赛天数', 'Days')}</th>
              <th>★</th>
              <th>{text('得分', 'Score')}</th>
            </tr>
          </thead>
          <tbody>
            {board[tab].map((row, i) => (
              <tr key={row.name} className={player?.name === row.name ? 'mine' : ''}>
                <td>{i + 1}</td>
                <td>{row.name}</td>
                <td>{row.days}</td>
                <td>{row.stars}</td>
                <td>{row.score.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {board && !board[tab].length && <p>{text('等待首位玩家参赛。', 'Waiting for the first entry.')}</p>}
    </section>
  )
}
