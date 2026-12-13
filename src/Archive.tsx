import { useState } from 'react'
import { miners, validRules, rounds, type Frame, type Rules } from './engine'

export const version = 'arena-1.1'
export type Snapshot = {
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
export function Archive({
  items,
  save,
  restore,
}: {
  items: Snapshot[]
  save: () => void
  restore: (s: Snapshot, n: number) => void
}) {
  return (
    <>
      <p className="muted">
        完成比赛自动保存，也可手动记录当前轮。保留最近 12 条，按原版本和种子重算回放。恢复后可继续模拟。
      </p>
      <button className="btn small" onClick={save}>
        记录当前轮
      </button>
      {items.map((s, i) => (
        <Entry key={s.at + '-' + i} item={s} restore={restore} />
      ))}
    </>
  )
}
function Entry({ item: s, restore }: { item: Snapshot; restore: (s: Snapshot, n: number) => void }) {
  const [n, setN] = useState(s.round)
  const winner = s.result.rows[0]
  return (
    <article className="snapshot">
      <b>
        {s.name} · {s.mode === 'preview' ? '预演' : '比赛'} {s.round} 轮
      </b>
      <p className="muted">
        {new Date(s.at).toLocaleString()} · {s.version} · 种子 {s.rules.seed}
      </p>
      <p>
        {miners[winner.id].name} 领跑 · {winner.total} 分 · 原创答对率 {s.result.outputRate.toFixed(1)}%
      </p>
      <label>
        回放至第 {n} 轮{' '}
        <input
          aria-label="回放轮次"
          type="range"
          min={1}
          max={s.round}
          value={n}
          onChange={(e) => setN(+e.target.value)}
        />
      </label>
      <button className="btn small" onClick={() => restore(s, n)}>
        恢复记录
      </button>
    </article>
  )
}
