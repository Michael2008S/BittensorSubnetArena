import { tr } from './i18n.ts'
import { useState } from 'react'
import { compileFormula } from './formula'
const example = 'acc * cover / 100'
export function FormulaEditor({ value, apply }: { value: string; apply: (formula: string) => void }) {
  const [input, set] = useState(value || example)
  const formula = input.trim()
  let error = ''
  let score = 0
  try {
    score = compileFormula(formula)([90, 70, 60, 100])
  } catch (e) {
    error = (e as Error).message
  }
  return (
    <details className="formula-editor">
      <summary>
        {tr('自定义评分公式 · ')}
        {value ? tr('已启用') : tr('未启用')}
      </summary>
      <p className="muted">
        {tr(
          'acc 准确率、speed 响应速度分、saving 成本效率分、cover 覆盖率均为 0 至 100。支持 + − * / 和括号，除数限正常数。结果限制在 0 至 100，再计算抽查扣分。',
        )}
      </p>
      <textarea
        rows={3}
        maxLength={120}
        aria-label={tr('评分表达式')}
        value={input}
        onChange={(e) => set(e.target.value)}
      />
      {error ? (
        <p role="alert" className="bad">
          {error}
        </p>
      ) : (
        <p>
          {tr('样例输入 90、70、60、100 → ')}
          {score.toFixed(2)}
          {tr(' 分')}
        </p>
      )}
      <button className="btn small" disabled={!!error || value === formula} onClick={() => apply(formula)}>
        {tr('启用公式')}
      </button>
      {value && (
        <button className="link" onClick={() => apply('')}>
          {tr('恢复权重')}
        </button>
      )}
    </details>
  )
}
