import assert from 'node:assert/strict'
import { fusions, laws, levels } from '../../src/data'
import { fresh, links, play, stats } from '../../src/engine/gameLoop'
import type { Game } from '../../src/types'

const start = fresh(0, 0, 1)
const act = (s: Game, type: 'law' | 'fuse', id: number) => play(s, { type, id }, s.last).state
const holdings = (s: Game) => [s.dao, s.laws, s.fused]
function rejected(s: Game, type: 'law' | 'fuse', id: number) {
  const before = structuredClone(holdings(s))
  assert.deepEqual(holdings(act(s, type, id)), before, `${type} ${id} should have no cost or unlock`)
}

// Compare additive percentage points against an unmodified character at the same level.
function bonuses(s: Game) {
  const base = stats({ ...start, level: s.level }),
    current = stats(s)
  return [
    Number(current.rate.div(base.rate).toString()),
    current.strength / base.strength,
    current.stoneRate / base.stoneRate,
    current.daoRate / base.daoRate,
  ].map((x) => Math.round(x * 1e8) / 1e6 - 100)
}

assert.equal(laws.length, 120)
const effects = [4, 6, 10, 6]
for (const [id, [name, , , kind]] of laws.entries()) {
  assert.ok(effects[kind], name)
  rejected({ ...start, dao: 9.99 }, 'law', id)
  const lit = act({ ...start, dao: 10 }, 'law', id)
  assert.deepEqual(holdings(lit), [0, [id], []], name)
  rejected({ ...lit, dao: 10 }, 'law', id)
  assert.deepEqual(
    bonuses(lit),
    effects.map((n, i) => (i === kind ? n : 0)),
    name,
  )
}

// Each of the twelve tracks has nine edges. Insertion order cannot affect adjacency.
for (let first = 0; first < 120; first += 10) {
  const state = { ...start, laws: [first + 2, first] }
  assert.equal(links(state), 0)
  assert.equal(links(act(state, 'law', first + 1)), 2)
  if (first) assert.equal(links({ ...start, laws: [first - 1, first] }), 0)
}

// Check the actual named ingredients so reordering a data file cannot silently rewire recipes.
const expected = [
  '万古同游 时间 空间',
  '开天辟界 力 维度',
  '万壑生春 壬水归川 甲木擎天',
  '熔山铸甲 丙火流金 戊土镇岳',
  '枯荣大道 生机 死寂',
  '轮回大道 宿命 忘川',
  '一线开天 藏锋 寻隙',
  '月下鸣镝 满弦 追声',
  '万壑雷鸣 松风 惊雷',
  '雾海金轮 冻雾 晨曦',
  '日月合璧 金乌浴日 太阴盈缺',
  '南北斗枢 北斗移宫 南斗延年',
  '因果回环 追因 还果',
  '逆天改命 定数 变数',
  '山河共鸣 听山 叠响',
  '梦影还真 借梦 描影',
  '万木同春 回芽 连根',
  '寻脉开山 蜂引 穿岩',
  '魂游太虚 离魂 归梦',
  '心剑无形 闻念 断念',
  '山河活阵 牵脉 移门',
  '百草分焰 辨草 候火',
  '一炁开天 鸿蒙初息 混沌道胎',
  '万象铸真 太初元光 太始定形',
]
assert.deepEqual(
  fusions.map(({ name, a, b }) => [name, laws[a][0], laws[b][0]].join(' ')),
  expected,
)
const level = levels.findIndex((l) => l.epoch === 6)
assert.equal(levels[level - 1].epoch, 5)
for (const [id, { name, a, b }] of fusions.entries()) {
  const ready = { ...start, level, laws: [b, a], dao: 30 }
  rejected({ ...ready, level: level - 1 }, 'fuse', id)
  rejected({ ...ready, dao: 29.99 }, 'fuse', id)
  for (const missing of [a, b]) {
    rejected({ ...ready, laws: [...laws.keys()].filter((i) => i !== missing) }, 'fuse', id)
  }
  const fused = act(ready, 'fuse', id)
  assert.deepEqual(holdings(fused), [0, [b, a], [id]], name)
  rejected({ ...fused, dao: 30 }, 'fuse', id)
  const before = bonuses(ready)
  assert.deepEqual(
    bonuses(fused).map((v, i) => v - before[i]),
    [14, 17, 0, 0],
    name,
  )
}

let full = { ...start, level, dao: 120 * 10 + 24 * 30 }
for (const id of laws.keys()) full = act(full, 'law', id)
assert.equal(links(full), 108)
const total = effects.map((n, kind) => n * laws.filter((l) => l[3] === kind).length)
total[0] += 108
assert.deepEqual(bonuses(full), total)
for (const id of fusions.keys()) full = act(full, 'fuse', id)
assert.deepEqual(holdings(full), [0, [...laws.keys()], [...fusions.keys()]])
total[0] += 24 * 14
total[1] += 24 * 17
assert.deepEqual(bonuses(full), total)
console.log('Laws OK · 120 effects, 108 links, 24 fusion recipes, gates and duplicate costs')
