import assert from 'node:assert/strict'
import { fresh, maxLevel, play, settle, worldTypes } from '../../src/engine/gameLoop'
import { decode, encode } from '../../src/engine/save'

const start = 1700000000000
const base = fresh(0, start, 0xffffffff)
const code = encode(base)
assert.deepEqual(decode(code.padEnd(500000)), base)
assert.throws(() => decode(code.padEnd(500001)), /存档过大/)
for (const raw of ['', '！', btoa('{'), btoa('null'), code.slice(0, -8)]) {
  assert.throws(() => decode(raw))
}
const corrupt = Buffer.from(code, 'base64')
const at = corrupt.indexOf(base.logs[0])
assert(at >= 0)
corrupt[at] = 0xff
assert.throws(() => decode(corrupt.toString('base64')), '日志中的非法 UTF-8 必须拒绝')

let s = { ...base, level: maxLevel, unlocked: true, dao: 1000, stone: 12000 }
for (let i = 0; i < 12; i++) s = play(s, { type: 'world', id: i % worldTypes.length }, start).state
for (let i = 0; i < 125; i++) s = play(s, { type: 'chest' }, start).state
for (const id of [1, 2, 250]) s = play(s, { type: 'wear', id }, start).state
s = settle(s, start + 23125, true)
assert.equal(s.items.length, 250)
assert.equal(s.equip.length, 3)
assert.equal(s.worlds.length, 12)
assert(s.worlds.every((w) => w.age > 0 && w.bank > 1 && !Number.isInteger(w.bank)))
assert.match(s.xp, /e\d{5}$/)
assert.equal(s.logs.length, 60)
s.logs[0] = '鸿蒙𠮷🌕'.repeat(100)
s.logs[1] = '道'.repeat(600)
const loaded = decode(' \n' + encode(s) + '\r\n')
assert.deepEqual(loaded, s)
const next = play(loaded, { type: 'fish' }, loaded.last).state
assert.deepEqual(next, play(s, { type: 'fish' }, s.last).state)
assert.equal(next.items.length, 250)
assert(!next.items.some((item) => item.uid === 3))
assert.deepEqual(decode(encode(next)), next)
const harvested = play(loaded, { type: 'harvest', id: 0 }, loaded.last).state
assert.equal(harvested.source, Math.floor(s.worlds[0].bank))
assert.deepEqual(decode(encode(harvested)), harvested)

const item = { id: 0, uid: 1, roll: 15, seal: 49, affix: 5 }
const invalid = [
  { v: 2 },
  { level: maxLevel + 1 },
  { seed: 2 ** 32 },
  { stone: -1 },
  { speed: 3 },
  { npc: [] },
  { laws: [1, 1] },
  { story: 1 },
  { skill: 0 },
  { logs: [s.logs[1] + '字'] },
  { logs: [...s.logs, '超出'] },
  { worlds: [...s.worlds, s.worlds[0]] },
  { worlds: [{ ...s.worlds[0], bank: -1 }] },
  { worlds: [{ ...s.worlds[0], type: worldTypes.length }] },
  { items: [item] },
  { items: [item, item], nextId: 2 },
  { equip: [1] },
  { items: [item], nextId: 2, equip: [1, 1] },
  { items: [{ ...item, seal: 50 }], nextId: 2 },
  { items: [...s.items, { ...item, uid: 251 }], nextId: 252 },
  ...[0, 'NaN', 'Infinity', '-1', '00', '1.0', '1e1000000'].map((xp) => ({ xp })),
]
for (const patch of invalid) {
  const raw = Buffer.from(JSON.stringify({ ...base, ...patch })).toString('base64')
  assert.throws(() => decode(raw), '应拒绝异常字段 ' + Object.keys(patch).join(','))
}
console.log('存档通过：UTF-8、长度边界、12 界、250 件法宝、高阶修为及', invalid.length, '组异常字段')
