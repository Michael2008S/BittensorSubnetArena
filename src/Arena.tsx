import { locale, localizedList } from './i18n.ts'
import { tr } from './i18n.ts'
import { verifyRound } from './verification'
import { useEffect, useState, type CSSProperties } from 'react'
import {
  ChartNoAxesCombined,
  ChevronRight,
  Download,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  ScrollText,
  SkipForward,
  Swords,
  Trophy,
  ChevronsRight,
  CircleHelp,
  Gauge,
  TriangleAlert,
  ChartPie,
} from 'lucide-react'
import { coin, crown, islands, landscape, robots, trophy, validator } from './art'
import { Coin, Robot, Select } from './common'
import { miners, rounds, type Rules, type Frame } from './engine'

const positions = [
  [28, 26],
  [12.6, 51],
  [28, 76],
  [72, 26],
  [87.4, 51],
  [72, 76],
]
const mobilePositions = [
  [24, 27],
  [14, 52],
  [24, 77],
  [76, 27],
  [86, 52],
  [76, 77],
]
const metricKeys = ['quality', 'riskShare', 'concentration'] as const
export const metrics = localizedList(() => [tr('奖励加权质量'), tr('风险奖励占比'), tr('奖励集中度')])
const metricIcons = [Gauge, TriangleAlert, ChartPie]
const metricColors = ['#13af80', '#f66a50', '#8762ec']
export function percent(value: number) {
  return value.toFixed(1) + '%'
}
export function Sparkline({ values, color }: { values: number[]; color: string }) {
  const high = Math.max(...values),
    low = Math.min(...values)
  const path = values
    .map(
      (v, i) =>
        (values.length === 1 ? 100 : (i * 100) / (values.length - 1)) +
        ',' +
        (high === low ? 21 : 34 - (30 * (v - low)) / (high - low)),
    )
    .join(' ')
  return (
    <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="spark" aria-hidden="true">
      <polygon points={'0,40 ' + path + ' 100,40'} fill={color} opacity=".12" />
      <polyline
        points={path}
        stroke={color}
        fill="none"
        strokeWidth="2.3"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

export interface Controls {
  running: boolean
  finished: boolean
  started: boolean
  speed: number
  setSpeed: (s: number) => void
  play: () => void
  step: () => void
  reset: () => void
}
export function Playback({ running, finished, started, speed, setSpeed, play, step, reset }: Controls) {
  return (
    <div className="playback">
      <button className="btn primary play" onClick={play}>
        {running ? <Pause fill="currentColor" /> : finished ? <RotateCcw /> : <Play fill="currentColor" />}
        {running ? tr('暂停模拟') : finished ? tr('重新模拟') : started ? tr('继续模拟') : tr('开始模拟')}
      </button>
      <button
        className="btn square"
        title={finished ? tr('回到起点') : tr('下一轮')}
        aria-label={finished ? tr('回到起点') : tr('下一轮')}
        onClick={finished ? reset : step}
        disabled={running}
      >
        {finished ? <RotateCcw /> : <SkipForward fill="currentColor" />}
      </button>
      <Select title={tr('播放速度')} labels={['1×', '2×', '4×', '8×']} value={speed} onChange={setSpeed} />
    </div>
  )
}

interface BoardProps {
  mobile: boolean
  rules: Rules
  frames: Frame[]
  round: number
  miner: (i: number) => void
  guide: () => void
  controls: Controls
}
export function Board({ mobile, rules, frames, round, miner, guide, controls }: BoardProps) {
  const [expanded, expand] = useState(false)
  const [compact, setCompact] = useState(window.innerWidth < 620)
  useEffect(() => {
    const m = window.matchMedia('(max-width: 619px)')
    const change = () => setCompact(m.matches)
    m.addEventListener('change', change)
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) expand(false)
    }
    window.addEventListener('keydown', escape)
    return () => {
      m.removeEventListener('change', change)
      window.removeEventListener('keydown', escape)
    }
  }, [])
  const points = compact ? mobilePositions : positions
  const frame = frames[round - 1]
  const playing = controls.running
  let leadRounds = 0
  if (controls.started && frame) {
    for (let i = round - 1; i >= 0 && frames[i].rows[0].id === frame.rows[0].id; i--) leadRounds++
  }
  const audit =
    controls.started && frame
      ? verifyRound(
          rules,
          round,
          miners
            .map((_, i) => i)
            .filter((i) => frame.rows.some((row) => row.id === i && row.population > 0)),
        )
      : null
  return (
    <div className={'board panel' + (expanded ? ' expanded' : '')}>
      <div
        className={'scene' + (playing ? ' playing' : '')}
        style={{ backgroundImage: 'url(' + landscape + ')' }}
      >
        <div
          className="hud"
          title={
            controls.finished
              ? tr('模拟完成')
              : playing
                ? tr('运行中')
                : controls.started
                  ? tr('已暂停')
                  : tr('当前为样例预演，点击开始模拟从第一轮运行')
          }
        >
          <div>
            <i className={playing ? 'pulse' : ''} /> ROUND <strong>{String(round).padStart(2, '0')}</strong>
            <span>/ {rounds}</span>
          </div>
          <div className="progress">
            <div style={{ width: round + '%' }} />
          </div>
        </div>
        <button
          className="maximize"
          aria-label={expanded ? tr('退出大屏') : tr('大屏模式')}
          title={expanded ? tr('退出大屏') : tr('大屏模式')}
          onClick={() => expand(!expanded)}
        >
          {expanded ? <Minimize /> : <Maximize />}
        </button>
        {leadRounds >= 2 && !controls.finished && (
          <span className="lead-run">
            {miners[frame.rows[0].id].name}
            <br />
            {tr('连续领跑 ')}
            {leadRounds}
            {tr(' 轮')}
          </span>
        )}
        {controls.finished && (
          <div className="winner" role="status">
            <img src={trophy} alt="" />
            <b>
              {miners[frame.rows[0].id].name}
              <br />
              {frame.rows[0].total}
              {tr(' 分')}
            </b>
          </div>
        )}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="paths" aria-hidden="true">
          {points.map(([x, y], i) => (
            <g key={i}>
              <line
                x1={x}
                y1={y}
                x2="50"
                y2="51"
                vectorEffect="non-scaling-stroke"
                strokeWidth="5"
                strokeDasharray="7 7"
                stroke="#275491"
                opacity=".52"
              />
              <line
                x1={x}
                y1={y}
                x2="50"
                y2="51"
                vectorEffect="non-scaling-stroke"
                strokeWidth="2.5"
                strokeDasharray="7 7"
                stroke="white"
              />
            </g>
          ))}
        </svg>
        {points.map(([x, y], i) => (
          <span
            key={i}
            className="packet"
            style={
              { '--start-x': x + '%', '--start-y': y + '%', '--delay': -i * 0.24 + 's' } as CSSProperties
            }
          />
        ))}
        {[
          [8, 32],
          [43, 23],
          [61, 68],
          [83, 18],
          [55, 84],
          [21, 60],
          [92, 33],
          [45, 70],
          [65, 38],
          [5, 62],
          [39, 46],
          [58, 34],
          [37, 87],
          [78, 57],
        ].map(([x, y], i) => (
          <span
            className="sparkle"
            key={i}
            style={{ left: x + '%', top: y + '%', animationDelay: -i * 0.47 + 's' }}
          />
        ))}
        {miners.map((m, i) => {
          const [x, y] = points[i]
          const row = controls.started ? frame?.rows.find((r) => r.id === i) : undefined
          const checked = audit?.checked.has(i)
          const description = row
            ? m.name +
              tr(' · 答对 ') +
              row.correct +
              tr('，答错 ') +
              (row.answered - row.correct) +
              tr('，跳过 ') +
              (10 - row.answered) +
              ' · ' +
              (row.hit ? tr('已判罚') : checked ? tr('复核通过') : tr('未抽查')) +
              tr(' · 本轮 +') +
              row.earned
            : undefined
          return (
            <button
              className={'unit m' + i + (row?.hit ? ' penalized' : '')}
              data-retired={row?.population === 0}
              title={description}
              aria-description={description}
              key={m.name}
              aria-label={tr('查看 ') + m.name}
              onClick={() => miner(i)}
              style={
                {
                  left: x + '%',
                  top: y + '%',
                  '--delay': -i * 0.32 + 's',
                  '--color': m.color,
                } as CSSProperties
              }
            >
              {controls.started && frame?.rows[0].id === i && (
                <img className="leader" alt={tr('当前第一名')} src={crown} />
              )}
              <img src={islands[i]} className="island" alt="" />
              <img src={robots[i]} className="sprite" alt="" />
              {checked && <span className="scan" key={'scan' + round} aria-hidden="true" />}
              <span className="nameplate">
                {m.name}
                {row?.population === 0 ? (
                  <span className="audit-count">{locale === 'en' ? 'Exited' : '已退出'}</span>
                ) : (
                  row && (
                    <span className="answers" aria-hidden="true">
                      {Array.from({ length: 10 }, (_, k) => (
                        <i
                          key={k}
                          className={k < row.correct ? 'correct' : k < row.answered ? 'incorrect' : ''}
                        />
                      ))}
                    </span>
                  )
                )}
              </span>
              {row && !controls.finished && (row.earned > 0 || row.hit) && (
                <span className="earning" key={round}>
                  {row.hit ? '! ' : ''}+{row.earned}
                  <img alt="" src={coin} />
                </span>
              )}
            </button>
          )
        })}
        <button className="unit validator" aria-label={tr('验证者评分规则')} onClick={guide}>
          <img src={validator} alt="" />
          <span className="nameplate">
            Validator
            {audit && (
              <span className="audit-count">
                {tr('查 ')}
                {audit.checked.size}
                {tr(' · 罚 ')}
                {audit.penalties.size}
              </span>
            )}
          </span>
        </button>
      </div>
      {mobile && !expanded && <Playback {...controls} />}
      {controls.started && !expanded && (
        <div className="answer-key">
          <span>{tr('🟩 答对')}</span>
          <span>{tr('🟥 答错')}</span>
          <span>{tr('▧ 跳过')}</span>
          <span>{tr('光线表示抽查，! 表示判罚')}</span>
        </div>
      )}
      <div className="metrics">
        {metricKeys.map((key, i) => {
          const Icon = metricIcons[i]
          const series = frames.slice(Math.max(round - 24, 0), round).map((f) => f[key])
          return (
            <button key={key} onClick={guide}>
              <div>
                <span>
                  <Icon size={16} />
                  {metrics[i]}
                </span>
                <b>{frame ? percent(frame[key]) : '—'}</b>
              </div>
              {series.length > 0 && <Sparkline values={series} color={metricColors[i]} />}
            </button>
          )
        })}
      </div>
      {expanded && <Playback {...controls} />}
    </div>
  )
}

export function Rankings({
  frame,
  compare,
  miner,
  download,
}: {
  frame?: Frame
  compare: () => void
  miner: (i: number) => void
  download: () => void
}) {
  return (
    <section className="panel rank">
      <div className="panel-head">
        <h2>
          <img src={trophy} alt="" />
          {tr('矿工排行榜')}
        </h2>
        <div className="inline">
          <button className="btn small" onClick={compare}>
            <ChartNoAxesCombined />
            {tr('对比实验')}
          </button>
          <button
            className="icon"
            aria-label={tr('导出模拟数据')}
            title={tr('导出模拟数据 (JSON)')}
            onClick={download}
            disabled={!frame}
          >
            <Download />
          </button>
        </div>
      </div>
      <div className="rank-row table-head">
        <span>{locale === 'en' ? '#' : tr('排名')}</span>
        <span>{tr('矿工')}</span>
        <span title={tr('准确率')}>{locale === 'en' ? 'Acc.' : tr('准确率')}</span>
        <span title={tr('覆盖率')}>{locale === 'en' ? 'Cover' : tr('覆盖率')}</span>
        <span>{tr('本轮得分')}</span>
        <span>{tr('累计奖励')}</span>
        <span />
      </div>
      {(frame?.rows.map((row) => row.id) ?? miners.map((_, i) => i)).map((i, j) => {
        const m = miners[i],
          row = frame?.rows[j]
        return (
          <button className="rank-row" key={m.name} onClick={() => miner(i)}>
            <span className="place">{row ? <b>{j + 1}</b> : '—'}</span>
            <span className="identity">
              <Robot id={i} />
              <b>{m.name}</b>
              {row?.move ? (
                <small key={frame?.round} className={'movement ' + (row.move > 0 ? 'good' : 'bad')}>
                  {row.move > 0 ? '▲' : '▼'}
                  {Math.abs(row.move)}
                </small>
              ) : null}
            </span>
            <span>{row ? row.accuracy + '%' : '—'}</span>
            <span>{row ? row.coverage + '%' : '—'}</span>
            <span className="score">
              <i>
                <u style={{ width: (row?.score || 0) + '%', background: m.color }} />
              </i>
              {row?.score.toFixed(1) ?? '—'}
            </span>
            <span>
              <Coin amount={row?.total ?? 0} />
            </span>
            <ChevronRight size={16} />
          </button>
        )
      })}
    </section>
  )
}
export function Events({
  frames,
  round,
  full = false,
  preview = false,
  open,
}: {
  frames: Frame[]
  round: number
  preview?: boolean
  full?: boolean
  open?: () => void
}) {
  const rows = frames
    .slice(0, round)
    .reverse()
    .map((f) => {
      const top = f.rows[0],
        prior = frames[f.round - 2],
        best = [...f.rows].sort((a, b) => b.earned - a.earned)[0]
      const hits = f.rows.filter((row) => row.hit)
      if (!prior || prior.rows[0].id !== top.id)
        return {
          round: f.round,
          Icon: Trophy,
          color: '#e69b04',
          text: miners[top.id].name + tr(' 升至榜首，累计 ') + top.total + tr(' 分'),
        }
      if (hits.length && f.round % 3 !== 1)
        return {
          round: f.round,
          Icon: TriangleAlert,
          color: '#ee7051',
          text:
            miners[hits[0].id].name +
            (hits.length === 1
              ? ''
              : locale === 'en'
                ? ' + ' + (hits.length - 1) + ' more'
                : tr(' 等 ') + hits.length + tr(' 类')) +
            tr(' 未通过抽查'),
        }
      if (f.round % 3 === 0)
        return {
          round: f.round,
          Icon: Swords,
          color: '#8156d9',
          text: tr('完成 10 题评测，发放 ') + f.rows.reduce((sum, row) => sum + row.earned, 0) + tr(' 分'),
        }
      return {
        round: f.round,
        Icon: ChevronsRight,
        color: '#16a273',
        text: miners[best.id].name + tr(' 获得 ') + best.earned + tr(' 积分'),
      }
    })
  return (
    <section className={full ? 'events' : 'panel events'}>
      {!full && (
        <div className="panel-head">
          <h2>
            <ScrollText />
            {tr('对战日志')}
            {preview && <small className="sample">{tr('预演')}</small>}
          </h2>
          <button className="link" onClick={open}>
            {tr('全部记录')}
            <ChevronRight />
          </button>
        </div>
      )}
      {rows.length === 0 && (
        <div className="empty">
          <CircleHelp />
          {tr('开始模拟后显示每轮动态')}
        </div>
      )}
      {rows.slice(0, full ? round : 7).map(({ round: n, Icon, color, text }) => {
        const line = (
          <>
            <small>R{String(n).padStart(2, '0')}</small>
            <Icon size={16} color={color} />
            <span>{text}</span>
          </>
        )
        if (!full)
          return (
            <div className="event" key={n}>
              {line}
            </div>
          )
        return (
          <details key={n}>
            <summary className="event">
              {line}
              <ChevronRight size={14} />
            </summary>
            <div className="round-report">
              <b>{tr('矿工')}</b>
              <b>{tr('答对 / 作答')}</b>
              <b>{tr('得分')}</b>
              <b>{tr('奖励')}</b>
              {frames[n - 1].rows.map((row) => (
                <div key={row.id}>
                  <strong className={row.hit ? 'bad' : ''}>
                    {miners[row.id].name}
                    {row.hit ? ' *' : ''}
                  </strong>
                  <span>
                    {row.correct} / {row.answered}
                  </span>
                  <span>{row.score.toFixed(1)}</span>
                  <span>+{row.earned}</span>
                </div>
              ))}
            </div>
            <small>{tr('* 表示本轮未通过隐藏测试')}</small>
          </details>
        )
      })}
    </section>
  )
}
