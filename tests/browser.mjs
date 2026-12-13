import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome', headless: true })
const page = await browser.newPage({
  viewport: { width: 1440, height: 1024 },
  reducedMotion: process.argv.includes('--motion') ? 'no-preference' : 'reduce',
})
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (e) => {
  if (e.type() === 'error') errors.push(e.text())
})
const screenshot = async (name) => {
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(130)
  await page.screenshot({
    path: 'test-results/' + name + '.png',
    fullPage: !name.startsWith('compare') && name !== 'expanded',
  })
}
const btn = (name) => page.getByRole('button', { name, exact: true })
const offline = process.argv.includes('--offline')
if (offline) await page.context().setOffline(true)
const go = async () => {
  await page.goto(
    offline
      ? new URL('../Subnet-Arena.html', import.meta.url).href
      : process.env.ARENA_URL || 'http://127.0.0.1:5186',
  )
  if (!new URL(page.url()).hash) await btn('自由模拟').click()
  await btn('开始模拟').waitFor({ timeout: 8000 })
}
try {
  await go()
  await btn('Switch to English').click()
  await btn('Start').waitFor()
  await btn('Next round').click()
  await btn('切换为中文').click()
  assert.equal(Number(await page.locator('.hud strong').innerText()), 1)
  await page.reload()
  await screenshot('arena')
  await btn('下一轮').click()
  assert.equal(Number(await page.locator('.hud strong').innerText()), 1)
  assert.equal(await page.locator('.preview-bar').count(), 0)
  assert.equal(await page.locator('.answers i').count(), 60)
  assert.equal(await page.locator('.m0 .correct').count(), 9)
  assert.equal(
    await page.locator('.m3 .answers i:not([class="correct"]):not([class="incorrect"])').count(),
    8,
  )
  await page.setViewportSize({ width: 320, height: 830 })
  await page.locator('.scene').screenshot({ path: 'test-results/round-one.png' })
  await page.setViewportSize({ width: 1440, height: 1024 })
  await go()
  await page.reload()
  if (!process.argv.includes('--quick')) await verify()
  assert.deepEqual(errors, [])
} catch (e) {
  console.error('Browser errors', errors, await page.locator('body').innerText())
  await screenshot('failed')
  throw e
} finally {
  await browser.close()
}

async function verify() {
  page.setDefaultTimeout(4000)
  const select = (label, index) => page.getByLabel(label, { exact: true }).selectOption({ index })
  const modal = page.getByRole('dialog')
  const click = async (name) => btn(name).click()
  const noOverflow = async () =>
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'page overflowed')
  const checkScene = async () => {
    const stats = await page.locator('.unit').evaluateAll((list) =>
      list.map((el) => {
        const r = el.querySelector('img:not(.island)').getBoundingClientRect()
        const label = el.querySelector('.nameplate').getBoundingClientRect()
        const p = el.parentElement.getBoundingClientRect()
        return {
          width: r.width,
          height: r.height,
          fit: r.top >= p.top && label.bottom < p.bottom && label.left > p.left && label.right < p.right,
        }
      }),
    )
    assert.equal(stats.length, 7)
    assert(
      stats.every((s) => s.width > 32 && s.height > 32 && s.fit),
      JSON.stringify(stats),
    )
  }
  for (const width of [1440, 1280, 1100, 1024, 900, 820, 640, 600, 430, 390, 360, 320]) {
    await page.setViewportSize({ width, height: 860 })
    await page.waitForTimeout(80)
    await checkScene()
    await noOverflow()
    if ([1280, 900, 390, 320].includes(width)) await screenshot('arena-' + width)
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('.board .playback').waitFor()
  assert.equal(await btn('开始模拟').count(), 1)
  assert((await btn('开始模拟').boundingBox()).y < 844)
  await click('对比实验')
  await screenshot('compare-phone')
  await click('关闭')
  await click('机制工坊')
  await screenshot('build-phone')
  await noOverflow()
  await click('学习闯关')
  await screenshot('learn-phone')
  await noOverflow()
  await page.setViewportSize({ width: 1366, height: 900 })
  await screenshot('learn')
  await click('机制工坊')
  await screenshot('build')
  await click('模拟竞技场')
  await click('对比实验')
  await screenshot('compare')
  assert.match(await modal.textContent(), /SelectiveHonest/)
  await modal.getByText(/四组对照/).click()
  await click('每组运行 100 场')
  await btn('恢复单场').waitFor({ timeout: 12000 })
  await modal.getByText(/四组对照/).click()
  await select('方案 A', 0)
  await click('应用方案 B')
  await page.getByLabel('激励预设').selectOption({ label: '仅看准确率' })
  assert.match(await page.locator('button.rank-row').first().innerText(), /Selective/)
  await click('查看 Selective')
  assert.match(await modal.innerText(), /2 \/ 2 \/ 10/)
  await click('关闭')
  await click('高级设置')
  await select('任务场景', 1)
  await select('奖励分配', 2)
  await page.getByLabel('随机种子').fill('77')
  await click('应用设置')
  await click('高级设置')
  assert.equal(await page.getByLabel('随机种子').inputValue(), '77')
  await click('关闭')
  await click('重置')
  await page.getByRole('switch').click()
  assert.equal(await page.getByRole('switch').getAttribute('aria-checked'), 'false')
  await page.getByRole('switch').click()
  await click('游戏指南')
  assert.match(await modal.innerText(), /Bittensor 官方文档/)
  await click('关闭')
  await click('开始模拟')
  await page.waitForTimeout(1200)
  await click('暂停模拟')
  const num = () => page.locator('.hud strong').innerText().then(Number)
  const round = await num()
  assert(round >= 2 && round < 10)
  await click('下一轮')
  assert.equal(await num(), round + 1)
  await click('大屏模式')
  await screenshot('expanded')
  await page.keyboard.press('Escape')
  await select('播放速度', 3)
  await click('继续模拟')
  await btn('重新模拟').waitFor({ timeout: 16000 })
  assert.equal(await num(), 100)
  assert.match(await page.getByLabel('赛后报告').innerText(), /原创答对率.*贡献匹配度/)
  await screenshot('completed')
  await page.locator('.winner').waitFor()
  await page.setViewportSize({ width: 320, height: 830 })
  await page.waitForTimeout(600)
  await page.locator('.scene').screenshot({ path: 'test-results/medal.png' })
  assert(
    await page.locator('.winner').evaluate((el) => {
      const a = el.getBoundingClientRect()
      return [...document.querySelectorAll('.scene .sprite,.scene .nameplate,.scene .validator img')].every(
        (node) => {
          const b = node.getBoundingClientRect()
          return a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top
        },
      )
    }),
  )
  await page.setViewportSize({ width: 1366, height: 900 })
  const exportEvent = page.waitForEvent('download')
  await click('导出模拟数据')
  const file = await exportEvent
  const stream = await file.createReadStream()
  let result = ''
  for await (const chunk of stream) result += chunk.toString()
  const json = JSON.parse(result)
  assert.equal(json.frames.length, 100)
  assert.equal(
    json.frames.at(-1).rows.reduce((s, r) => s + r.total, 0),
    10000,
  )
  await click('实验历史')
  const upload = async (value) =>
    page
      .getByLabel('导入模拟数据')
      .setInputFiles({ name: 'test.json', mimeType: 'application/json', buffer: Buffer.from(value) })
  await upload(result)
  await modal.getByText(/已核对并导入/).waitFor()
  assert.equal(await modal.locator('.snapshot').count(), 2)
  json.frames[0].rows[0].total++
  await upload(JSON.stringify(json))
  await modal.getByText(/导入失败/).waitFor()
  assert.equal(await modal.locator('.snapshot').count(), 2)
  await page.getByLabel('回放轮次').first().press('Home')
  await btn('恢复记录').first().click()
  assert.equal(await num(), 1)
  await page.reload()
  await click('实验历史')
  await btn('恢复记录').first().click()
  assert.equal(await num(), 100)
  await click('全部记录')
  assert.equal(await modal.locator('.event').count(), 100)
  await modal.locator('summary').first().click()
  assert.equal(await modal.locator('details[open] .round-report div').count(), 6)
  await click('关闭')
  await select('激励预设', 1)
  await click('对比实验')
  assert.match(await page.getByLabel('方案 A').locator('option:checked').innerText(), /前次/)
  await click('关闭')
  await click('学习闯关')
  await select('加入子网', 1)
  await page.getByText('Nova', { exact: true }).click()
  await page.getByRole('checkbox').check()
  await page.getByText('部署矿工', { exact: false }).last().click()
  await click('运行第一批任务')
  await page.getByText(/微调模型/).click()
  await click('Selective · 答对 2 / 2')
  assert(await page.getByText(/跳过的 8 道/).isVisible())
  await click('Honest · 答对 9 / 10')
  await click('任务变了，仍逐字提交其他矿工的旧答案')
  await click('前往机制工坊')
  await page.reload()
  await page.getByText(/第 6 关/).waitFor()
  await select('激励预设', 2)
  await page.getByLabel('准确率', { exact: true }).press('ArrowRight')
  await page.getByLabel('机制名称').fill('测试规则')
  await click('保存预设')
  await page.getByText(/已保存「测试规则」/).waitFor()
  await click('应用到竞技场')
  await click('查看竞技场')
  await page.reload()
  await click('学习闯关')
  assert(await page.getByText('六关全部完成', { exact: true }).isVisible())
  await click('机制工坊')
  await click('测试规则')
  await click('删除 测试规则')
  await click('删除')
  assert.equal(await btn('测试规则').count(), 0)
  await click('Subnet Arena')
  await page.setViewportSize({ width: 320, height: 820 })
  await noOverflow()
  await click('矿工经营')
  await noOverflow()
  await click('投入 142 点并运行')
  await page.reload()
  await page.getByText(/第 2 期 · 实时推理/).waitFor()
  await click('Subnet Arena')
  await click('验证者值班')
  await noOverflow()
  await click('复核答卷 1')
  await click('复核答卷 2')
  assert(await btn('复核答卷 3').isDisabled())
  await click('提交判定')
  await page.getByText(/漏判 3 · 误判 0/).waitFor()
  await click('下一期')
  await click('Subnet Arena')
  await click('每日挑战')
  await noOverflow()
  await click('提交机制 · 100 轮')
  await btn('载入最佳方案').waitFor()
  await select('激励预设', 2)
  await click('挑战第 1 关')
  await btn('下一关').waitFor()
  await noOverflow()
  await page.reload()
  await btn('载入最佳方案').waitFor()
  await page.getByText(/机制训练 · 1 \/ 8/).waitFor()
  await click('Subnet Arena')
  await click('子网创建者')
  await btn('应用到竞技场').waitFor()
  await page.getByText(/自定义评分公式 ·/).click()
  await page.getByLabel('评分表达式').fill('acc / 0')
  assert(await btn('启用公式').isDisabled())
  await page.getByLabel('评分表达式').fill('acc * cover / 100')
  await click('启用公式')
  assert(await page.getByLabel('准确率', { exact: true }).isDisabled())
  await page.getByLabel('机制名称').fill('星河实验室')
  await click('选择图标 Cheap')
  await page.getByLabel('每轮奖励池').press('End')
  await page.getByText(/分享子网 · 导入方案/).click()
  const code = await page.getByLabel('当前分享码').inputValue()
  await click('重置')
  await page.getByLabel('导入分享码').fill(code)
  await click('载入子网')
  assert.equal(await page.getByLabel('每轮奖励池').inputValue(), '1000')
  await noOverflow()
  await click('应用到竞技场')
  await page.getByText(/星河实验室 · 每轮 1000 点/).waitFor()
  await noOverflow()
  await click('Switch to English')
  await page.getByText(/星河实验室 · Per round 1000/).waitFor()
  await noOverflow()
  await click('Workshop')
  assert.equal(await page.getByLabel('Policy name').inputValue(), '星河实验室')
  await page.getByText(/Share or import/).click()
  assert.equal(await page.getByLabel('Current share code').inputValue(), code)
  await noOverflow()
  await click('Reset')
  await click('Subnet Arena')
  await page.reload()
  await btn('Free play').waitFor()
  for (const name of [
    'Miner career',
    'Validator shift',
    'Daily challenge',
    'Tutorial',
    'Subnet owner',
    'Free play',
  ]) {
    await click(name)
    await noOverflow()
    await screenshot('en-' + name.replaceAll(' ', '-'))
    const text = await page.locator('main').innerText()
    assert(!/[一-龥]/u.test(text), text)
    await click('Subnet Arena')
  }
  await click('切换为中文')
  await btn('自由模拟').waitFor()
  console.log('Passed layout, preview, controls, comparison, export, six stages, storage & presets.')
}
