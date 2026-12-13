import { tr } from './i18n.ts'
// A bounded arithmetic grammar. Variables are normalized to the same 0..100 scale.
type Expr = (factors: number[]) => number
const variables = ['acc', 'speed', 'saving', 'cover']
let last: { text: string; run: Expr } | undefined
export function compileFormula(text: string): Expr {
  if (last?.text === text && last) return last.run
  if (typeof text !== 'string' || text.length > 120) throw Error(tr('公式最多 120 个字符'))
  const parts = text.match(/[a-z]+|\d+(?:\.\d+)?|\S/g) ?? []
  let position = 0
  function literal() {
    const token = parts[position++]
    if (!/^\d+(?:\.\d+)?$/.test(token) || Number(token) > 1000)
      throw Error(tr('请使用 0 到 1000 的数字或指定变量'))
    return Number(token)
  }
  function atom(): Expr {
    if (parts[position] === '(') {
      position++
      const expr = sum()
      if (parts[position++] !== ')') throw Error(tr('缺少右括号'))
      return expr
    }
    const index = variables.indexOf(parts[position])
    if (index >= 0) {
      position++
      return (values) => values[index]
    }
    const n = literal()
    return () => n
  }
  function product(): Expr {
    let expr = atom()
    while (parts[position] === '*' || parts[position] === '/') {
      const op = parts[position++]
      const left: Expr = expr
      if (op === '/') {
        const n = literal()
        if (n < 0.001) throw Error(tr('除数必须为不小于 0.001 的常数'))
        expr = (values) => left(values) / n
      } else {
        const right = atom()
        expr = (values) => left(values) * right(values)
      }
    }
    return expr
  }
  function sum(): Expr {
    let expr = product()
    while (parts[position] === '+' || parts[position] === '-') {
      const op = parts[position++]
      const left: Expr = expr
      const right = product()
      expr = (values) => (op === '+' ? left(values) + right(values) : left(values) - right(values))
    }
    return expr
  }
  const raw = sum()
  if (position !== parts.length) throw Error(tr('请检查运算符、变量或括号'))
  const run: Expr = (values) => Math.max(0, Math.min(100, raw(values)))
  last = { text, run }
  return run
}
export function validFormula(value: unknown) {
  if (value === undefined || value === '') return true
  if (typeof value !== 'string') return false
  try {
    compileFormula(value)
    return true
  } catch {
    return false
  }
}
