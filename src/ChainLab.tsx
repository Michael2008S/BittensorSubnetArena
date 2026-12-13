import { useState } from 'react'
import { locale } from './i18n'
import { connected } from './Community'
import { Select } from './common'
import { payoutNames } from './engine'
import { capture, decodeObservation, type Observation, type Network } from './chain'
import { replay } from './replay'
import recent from './observations/finney-sn1-9712634.json'
import previous from './observations/finney-sn1-9705434.json'
import testnet from './observations/test-sn1-8650975.json'

const builtIn = [recent, previous, testnet] as Observation[]
const text = (zh: string, en: string) => (locale === 'en' ? en : zh)
const storage = 'arena-chain-v1'
function load(): Observation[] {
  try {
    const snapshots = JSON.parse(localStorage.getItem(storage) ?? '[]')
    if (Array.isArray(snapshots)) {
      snapshots.forEach(decodeObservation)
      return snapshots.slice(0, 12)
    }
  } catch {}
  return []
}
async function read(network: Network, netuid: number, height?: number) {
  if (!connected) return capture(network, netuid, height)
  const params = new URLSearchParams({ network, netuid: String(netuid), height: String(height ?? '') })
  const res = await fetch('/api/observe?' + params, { signal: AbortSignal.timeout(33000) })
  if (!res.ok) throw Error()
  return (await res.json()) as Observation
}
export function ChainLab() {
  const [custom, save] = useState(load)
  const [index, choose] = useState(0)
  const [network, selectNetwork] = useState<Network>('finney')
  const [subnet, setSubnet] = useState('1')
  const [block, setBlock] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, notify] = useState('')
  const [method, selectMethod] = useState(0)
  const records = [...builtIn, ...custom]
  const raw = records[index]
  const data = decodeObservation(raw)
  const pool = 10000
  const rows = replay(raw, method, pool)
  async function add(source: () => Promise<Observation>, imported = false) {
    setBusy(true)
    notify('')
    try {
      const observation = await source()
      decodeObservation(observation)
      const updated = [observation, ...custom].slice(0, 12)
      save(updated)
      choose(builtIn.length)
      try {
        localStorage.setItem(storage, JSON.stringify(updated))
      } catch {
        notify(
          text(
            '已载入，本机存储空间不足，请导出快照。',
            'Loaded. Export a copy because storage is unavailable.',
          ),
        )
      }
    } catch {
      notify(
        imported
          ? text('文件格式或区块数据无效。', 'Invalid snapshot file.')
          : text(
              '读取失败。请核对网络、子网号和区块高度，或从联赛服务读取归档。',
              'Read failed. Check the network, subnet and height, or use the community server.',
            ),
      )
    } finally {
      setBusy(false)
    }
  }
  function download() {
    const payload = { version: 'uid-replay-v1', raw, method, pool, rows }
    const link = document.createElement('a')
    link.download = raw.network + '-sn' + raw.netuid + '-' + data.height + '.json'
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
    )
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 3000)
  }
  const valid =
    Number.isInteger(+subnet) &&
    +subnet > 0 &&
    +subnet <= 65535 &&
    (!block || (Number.isSafeInteger(+block) && +block > 0))
  return (
    <div className="chain">
      <div className="page-title">
        <h1>{text('子网观测与回放', 'Subnet replay')}</h1>
        <button className="btn small" onClick={download}>
          {text('导出实验记录', 'Export replay')}
        </button>
      </div>
      <section className="panel league">
        <div className="league-line">
          <Select
            title={text('网络', 'Network')}
            value={network === 'finney' ? 0 : 1}
            onChange={(n) => selectNetwork(n ? 'test' : 'finney')}
            labels={['Finney', 'Testnet']}
          />
          <label>
            SN{' '}
            <input
              type="number"
              min={1}
              max={65535}
              value={subnet}
              onChange={(e) => setSubnet(e.target.value)}
            />
          </label>
          <label>
            {text('区块高度 ', 'Block ')}
            <input
              type="number"
              min={1}
              value={block}
              placeholder={text('最新已确认', 'Latest finalized')}
              onChange={(e) => setBlock(e.target.value)}
            />
          </label>
          <button
            className="btn primary"
            disabled={busy || !valid}
            onClick={() => add(() => read(network, +subnet, block ? +block : undefined))}
          >
            {busy ? text('读取中…', 'Loading…') : text('读取链上快照', 'Fetch snapshot')}
          </button>
        </div>
        <div className="league-line">
          <Select
            title={text('历史快照', 'Snapshot')}
            value={index}
            onChange={choose}
            labels={records.map(
              (o, i) =>
                (i < builtIn.length ? text('内置', 'Bundled') : text('本机', 'Local')) +
                ' · ' +
                o.network +
                ' SN' +
                o.netuid +
                ' #' +
                parseInt(o.header.number, 16),
            )}
          />
          <label>
            {text('导入快照 ', 'Import snapshot ')}
            <input
              type="file"
              accept=".json"
              disabled={busy}
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (file)
                  void add(async () => {
                    if (file.size > 2000000) throw Error()
                    const payload = JSON.parse(await file.text())
                    if (payload.version === 'uid-replay-v1') {
                      decodeObservation(payload.raw)
                      if (
                        ![0, 1, 2].includes(payload.method) ||
                        payload.pool !== pool ||
                        JSON.stringify(replay(payload.raw, payload.method, pool)) !==
                          JSON.stringify(payload.rows)
                      )
                        throw Error()
                      selectMethod(payload.method)
                      return payload.raw
                    }
                    return payload
                  }, true)
              }}
            />
          </label>
        </div>
        {notice && (
          <p role="alert" className="note">
            {notice}
          </p>
        )}
      </section>
      <div className="chain-grid">
        <section className="panel">
          <h2>
            {text('区块观测', 'Block observation')} · {raw.network} SN{raw.netuid}
          </h2>
          <p>
            #{data.height} · {new Date(data.time).toISOString()}
          </p>
          <h3>
            {data.count} / {data.capacity} UID
          </h3>
          <p>
            {text('验证许可数', 'Validator permits')}　{data.permits ?? '—'}
          </p>
          <p>
            Tempo　{data.tempo} {text('区块', 'blocks')}
          </p>
          <p className="muted">
            {text('快照来源', 'Snapshot source')} · {raw.source}
          </p>
          <code>{raw.hash}</code>
          <details>
            <summary>{text('创世区块与状态根', 'Genesis and state root')}</summary>
            <code>{raw.genesis}</code>
            <code>{raw.header.stateRoot}</code>
          </details>
        </section>
        <section className="panel">
          <h2>{text('模拟分配 · 10,000 点', 'Simulated payout · 10,000 pts')}</h2>
          <Select
            title={text('回放规则', 'Replay policy')}
            labels={payoutNames}
            value={method}
            onChange={selectMethod}
          />
          <p className="muted">
            {text(
              '将快照的 Incentive 数值作为各 UID 的分数。占比按权重总和归一化，积分由游戏规则分配。',
              'Use each UID’s Incentive value as its score. Shares are normalized by total weight. The selected game policy allocates virtual points.',
            )}
          </p>
          {rows.length ? (
            <div className="uid-table">
              <table>
                <thead>
                  <tr>
                    <th>UID</th>
                    <th>Incentive</th>
                    <th>{text('权重占比', 'Share')}</th>
                    <th>{text('模拟积分', 'Points')}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.uid}>
                      <td>{row.uid}</td>
                      <td>{row.weight}</td>
                      <td>{row.observedPercent.toFixed(2)}%</td>
                      <td>{row.points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="note">{text('此区块无可分配权重。', 'No positive weights at this block.')}</p>
          )}
        </section>
      </div>
    </div>
  )
}
