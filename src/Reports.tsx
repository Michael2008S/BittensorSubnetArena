import type { stressTest } from './stress'
import { locale } from './i18n.ts'
import { tr } from './i18n.ts'
import ExperimentWorker from './experiment.worker?worker&inline'
import { useEffect, useState } from 'react'
import { ArrowRight, ArrowUpRight, ShieldCheck } from 'lucide-react'
import { Coin, Robot, Select } from './common'
import { percent, metrics } from './Arena'
import {
  eligible,
  miners,
  presets,
  rowFor,
  simulate,
  ruleName,
  type Frame,
  type Rules,
  type Scheme,
  factorialExperiment,
  factors,
  payoutNames,
  tasks,
} from './engine'

function strategyLabel(row: Frame['rows'][number]) {
  if (!row.population) return locale === 'en' ? 'Exited' : '已退出'
  const labels =
    locale === 'en'
      ? { base: 'Baseline', gpu: 'GPU boost', compact: 'Compact model', complete: 'All tasks' }
      : { base: '初始策略', gpu: '算力升级', compact: '轻量模型', complete: '完整作答' }
  return labels[row.strategy ?? 'base']
}
export function Details({ frame, id, rules }: { frame?: Frame; id: number; rules: Rules }) {
  const m = miners[id],
    row = frame && rowFor(frame, id)
  return (
    <>
      <div className="profile">
        <Robot id={id} />
        <div>
          <h3>{m.label}</h3>
          <p>{rules.evolve && row ? strategyLabel(row) : m.info}</p>
        </div>
      </div>
      {row?.population === 0 ? (
        <p className="note">
          {locale === 'en'
            ? 'This group has exited. Prior rewards remain in the standings.'
            : '该组已退出，排行榜保留历史所得。'}{' '}
          {row.total} {tr(' 分')}
        </p>
      ) : row && frame ? (
        <>
          <h3>
            {locale === 'en' ? 'Round ' : tr('第 ')}
            {frame.round}
            {tr(' 轮 · 累计排名 #')}
            {row.rank}
          </h3>
          <dl>
            {[
              [tr('答对 / 作答 / 总题量'), row.correct + ' / ' + row.answered + ' / 10'],
              [
                tr('本轮人数 / 人均奖励'),
                row.population + tr(' 人 / ') + (row.earned / row.population).toFixed(2) + tr(' 点'),
              ],
              [tr('准确率'), row.accuracy + '%'],
              [tr('覆盖率'), row.coverage + '%'],
              [tr('响应时间'), row.ms + ' ms'],
              [tr('每题成本'), row.cost + tr(' 点')],
              [tr('累计抽查命中'), row.hits + tr(' 轮')],
              [tr('本轮得分'), row.score.toFixed(2)],
              [tr('本轮奖励'), <Coin amount={row.earned} />],
              [tr('累计奖励'), <Coin amount={row.total} />],
            ].map(([k, v]) => (
              <div key={String(k)}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <details>
            <summary>{tr('展开得分计算')}</summary>
            <p className="muted">
              {rules.formula ||
                [row.accuracy, row.speed, row.saving, row.coverage]
                  .map((v, i) => factors[i] + ' ' + v.toFixed(1) + ' × ' + rules.weights[i] + '%')
                  .join(' ＋ ')}{' '}
              = {(row.score * (row.hit ? 10 : 1)).toFixed(2)}
              {tr(' 分')}
              {row.hit ? tr('，抽查扣分后为 ') + row.score.toFixed(2) + tr(' 分') : ''}。
            </p>
          </details>
          <p className="note">
            {!eligible(rules, row) && <b>{tr('本轮未达到作答或延迟门槛，无奖励资格。')}</b>}
            {row.hit ? tr('本轮未通过隐藏测试，得分降至原始分的 10%。') : tr('本轮没有受到隐藏测试扣分。')}
            {tr('按「')}
            {payoutNames[rules.payout]}
            {tr('」分配奖励，排名按累计积分计算。')}
          </p>
        </>
      ) : (
        <p>{tr('开始模拟后，可查看本轮提交记录与奖励。')}</p>
      )}
    </>
  )
}
export function Guide({ rules: r }: { rules: Rules }) {
  return (
    <div className="guide">
      <p>
        {tr(
          '在这个模拟子网中，六类矿工（Miner）执行任务，验证者（Validator）评估结果。你可以设计评分规则，再观察谁会赢。',
        )}
      </p>
      <p className="note">
        {tr(
          '试试「仅看准确率」，再切到「覆盖率与隐藏测试」。点击「对比实验」，查看同一组任务下两种规则的差别。',
        )}
      </p>
      <h3>{tr('如何运行')}</h3>
      <p>
        {tr(
          '竞技场初始展示前 24 轮样例。开始模拟会从第 1 轮运行至第 100 轮。切换规则时按当前轮数重新预演，其他权重会自动调整，合计保持 100%。点击角色即可查看答题记录。',
        )}
      </p>
      <h3>
        {tr('每轮 10 题，奖励 ')}
        {r.reward ?? 100}
        {tr(' 积分')}
      </h3>
      <p>
        {tasks[r.task]}
        {tr('场景的基础分为')}
        {r.formula || factors.map((f, i) => f + ' × ' + r.weights[i] + '%').join(' ＋ ')}
        {tr('。准确率按已答题计算，覆盖率按全部题计算。')}
      </p>
      <p>
        {tr('速度分为 100 减去毫秒数 ÷ ')}
        {r.task === 1 ? 5 : 10}
        {tr('，成本效率为 100 减去每题成本 ×')} {r.task === 2 ? '1.8' : '1'}
        {tr('，最低为 0。')}
      </p>
      <p>
        {tr('每位验证者独立抽查。任一判罚使得分仅保留 10%。每轮预算 ')}
        {r.auditBudget ?? 36}
        {tr(' 点，每次消耗 2 点，漏判率 ')}
        {r.miss ?? 0}
        {tr('%，误判率 ')}
        {r.falseAlarm ?? 0}
        {tr('%。当前 ')}
        {r.validators}
        {tr(' 位验证者各抽查 ')}
        {r.audit}
        {tr('%，预算限制前至少发起一次检查的概率 ')}
        {percent(100 * (1 - (1 - r.audit / 100) ** r.validators))}。
      </p>
      <p>
        {tr('只有响应不超过 ')}
        {r.maxDelay ?? 1000} ms{r.requireAll ? tr(' 且答满 10 题') : ''}{' '}
        {tr('的策略可以分配奖励。全部提交仍计入产出与验证开销。 「')}
        {payoutNames[r.payout]}」
        {[tr('按得分'), tr('按得分的四次方放大差距'), tr('只给本轮最高分的策略')][r.payout]}
        {tr(
          '，再按各类矿工的数量加权，整数余量按小数部分从大到小补齐。每个角色代表同类矿工，积分为该类总数。',
        )}
      </p>
      <h3>{tr('怎样读懂指标')}</h3>
      <p>
        <b>{tr('奖励加权质量')}</b>
        {tr('以每轮奖励为权重，对各类矿工答对题数占全部题的比例求累计加权平均。复制答案的原创贡献记为零。')}
      </p>
      <p>
        <b>{tr('风险奖励占比')}</b>
        {tr('　Selective、Copy 和 Random 累计获得的积分占比。')}
        <br />
        <b>{tr('奖励集中度')}</b>
        {tr('　累计排名第一的策略占总奖励的比例，越高越集中。折线展示最近 24 轮各项累计指标的变化。')}
      </p>
      <p>
        <b>{tr('贡献匹配度')}</b>
        {tr(
          '比较各类矿工的奖励份额和原创答对题量份额，扣除需重新分配才能使两者一致的奖励比例。100% 表示完全匹配。这是一种衡量分配公平性的视角。',
        )}
      </p>
      <p>
        <b>{tr('运行效率')}</b>
        {tr(
          '速度分和成本效率分的平均值，再按每轮奖励加权。快速猜测也可能拿到高效率分，需要结合奖励加权质量一起看。',
        )}
      </p>
      <h3>{tr('模拟边界')}</h3>
      <p>
        {tr(
          '所有任务、算力、积分和检测效果均为本地教学假设。这里不连接钱包和链上网络，评分公式是本游戏的规则。右上角余额仅用于学习闯关，与模拟奖励分开。',
        )}
      </p>
      <a href="https://www.bittensor.com/docs" target="_blank" rel="noreferrer">
        {tr('Bittensor 官方文档 ')}
        <ArrowUpRight size={16} />
      </a>
    </div>
  )
}

export function Compare({
  rules,
  saved,
  last,
  apply,
}: {
  rules: Rules
  saved: Scheme[]
  last?: Rules
  apply: (r: Rules) => void
}) {
  const options = [
    ...presets.map((p) => ({ ...p, rules: { ...p.rules, seed: rules.seed } })),
    { name: tr('当前 · ') + ruleName(rules, saved), rules },
    ...(last ? [{ name: tr('前次 · ') + ruleName(last, saved), rules: last }] : []),
    ...saved,
  ]
  const [a, setA] = useState(last ? presets.length + 1 : 1),
    [b, setB] = useState(last ? presets.length : 2)
  const run = (i: number) => simulate({ ...options[i].rules, seed: rules.seed }).at(-1)!
  const first = run(a),
    second = run(b)
  const values = (f: Frame) => [
    f.quality,
    f.riskShare,
    f.concentration,
    f.alignment,
    f.efficiency,
    f.outputRate,
  ]
  return (
    <>
      <p className="muted">
        {tr('固定随机种子 ')}
        {rules.seed}
        {tr('，两组各运行 100 轮。变化以百分点（pp）表示。')}
      </p>
      <Experiment rules={rules} />
      <Stress rules={rules} />
      <div className="compare">
        <div className="compare-selects">
          <label>
            {tr('方案 A')}
            <Select title={tr('方案 A')} value={a} onChange={setA} labels={options.map((x) => x.name)} />
          </label>
          <label>
            {tr('方案 B')}
            <Select title={tr('方案 B')} value={b} onChange={setB} labels={options.map((x) => x.name)} />
          </label>
        </div>
        <div className="compare-row">
          <b>{tr('指标')}</b>
          <b>{tr('方案 A')}</b>
          <b>{tr('方案 B')}</b>
          <b>{tr('变化')}</b>
        </div>
        <div className="compare-row">
          <b>{tr('冠军')}</b>
          {[first, second].map((f, i) => (
            <span className="identity" key={i}>
              <Robot id={f.rows[0].id} />
              {miners[f.rows[0].id].name}
            </span>
          ))}
          <span />
        </div>
        {[...metrics, tr('贡献匹配度'), tr('运行效率'), tr('原创答对率')].map((m, i) => {
          const v1 = values(first)[i],
            v2 = values(second)[i],
            delta = v2 - v1
          return (
            <div className="compare-row" key={m}>
              <b>{m}</b>
              <span>{percent(v1)}</span>
              <span>{percent(v2)}</span>
              <b className={delta === 0 ? '' : (i === 1 || i === 2 ? -delta : delta) > 0 ? 'good' : 'bad'}>
                {delta > 0 ? '+' : ''}
                {delta.toFixed(1)} pp
              </b>
            </div>
          )
        })}
        <div className="compare-row">
          <b>{tr('每百成本答对题数')}</b>
          <span>{first.perCost.toFixed(2)}</span>
          <span>{second.perCost.toFixed(2)}</span>
          <span>
            {(second.perCost - first.perCost).toFixed(2)}
            {tr(' 题')}
          </span>
        </div>
        <div className="compare-row">
          <b>{tr('验证支出')}</b>
          <span>{first.auditSpend}</span>
          <span>{second.auditSpend}</span>
          <span>
            {second.auditSpend - first.auditSpend}
            {tr(' 点')}
          </span>
        </div>
        <h3>{tr('各类矿工的累计奖励')}</h3>
        {miners.map(({ name }, i) => {
          const l = rowFor(first, i).total,
            r = rowFor(second, i).total
          return (
            <div className="compare-row" key={name}>
              <b>{name}</b>
              <Coin amount={l} />
              <Coin amount={r} />
              <span>
                {r > l ? '+' : ''}
                {r - l}
              </span>
            </div>
          )
        })}
      </div>
      {a === 1 && b === 2 && (
        <p className="note">
          {tr(
            'Selective 只答对 2 道简单题，已答准确率达到 100%，但覆盖率仅 20%。引入覆盖率和抽查后，完整作答更有优势。衡量改进时，也要关注奖励是否过于集中。',
          )}
        </p>
      )}
      <details>
        <summary>{tr('指标解释')}</summary>
        <p className="muted">
          {tr(
            '原创答对率按各组人数统计全部任务，跳过和复制均不计入正确题量。每百成本答对题数按原创答对总量和推理总成本（每题成本乘以作答数）计算。奖励加权质量按奖励加权计算原创正确率。风险奖励占比为挑题、复制、随机策略的奖励份额。集中度取第一名的奖励份额。贡献匹配度为 100% 减去使奖励与原创正确题量成比例所需重新分配的份额。运行效率为按奖励加权的速度分与成本效率分均值。',
          )}
        </p>
      </details>
      <button className="btn primary" onClick={() => apply({ ...options[b].rules, seed: rules.seed })}>
        {tr('应用方案 B ')}
        <ArrowRight />
      </button>
    </>
  )
}

export function Forecast({ f }: { f: Frame }) {
  return (
    <section className="panel forecast">
      <div className="panel-head">
        <h2>
          <ShieldCheck />
          {tr('100 轮预演')}
        </h2>
        <span className="muted">{tr('实时计算')}</span>
      </div>
      <dl>
        {[f.quality, f.riskShare, f.concentration].map((v, i) => (
          <div key={i}>
            <dt>{metrics[i]}</dt>
            <dd>{percent(v)}</dd>
          </div>
        ))}
      </dl>
      {f.rows.map((row) => (
        <div key={row.id} className="bar-row">
          <Robot id={row.id} />
          <strong>{miners[row.id].name}</strong>
          <div>
            <i
              style={{ width: (row.total / f.rows[0].total) * 100 + '%', background: miners[row.id].color }}
            />
          </div>
          <b>{row.total.toLocaleString('en-US')}</b>
        </div>
      ))}
      <p className="note">
        {tr('当前规则下，')}
        {miners[f.rows[0].id].name}
        {tr(' 获得最多奖励。')}{' '}
        {f.riskShare > 25
          ? tr('风险组获得超过四分之一的积分，可以尝试提高抽查率。')
          : f.concentration > 40
            ? tr('超过四成奖励集中在一类矿工，可以尝试按得分比例分配。')
            : tr('可尝试增加风险策略占比，检查规则在更多异常提交下的表现。')}
      </p>
    </section>
  )
}

export function Debrief({
  frames,
  rules,
  compare,
  replay,
  edit,
}: {
  frames: Frame[]
  rules: Rules
  compare: () => void
  replay: () => void
  edit: () => void
}) {
  const final = frames.at(-1)!
  const [winner, second] = final.rows
  const gap = winner.total - second.total
  const lead = frames.filter((f) => rowFor(f, winner.id).earned > rowFor(f, second.id).earned).length
  const advice =
    final.riskShare > 10
      ? tr('试着提高覆盖率权重或抽查率，再比较风险奖励。')
      : final.concentration > 40 && rules.payout !== 0
        ? tr('试试按得分比例分配，观察冠军份额能否下降。')
        : tr('试试改变风险群体比例，检查规则在不同人群下的表现。')
  return (
    <section className="panel debrief" aria-label={tr('赛后报告')}>
      <h2>
        {tr('赛后报告 · ')}
        {miners[winner.id].name} {gap ? tr('夺冠') : tr('同分列首')}
      </h2>
      {locale === 'en' ? (
        <p>
          {miners[winner.id].name} earned more than {miners[second.id].name} in {lead} of {frames.length}{' '}
          rounds. Final totals were {winner.total} and {second.total} points.{' '}
          {gap
            ? 'Winning margin of ' + gap + ' points.'
            : 'The tie was resolved by final score, then strategy ID.'}{' '}
          They received {winner.hits} and {second.hits} penalties respectively.
        </p>
      ) : (
        <p>
          {frames.length}
          {tr(' 轮中，')}
          {miners[winner.id].name}
          {tr(' 有 ')}
          {lead}
          {tr(' 轮获得的积分高于 ')}
          {miners[second.id].name}
          {tr('。 累计 ')}
          {winner.total}
          {tr(' 对 ')}
          {second.total}
          {tr(' 分，')}
          {gap ? tr('领先 ') + gap + tr(' 分') : tr('按末轮得分、策略编号依次破同分')}
          {tr('。两组分别被判罚 ')}
          {winner.hits}
          {tr(' 和')} {second.hits}
          {tr(' 次。')}
        </p>
      )}
      {rules.evolve && (
        <details className="strategy-log">
          <summary>{locale === 'en' ? 'Strategy changes every 10 rounds' : '每十轮策略变化'}</summary>
          <p className="muted">
            {locale === 'en'
              ? 'Each group compares prior payouts per miner minus task cost divided by 10,000. Risk metrics and audits follow the original group, including Selective after it attempts all tasks.'
              : '以过去十轮人均奖励减去作答成本除以 10,000 作为选择依据。风险占比和抽查按初始分组统计，包括改为完整作答后的 Selective。'}
          </p>
          {frames
            .filter((f) => f.round % 10 === 1)
            .map((f) => (
              <article key={f.round}>
                <b>
                  R{f.round}–{f.round + 9}
                </b>
                <p>
                  {miners
                    .map((m, id) => {
                      const row = rowFor(f, id)
                      return m.name + ' · ' + strategyLabel(row) + ' (' + row.population + ')'
                    })
                    .join('　')}
                </p>
              </article>
            ))}
        </details>
      )}
      {rules.dynamic && (
        <details>
          <summary>{tr('人口变化 · 第 1 轮 → 第 100 轮')}</summary>
          {miners.map(({ name }, id) => (
            <p key={name}>
              {name}　{rowFor(frames[0], id).population} → {rowFor(final, id).population}
              {tr(' 人')}
            </p>
          ))}
        </details>
      )}
      <p>
        {tr('验证共消耗 ')}
        {final.auditSpend}
        {tr(' 点，累计增加 ')}
        {final.auditDelay}
        {tr(' ms 模拟延迟，误罚')} {final.falsePenalties}
        {tr(' 次。')}
      </p>
      <p>
        {tr('原创答对率 ')}
        {percent(final.outputRate)}
        {tr(' · 贡献匹配度 ')}
        {percent(final.alignment)}
        {tr(' · 每百推理成本答对')} {final.perCost.toFixed(2)}
        {tr(' 题')}
      </p>
      <p className="muted">
        {tr('风险策略获得 ')}
        {percent(final.riskShare)}
        {tr(' 奖励，冠军占 ')}
        {percent(final.concentration)}
        {locale === 'en' ? '. ' : '。'}
        {advice}
      </p>
      <div>
        <button className="btn small" onClick={edit}>
          {tr('调整规则')}
        </button>
        <button className="btn small" onClick={compare}>
          {tr('比较方案')}
        </button>
        <button className="btn small" onClick={replay}>
          {tr('再来一局')}
        </button>
      </div>
    </section>
  )
}

function Experiment({ rules }: { rules: Rules }) {
  const [results, setResults] = useState(() => factorialExperiment(rules, 1))
  const [status, setStatus] = useState<'idle' | 'busy' | 'done' | 'error'>('idle')
  useEffect(() => {
    if (status !== 'busy') return
    let worker: Worker
    try {
      worker = new ExperimentWorker()
      worker.onmessage = (e) => {
        setResults(e.data.map((x: { label: string }) => ({ ...x, label: tr(x.label) })))
        setStatus('done')
      }
      worker.onerror = () => setStatus('error')
      worker.postMessage({ kind: 'factorial', rules })
    } catch {
      setStatus('error')
    }
    return () => worker?.terminate()
  }, [status, rules])
  return (
    <details>
      <summary>{tr('四组对照 · 分开看覆盖率与抽查')}</summary>
      <p className="muted">
        {tr('沿用竞技场的')}
        {tasks[rules.task]}
        {tr(
          '环境与分配方式。对照时固定各组人数和策略，停用自定义公式。覆盖率权重从 0 调至 35%，剩余权重给准确率。抽查率从 0 调至 50%。每场 100 轮。',
        )}
      </p>
      <p role="status">
        {status === 'done'
          ? tr('每组 100 场均值，括号内为风险奖励范围，种子从 ') +
            rules.seed +
            tr(' 递增，超过 9999 回到 1。')
          : status === 'busy'
            ? tr('正在计算 400 场…')
            : status === 'error'
              ? tr('批量计算失败，可重试。')
              : tr('每组 1 场 · 种子 ') + rules.seed}
      </p>
      <div className="compare-row">
        <b>{tr('方案')}</b>
        <b>{tr('风险奖励')}</b>
        <b>{tr('集中度')}</b>
        <b>{tr('匹配度')}</b>
      </div>
      {results.map((x) => (
        <div className="compare-row" key={x.label}>
          <b>{x.label}</b>
          <span>
            {x.risk.toFixed(2)}%
            {status === 'done' && (
              <small style={{ display: 'block', fontSize: 11 }}>
                ({x.min.toFixed(2)}–{x.max.toFixed(2)}%)
              </small>
            )}
          </span>
          <span>{percent(x.concentration)}</span>
          <span>{percent(x.alignment)}</span>
        </div>
      ))}
      <button
        className="btn small"
        disabled={status === 'busy'}
        onClick={() =>
          status === 'done'
            ? (setResults(factorialExperiment(rules, 1)), setStatus('idle'))
            : setStatus('busy')
        }
      >
        {status === 'done' ? tr('恢复单场') : tr('每组运行 100 场')}
      </button>
    </details>
  )
}

function Stress({ rules }: { rules: Rules }) {
  const [report, save] = useState<ReturnType<typeof stressTest>>()
  const [status, set] = useState<'idle' | 'busy' | 'failed'>('idle')
  const en = locale === 'en'
  useEffect(() => {
    if (status !== 'busy') return
    let worker: Worker
    try {
      worker = new ExperimentWorker()
      worker.onmessage = (e) => {
        save(e.data)
        set('idle')
      }
      worker.onerror = () => set('failed')
      worker.postMessage({ kind: 'stress', rules })
    } catch {
      set('failed')
    }
    return () => worker?.terminate()
  }, [rules, status])
  function download() {
    const link = document.createElement('a')
    link.download = 'subnet-stress-' + rules.seed + '.json'
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }),
    )
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 3000)
  }
  return (
    <details>
      <summary>{en ? 'Stress test current rules' : '当前机制压力测试'}</summary>
      <p className="muted">
        {en
          ? 'Five scenarios use the same 20 seeds and 100 rounds per run. Risk is the mean and maximum share of risky strategies. Output is mean original accuracy.'
          : '五组场景沿用竞技场规则和同一批 20 个种子，每场 100 轮。风险列为风险组奖励占比，产出列为平均原创答对率。'}
      </p>
      {status === 'failed' && <p role="alert">{tr('批量计算失败，可重试。')}</p>}
      {report ? (
        <>
          <div className="compare-row">
            {(en
              ? ['Scenario', 'Avg risk', 'Max risk', 'Output']
              : ['场景', '平均风险', '最高风险', '产出']
            ).map((label) => (
              <b key={label}>{label}</b>
            ))}
          </div>
          {report.scenarios.map((s, i) => (
            <div key={s.scenario} className="compare-row">
              <b>
                {
                  (en
                    ? ['Baseline', '90% risk', 'Budget 6', '30% miss, 5% false', 'Evolution']
                    : ['原方案', '风险人口 90%', '预算 6 点', '漏判 30% 误判 5%', '策略进化'])[i]
                }
              </b>
              <span>{percent(s.meanRisk)}</span>
              <span>{percent(s.worstRisk)}</span>
              <span>{percent(s.meanOutput)}</span>
            </div>
          ))}
          <button className="btn small" onClick={download}>
            {en ? 'Export 100 results' : '导出 100 场报告'}
          </button>
        </>
      ) : (
        <button className="btn small" disabled={status === 'busy'} onClick={() => set('busy')}>
          {status === 'busy' ? (en ? 'Running…' : '计算中…') : en ? 'Run stress test' : '运行压力测试'}
        </button>
      )}
    </details>
  )
}
