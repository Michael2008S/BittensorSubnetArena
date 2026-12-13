// Twox128(pallet) + Twox128(item). SubtensorModule uses an Identity u16 netuid suffix.
export const storageKeys = {
  SubnetworkN: '0x658faa385070e074c85bf6b568cf0555a1048e9d244171852dfe8db314dc68ca',
  Tempo: '0x658faa385070e074c85bf6b568cf05557641384bb339f3758acddfd7053d3317',
  MaxAllowedUids: '0x658faa385070e074c85bf6b568cf0555fabe6b131d9fa6e6d6cacbe7586c3b8a',
  Incentive: '0x658faa385070e074c85bf6b568cf055589c69c2c416b8105d37501394f4de849',
  ValidatorPermit: '0x658faa385070e074c85bf6b568cf055556af5b07ace59da2c9d7f0d48bc93143',
  Timestamp: '0xf0c365c3cf59d671eb72da0e7a4113c49f1f0515f462cdcf84e0f1d6045dfcbb',
}

export const networks = {
  finney: {
    url: 'https://archive.chain.opentensor.ai',
    genesis: '0x2f0555cc76fc2840a25a6ea3b9637146806f1f44b090c175ffde2a7e5ab36c03',
  },
  test: {
    url: 'https://test.finney.opentensor.ai',
    genesis: '0x8f9cf856bf558a14440e75569c9e58594757048d7b3a84b5d25f6bd978263105',
  },
}
export type Network = keyof typeof networks
type Field = keyof typeof storageKeys
type Values = Record<Field, string | null>
export interface Observation {
  network: Network
  source: string
  genesis: string
  netuid: number
  hash: string
  header: { number: string; parentHash: string; stateRoot: string; extrinsicsRoot: string }
  storage: Values
}
const fields = Object.keys(storageKeys) as Field[]
const hashPattern = /^0x[0-9a-f]{64}$/
function check(value: unknown): asserts value {
  if (!value) throw Error('Invalid chain data')
}
function bytes(value: string | null) {
  check(value && /^0x([0-9a-f]{2})+$/.test(value) && value.length < 300000)
  return Uint8Array.from(value.slice(2).match(/../g)!, (x) => parseInt(x, 16))
}
function scalar(value: string | null, length = 2) {
  const data = bytes(value)
  check(data.length === length)
  return data.reduceRight((acc, b) => acc * 256 + b, 0)
}
function vector(value: string | null, width: number, count: number) {
  if (value === null) return []
  const data = bytes(value)
  const offset = 1 << (data[0] & 3)
  check(offset <= 4 && data.length >= offset)
  const length = data.slice(0, offset).reduceRight((acc, b) => acc * 256 + b, 0) >>> 2
  check(length <= count && data.length === offset + length * width)
  return Array.from({ length }, (_, i) =>
    width === 1 ? data[offset + i] : data[offset + 2 * i] + 256 * data[offset + 2 * i + 1],
  )
}
export function decodeObservation(o: Observation) {
  check(
    o &&
      Object.hasOwn(networks, o.network) &&
      o.source === networks[o.network].url &&
      o.genesis === networks[o.network].genesis,
  )
  check(Number.isInteger(o.netuid) && o.netuid > 0 && o.netuid <= 65535)
  check(
    hashPattern.test(o.hash) &&
      hashPattern.test(o.header.stateRoot) &&
      hashPattern.test(o.header.parentHash) &&
      hashPattern.test(o.header.extrinsicsRoot),
  )
  check(/^0x[0-9a-f]{1,8}$/.test(o.header.number))
  const values = o.storage
  const count = scalar(values.SubnetworkN)
  const capacity = scalar(values.MaxAllowedUids)
  const tempo = scalar(values.Tempo)
  const time = scalar(values.Timestamp, 8)
  check(time > 0 && time < 8640000000000000 && count > 0 && capacity > 0)
  const permissions = vector(values.ValidatorPermit, 1, count)
  check(permissions.every((v) => v === 0 || v === 1))
  const incentive = vector(values.Incentive, 2, count)
  return {
    height: parseInt(o.header.number, 16),
    count,
    capacity,
    tempo,
    time,
    permits: permissions.length ? permissions.filter(Boolean).length : null,
    incentive,
  }
}
export async function capture(network: Network, netuid: number, height?: number): Promise<Observation> {
  check(Object.hasOwn(networks, network) && Number.isInteger(netuid) && netuid >= 1 && netuid <= 65535)
  const source = networks[network].url
  const signal = AbortSignal.timeout(30000)
  async function batch(calls: [string, ...(number | string)[]][]) {
    const response = await fetch(source, {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(
        calls.map(([method, ...params], id) => ({ method, params, id, jsonrpc: '2.0' })),
      ),
    })
    check(response.ok)
    const results = await response.json()
    check(Array.isArray(results) && results.length === calls.length)
    return calls.map((_, id) => {
      const row = results.find((x) => x.id === id)
      check(row && !row.error && Object.hasOwn(row, 'result'))
      return row.result
    })
  }
  const [head, genesis] = await batch([['chain_getFinalizedHead'], ['chain_getBlockHash', 0]])
  check(hashPattern.test(head) && genesis === networks[network].genesis)
  let hash = head
  if (height !== undefined) {
    check(Number.isSafeInteger(height) && height > 0)
    const [finalized, requested] = await batch([
      ['chain_getHeader', head],
      ['chain_getBlockHash', height],
    ])
    check(height <= parseInt(finalized.number, 16) && hashPattern.test(requested))
    hash = requested
  }
  const suffix = (netuid % 256).toString(16).padStart(2, '0') + (netuid >> 8).toString(16).padStart(2, '0')
  const calls: [string, string, string][] = fields.map((key) => [
    'state_getStorage',
    storageKeys[key] + (key === 'Timestamp' ? '' : suffix),
    hash,
  ])
  const [header, ...values] = await batch([['chain_getHeader', hash], ...calls])
  const storage = Object.fromEntries(fields.map((field, i) => [field, values[i]])) as Values
  const raw = { network, source, genesis, netuid, hash, header, storage }
  const decoded = decodeObservation(raw)
  check(height === undefined || decoded.height === height)
  return raw
}
