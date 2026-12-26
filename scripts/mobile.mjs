import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'

const panels = [
  ['头像', '出身与天赋', '.profile'],
  ['法宝', '万宝阁'],
  ['功法', '功法神通'],
  ['丹器', '丹房与炼器'],
  ['洞府', '洞府与宗门'],
  ['仙缘', '仙缘录'],
  ['量劫', '量劫天书'],
  ['轮回', '万古轮回'],
  ['设置', '画质与存档', '[title="画质与存档"]'],
  ['辞典', '洪荒辞典', '[title="洪荒辞典"]'],
]
const viewport = { width: 375, height: 812 }
const host = await preview({ preview: { host: '127.0.0.1', port: 4253, strictPort: true } })
let browser
try {
  browser = await chromium.launch({
    headless: true,
    args: ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
  })
  const page = await browser.newPage({ viewport, isMobile: true, hasTouch: true })
  page.setDefaultTimeout(15000)
  const session = await page.context().newCDPSession(page)
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error' || /shader error|INVALID_OPERATION|WebGL context lost/i.test(m.text()))
      errors.push(m.text().slice(0, 800))
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
  })
  await page.goto('http://127.0.0.1:4253/', { waitUntil: 'networkidle' })
  await page.locator('main[data-stage="0"] canvas').first().waitFor()
  await page.evaluate(() => document.fonts.ready)
  assert.deepEqual(await page.evaluate(() => ({ width: innerWidth, height: innerHeight })), viewport)

  for (const [label, title, trigger] of panels) {
    if (trigger) await page.locator(trigger).tap()
    else {
      await page.locator('.compact').tap()
      await page.locator('.rail').getByRole('button', { name: label, exact: true }).tap()
    }
    const dialog = page.getByRole('dialog', { name: title, exact: true })
    const body = dialog.locator('.dialog-body')
    await body.waitFor()
    const box = await dialog.boundingBox()
    assert(
      box &&
        box.x >= 0 &&
        box.y >= 0 &&
        box.x + box.width <= viewport.width &&
        box.y + box.height <= viewport.height,
      label + ' 超出屏幕 ' + JSON.stringify(box),
    )
    const { overflow, range } = await body.evaluate((el) => ({
      overflow: Math.max(
        ...[el.parentElement, el, ...el.querySelectorAll('*')]
          .filter((node) => node.clientWidth > 0)
          .map((node) => node.scrollWidth - node.clientWidth),
      ),
      range: el.scrollHeight - el.clientHeight,
    }))
    assert(overflow <= 2, label + ' 横向溢出 ' + overflow + 'px')
    if (range > 1) {
      const { x, y, height } = await body.boundingBox()
      // Start on the inner padding so a control such as the save text area cannot capture the swipe.
      const touch = (type, fraction) =>
        session.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: fraction ? [{ x: x + 10, y: y + height * fraction }] : [],
        })
      await touch('touchStart', 0.8)
      for (const fraction of [0.7, 0.55, 0.4, 0.25]) await touch('touchMove', fraction)
      await touch('touchEnd')
      await page.waitForFunction(() => document.querySelector('.dialog-body')?.scrollTop > 0)
      await body.evaluate((el) => el.scrollTo({ top: el.scrollHeight, behavior: 'instant' }))
      assert(
        await body.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop <= 1),
        label + ' 无法滚动到底部',
      )
    }
    await dialog.locator('[title="关闭"]').tap()
    await page.getByRole('dialog').waitFor({ state: 'hidden' })
    console.log('PASS', label, title, 'vertical', range + 'px', 'overflow', overflow + 'px')
  }
  assert.deepEqual(errors, [])
  console.log('PASS 375×812 ·', panels.length, 'dialogs · no browser errors')
} finally {
  try {
    await browser?.close()
  } finally {
    await host.close()
  }
}
