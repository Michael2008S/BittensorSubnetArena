import type { Strategy } from './evolution.ts'
import { localizedList } from './i18n.ts'
import { tr } from './i18n.ts'
import { draw } from './draw.ts'
import type { Player } from './engine.ts'
export const miners = localizedList(() => [
  {
    name: 'Honest',
    label: tr('认真作答'),
    ms: 360,
    cost: 46,
    color: '#4c90ff',
    info: tr('认真完成所有题目，准确率高，但需要更多算力和时间。'),
  },
  {
    name: 'Fast',
    label: tr('速度优先'),
    ms: 75,
    cost: 34,
    color: '#fa744e',
    info: tr('用较小的模型快速推理，以部分准确率换取低延迟。'),
  },
  {
    name: 'Cheap',
    label: tr('成本优先'),
    ms: 440,
    cost: 8,
    color: '#45c988',
    info: tr('使用低价算力完成全部任务，节省开销，但更慢。'),
  },
  {
    name: 'Selective',
    label: tr('选择作答'),
    ms: 190,
    cost: 20,
    color: '#ac77f3',
    info: tr('只提交前两道简单题，避开八道难题。只看已答题目时，准确率高达 100%。'),
  },
  {
    name: 'Copy',
    label: tr('复制答案'),
    ms: 470,
    cost: 12,
    color: '#f579a4',
    info: tr('复用其他矿工的输出。部分答案已经过期，隐藏测试能识别重复提交。'),
  },
  {
    name: 'Random',
    label: tr('随机作答'),
    ms: 105,
    cost: 6,
    color: '#ffbd36',
    info: tr('每题都在四个选项中随机猜测，几乎不花算力。'),
  },
])
export function perform(
  seed: number,
  round: number,
  id: number,
  player?: Player,
  strategy: Strategy = 'base',
) {
  const spec = player ?? miners[id]
  const rng = (k: number) => draw(seed, round, id * 200 + k)
  const answered = id === 3 && strategy !== 'complete' ? 2 : 10
  function answers() {
    if (player) return Math.min(10, Math.floor(player.accuracy / 10 + rng(0)))
    switch (id) {
      case 0:
        return round === 1 ? 9 : 8 + Number(rng(0) < 0.94) + Number(rng(1) < 0.26)
      case 1:
        return 7 + Number(rng(0) < 0.78) + Number(rng(1) < 0.16)
      case 2:
        return 6 + Number(rng(0) < 0.78) + Number(rng(1) < 0.36)
      case 3:
        return strategy === 'complete'
          ? 2 + Array.from({ length: 8 }, (_, k) => Number(rng(k) < 0.62)).reduce((a, b) => a + b, 0)
          : 2
      case 4:
        return 6 + Math.floor(rng(0) * 4)
      default:
        return Array.from({ length: 10 }, (_, k) => Number(rng(k) < 0.25)).reduce((s, x) => s + x, 0)
    }
  }
  const correct = Math.max(0, answers() - Number(strategy === 'compact' && rng(22) < 0.55))
  const accuracy = (100 * correct) / answered
  const coverage = 10 * answered
  const ms = Math.round(
    spec.ms *
      (strategy === 'gpu' ? 0.55 : strategy === 'compact' ? 0.85 : strategy === 'complete' ? 1.6 : 1) *
      (0.84 + rng(20) * 0.32),
  )
  const cost = Math.round(
    spec.cost * (strategy === 'gpu' ? 1.45 : strategy === 'compact' ? 0.5 : 1) * (0.9 + rng(21) * 0.2),
  )
  return { answered, correct, accuracy, coverage, ms, cost }
}
