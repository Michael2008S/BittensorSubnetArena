import { locale, tr } from './i18n.ts'
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import {
  ChevronDown,
  CircleHelp,
  Crosshair,
  Layers,
  X,
  Zap,
  Coins,
  SlidersHorizontal,
  RotateCcw,
  Settings2,
  ShieldCheck,
} from 'lucide-react'
import { coin, robots } from './art'
import {
  adjust,
  factors,
  payoutNames,
  presets,
  ruleName,
  sameRules,
  standard,
  tasks,
  type Rules,
  type Scheme,
} from './engine'

export function Coin({ amount }: { amount?: number }) {
  return (
    <span className="coins">
      <img alt="" src={coin} />
      {amount?.toLocaleString('en-US')}
    </span>
  )
}
export function Robot({ id }: { id: number }) {
  return <img className="robot" src={robots[id]} alt="" />
}
export function Modal({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string
  onClose: () => void
  children: ReactNode
  wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={wide ? 'wide' : ''}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="inside">
        <header>
          <h2>{title}</h2>
          <button aria-label={tr('关闭')} className="icon" onClick={onClose}>
            <X />
          </button>
        </header>
        <div className="modal-body">{children}</div>
      </div>
    </dialog>
  )
}
export function Select({
  value,
  onChange,
  labels,
  title,
}: {
  value: number
  onChange: (i: number) => void
  labels: readonly string[]
  title: string
}) {
  return (
    <div className="select">
      <select aria-label={title} value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {labels.map((s, i) => (
          <option key={i} value={i}>
            {s}
          </option>
        ))}
      </select>
      <ChevronDown size={17} />
    </div>
  )
}
const factorIcons = [Crosshair, Zap, Coins, Layers]
const colors = ['#9471f9', '#ffab39', '#44c995', '#5ba9ff']
export interface ConfigProps {
  rules: Rules
  change: (r: Rules) => void
  saved: Scheme[]
}
export function Config({
  rules,
  change,
  saved,
  advanced,
  help,
  children,
}: ConfigProps & { advanced?: () => void; help: () => void; children?: ReactNode }) {
  const list = [...presets, ...saved]
  const idx = list.findIndex((s) => sameRules(s.rules, rules))
  const lastAudit = useRef(30)
  const drag = useRef<number[] | null>(null)
  return (
    <section className="panel config">
      <div className="panel-head">
        <h2>
          <SlidersHorizontal />
          {tr('激励配置')}
        </h2>
        <button className="link" onClick={() => change(standard)}>
          <RotateCcw />
          {tr('重置')}
        </button>
      </div>
      <Select
        title={tr('激励预设')}
        value={idx < 0 ? list.length : idx}
        labels={[...list.map((s) => s.name), ...(idx < 0 ? [ruleName(rules, saved)] : [])]}
        onChange={(i) => change(list[i].rules)}
      />
      {rules.formula && (
        <p className="note formula-text">
          {tr('公式生效中 · ')}
          {rules.formula}
          <br />
          <button className="link" onClick={() => change({ ...rules, formula: '' })}>
            {tr('改用权重')}
          </button>
        </p>
      )}
      <div className="weights">
        {factors.map((label, i) => {
          const Icon = factorIcons[i]
          return (
            <label
              key={i}
              style={{ '--accent': colors[i], '--value': rules.weights[i] + '%' } as CSSProperties}
            >
              <span className="factor">
                <Icon />
                {label}
                <b>{rules.weights[i]}%</b>
              </span>
              <input
                type="range"
                min="0"
                max="100"
                disabled={!!rules.formula}
                value={rules.weights[i]}
                aria-label={label}
                aria-valuetext={rules.weights[i] + '%'}
                onPointerDown={() => {
                  drag.current = rules.weights
                }}
                onPointerUp={() => {
                  drag.current = null
                }}
                onPointerCancel={() => {
                  drag.current = null
                }}
                onBlur={() => {
                  drag.current = null
                }}
                onChange={(e) =>
                  change({
                    ...rules,
                    weights: adjust(drag.current ?? rules.weights, i, Number(e.target.value)),
                  })
                }
              />
            </label>
          )
        })}
      </div>
      <div className="options">
        <span className="inline">
          <ShieldCheck size={18} />
          {tr('隐藏测试')}
          <button className="help" aria-label={tr('了解评分机制')} onClick={help}>
            <CircleHelp />
          </button>
          <button
            className="switch"
            aria-label={tr('隐藏测试')}
            role="switch"
            aria-checked={!!rules.audit}
            onClick={() => {
              if (rules.audit) lastAudit.current = rules.audit
              change({ ...rules, audit: rules.audit ? 0 : lastAudit.current })
            }}
          >
            <span />
          </button>
        </span>
        {advanced && (
          <button className="link" onClick={advanced}>
            <Settings2 />
            {tr('高级设置')}
          </button>
        )}
      </div>
      {children}
    </section>
  )
}
export function Advanced({ rules: r, change }: { rules: Rules; change: (r: Rules) => void }) {
  return (
    <div className="advanced">
      <label>
        {tr('任务场景')}
        <Select
          title={tr('任务场景')}
          value={r.task}
          labels={tasks}
          onChange={(task) => change({ ...r, task })}
        />
      </label>
      <label>
        {tr('奖励分配')}
        <Select
          title={tr('奖励分配')}
          value={r.payout}
          labels={payoutNames}
          onChange={(payout) => change({ ...r, payout })}
        />
      </label>
      {(
        [
          ['audit', tr('每位验证者抽查率'), 0, 100, 5],
          ['validators', tr('验证者数量'), 1, 9, 1],
          ['risk', tr('风险策略占比'), 10, 90, 10],
        ] as const
      ).map(([k, label, min, max, step]) => (
        <label key={k} className="field">
          <span>
            {label}
            <b>
              {r[k]}
              {k !== 'validators' ? '%' : ''}
            </b>
          </span>
          <input
            type="range"
            aria-label={label}
            min={min}
            max={max}
            step={step}
            value={r[k]}
            style={{ '--value': ((r[k] - min) / (max - min)) * 100 + '%' } as CSSProperties}
            onChange={(e) => change({ ...r, [k]: Number(e.target.value) })}
          />
        </label>
      ))}
      <details>
        <summary>{tr('验证预算与误差')}</summary>
        <p className="muted">
          {tr('每次检查消耗 2 点独立预算，增加 5 ms 模拟延迟。超额时随机分配检查机会。')}
        </p>
        {(
          [
            ['auditBudget', tr('每轮预算'), 126, 36],
            ['falseAlarm', tr('误判率'), 100, 0],
            ['miss', tr('漏判率'), 100, 0],
          ] as const
        ).map(([key, label, max, fallback]) => (
          <label className="field" key={key}>
            <span>
              {label}
              <b>
                {r[key] ?? fallback}
                {key === 'auditBudget' ? tr(' 点') : '%'}
              </b>
            </span>
            <input
              type="range"
              min={0}
              max={max}
              step={key === 'auditBudget' ? 2 : 1}
              value={r[key] ?? fallback}
              aria-label={label}
              style={{ '--value': ((r[key] ?? fallback) / max) * 100 + '%' } as CSSProperties}
              onChange={(e) => change({ ...r, [key]: +e.target.value })}
            />
          </label>
        ))}
      </details>
      <label>
        <input
          type="checkbox"
          checked={!!r.requireAll}
          onChange={(e) => change({ ...r, requireAll: e.target.checked })}
        />{' '}
        {tr('只奖励完整作答')}
      </label>
      <label>
        {tr('奖励准入延迟上限 · ')}
        {r.maxDelay ?? 1000} ms
        <input
          type="range"
          min="100"
          max="1000"
          step="50"
          aria-label={tr('奖励准入延迟上限')}
          value={r.maxDelay ?? 1000}
          onChange={(e) => change({ ...r, maxDelay: +e.target.value })}
        />
      </label>
      <label>
        {tr('每轮奖励池 · ')}
        {r.reward ?? 100}
        {tr(' 点')}
        <input
          type="range"
          min="10"
          max="1000"
          step="10"
          aria-label={tr('每轮奖励池')}
          value={r.reward ?? 100}
          onChange={(e) => change({ ...r, reward: +e.target.value })}
        />
      </label>
      <label>
        {tr('策略人口')}
        <Select
          title={tr('策略人口')}
          labels={[tr('固定人口'), tr('动态迁移'), locale === 'en' ? 'Strategy evolution' : '策略进化']}
          value={r.evolve ? 2 : Number(r.dynamic ?? false)}
          onChange={(v) => change({ ...r, dynamic: Boolean(v), evolve: v === 2 })}
        />
        {r.evolve && (
          <small>
            {locale === 'en'
              ? 'Every ten rounds, miners compare per-capita rewards less inference costs on past tasks. Below-average groups move 10% to the leader. Three periods below 10% of average reward trigger exit. Strict admission keeps one Fast miner available.'
              : '每 10 轮重算过去任务的净收益，选择算力、轻量模型或完整作答。人均奖励低于平均的组有 10% 转向最高组。连续三期低于均值一成则退出。严格准入下 Fast 至少保留一人。'}
          </small>
        )}
        {r.dynamic && !r.evolve && (
          <small>
            {tr(
              '每 10 轮，人均奖励低于平均的策略有 10% 矿工转向人均奖励最高的策略，向上取整，每组至少留 1 人。风险占比只决定初始人数。',
            )}
          </small>
        )}
      </label>
      <label>
        {tr('随机种子')}
        <span className="inline">
          <button
            aria-label={tr('更换种子')}
            className="link"
            onClick={() => change({ ...r, seed: 1 + ((r.seed + Math.floor(Math.random() * 9998)) % 9999) })}
          >
            {tr('换一组')}
          </button>
          <input
            type="number"
            aria-label={tr('随机种子')}
            min="1"
            max="9999"
            value={r.seed || ''}
            onBlur={() => {
              if (!r.seed) change({ ...r, seed: 1 })
            }}
            onChange={(e) =>
              change({ ...r, seed: Math.max(0, Math.min(9999, Math.floor(Number(e.target.value)))) })
            }
          />
        </span>
      </label>
      <p className="muted">
        {tr(
          '种子相同可复现同一批任务。风险组由选择作答、复制答案和随机作答三类策略均分，普通组也按三类均分。',
        )}
      </p>
    </div>
  )
}
