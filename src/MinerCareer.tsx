import { useState, useMemo } from 'react'
import { models, quote, seasonLength, settle, type Plan } from './career'
import { tasks } from './engine'
import { Select, Robot, Coin } from './common'
const key = 'arena-career-1'
function loadCareer(): Plan[] {
  try {
    const h = JSON.parse(localStorage.getItem(key) ?? '[]')
    settle(h)
    return h
  } catch {
    return []
  }
}
export function Career() {
  const [history, setHistory] = useState(loadCareer)
  const [plan, choose] = useState<Plan>(
    history.at(-1) ?? { model: 0, gpu: false, parallel: false, research: false, hard: false },
  )
  const [error, warn] = useState(false)
  const ledger = useMemo(() => settle(history), [history])
  const balance = ledger.at(-1)?.balance ?? 1000
  const q = quote(plan, history)
  const finished = history.length >= seasonLength
  const options = [
    ['gpu', 'GPU 加速 · 购置 300，每期维护 18，延迟降低 55%'],
    ['parallel', '双路并发 · 购置 180，每期维护 25，同时处理两批任务'],
    ['research', '量化研发 · 一次投入 100，推理成本降低约 35%'],
    ['hard', '困难合约 · 准确率比普通低 23 个百分点，收入 ×1.8，推理成本 ×1.5'],
  ] as const
  function update(h: Plan[]) {
    setHistory(h)
    try {
      localStorage.setItem(key, JSON.stringify(h))
      warn(false)
    } catch {
      warn(true)
    }
  }
  return (
    <div className="career">
      <div className="page-title">
        <h1>矿工经营</h1>
        <Coin amount={balance} />
      </div>
      <p className="note">
        每季 12 期，从 1,000 点起步。每批与六种策略竞争 10
        轮。设备和模型只在首次启用时购买。经营账户与学习积分分开结算。
      </p>
      {error && <p role="alert">浏览器未能保存进度。</p>}
      <div className="build-grid">
        <section className="panel">
          {finished ? (
            <h2>赛季结束 · 净收益 {balance - 1000} 点</h2>
          ) : (
            <>
              <h2>
                <Robot id={plan.model} /> 第 {history.length + 1} 期 · {tasks[q.rules.task]}
              </h2>
              <p>准确率 / 速度 / 成本 / 覆盖率权重　{q.rules.weights.join(' / ')}</p>
              <Select
                title="经营模型"
                labels={models.map(
                  (m, i) =>
                    m.name + ' · ' + (history.some((x) => x.model === i) ? '已购' : m.price + ' 点'),
                )}
                value={plan.model}
                onChange={(model) => choose({ ...plan, model })}
              />
              {options.map(([k, label]) => (
                <label key={k}>
                  <input
                    type="checkbox"
                    checked={plan[k]}
                    onChange={(e) => choose({ ...plan, [k]: e.target.checked })}
                  />
                  {label}
                </label>
              ))}
              <p>
                {q.player.accuracy}% 准确率 · {q.player.ms} ms · {q.batches} 批
              </p>
              <p>
                采购 {q.equipment} · 推理 {q.inference} · 维护 {q.maintenance}
              </p>
              <button
                className="btn primary"
                disabled={q.total > balance}
                onClick={() => update([...history, plan])}
              >
                {q.total > balance ? '余额不足，请调整方案' : '投入 ' + q.total + ' 点并运行'}
              </button>
            </>
          )}
          {history.length > 0 && (
            <details>
              <summary>重新开季</summary>
              <button className="btn small" onClick={() => update([])}>
                清空本季记录并重新开始
              </button>
            </details>
          )}
        </section>
        <section className="panel">
          <h2>经营账本</h2>
          {!history.length && <p className="muted">完成第一期后，在这里对比合约收入、各项支出和排名。</p>}
          {ledger
            .slice()
            .reverse()
            .map((x, i) => (
              <article key={history.length - i}>
                <b>
                  第 {history.length - i} 期 · {models[x.plan.model].name} · 第 {x.ranks.join(' / ')} 名
                </b>
                <p>
                  收入 {x.revenue} · 净收益 {x.net} · 余额 {x.balance}
                </p>
                <small>
                  采购 {x.equipment} · 推理 {x.inference} · 维护 {x.maintenance}
                </small>
              </article>
            ))}
        </section>
      </div>
    </div>
  )
}
