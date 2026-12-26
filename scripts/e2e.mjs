import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { fresh, play, settle, realm, maxLevel } from '../src/engine/gameLoop.ts'
import { encode, decode, SAVE_KEY } from '../src/engine/save.ts'
import { levels } from '../src/data/index.ts'

mkdirSync('test-results', { recursive: true })
const host = process.env.TEST_URL
  ? null
  : await preview({ preview: { port: 4218, host: '127.0.0.1', strictPort: true } })
const target = process.env.TEST_URL || 'http://127.0.0.1:4218/'
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage'] })
const page = await browser.newPage({ viewport: { width: 1366, height: 820 } })
page.setDefaultTimeout(30000)
const errors = [],
  report = []
page.on('console', (m) => {
  if (m.type() === 'error' || /shader error|INVALID_OPERATION|WebGL context lost/i.test(m.text()))
    errors.push(m.text().slice(0, 800))
})
page.on('pageerror', (e) => errors.push(String(e)))
page.on('response', (r) => {
  if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
})
const pass = (name) => {
  console.log('PASS', name)
  report.push(name)
}
const click = async (name) => page.getByRole('button', { name, exact: true }).first().click()
const via = async (selector) => page.locator(selector).first().click()
const close = async () => page.keyboard.press('Escape')
const shot = async (name) => page.screenshot({ path: 'test-results/' + name + '.png', timeout: 60000 })

async function scene(n, label) {
  await page.locator('main[data-stage="' + n + '"] canvas').waitFor()
  await page.waitForTimeout(950)
  const result = await page
    .locator('.universe canvas')
    .first()
    .evaluate(async (canvas) => {
      const gl = canvas.getContext('webgl2')
      if (!gl || gl.isContextLost()) return false
      const a = new Uint8Array(4)
      let lit = 0
      for (let frame = 0; frame < 6 && !lit; frame++) {
        await new Promise((r) => requestAnimationFrame(r))
        for (let j = 2; j < 9; j++) {
          gl.readPixels(
            Math.floor(canvas.width * 0.5),
            Math.floor((canvas.height * j) / 10),
            1,
            1,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            a,
          )
          if (a[3] > 10) lit++
        }
      }
      return { width: canvas.width, height: canvas.height, error: gl.getError(), lit }
    })
  assert(result && result.width > 250 && result.height > 250 && !result.error, JSON.stringify(result))
  await shot(label)
  pass(label + ' · ' + result.width + '×' + result.height + ' WebGL2')
}
async function seed(game) {
  game.last = Date.now()
  await page.evaluate((code) => sessionStorage.setItem('qa-seed', code), encode(game))
  await page.reload()
  await page.locator('.profile').waitFor()
}
const read = async () => decode(await page.evaluate((k) => localStorage.getItem(k), SAVE_KEY))

try {
  await page.addInitScript((key) => {
    if (location.protocol.startsWith('http') && sessionStorage.getItem('qa-seed')) {
      localStorage.setItem(key, sessionStorage.getItem('qa-seed'))
      sessionStorage.removeItem('qa-seed')
    }
  }, SAVE_KEY)
  await page.goto(target, { waitUntil: 'networkidle' })
  await scene(0, '01-temple')
  await via('[title="开启声音"]')
  await via('[title="静音"]')
  await via('[title="隐藏界面"]')
  await via('[title="显示界面"]')
  await click('5×')
  await via('.breath')
  await via('.wing')
  await page.waitForSelector('.wing.ready')
  await via('.rise')
  assert.equal((await read()).level, 1)
  for (let i = 0; i < 4; i++) await via('.rise.ready')
  assert.equal((await read()).level, 5)
  await shot('01-tribulation')
  await page.waitForTimeout(1500)
  pass('idle, breath, speed, retreat, breakthrough, sound, HUD')
  await click('法宝')
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /混沌垂钓/ })
    .click()
  await click('一键穿戴最强')
  assert.equal((await read()).equip.length, 1)
  await close()
  await click('量劫')
  await via('.dialog-body button.card')
  assert.equal((await read()).story, 1)
  await close()
  pass('treasure roll, auto build, kalpa choice')
  await click('洪荒九州')
  await scene(1, '02-atlas')
  await click('探访秘境')
  await page.locator('[role=dialog]').waitFor()
  await close()
  await click('虚空斗法')
  await scene(2, '03-arena')
  await click('开始斗法')
  await page.locator('.hp').waitFor()
  await page.waitForTimeout(1300)
  await shot('03-fight')
  await click('战报')
  await page.locator('.roundlog p').first().waitFor()
  pass('combat replay')
  await click('大道星河')
  await scene(3, '04-laws')
  await click('点亮 · 10 道韵')
  assert.equal((await read()).laws.length, 1)
  await click('掌中创世')
  await page.getByText('第七纪 · 鸿蒙纪元开启').waitFor()
  await click('返回修炼')
  pass('star unlock and genesis gate')

  await page.setViewportSize({ width: 375, height: 812 })
  await scene(0, 'mobile-375')
  for (const selector of ['header', '.realm', '.quick', '.advice', 'nav', '.compact']) {
    const box = await page.locator(selector).boundingBox()
    assert(
      box && box.x >= 0 && box.x + box.width <= 376 && box.y >= 0 && box.y + box.height <= 813,
      selector + JSON.stringify(box),
    )
  }
  const overlaps = await page.evaluate(() => {
    const elements = ['header', '.realm', '.quick', '.advice', 'nav', '.compact'].map((q) =>
      document.querySelector(q).getBoundingClientRect(),
    )
    return elements.some((a, i) =>
      elements
        .slice(i + 1)
        .some(
          (b) =>
            Math.min(a.right, b.right) > Math.max(a.left, b.left) + 1 &&
            Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top) + 1,
        ),
    )
  })
  assert(!overlaps, 'mobile controls overlap')
  await via('.compact')
  await click('法宝')
  await shot('mobile-bag')
  await close()
  await page.setViewportSize({ width: 1366, height: 820 })
  pass('mobile 375×812 layout and menu')

  for (let i = 0; i < 5; i++) {
    if (i === 4) {
      const unlocked = fresh(0)
      unlocked.level = 90
      unlocked.unlocked = true
      await seed(unlocked)
    }
    await via('.profile')
    const card = page.locator('.dialog-body .grid2 button').nth(i)
    await card.click()
    if (i === 4) await page.getByRole('button', { name: /^时间 ·/ }).click()
    await click('确认重开')
    const d = await read()
    assert.equal(d.origin, i)
    assert.equal(d.level, 0)
    if (i === 4) assert(d.laws.includes(0))
  }
  pass('five origins including unlock and fragment')
  const g = fresh(2)
  g.level = levels.findIndex((l) => l.epoch === 7)
  g.path = 1
  g.unlocked = true
  g.dao = 500
  g.stone = 4500
  await seed(g)
  await click('掌中创世')
  await scene(4, '05-creation')
  await via('.main-action')

  await page
    .getByRole('button', { name: /开辟.*50 道韵/ })
    .first()
    .click()
  await close()
  assert.equal((await read()).worlds.length, 1)
  await shot('05-world')
  pass('world creation')

  await close()
  await via('[title="画质与存档"]')
  for (const quality of ['极速', '史诗辉光', '均衡']) {
    await click(quality)
    await page.waitForTimeout(660)
    assert.equal((await read()).quality, ['极速', '均衡', '史诗辉光'].indexOf(quality))
  }
  await click('导出并复制')
  const code = await page.locator('textarea').inputValue()
  assert.equal(decode(code).worlds.length, 1)
  await page.locator('textarea').fill('!!bad-base64!!')
  await click('校验并导入')
  assert.equal(await page.getByText('确认导入').count(), 0)
  await page.locator('textarea').fill(code)
  await click('校验并导入')
  await click('确认导入')
  assert.equal((await read()).worlds.length, 1)
  pass('quality switching, save export, malformed import rejection and restore')
  await page.waitForFunction(() => navigator.serviceWorker?.controller != null, undefined, { timeout: 35000 })
  await page.context().setOffline(true)
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.locator('main .profile').waitFor()
  await page.waitForTimeout(1500)
  await page.locator('.universe canvas').waitFor()
  await page.context().setOffline(false)
  pass('PWA offline refresh')
  assert.deepEqual(errors, [])
} catch (e) {
  console.error(errors.slice(0, 6))
  await shot('failure').catch(() => {})
  throw e
} finally {
  writeFileSync('test-results/e2e.json', JSON.stringify({ target, report, errors }, null, 2))
  await browser.close()
  await host?.httpServer.close()
}
