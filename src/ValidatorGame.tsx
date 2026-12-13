import { tr } from './i18n.ts'
import { useState } from 'react'
import { miners } from './engine'
import { grade, reviewTasks } from './review'
const toggle = (a: number[], i: number) => (a.includes(i) ? a.filter((x) => x !== i) : [...a, i])
export function ValidatorGame() {
  const [checks, check] = useState<number[]>([])
  const [flags, flag] = useState<number[]>([])
  const [scores, score] = useState<number[]>([])
  const [done, finish] = useState(false)
  const day = scores.length + Number(!done)
  const result = done ? grade(day, checks, flags) : null
  return (
    <div className="career">
      <div className="page-title">
        <h1>{tr('验证者值班')}</h1>
        <b>
          {tr('第 ')}
          {day}
          {tr(' / 5 期')}
        </b>
      </div>
      <p className="note">
        {tr(
          '每期从 6 份匿名答卷中找出挑题、复制和随机作答。每份共 10 题，相似度是与旧答案的模拟重合度。花 2 点复核可查看一次可信的行为记录。漏判扣 20，误判扣 25，复核开销也计入扣分，每期满分 100。',
        )}
      </p>
      <section className="panel">
        <h2>
          {tr('剩余预算 ')}
          {4 - 2 * checks.length}
          {tr(' / 4 · 累计 ')}
          {scores.reduce((a, b) => a + b, 0)}
          {tr(' 分')}
        </h2>
        {reviewTasks(day).map((t, i) => (
          <div className="inspection" key={i}>
            <b>
              {tr('答卷 ')}
              {i + 1}
            </b>
            <span>
              {tr('答 ')}
              {t.answered}
              {tr(' 题 · 准确率 ')}
              {t.accuracy}
              {tr('% · 相似度 ')}
              {t.similarity}% · {t.ms} ms
            </span>
            {done || checks.includes(i) ? (
              <b>
                {miners[t.id].name} · {miners[t.id].label}
              </b>
            ) : (
              <button
                className="btn small"
                disabled={checks.length >= 2}
                onClick={() => check([...checks, i])}
              >
                {tr('复核答卷 ')}
                {i + 1}
              </button>
            )}
            {done ? (
              <b className={flags.includes(i) === t.id >= 3 ? 'good' : 'bad'}>
                {flags.includes(i)
                  ? t.id >= 3
                    ? tr('正确标记')
                    : tr('误判')
                  : t.id >= 3
                    ? tr('漏判')
                    : tr('正确放行')}
              </b>
            ) : (
              <label>
                <input
                  type="checkbox"
                  checked={flags.includes(i)}
                  onChange={() => flag(toggle(flags, i))}
                />
                {tr('标记风险 ')}
                {i + 1}
              </label>
            )}
          </div>
        ))}
        {result ? (
          <>
            <p role="status">
              {tr('本期 ')}
              {result.score}
              {tr(' 分 · 漏判 ')}
              {result.missed}
              {tr(' · 误判 ')}
              {result.falseAlarms}
              {tr(' · 花费')} {result.spent}
              {tr(' 点')}
            </p>
            <button
              className="btn primary"
              onClick={() => {
                check([])
                flag([])
                finish(false)
                if (day === 5) score([])
              }}
            >
              {day === 5 ? tr('重新值班') : tr('下一期')}
            </button>
          </>
        ) : (
          <button
            className="btn primary"
            onClick={() => {
              score([...scores, grade(day, checks, flags).score])
              finish(true)
            }}
          >
            {tr('提交判定')}
          </button>
        )}
      </section>
    </div>
  )
}
