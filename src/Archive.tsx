import { locale, tr } from './i18n.ts'
import { useState } from 'react'
import { simulate, standard, miners, validRules, rounds, type Frame, type Rules } from './engine'

export const version = 'arena-1.1'
export type Snapshot = {
  favorite?: boolean
  version: string
  name: string
  rules: Rules
  round: number
  at: number
  mode: 'preview' | 'run'
  result: Frame
}
export function validSnapshot(s: Snapshot) {
  return (
    s?.version === version &&
    typeof s.name === 'string' &&
    s.name.length <= 100 &&
    Number.isSafeInteger(s.at) &&
    s.at > 0 &&
    ['run', 'preview'].includes(s.mode) &&
    validRules(s.rules) &&
    Number.isInteger(s.round) &&
    s.round >= 1 &&
    s.round <= rounds &&
    s.result?.round === s.round &&
    Array.isArray(s.result.rows) &&
    s.result.rows.length === 6 &&
    s.result.rows.every(
      (row) => Number.isInteger(row?.id) && !!miners[row.id] && Number.isInteger(row.total),
    ) &&
    Number.isFinite(s.result.outputRate)
  )
}
export function retain(items: Snapshot[]) {
  let recent = 0
  return items.filter((item) => item.favorite === true || ++recent <= 12)
}
export function Archive({
  toggle,
  add,
  canSave,
  items,
  save,
  restore,
}: {
  toggle: (item: Snapshot) => void
  canSave: boolean
  add: (s: Snapshot) => void
  items: Snapshot[]
  save: () => void
  restore: (s: Snapshot, n: number) => void
}) {
  const [onlyFavorites, filter] = useState(false)
  const [message, setMessage] = useState('')
  async function upload(file: File) {
    try {
      if (file.size > 2_000_000) throw Error()
      const { version: v, round, rules, frames, name, mode, at } = JSON.parse(await file.text())
      const item: Snapshot = { version: v, round, rules, name, mode, at, result: frames.at(-1) }
      if (
        !validSnapshot(item) ||
        !Array.isArray(frames) ||
        frames.length !== round ||
        Object.keys(rules).some((k) => !Object.hasOwn(standard, k))
      )
        throw Error()
      const replay = simulate(rules, round)
      if (JSON.stringify(replay) !== JSON.stringify(frames)) throw Error()
      add({ ...item, result: replay[round - 1] })
      setMessage(tr('已核对并导入 ') + round + tr(' 轮记录。'))
    } catch {
      setMessage(tr('导入失败，请使用本版本导出的完整 JSON 文件（最大 2 MB）。'))
    }
  }
  return (
    <>
      <p className="muted">
        {tr(
          '完成比赛自动保存，也可手动记录当前轮。保留最近 12 条，按原版本和种子重算回放。恢复后可继续模拟。',
        )}
      </p>
      <button className="btn small" disabled={!canSave} onClick={save}>
        {tr('记录当前轮')}
      </button>
      <p>
        <label>
          {tr('导入模拟数据')}{' '}
          <input
            style={{ maxWidth: '100%' }}
            aria-label={tr('导入模拟数据')}
            type="file"
            accept=".json"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) void upload(file)
              e.target.value = ''
            }}
          />
        </label>
      </p>
      <p role="status">{message}</p>
      <label>
        <input type="checkbox" checked={onlyFavorites} onChange={(e) => filter(e.target.checked)} />
        {locale === 'en'
          ? 'Favorites only · saved beyond the 12 recent runs'
          : '只看收藏 · 收藏记录不占最近 12 条名额'}
      </label>
      {items.map(
        (s, i) =>
          (!onlyFavorites || s.favorite) && (
            <Entry key={s.at + '-' + i} item={s} restore={restore} toggle={() => toggle(s)} />
          ),
      )}
    </>
  )
}
function Entry({
  item: s,
  restore,
  toggle,
}: {
  toggle: () => void
  item: Snapshot
  restore: (s: Snapshot, n: number) => void
}) {
  const [n, setN] = useState(s.round)
  const winner = s.result.rows[0]
  return (
    <article className="snapshot">
      <b>
        {s.name} · {s.mode === 'preview' ? tr('预演') : tr('比赛')} {s.round}
        {tr(' 轮')}
      </b>
      <p className="muted">
        {new Date(s.at).toLocaleString()} · {s.version}
        {tr(' · 种子 ')}
        {s.rules.seed}
      </p>
      <p>
        {miners[winner.id].name}
        {tr(' 领跑 · ')}
        {winner.total}
        {tr(' 分 · 原创答对率 ')}
        {s.result.outputRate.toFixed(1)}%
      </p>
      <label>
        {tr('回放至第 ')}
        {n}
        {tr(' 轮')}{' '}
        <input
          aria-label={tr('回放轮次')}
          type="range"
          min={1}
          max={s.round}
          value={n}
          onChange={(e) => setN(+e.target.value)}
        />
      </label>
      <button className="btn small" onClick={() => restore(s, n)}>
        {tr('恢复记录')}
      </button>
      <button
        className="link"
        style={{ marginInlineStart: 14 }}
        aria-pressed={!!s.favorite}
        onClick={toggle}
      >
        {s.favorite
          ? locale === 'en'
            ? '★ Unfavorite'
            : '★ 取消收藏'
          : locale === 'en'
            ? '☆ Favorite'
            : '☆ 收藏实验'}
      </button>
    </article>
  )
}
