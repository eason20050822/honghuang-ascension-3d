import assert from 'node:assert/strict'
import { origins } from '../../src/data'
import { fresh, play, settle } from '../../src/engine/gameLoop'

const start = 1_800_000_000_000
function close(actual: number, expected: number, label: string) {
  assert(Math.abs(actual - expected) <= 1e-8, `${label}: ${actual} ≠ ${expected}`)
}

// Keep XP below the cap so a missing or overextended retreat bonus is observable.
for (const [origin, info] of origins.entries()) {
  const talent = info.talents.findIndex((t) => t[2] === 5)
  assert(talent >= 0)
  for (const speed of [1, 2, 5] as const)
    for (const offline of [false, true])
      for (const learned of [false, true]) {
        const initial = fresh(origin, start, 42)
        initial.speed = speed
        initial.retreat = 0.75
        if (learned) initial.talents = [talent]
        const label = `${info.name} ×${speed} offline=${offline} talent=${learned}`
        const bonus = (origin === 1 ? 0.5 : 0) + (learned ? 0.3 : 0)
        const seconds = 1.273 * speed * (offline ? 1 + bonus : 1)
        const rate = 2.4 * [1, 1.4, 1, 1, 1.125][origin]
        const once = settle(initial, start + 1273, offline)
        const split = [17, 61, 301, 749, 908, 1273].reduce((s, ms) => settle(s, start + ms, offline), initial)
        for (const s of [once, split]) {
          close(s.gamesec, seconds, label + ' 游戏时间')
          close(Number(s.xp), rate * (seconds + 3 * 0.75), label + ' 修为')
          close(s.stone, initial.stone + 1.2 * seconds, label + ' 灵石')
          close(s.dao, initial.dao + 0.16 * seconds, label + ' 道韵')
          assert.equal(s.retreat, 0, label)
          assert.equal(s.last, start + 1273)
        }
      }
}

const base = fresh(0, start, 42)
const fast = play(base, { type: 'speed', id: 5 }, start + 2000).state
assert.equal(fast.gamesec, 2)
assert.equal(settle(fast, start + 3000).gamesec, 7)
const beforeRollback = structuredClone(fast)
assert.deepEqual(settle(fast, start - 1000, true), beforeRollback)
assert.deepEqual(settle(fast, fast.last, true), beforeRollback)
assert.deepEqual(settle(base, start + 5000, true).logs, base.logs)
const day = settle(fast, fast.last + 86_400_000, true)
assert.match(day.logs[0], /离线 86400 秒/)
assert.equal(day.gamesec, 432002)
assert.equal(day.xp, '120')
assert.equal(day.herb, base.herb + 14400)
assert.equal(day.ore, base.ore + Math.floor(day.gamesec / 55))

// Repeated fractional ticks must still release materials and end retreat on time.
const retreat = play(base, { type: 'retreat' }, start).state
assert.equal(retreat.stone, base.stone - 50)
assert.equal(retreat.retreat, 90)
retreat.worlds = [0, 3].map((type) => ({ type, age: 0, bank: 0 }))
for (const step of [50, 200]) {
  let s = retreat
  for (let ms = step; ms <= 90000; ms += step) {
    s = settle(s, start + ms)
    assert.equal(s.herb, base.herb + Math.floor(ms / 30000), `灵草 ${step}ms × ${ms / step}`)
    assert.equal(s.ore, base.ore + Math.floor(ms / 55000), `星砂 ${step}ms × ${ms / step}`)
    if (ms === 15000) assert.equal(play(s, { type: 'harvest' }, s.last).state.source, 1)
  }
  assert.equal(s.worlds[1].age, 180)
  close(s.worlds[1].bank, 9.6, '世界本源')
  assert.equal(s.retreat, 0)
  assert.equal(play(s, { type: 'retreat' }, s.last).state.retreat, 90)
}
console.log(
  'Idle: 60 origin/speed/offline/talent combinations, clock rollback, 24h offline and tick boundaries passed',
)
