import assert from 'node:assert/strict'
import { levels } from '../../src/data'
import { earning, fresh, percent, play, settle, worldTypes } from '../../src/engine/gameLoop'
import type { Action, Game } from '../../src/types'

const seventh = levels.findIndex((l) => l.epoch === 7)
const eighth = levels.findIndex((l) => l.epoch === 8)
const start = { ...fresh(0, 0, 42), level: seventh, dao: 50 }
function blocked(s: Game, action: Action) {
  const result = play(s, action, s.last)
  assert.equal(result.battle, undefined)
  assert.deepEqual({ ...result.state, logs: s.logs }, s, JSON.stringify(action))
}

blocked({ ...start, level: seventh - 1 }, { type: 'world' })
blocked({ ...start, dao: 49 }, { type: 'world' })
blocked(start, { type: 'world', id: 4 })
blocked(start, { type: 'change', id: 2, second: 6 })
assert.equal(worldTypes.length, 4)
const first = play(start, { type: 'world' }, 0).state
assert.equal(first.dao, 0)
assert.deepEqual(first.worlds, [{ type: 0, age: 0, bank: 0 }])
let s = { ...start, dao: 650 }
for (let i = 0; i < 12; i++) s = play(s, { type: 'world', id: i % 4 }, 0).state
assert.equal(s.worlds.length, 12)
assert.equal(s.dao, 50)
blocked(s, { type: 'world' })
blocked(s, { type: 'harvest', id: 0 })

s = settle(s, 50_000)
for (const id of [1, 2, 3, 0]) {
  const expected = structuredClone(s)
  expected.worlds[4].type = id
  s = play(s, { type: 'change', id, second: 4 }, s.last).state
  assert.deepEqual({ ...s, logs: expected.logs }, expected)
}

// 50 秒后四界可收 3、4、4、5 本源。末界跨过两道紫气门槛。
const { dao } = s
const xp = percent(s)
for (const [id, bank] of [10 / 3, 4, 14 / 3, 16 / 3].entries()) {
  assert.equal(s.worlds[id].age, id === 3 ? 100 : 50)
  s = play(s, { type: 'harvest', id }, s.last).state
  assert.ok(Math.abs(s.worlds[id].bank - (bank % 1)) < 1e-10)
  assert.deepEqual(
    [s.source, s.qi],
    [
      [3, 1],
      [7, 2],
      [11, 3],
      [16, 5],
    ][id],
  )
  assert.ok(Math.abs(percent(s) - xp - 5 * s.source) < 1e-8)
  blocked(s, { type: 'harvest', id })
}
assert.deepEqual([s.body, s.merit, s.dao], [1, 32, dao + 16])
assert.equal(percent(play(s, { type: 'harvest', id: 4 }, s.last).state), 100)

blocked({ ...start, level: eighth - 1 }, { type: 'tower' })
let tower = { ...start, level: eighth }
const loss = play(tower, { type: 'tower' }, 0)
assert.equal(loss.battle?.won, false)
assert.deepEqual([loss.state.tower, loss.state.fruits, loss.state.items.length], [0, 0, 0])
const base = earning(tower)
tower.body = 1000
for (let floor = 1; floor <= 3; floor++) {
  const { state, battle } = play(tower, { type: 'tower' }, 0)
  assert.equal(battle?.won, true)
  assert.equal(battle.enemy, floor - 1)
  assert.deepEqual([state.tower, state.fruits, state.items.length, state.boss], [floor, floor, floor, 0])
  assert.equal(earning(state), base + Math.floor(floor / 3))
  tower = state
}
console.log('Worlds and tower OK')
