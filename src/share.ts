import { tr } from './i18n.ts'
import { standard, validRules, type Rules } from './engine.ts'
const prefix = 'SA1-'
export function encodeSubnet(rules: Rules) {
  if (!validRules(rules)) throw Error(tr('规则无效'))
  const data = JSON.stringify({ ...standard, ...rules })
  return prefix + btoa(String.fromCharCode(...new TextEncoder().encode(data)))
}
export function decodeSubnet(code: string): Rules {
  code = code.trim()
  if (!code.startsWith(prefix) || code.length > 4096) throw Error(tr('分享码版本或长度无效'))
  const bytes = Uint8Array.from(atob(code.slice(prefix.length)), (ch) => ch.charCodeAt(0))
  const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
  if (!validRules(data) || Object.keys(data).some((key) => !Object.hasOwn(standard, key)))
    throw Error(tr('规则无效'))
  return data
}
