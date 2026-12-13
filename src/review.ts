import { tr } from './i18n.ts'
import { simulate, standard } from './engine.ts'
export function reviewTasks(day: number) {
  const f = simulate({ ...standard, seed: 600 + day, audit: 0 }, day).at(-1)!
  return f.rows
    .map((r) => ({
      accuracy: r.accuracy,
      answered: r.answered,
      ms: r.ms,
      id: r.id,
      similarity: r.id === 4 ? 98 : (r.ms * 13 + day * 7) % 93,
    }))
    .sort((a, b) => a.ms - b.ms)
}
export function grade(day: number, checks: number[], flags: number[]) {
  const tasks = reviewTasks(day)
  if (
    !Number.isInteger(day) ||
    day < 1 ||
    day > 5 ||
    checks.length > 2 ||
    [checks, flags].some(
      (group) =>
        group.some((i) => !Number.isInteger(i) || !tasks[i]) || new Set(group).size !== group.length,
    )
  )
    throw Error(tr('检查无效'))
  const rows = tasks.map((task, i) => ({ ...task, risk: task.id >= 3, flagged: flags.includes(i) }))
  const missed = rows.filter((x) => x.risk && !x.flagged).length
  const falseAlarms = rows.filter((x) => !x.risk && x.flagged).length
  return {
    rows,
    missed,
    falseAlarms,
    spent: checks.length * 2,
    score: Math.max(0, 100 - 20 * missed - 25 * falseAlarms - checks.length * 2),
  }
}
