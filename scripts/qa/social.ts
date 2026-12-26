import assert from 'node:assert/strict'
import { levels, npcs } from '../../src/data'
import { caves, disciples, places, sects } from '../../src/data/world'
import { fresh, play, stats } from '../../src/engine/gameLoop'
import type { Command, Game } from '../../src/types'

// 固定时钟，避免将挂机收益误算作动作奖励。失败时只允许增加提示日志。
const start = fresh(0, 0, 1)
const act = (s: Game, type: Command, id = 0) => play(s, { type, id }, s.last).state
function blocked(s: Game, type: Command, id = 0) {
  assert.deepEqual({ ...act(s, type, id), logs: s.logs }, s, `${type} ${id} 应被拒绝`)
}
const near = (v: number, want: number) => assert(Math.abs(v - want) < 1e-10, `${v} ≠ ${want}`)
const rateRatio = (s: Game, base: Game) => Number(stats(s).rate.div(stats(base).rate).toString())

assert(npcs.length >= 49)
assert.deepEqual(start.npc, Array(npcs.length).fill(0))
blocked({ ...start, stone: 29 }, 'gift')
blocked({ ...start, stone: 19 }, 'study')
for (const type of ['study', 'gift', 'master', 'ally', 'duel', 'revenge'] as const) {
  for (const id of [-1, npcs.length]) blocked(start, type, id)
}
for (const [id, [name, , , , gift]] of npcs.entries()) {
  const a = act(start, 'gift', id)
  assert(a.logs[0].includes(name) && a.logs[0].includes(gift), name)
  assert.deepEqual(
    a.npc,
    start.npc.map((_, i) => (i === id ? 15 : 0)),
    name,
  )
  const b = act(a, 'study', id)
  assert.deepEqual([b.stone, b.dao, b.xp, b.npc[id]], [70, 16, '24', 18], name)
  const c = act(act(a, 'gift', id), 'ally', id)
  assert.deepEqual([c.npc[id], c.ally, stats(c).strength], [30, id, 1.25], name)
  const d = act(act(c, 'gift', id), 'master', id)
  assert.deepEqual([d.npc[id], d.master, d.stone], [45, id, 30], name)
  near(rateRatio(d, start), 1.2)
  const war = act(d, 'revenge', id)
  assert.deepEqual([war.master, war.ally, war.npc[id], war.duels], [-1, -1, 5, 1], name)
  assert.deepEqual(stats(war), stats(start))
}
const friends = { ...start, npc: start.npc.map((_, i) => [45, 45, 29, 44][i] ?? 0), master: 0, ally: 0 }
blocked(friends, 'ally', 2)
blocked(friends, 'master', 3)
const switched = act(act(friends, 'master', 1), 'revenge', 0)
assert.deepEqual([switched.master, switched.ally], [1, -1])
let grudge = start
for (let i = 0; i < 4; i++) grudge = act(grudge, 'revenge')
assert.equal(grudge.npc[0], -100)
for (const type of ['duel', 'revenge'] as const)
  for (const won of [false, true]) {
    const { state: s, battle } = play({ ...start, body: won ? 500 : 0 }, { type, id: 48 }, 0)
    assert.equal(battle?.name, npcs[48][0])
    assert.equal(battle?.won, won)
    assert.deepEqual([s.duels, s.boss, s.npc[48]], [1, 0, type === 'revenge' ? -40 : won ? 6 : 2])
    assert.deepEqual([s.stone, s.merit, s.dao, s.items.length], won ? [155, 10, 14, 1] : [120, 0, 10, 0])
    if (won && type === 'revenge') assert(s.items[0].seal >= 25)
  }

for (const origin of [0, 1]) {
  const base = fresh(origin, 0, 1)
  let s = { ...base, stone: 10000 }
  for (let i = 1; i < caves.length; i++) {
    blocked({ ...s, stone: i * 100 - 1 }, 'cave')
    s = act(s, 'cave')
    assert.deepEqual([s.cave, s.stone], [i, 10000 - 50 * i * (i + 1)])
    near(stats(s).stoneRate / stats(base).stoneRate, 1 + 0.15 * i)
    near(rateRatio(s, base), (1 + 0.22 * i) * (origin === 1 ? (1.4 + 0.04 * i) / 1.4 : 1))
  }
  blocked(s, 'cave')
}
const saint = { ...start, level: levels.findIndex((l) => l.epoch === 4), merit: 200, dao: 15, stone: 2000 }
blocked({ ...saint, level: saint.level - 1 }, 'sect')
blocked({ ...saint, merit: 99 }, 'sect')
blocked(saint, 'sect', sects.length)
blocked(saint, 'disciple')
for (const id of sects.keys()) {
  const s = act(saint, 'sect', id)
  assert.deepEqual([s.sect, s.luck, s.merit], [id, 10, 100])
  blocked(s, 'sect', (id + 1) % sects.length)
  blocked(s, 'preach')
  blocked(s, 'contest')
  blocked({ ...s, stone: 99 }, 'disciple')
}
let school = act(saint, 'sect')
for (let i = 0; i <= disciples.length; i++) {
  school = act(school, 'disciple')
  assert(school.logs[0].includes(disciples[i % disciples.length][0]))
  assert.deepEqual([school.disciples, school.stone], [i + 1, saint.stone - 100 * (i + 1)])
}
const n = school.disciples
near(stats(school).strength, 1 + n * 0.03)
near(stats(school).daoRate / stats(saint).daoRate, 1 + n * 0.02)
const taught = act(school, 'preach')
assert.deepEqual([taught.dao, taught.luck, taught.merit], [0, 10 + n, 100 + 5 * n])
near(rateRatio(taught, saint), 1 + taught.luck * 0.003)
blocked(taught, 'preach')
blocked({ ...school, merit: 19 }, 'contest')
for (const [seed, luck, expected] of [
  [1, 10, 30],
  [1900, 10, 7],
  [1900, 1, 0],
]) {
  const s = act({ ...school, seed, luck }, 'contest')
  assert.deepEqual([s.merit, s.luck], [80, expected])
}

// 同时校验地标与大能，防止数组重排后仍指向有效但错误的 ID。
const hosts =
  '共工 元始天尊 通天教主 太上老君 帝俊 接引 冥河老祖 镇元子 云霄 鸿钧 罗睺 扬眉大仙 鲲鹏 女娲 东皇太一 羲和 准提 后土 红云 孙悟空'.split(
    ' ',
  )
blocked({ ...start, stone: 14 }, 'seek')
for (const id of [-1, places.length]) blocked(start, 'seek', id)
assert.equal(places.length, hosts.length)
let trip = { ...start, stone: 1000 }
for (const [id, [name, , , , , host]] of places.entries()) {
  assert.equal(npcs[host]?.[0], hosts[id], name)
  for (const merit of [20, 2]) {
    // 种子 1 对人族固定触发道韵机缘，便于单独核对每次探访的功德。
    const s = act({ ...trip, seed: 1 }, 'seek', id)
    assert.deepEqual(
      [s.stone - trip.stone, s.dao - trip.dao, s.merit - trip.merit, s.herb - trip.herb, s.ore - trip.ore],
      [-15, 30, merit, 2, 1],
      name,
    )
    assert.deepEqual(
      s.visited,
      Array.from({ length: id + 1 }, (_, i) => i),
      name,
    )
    trip = s
  }
}
assert.equal(act({ ...start, seed: 3 }, 'seek').merit, 140)
assert.equal(act({ ...start, seed: 6 }, 'seek').xp, '60')
assert.equal(act({ ...start, seed: 8 }, 'seek').stone, 265)
const treasure = act(fresh(1, 0, 1), 'seek')
assert.equal(treasure.body, 1)
assert(treasure.items[0].seal >= 25)
console.log(
  `仙缘、洞府、宗门与探访通过 · ${npcs.length} 位大能 · ${caves.length} 座洞府 · ${sects.length} 个宗门 · ${disciples.length} 名弟子 · ${places.length} 处地标`,
)
