import { capture, decodeObservation } from '../src/chain.ts'
import { writeFile } from 'node:fs/promises'
const [network, id, block] = process.argv.slice(2)
const raw = await capture(network, Number(id), block ? Number(block) : undefined)
const { height, time, count, permits } = decodeObservation(raw)
const name = network + '-sn' + raw.netuid + '-' + height + '.json'
await writeFile(name, JSON.stringify(raw, null, 2) + '\n', { flag: 'wx' })
console.log(name, new Date(time).toISOString(), count, permits, raw.hash)
