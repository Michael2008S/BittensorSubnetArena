import type { Rules } from './engine.ts'
import { draw } from './draw.ts'
export function verifyRound(r: Rules, round: number, ids: number[]) {
  const requests = ids
    .flatMap((id) => Array.from({ length: r.validators }, (_, v) => ({ id, v })))
    .filter(({ id, v }) => draw(r.seed, round, id * 200 + 30 + v) * 100 < r.audit)
  const limit = Math.floor((r.auditBudget ?? 36) / 2)
  if (requests.length > limit) {
    const priority = ({ id, v }: { id: number; v: number }) => draw(r.seed, round, id * 200 + 60 + v)
    requests.sort((a, b) => priority(a) - priority(b))
    requests.length = limit
  }
  const penalties = new Set<number>()
  for (const { id, v } of requests) {
    const probability = id >= 3 && id <= 5 ? 100 - (r.miss ?? 0) : (r.falseAlarm ?? 0)
    if (draw(r.seed, round, id * 200 + 90 + v) * 100 < probability) penalties.add(id)
  }
  return {
    checked: new Set(requests.map((x) => x.id)),
    penalties,
    spend: requests.length * 2,
    delay: requests.length * 5,
  }
}
