import { useState } from 'react'
import { simulate, standard, miners, validRules, rounds, type Frame, type Rules } from './engine'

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
  add,
  canSave,
  items,
  save,
  restore,
}: {
  canSave: boolean
  add: (s: Snapshot) => void
  items: Snapshot[]
  save: () => void
  restore: (s: Snapshot, n: number) => void
}) {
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
      setMessage('已核对并导入 ' + round + ' 轮记录。')
    } catch {
      setMessage('导入失败，请使用本版本导出的完整 JSON 文件（最大 2 MB）。')
    }
  }
  return (
    <>
      <p className="muted">
        完成比赛自动保存，也可手动记录当前轮。保留最近 12 条，按原版本和种子重算回放。恢复后可继续模拟。
      </p>
      <button className="btn small" disabled={!canSave} onClick={save}>
        记录当前轮
      </button>
      <p>
        <label>
          导入模拟数据{' '}
          <input
            style={{ maxWidth: '100%' }}
            aria-label="导入模拟数据"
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
