import assert from 'node:assert/strict'
import { styles, techniques, treasures } from '../../src/data'
import { affixes, fresh, play, stats, worn } from '../../src/engine/gameLoop'
import type { Command, Game } from '../../src/types'

const base = fresh(0, 0, 123)
const act = (s: Game, type: Command, id = 0) => play(s, { type, id }, s.last).state
function unchanged(s: Game, type: Command, id = 0) {
  const after = act(s, type, id)
  assert.deepEqual({ ...after, logs: s.logs }, s, type)
}

for (const [type, stone, ore, count] of [
  ['fish', 20, 0, 1],
  ['chest', 80, 0, 2],
  ['forge', 40, 3, 1],
] as const) {
  unchanged({ ...base, stone: stone - 1 }, type)
  const s = act({ ...base, stone }, type)
  assert.deepEqual([s.stone, s.ore, s.items.length, s.nextId], [0, base.ore - ore, count, count + 1])
  if (type !== 'fish') assert(s.items[0].seal >= 25)
  for (const item of s.items) {
    assert(treasures[item.id] && affixes[item.affix])
    assert(item.seal >= 1 && item.seal <= 49 && item.roll >= 1 && item.roll <= 15)
  }
}
unchanged({ ...base, ore: 2 }, 'forge')

// A two-item chest in a full bag must recycle the oldest unequipped items.
let full = { ...base, stone: 126 * 80 }
for (let i = 0; i < 125; i++) full = act(full, 'chest')
assert.equal(full.items.length, 250)
assert.equal(full.ore, base.ore)
const saved = act(act(full, 'wear', 1), 'wear', 3)
const overflow = act(saved, 'chest')
assert.deepEqual(worn(overflow), worn(saved))
assert.deepEqual(
  overflow.items.map((i) => i.uid),
  [1, 3, ...Array.from({ length: 248 }, (_, i) => i + 5)],
)
assert.equal(overflow.ore, base.ore + 4)

// Same relic, four distinct instances. The last one's 镇岳 bonus beats the third.
const items = [40, 39, 38, 37].map((seal, i) => ({ uid: i + 1, id: 0, roll: 1, seal, affix: i === 3 ? 4 : 0 }))
const bag = { ...base, items, nextId: 5 }
const style = treasures[0][4]
const other = (style + 1) % styles.length
const switched = act(bag, 'style', other)
assert.equal(switched.style, other)
unchanged(switched, 'style', styles.length)
const locked = act(switched, 'equip', 1)
assert.equal(locked.style, other)
const best = act(switched, 'equip')
assert.equal(best.style, style)
assert.equal(stats(best).harmony, 3)
assert(stats(best).strength > stats(locked).strength)
for (const s of [locked, best]) assert.deepEqual([...s.equip].sort(), [1, 2, 4])

let manual = bag
for (const uid of [1, 2, 3, 4]) manual = act(manual, 'wear', uid)
assert.deepEqual(manual.equip, [4, 3, 2])
assert.deepEqual(act(manual, 'wear', 3).equip, [4, 2])
unchanged({ ...manual, stone: 24 }, 'refine', 4)
let refined = manual
for (const seal of [40, 43, 46, 49]) {
  const next = act(refined, 'refine', 4)
  assert.equal(worn(next)[0].seal, seal)
  assert.equal(next.stone, refined.stone - 25)
  refined = next
}
unchanged({ ...refined, stone: 25 }, 'refine', 4)
for (const origin of [0, 3]) {
  const s = act({ ...refined, origin }, 'consume', 4)
  assert.deepEqual(s.equip, [3, 2])
  assert.deepEqual(s.items, items.slice(0, 3))
  assert.deepEqual([s.stone - refined.stone, s.ore - refined.ore, s.body], origin === 3 ? [0, 0, 5] : [10, 3, 0])
  unchanged(s, 'consume', 4)
}

const skill = 10
unchanged({ ...base, dao: 14 }, 'skill', skill)
const learned = act({ ...base, dao: 30 }, 'skill', skill)
assert.deepEqual([learned.dao, learned.skill, learned.skills], [15, skill, [skill]])
unchanged(learned, 'skill', skill)
const school = techniques[skill][4]
const aligned = act(learned, 'style', school)
const offSchool = act(learned, 'style', (school + 1) % styles.length)
assert(Math.abs(stats(aligned).strength - stats(offSchool).strength - 0.18) < 1e-10)
console.log('Loot, bag capacity, equipment, refinement, consumption and skills passed')
