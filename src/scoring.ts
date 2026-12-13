import type { Strategy } from './evolution.ts'
import { compileFormula } from './formula.ts'
import { perform } from './miners.ts'
import type { Rules, Player } from './engine.ts'
export function assess(
  r: Rules,
  round: number,
  id: number,
  hit: boolean,
  player?: Player,
  strategy?: Strategy,
) {
  const { answered, correct, accuracy, coverage, ms, cost } = perform(r.seed, round, id, player, strategy)
  const speed = Math.max(0, 100 - ms / (r.task === 1 ? 5 : 10))
  const saving = Math.max(0, 100 - cost * (r.task === 2 ? 1.8 : 1))
  const factors = [accuracy, speed, saving, coverage]
  const raw = r.formula
    ? compileFormula(r.formula)(factors)
    : r.weights.reduce((s, w, k) => s + w * factors[k], 0) / 100
  // The hidden probe is a fresh, mandatory task with a known answer.
  const score = raw * (hit ? 0.1 : 1)
  const quality = id === 4 ? 0 : correct * 10
  return { id, answered, correct, accuracy, coverage, speed, saving, ms, cost, score, hit, quality }
}
