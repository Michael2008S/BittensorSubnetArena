import { english } from './english.ts'
const key = 'arena-language'
function preferred() {
  if (typeof document === 'undefined') return 'zh'
  try {
    return localStorage.getItem(key) === 'en' ? 'en' : 'zh'
  } catch {
    return 'zh'
  }
}
export let locale = preferred()
export const tr = (source: string) =>
  locale === 'en' && Object.hasOwn(english, source) ? english[source] : source

// Module-level labels are shared by the engine and UI. Rebuild only their localized lists.
const refreshLabels: Array<() => void> = []
export function localizedList<T>(build: () => T[]) {
  const list = build()
  refreshLabels.push(() => list.splice(0, list.length, ...build()))
  return list
}
function updateDocument() {
  if (typeof document === 'undefined') return
  document.documentElement.lang = locale === 'en' ? 'en' : 'zh-CN'
  document.title = locale === 'en' ? 'Subnet Arena · Incentive simulator' : 'Subnet Arena · 子网模拟竞技场'
  document
    .querySelector('meta[name="description"]')
    ?.setAttribute(
      'content',
      locale === 'en'
        ? 'Learn Bittensor mining and test incentive designs with six simulated miner strategies.'
        : '在像素竞技场学习 Bittensor 挖矿，模拟六种矿工策略，检验你的子网激励机制。',
    )
}
updateDocument()
export function switchLanguage() {
  locale = locale === 'en' ? 'zh' : 'en'
  refreshLabels.forEach((update) => update())
  updateDocument()
  try {
    localStorage.setItem(key, locale)
  } catch {
    /* the current tab can still switch languages */
  }
  return locale
}
