import { tr } from './i18n.ts'
import { useState } from 'react'
import { encodeSubnet, decodeSubnet } from './share'
import { type Rules, validRules } from './engine'
export function SharePanel({ rules, change }: { rules: Rules; change: (r: Rules) => void }) {
  const [input, type] = useState('')
  const [message, notify] = useState('')
  const code = validRules(rules) ? encodeSubnet(rules) : ''
  return (
    <details className="share-panel panel">
      <summary>{tr('分享子网 · 导入方案')}</summary>
      <p className="muted">
        {tr(
          '分享码包含当前名称、图标、任务、随机种子与全部规则。对方可在同版本工坊载入，重现相同的 100 轮比赛。不会上传本地存档。',
        )}
      </p>
      <textarea
        aria-label={tr('当前分享码')}
        readOnly
        rows={3}
        value={code}
        onFocus={(e) => e.target.select()}
      />
      <button
        className="btn small"
        disabled={!code}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(code)
            notify(tr('已复制分享码。'))
          } catch {
            notify(tr('请选中上方分享码手动复制。'))
          }
        }}
      >
        {tr('复制分享码')}
      </button>
      <textarea
        aria-label={tr('导入分享码')}
        placeholder={tr('粘贴 SA1- 开头的分享码')}
        maxLength={4096}
        rows={3}
        value={input}
        onChange={(e) => {
          type(e.target.value)
          notify('')
        }}
      />
      <button
        className="btn small"
        disabled={!input.trim()}
        onClick={() => {
          try {
            change(decodeSubnet(input))
            notify(tr('已载入工坊，检查参数后可另存或应用到竞技场。'))
          } catch {
            notify(tr('分享码无效或版本不匹配，当前配置未变。'))
          }
        }}
      >
        {tr('载入子网')}
      </button>
      <p role="status">{message}</p>
    </details>
  )
}
