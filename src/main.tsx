import { ChainLab } from './ChainLab'
import { connected } from './Community'
import { SubnetLeague } from './SubnetLeague'
import { localizedList } from './i18n.ts'
import { tr, locale, switchLanguage } from './i18n.ts'
import { FormulaEditor } from './FormulaEditor'
import { SharePanel } from './SharePanel'
import { ContestPage } from './ContestPage'
import { Home } from './Home'
import { ValidatorGame } from './ValidatorGame'
import { Career } from './MinerCareer'
import { retain, Archive, version, validSnapshot, type Snapshot } from './Archive'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight,
  Blocks,
  BookOpen,
  Check,
  CircleHelp,
  FlaskConical,
  Gamepad2,
  HardDrive,
  Save,
  Swords,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import '@fontsource/jersey-10/latin.css'
import '@fontsource-variable/space-grotesk'
import './style.css'
import { Board, Events, Playback, Rankings } from './Arena'
import { Robot, Advanced, Coin, Config, Modal } from './common'
import { Debrief, Compare, Details, Forecast, Guide } from './Reports'
import { Learn, initialGame, type Game } from './Learn'
import {
  evaluateChallenge,
  miners,
  rounds,
  ruleName,
  simulate,
  standard,
  sameRules,
  validRules,
  presets,
  type Rules,
  type Scheme,
} from './engine'

const pages = localizedList(() => [tr('学习闯关'), tr('模拟竞技场'), tr('机制工坊')])
const icons = [Gamepad2, Swords, Blocks]
const pageKeys = ['learn', 'simulate', 'build', 'miner', 'validator', 'home', 'daily', 'chain']
const currentPage = () => {
  const i = pageKeys.indexOf(location.hash.slice(1))
  return i < 0 ? 5 : i
}
type Popup =
  | 'archive'
  | 'guide'
  | 'advanced'
  | 'log'
  | 'compare'
  | 'wallet'
  | 'reset'
  | 'delete'
  | 'win'
  | number
  | null
const storageKey = 'subnet-arena-v1'

function load() {
  const defaults = {
    snapshots: [] as Snapshot[],
    game: initialGame,
    saved: [] as Scheme[],
    history: [] as Rules[],
  }
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) ?? 'null') as typeof defaults
    if (!data) return defaults
    const g = data.game
    if (
      !Number.isInteger(g.stage) ||
      g.stage < 0 ||
      g.stage > 6 ||
      ![0, 1, 2].includes(g.model) ||
      !Number.isInteger(g.balance) ||
      ![-1, 0, 1, 2].includes(g.upgrade) ||
      typeof g.fast !== 'boolean' ||
      !Array.isArray(data.saved)
    )
      return defaults
    return {
      snapshots: Array.isArray(data.snapshots) ? retain(data.snapshots.filter(validSnapshot)) : [],
      game: { ...g, subnet: [0, 1, 2].includes(g.subnet) ? g.subnet : 0 },
      saved: data.saved.filter((s) => s && typeof s.name === 'string' && validRules(s.rules)),
      history: Array.isArray(data.history) ? data.history.filter(validRules).slice(0, 2) : [],
    }
  } catch {
    return defaults
  }
}
const initial = load()
function Workshop({
  start,
  saved,
  save,
  apply,
  guide,
  deleteRule,
  challenge,
}: {
  start: Rules
  saved: Scheme[]
  save: (s: Scheme) => void
  apply: (r: Rules) => void
  guide: (r: Rules) => void
  deleteRule: (n: string) => void
  challenge: boolean
}) {
  const [rules, setRules] = useState(start)
  const name = rules.subnet ?? ''
  const [message, setMessage] = useState('')
  const change = (r: Rules) => {
    setRules(r)
    setMessage('')
  }
  function store() {
    const key = name.trim()
    if (!key) return setMessage(tr('请先输入机制名称。'))
    if ([...saved, ...presets].some((x) => x.name === key) || key === tr('自定义规则'))
      return setMessage(tr('名称已存在，请换一个名称。'))
    const named = { ...rules, subnet: key }
    setRules(named)
    save({ name: key, rules: named })
    setMessage(tr('已保存「') + key + tr('」，可在竞技场的激励预设中选择。'))
  }
  const final = useMemo(() => simulate(rules).at(-1)!, [rules])
  const evaluation = useMemo(() => (challenge ? evaluateChallenge(rules) : []), [challenge, rules])
  const passes = evaluation.every((x) => x.passed)
  return (
    <div className="workshop">
      <div className="page-title">
        <h1>
          <Blocks />
          {tr('机制工坊')}
        </h1>
        <button className="link" onClick={() => guide(rules)}>
          <BookOpen />
          {tr('评分说明')}
        </button>
      </div>
      {challenge && (
        <p className="note">
          {tr(
            '第 6 关 · 固定问答评测，每组 100 轮、3 位验证者。只提交权重、分配方式和抽查率。下方自由预演独立计算。',
          )}
          {evaluation.map((x) => (
            <span key={x.risk}>
              <br />
              {tr('风险人口 ')}
              {x.risk}
              {tr('% · 冠军 ')}
              {miners[x.winner].name}
              {tr(' · 风险奖励 ')}
              {x.share.toFixed(2)}% · {x.passed ? tr('通过') : tr('待改进')}
            </span>
          ))}
          <br />
          {passes
            ? tr('已达到通关目标，应用到竞技场即可完成挑战。')
            : tr('每组均需 Honest 排第一，风险奖励占比不超过 10%。试试增加覆盖率和抽查率。')}
        </p>
      )}
      <div className="build-grid">
        <Config rules={rules} saved={saved} change={change} help={() => guide(rules)} />
        <section className="panel">
          <div className="panel-head">
            <h2>
              <FlaskConical />
              {tr('实验参数')}
            </h2>
          </div>
          <FormulaEditor
            key={rules.formula ?? ''}
            value={rules.formula ?? ''}
            apply={(formula) => change({ ...rules, formula })}
          />
          <Advanced rules={rules} change={change} />
        </section>
        <Forecast f={final} />
      </div>
      <div className="emblems">
        <b>{tr('子网图标')}</b>
        {miners.map((m, i) => (
          <button
            key={i}
            className="icon"
            aria-label={tr('选择图标 ') + m.name}
            aria-pressed={(rules.emblem ?? 0) === i}
            onClick={() => change({ ...rules, emblem: i })}
          >
            <Robot id={i} />
          </button>
        ))}
      </div>
      <div className="panel save">
        <input
          type="text"
          placeholder={tr('子网名称（最多 20 字）')}
          aria-label={tr('机制名称')}
          maxLength={20}
          value={name}
          onChange={(e) => change({ ...rules, subnet: e.target.value })}
        />
        <button className="btn" onClick={store} disabled={!validRules(rules)}>
          <Save />
          {tr('保存预设')}
        </button>
        <button className="btn primary" disabled={!validRules(rules)} onClick={() => apply(rules)}>
          {tr('应用到竞技场')}
          <ArrowRight />
        </button>
      </div>
      <SharePanel rules={rules} change={change} />
      {connected && <SubnetLeague rules={rules} change={change} />}
      {message && <p role="status">{message}</p>}
      {saved.length > 0 && (
        <div className="panel collection">
          <h2>
            <HardDrive />
            {tr('我的预设')}
          </h2>
          {saved.map((s) => (
            <div key={s.name}>
              <button className="link" onClick={() => change(s.rules)}>
                {s.name}
              </button>
              <button className="icon" aria-label={tr('删除 ') + s.name} onClick={() => deleteRule(s.name)}>
                <X />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function App() {
  const [, setLocale] = useState(locale)
  const [page, setPage] = useState(currentPage)
  const [mobile, setMobile] = useState(() => window.matchMedia('(max-width: 870px)').matches)
  useEffect(() => {
    const query = window.matchMedia('(max-width: 870px)')
    const resized = () => setMobile(query.matches)
    query.addEventListener('change', resized)
    return () => query.removeEventListener('change', resized)
  }, [])
  const [game, setGame] = useState<Game>(initial.game)
  const [saved, setSaved] = useState(initial.saved)
  const [snapshots, setSnapshots] = useState(initial.snapshots)
  const restoring = useRef(false)
  const [recent, setRecent] = useState(initial.history)
  const [noStorage, setNoStorage] = useState(false)
  const [rules, setRules] = useState<Rules>(standard)
  const last = recent.find((r) => !sameRules(r, rules))
  const [draft, setDraft] = useState(rules)
  const [popup, show] = useState<Popup>(null)
  const [round, setRound] = useState(24)
  const [started, start] = useState(false)
  const [running, run] = useState(false)
  const [speed, setSpeed] = useState(0)
  const [sound, soundOn] = useState(false)
  const [pending, setPending] = useState('')
  const audio = useRef<AudioContext>()
  const frames = useMemo(() => simulate(rules), [rules])
  const frame = frames[round - 1]
  function tone(freq = 560, force = false) {
    if (!sound && !force) return
    try {
      const ctx = (audio.current ??= new AudioContext())
      const osc = ctx.createOscillator(),
        gain = ctx.createGain()
      osc.type = 'square'
      osc.frequency.value = freq
      gain.gain.value = 0.026
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.12)
      osc.connect(gain).connect(ctx.destination)
      osc.start()
      osc.stop(ctx.currentTime + 0.13)
    } catch {
      soundOn(false)
    }
  }
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ game, saved, history: recent, snapshots }))
    } catch {
      setNoStorage(true)
    }
  }, [game, saved, recent, snapshots])
  useEffect(() => {
    const onHash = () => {
      setPage(currentPage())
      run(false)
      show(null)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  const finished = round === rounds && started
  useEffect(() => {
    if (!running || finished || popup !== null) return
    const id = window.setInterval(() => setRound((x) => Math.min(rounds, x + 1)), 450 / 2 ** speed)
    return () => window.clearInterval(id)
  }, [running, speed, popup, finished])
  useEffect(() => {
    if (finished) {
      run(false)
      if (!restoring.current) record()
      setRecent((old) => [rules, ...old.filter((r) => !sameRules(r, rules))].slice(0, 2))
      tone(960)
    } else if (running && round % 10 === 0) tone(400)
    restoring.current = false
  }, [round, finished])
  const go = (i: number) => {
    show(null)
    run(false)
    setPage(i)
    if (location.hash !== '#' + pageKeys[i]) history.pushState(null, '', '#' + pageKeys[i])
    window.scrollTo(0, 0)
  }
  const modal = (what: Popup) => {
    run(false)
    show(what)
  }
  const close = () => show(null)
  const guide = (r: Rules = rules) => {
    setDraft(r)
    modal('guide')
  }
  const change = (r: Rules) => {
    setRules(r)
    run(false)
    start(false)
    if (round === rounds) setRound(24)
  }
  function apply(r: Rules) {
    const win = page === 2 && game.stage === 5 && evaluateChallenge(r).every((x) => x.passed)
    change(r)
    setRound(24)
    go(1)
    if (win) {
      setGame({ ...game, stage: 6, balance: game.balance + 200 })
      modal('win')
    }
  }
  const controls = {
    running,
    finished,
    started,
    speed,
    setSpeed,
    play: () => {
      if (running) {
        run(false)
        return
      }
      if (!started || finished) setRound(1)
      start(true)
      run(true)
    },
    step: () => {
      start(true)
      run(false)
      setRound((n) => (started ? Math.min(n + 1, rounds) : 1))
    },
    reset: () => {
      start(false)
      setRound(0)
      run(false)
    },
  }
  function record() {
    if (!frame) return
    const item: Snapshot = {
      name: ruleName(rules, saved),
      rules,
      version,
      round,
      at: Date.now(),
      mode: started ? 'run' : 'preview',
      result: frame,
    }
    addSnapshot(item)
  }
  function addSnapshot(item: Snapshot) {
    setSnapshots((old) => retain([item, ...old]))
  }
  function restore(s: Snapshot, n: number) {
    restoring.current = n === rounds && !finished
    setRules(s.rules)
    setRound(n)
    start(true)
    run(false)
    close()
    window.scrollTo(0, 0)
  }
  function download() {
    const payload = {
      name: ruleName(rules, saved),
      version,
      round,
      at: Date.now(),
      mode: started ? 'run' : 'preview',
      rules,
      miners: miners.map((m) => m.name),
      frames: frames.slice(0, round),
    }
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
    )
    const el = document.createElement('a')
    el.href = url
    el.download = 'subnet-arena-r' + round + '.json'
    el.click()
    setTimeout(() => URL.revokeObjectURL(url), 3000)
  }

  return (
    <div
      onClickCapture={(e) => {
        if ((e.target as Element).closest('button')) tone()
      }}
    >
      <header className="top">
        <div className="shell">
          <button className="brand" title={tr('角色首页')} onClick={() => go(5)}>
            <img src="./icon.svg" alt="" />
            Subnet Arena
          </button>
          <nav aria-label={tr('模式')}>
            {pages.map((title, i) => {
              const Icon = icons[i]
              return (
                <button key={title} aria-current={page === i ? 'page' : undefined} onClick={() => go(i)}>
                  <Icon />
                  {title}
                </button>
              )
            })}
          </nav>
          <div className="tools">
            <button title={tr('学习积分')} aria-label={tr('学习积分')} onClick={() => modal('wallet')}>
              <Coin amount={game.balance} />
            </button>
            <button
              className="locale"
              aria-label={locale === 'en' ? '切换为中文' : 'Switch to English'}
              title={locale === 'en' ? 'Switch to Chinese' : '切换为英文'}
              onClick={() => setLocale(switchLanguage())}
            >
              {locale === 'en' ? '中文' : 'EN'}
            </button>
            <button
              className="icon"
              title={sound ? tr('关闭音效') : tr('开启音效')}
              aria-label={sound ? tr('关闭音效') : tr('开启音效')}
              onClick={() => {
                if (!sound) tone(820, true)
                soundOn(!sound)
              }}
            >
              {sound ? <Volume2 /> : <VolumeX />}
            </button>
            <button
              className="icon"
              aria-label={tr('游戏指南')}
              title={tr('游戏指南')}
              onClick={() => guide()}
            >
              <CircleHelp />
            </button>
          </div>
        </div>
      </header>
      <main className="shell">
        {noStorage && <p className="note">{tr('当前浏览器无法写入本地存储，刷新后进度可能丢失。')}</p>}
        {page === 1 && (
          <div className="archive-bar">
            {rules.subnet && (
              <b className="subnet-title">
                <Robot id={rules.emblem ?? 0} /> {rules.subnet}
                {tr(' · 每轮 ')}
                {rules.reward ?? 100}
                {tr(' 点')}
              </b>
            )}
            <button className="link" onClick={() => go(4)}>
              {tr('验证者值班')}
            </button>
            <button className="link" onClick={() => go(3)}>
              {tr('矿工经营')}
            </button>
            <button className="link" onClick={() => modal('archive')}>
              {tr('实验历史')}
            </button>
            <button className="link" onClick={() => modal('compare')}>
              {tr('快速对比')}
            </button>
          </div>
        )}
        {page === 1 && !started && round > 0 && (
          <div className="preview-bar">
            <span>
              <b>
                {tr('样例预演 · 第 ')}
                {round}
                {locale === 'en' ? ' · ' : tr(' 轮')}
              </b>
              {tr('　播放和单步都会从第 1 轮开始。')}
            </span>
            <button className="link" onClick={() => go(0)}>
              {tr('跟着教程玩 →')}
            </button>
          </div>
        )}
        {page === 1 && finished && (
          <Debrief
            frames={frames}
            rules={rules}
            compare={() => modal('compare')}
            replay={() => {
              start(true)
              setRound(1)
              run(true)
            }}
            edit={() => go(2)}
          />
        )}
        {page === 7 ? (
          <ChainLab />
        ) : page === 6 ? (
          <ContestPage saved={saved} guide={guide} />
        ) : page === 5 ? (
          <Home go={go} />
        ) : page === 4 ? (
          <ValidatorGame />
        ) : page === 3 ? (
          <Career />
        ) : page === 1 ? (
          <div className="dashboard">
            <Board
              mobile={mobile}
              rules={rules}
              frames={frames}
              round={round}
              miner={modal}
              guide={() => guide()}
              controls={controls}
            />
            <Config
              rules={rules}
              saved={saved}
              change={change}
              help={() => guide()}
              advanced={() => {
                setDraft(rules)
                modal('advanced')
              }}
            >
              {!mobile && <Playback {...controls} />}
            </Config>
            <Rankings frame={frame} miner={modal} compare={() => modal('compare')} download={download} />
            <Events
              frames={frames}
              round={round}
              preview={!started && round > 0}
              open={() => modal('log')}
            />
          </div>
        ) : page === 2 ? (
          <Workshop
            start={rules}
            saved={saved}
            save={(s) => setSaved([...saved, s])}
            apply={apply}
            guide={guide}
            challenge={game.stage === 5}
            deleteRule={(n) => {
              setPending(n)
              modal('delete')
            }}
          />
        ) : (
          <Learn
            key={game.stage}
            game={game}
            update={setGame}
            build={() => go(2)}
            reset={() => modal('reset')}
          />
        )}
      </main>
      <footer className="shell">
        <span>
          <i />
          {tr('Bittensor 本地教学模拟 · 积分无实际价值')}
        </span>
        <span>SUBNET ARENA &nbsp; v1.0</span>
      </footer>
      {popup === 'guide' && (
        <Modal title={tr('竞技场指南')} onClose={close}>
          <Guide rules={draft} />
        </Modal>
      )}
      {popup === 'advanced' && (
        <Modal title={tr('高级设置')} onClose={close}>
          <Advanced rules={draft} change={setDraft} />
          <button
            className="btn primary"
            disabled={!validRules(draft)}
            onClick={() => {
              change(draft)
              close()
            }}
          >
            <Check />
            {tr('应用设置')}
          </button>
        </Modal>
      )}
      {popup === 'archive' && (
        <Modal title={tr('实验历史')} onClose={close}>
          <Archive
            toggle={(item) =>
              setSnapshots((old) =>
                retain(old.map((s) => (s === item ? { ...s, favorite: !s.favorite } : s))),
              )
            }
            canSave={!!frame}
            add={addSnapshot}
            items={snapshots}
            save={record}
            restore={restore}
          />
        </Modal>
      )}
      {popup === 'log' && (
        <Modal title={tr('全部对战日志')} onClose={close}>
          <Events frames={frames} round={round} full />
        </Modal>
      )}
      {popup === 'compare' && (
        <Modal title={tr('对比实验')} onClose={close} wide>
          <Compare rules={rules} last={last} saved={saved} apply={apply} />
        </Modal>
      )}
      {typeof popup === 'number' && (
        <Modal title={miners[popup].name + tr(' · 矿工详情')} onClose={close}>
          <Details frame={frame} id={popup} rules={rules} />
        </Modal>
      )}
      {popup === 'wallet' && (
        <Modal title={tr('学习积分')} onClose={close}>
          <h2>
            <Coin amount={game.balance} />
          </h2>
          <p>
            {tr(
              '初始资金 1,000 点，用于学习闯关中的算力采购、模型部署与升级。模拟竞技场的奖励单独计算。虚拟积分不可兑换。',
            )}
          </p>
          <button className="btn primary" onClick={() => go(0)}>
            {tr('学习闯关 · 已完成 ')}
            {game.stage} / 6
          </button>
        </Modal>
      )}
      {popup === 'reset' && (
        <Modal title={tr('重新开始学习？')} onClose={close}>
          <p>{tr('将清除六关进度并恢复 1,000 点初始积分。保存的激励预设会保留。')}</p>
          <button
            className="btn primary"
            onClick={() => {
              setGame(initialGame)
              close()
            }}
          >
            {tr('确认重开')}
          </button>
        </Modal>
      )}
      {popup === 'delete' && (
        <Modal title={tr('删除预设？')} onClose={close}>
          <p>
            {tr('从本机移除「')}
            {pending}
            {locale === 'en' ? '”?' : '”。'}
          </p>
          <button
            className="btn primary"
            onClick={() => {
              setSaved(saved.filter((s) => s.name !== pending))
              close()
            }}
          >
            {tr('删除')}
          </button>
        </Modal>
      )}
      {popup === 'win' && (
        <Modal title={tr('六关全部完成！')} onClose={close}>
          <p>
            {tr(
              '你设计的问答子网让 Honest 在三组评测中都领先，风险策略获得的奖励不超过 10%。通关奖励 200 点已加入学习积分。',
            )}
          </p>
          <button className="btn primary" onClick={close}>
            {tr('查看竞技场')}
          </button>
        </Modal>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
