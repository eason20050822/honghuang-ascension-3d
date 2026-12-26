import assert from 'node:assert/strict'
import { npcs, origins } from '../../src/data'
import { chance, cost, fresh, percent, play, settle, stats } from '../../src/engine/gameLoop'
import type { Command, Game } from '../../src/types'

const act = (s: Game, type: Command, id = 0, second = 0) => play(s, { type, id, second }, 0).state
function blocked(s: Game, type: Command, id = 0, second = 0) {
  const next = act(s, type, id, second)
  assert.deepEqual({ ...next, logs: s.logs }, s)
}
const start = fresh(0, 0, 123)
const unlocked = act(start, 'rebirth', 1)
assert.equal(unlocked.unlocked, true)
assert.equal(unlocked.lives, 1)
assert.equal(unlocked.fruits, 0)
blocked(start, 'rebirth', 4)
for (const invalid of [-1, 0.5, 3, 120]) blocked(unlocked, 'rebirth', 4, invalid)
assert.equal(act(unlocked, 'rebirth', 0, 3).fragment, 0)

// Check the other unlock route on either side of the actual breakthrough.
const advance = (s: Game) => act({ ...s, xp: cost(s).toString() }, 'break')
const before = advance({ ...start, level: 88, pills: 1 })
assert.equal(before.level, 89)
blocked(before, 'rebirth', 4)
const after = advance(before)
assert.equal(after.level, 90)
assert.equal(after.unlocked, true)
for (const s of [unlocked, after])
  for (const fragment of [0, 1, 2]) {
    const ghost = act(s, 'rebirth', 4, fragment)
    assert.equal(ghost.origin, 4)
    assert.equal(ghost.fragment, fragment)
    assert.deepEqual(ghost.laws, [fragment])
  }

// Talent types are shared, but their position in each tree varies.
function effects(s: Game) {
  const { rate, stoneRate, strength, daoRate } = stats(s)
  return [Number(rate.toString()), stoneRate, strength, daoRate, chance(s), settle(s, 1000, true).gamesec]
}
assert.equal(origins.length, 5)
for (const [id, origin] of origins.entries()) {
  const base = id === 4 ? act(unlocked, 'rebirth', 4) : fresh(id, 0, 123)
  assert.equal(base.origin, id)
  for (const branch of [0, 1]) {
    let s = { ...base, level: 4, dao: 75 }
    for (const [rank, price] of [10, 25, 40].entries()) {
      const node = branch + 2 * rank
      if (rank < 2) blocked(s, 'talent', node + 2)
      blocked({ ...s, dao: price - 1 }, 'talent', node)
      const next = act(s, 'talent', node)
      assert.equal(next.dao, s.dao - price)
      assert.deepEqual(next.talents, [...s.talents, node])
      blocked(next, 'talent', node)
      const effect = origin.talents[node][2]
      assert(effects(next)[effect] > effects(s)[effect], origin.talents[node][0])
      s = next
    }
  }

  let s = base
  assert.equal(origin.story.length, 12)
  for (const [chapter, [title]] of origin.story.entries()) {
    const level = chapter * 3
    if (chapter) blocked({ ...s, level: level - 1 }, 'tale')
    const result = play({ ...s, level, xp: '0' }, { type: 'tale' }, 0)
    assert(result.message.includes(title))
    s = result.state
    assert.equal(s.tales, chapter + 1)
    if (id === 4) assert.equal(percent(s), 50)
  }
  blocked(s, 'tale')
  if (id === 0) assert.equal(s.merit, 1440)
  if (id === 1) assert(s.items.length === 12 && s.items.every((item) => item.seal >= 25 && item.seal <= 49))
  if (id === 2) {
    assert.equal(s.dao, base.dao + 360)
    for (const name of ['通天教主', '云霄', '碧霄', '琼霄', '赵公明'])
      assert.equal(s.npc[npcs.findIndex((n) => n[0] === name)], 60)
  }
  if (id === 3) assert.deepEqual([s.stone, s.body], [base.stone + 1920, 60])
}

// Two ranks cost three fruits per branch. Rebirth preserves their effects.
let veteran = { ...after, level: 184, fruits: 13, endings: [1, 3], tower: 5, tales: 1, talents: [0], laws: [1] }
for (const id of [0, 1, 2, 3]) veteran = act(act(veteran, 'legacy', id), 'legacy', id)
assert.equal(veteran.fruits, 1)
blocked(veteran, 'legacy', 0)
const reborn = act(veteran, 'rebirth', 0)
assert.deepEqual(reborn.legacy, [2, 2, 2, 2])
assert.deepEqual(reborn.endings, [1, 3])
assert.deepEqual([reborn.lives, reborn.fruits, reborn.level, reborn.tales, reborn.tower], [1, 38, 0, 0, 0])
assert.deepEqual([reborn.talents, reborn.laws], [[], []])
assert.equal(stats(reborn).rate.cmp(stats(start).rate.mul(1.4)), 0)
assert.equal(stats(reborn).strength, 1.3)
assert.equal(stats(reborn).stoneRate, stats(start).stoneRate * 1.5)
assert.equal(chance({ ...reborn, level: 4 }), chance({ ...start, level: 4 }) + 6)
console.log('Origins OK · 5 identities, 30 talents, 60 chapters, hidden unlocks and permanent legacy')
