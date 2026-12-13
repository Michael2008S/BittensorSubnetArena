import assert from 'node:assert/strict'
import test from 'node:test'
import { presets, simulate, standard, tasks } from '../src/engine.ts'
import { switchLanguage } from '../src/i18n.ts'
import { encodeSubnet } from '../src/share.ts'
test('changing display language preserves user data and seeded outcomes', () => {
  const rules = { ...standard, subnet: '均衡激励', formula: 'acc * cover / 100' }
  const code = encodeSubnet(rules),
    frames = simulate(rules)
  assert.equal(switchLanguage(), 'en')
  assert.equal(tasks[0], 'Q&A')
  assert.equal(presets[0].name, 'Balanced')
  assert.equal(encodeSubnet(rules), code)
  assert.deepEqual(simulate(rules), frames)
  assert.equal(switchLanguage(), 'zh')
  assert.equal(tasks[0], '知识问答')
})
