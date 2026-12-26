import { preview } from 'vite'
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { fresh } from '../src/engine/gameLoop.ts'
import { levels } from '../src/data/index.ts'
import { encode, SAVE_KEY } from '../src/engine/save.ts'

const host = process.env.TEST_URL ? null : await preview({preview:{port:4173,host:'127.0.0.1',strictPort:true}})
const url = process.env.TEST_URL || 'http://127.0.0.1:4173/'
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
const errors = []
mkdirSync('test-results', { recursive: true })
try {
  const p = await browser.newPage({ viewport: { width: 900, height: 620 } })
  p.on('pageerror', (e) => errors.push(String(e)))
  p.on('console', (m) => {
    if (m.type() === 'error' || /invalid_operation|shader error/i.test(m.text()))
      errors.push(m.text().slice(0, 1600))
  })
  const cases = [
    [1, 0, 0],
    [1, 0, 4],
    [1, 0, 5],
    [2, 0, 0],
    [3, 0, 2],
    [4, 0, 0],
    [5, 0, 0],
    [6, 0, 2],
    [7, 0, 0],
    [8, 0, 0],
    [7, 4, 0],
    [6, 3, 0],
    [5, 1, 0],
  ]
  const saves = cases.map(([epoch, stage, index], i) => {
    const s = fresh(0, Date.now())
    s.level = levels.findIndex((l) => l.epoch === epoch && l.r === index)
    s.path = epoch >= 4 ? 2 : -1
    s.quality = i % 3
    s.dao = 1200
    s.stone = 8000
    if (stage === 1) {
      s.story = 145
      s.choices = Array(s.story).fill(1)
    }
    if (stage === 3) {
      s.laws = Array.from({ length: 120 }, (_, i) => i)
      s.fused = [0, 1, 3]
    }
    if (stage === 4) s.worlds = Array.from({ length: 7 }, (_, k) => ({ type: k % 4, age: k * 30, bank: k }))
    return encode(s)
  })
  await p.addInitScript(
    ([saves, key]) => {
      if (location.protocol.startsWith('http'))
        localStorage.setItem(key, saves[+new URLSearchParams(location.search).get('case')])
    },
    [saves, SAVE_KEY],
  )
  for (const [i, [ep, stage, r]] of cases.entries()) {
    await p.goto(url + '?case=' + i)
    await p.locator('main[data-epoch="' + ep + '"] .universe canvas').waitFor()
    if (stage) await p.locator('nav button').nth(stage).click()
    await p.waitForTimeout(1400)
    const info = await p
      .locator('.universe canvas')
      .first()
      .evaluate((canvas) => {
        const gl = canvas.getContext('webgl2')
        return { width: canvas.width, height: canvas.height, lost: gl.isContextLost(), err: gl.getError() }
      })
    assert(!info.lost && info.width > 500 && info.height > 300 && !info.err)
    console.log('PASS epoch', ep, 'stage', stage, 'realm', r, 'quality', i % 3)
    await p.screenshot({ path: 'test-results/epoch-' + ep + '-' + stage + '-' + r + '.png', timeout: 60000 })
  }
} finally {
  await browser.close()
  await host?.close()
  if (errors.length) console.log(errors.slice(0, 4))
}
assert.equal(errors.length, 0)
