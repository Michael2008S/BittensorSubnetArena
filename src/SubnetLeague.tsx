import { useState, useEffect } from 'react'
import { request } from './Community'
import { locale } from './i18n'
import { models } from './career'
import { contestVersion as version } from './contest'
import { Robot, Select } from './common'
import { validRules, tasks, type Rules } from './engine'

type Listing = { id: number; name: string; rules: Rules }
type Result = { name: string; model: number; points: number }
const text = (zh: string, en: string) => (locale === 'en' ? en : zh)
export function SubnetLeague({ rules, change }: { rules: Rules; change: (rules: Rules) => void }) {
  const [list, setList] = useState<Listing[]>([])
  const [selected, choose] = useState(0)
  const [results, setResults] = useState<Result[]>([])
  const [model, setModel] = useState(0)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const subnet = list[selected]
  async function run(action: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setMessage('')
    try {
      await action()
    } catch (err) {
      setMessage(
        err === 401
          ? text('请先在每日挑战登录。', 'Sign in on the daily challenge page first.')
          : text('联赛请求失败，请刷新后重试。', 'Request failed. Refresh and retry.'),
      )
    } finally {
      setBusy(false)
    }
  }
  async function load(index: number, items = list) {
    const item = items[index]
    const standings = item ? await request<Result[]>('subnets/' + item.id) : []
    choose(index)
    setList(items)
    setResults(standings)
  }
  async function refresh() {
    const items = await request<Listing[]>('subnets')
    await load(0, items)
  }
  useEffect(() => {
    void run(refresh)
  }, [])
  async function publish() {
    const result = await request<{ published: boolean }>('publish', { rules, version })
    await refresh()
    setMessage(
      result.published
        ? text('已发布，其他玩家可以参赛。', 'Published. Other players can now enter.')
        : text('此版本已发布。', 'Already published.'),
    )
  }
  async function enter() {
    const result = await request<{ points: number }>('enter', { id: subnet.id, model, version })
    await load(selected)
    setMessage(text('本场奖励 ', 'Match reward ') + result.points)
  }
  return (
    <section className="panel league">
      <div className="panel-head">
        <h2>{text('子网挑战赛', 'Subnet contests')}</h2>
        <button className="link" disabled={busy} onClick={() => run(refresh)}>
          {text('刷新', 'Refresh')}
        </button>
      </div>
      <p className="muted">
        {text(
          '在每日挑战登录后，可公开发布工坊中的子网名称、图标和完整规则。每位玩家用选定模型与六组矿工竞争 100 轮，按个人最高累计奖励排名。',
          'Sign in under Daily challenge to publish your subnet name, icon and rules. Compete against six groups over 100 rounds. Your highest total reward counts.',
        )}
      </p>
      <div>
        <button
          className="btn small"
          disabled={busy || !rules.subnet?.trim() || !validRules(rules)}
          onClick={() => run(publish)}
        >
          {text('公开发布当前子网', 'Publish current subnet')}
        </button>
      </div>
      {list.length > 0 && (
        <fieldset disabled={busy}>
          <Select
            title={text('公开子网', 'Published subnet')}
            value={selected}
            labels={list.map((s) => s.rules.subnet + ' · ' + s.name)}
            onChange={(i) => run(() => load(i))}
          />
          <p>
            <Robot id={subnet.rules.emblem ?? 0} /> {tasks[subnet.rules.task]} · {text('种子 ', 'Seed ')}
            {subnet.rules.seed} · {text('每轮奖励 ', 'Reward per round ')}
            {subnet.rules.reward}
          </p>
          <button
            className="link"
            onClick={() => {
              change(subnet.rules)
              window.scrollTo(0, 0)
            }}
          >
            {text('载入工坊查看规则', 'Inspect in workshop')}
          </button>
          <div className="league-line">
            <Select
              title={text('参赛模型', 'Entry model')}
              labels={models.map((m) => m.name)}
              value={model}
              onChange={setModel}
            />
            <button className="btn primary" onClick={() => run(enter)}>
              {text('公开参赛', 'Enter contest')}
            </button>
          </div>
        </fieldset>
      )}
      <p role="status">{message}</p>
      {results.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>{text('玩家', 'Player')}</th>
              <th>{text('模型', 'Model')}</th>
              <th>{text('奖励', 'Reward')}</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r, i) => (
              <tr key={r.name}>
                <td>{i + 1}</td>
                <td>{r.name}</td>
                <td>{models[r.model].name}</td>
                <td>{r.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
