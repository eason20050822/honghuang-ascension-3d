import assert from 'node:assert/strict'
import {
  eras,
  origins,
  laws,
  fusions,
  treasures,
  kalpas,
  npcs,
  enemies,
  levels,
  techniques,
  styles,
} from '../src/data'
import { places, worldTypes, pills, glossary, caves, sects, materials, disciples } from '../src/data/world'
import { maxLevel, stats, realm, play, settle, fresh, cost, percent, breakthrough } from '../src/engine/gameLoop'
import { encode, decode } from '../src/engine/save'
import { BigNum, fmt } from '../src/engine/bignum'
import type { Command, Game } from '../src/types'
const color = /^#[0-9a-f]{6}$/i
function audit(name: string, n: number, entries: readonly (readonly unknown[])[], unique = true) {
  assert(entries.length >= n, name + ' 数量不足')
  const all = entries.map((a) => a[0])
  const repeated = all.filter((key, i) => i !== all.indexOf(key))
  if (unique) assert.deepEqual(repeated, [], name + ' 重复 ' + repeated.join('、'))
  assert(
    entries.every(
      (row) =>
        row.length > 0 &&
        row.every((v) =>
          typeof v === 'string' ? v.trim().length > 0 : typeof v === 'number' ? Number.isFinite(v) : true,
        ),
    ),
    name + ' 空字段',
  )
  console.log(name, entries.length)
}
assert.equal(eras.length, 8)
audit('realms', 38, eras.flat())
audit(
  'steps',
  180,
  levels.map((l) => [l.realm + l.step]),
)
assert.equal(origins.length, 5)
for (const o of origins) {
  audit(o.name, 10, o.story)
  assert.deepEqual(o.talents.map((x) => x[2]).sort(), [0, 1, 2, 3, 4, 5])
}
audit('laws', 120, laws)
audit(
  'fusions',
  24,
  fusions.map((f) => [f.name, f.a, f.b]),
)
for (const f of fusions) assert(laws[f.a] && laws[f.b] && f.a !== f.b)
for (const l of laws) assert(color.test(l[2]) && l[3] >= 0 && l[3] < 4)
audit('treasures', 150, treasures)
audit('techniques', 100, techniques)
for (const i of [...treasures, ...techniques]) assert(color.test(i[2]) && styles[i[4]], String(i))
audit('events', 200, kalpas)
for (const q of kalpas) assert(q[2] !== q[5] && q[3] !== q[6] && [q[4], q[7]].every((n) => n >= 0 && n <= 5))
audit('NPC', 40, npcs)
audit('BOSS', 150, enemies)
for (const i of enemies) assert(color.test(i[2]) && i[3] >= 0 && i[3] < 5)
audit('places', 18, places)
for (const p of places) assert(npcs[p[5]])
audit('dictionary', 120, glossary)
for (const a of [worldTypes, pills, caves, sects, materials, disciples]) audit(a[0][0], 3, a)

function finite(s: Game) {
  const txt = JSON.stringify(s, (_, v) => {
    if (typeof v === 'number') assert(Number.isFinite(v))
    return v
  })
  assert(!/NaN|Infinity/.test(txt + fmt(stats(s).power)))
  assert(percent(s) >= 0 && percent(s) <= 100)
}
for (const n of [100, 4500, 10000, 12000]) {
  const a = new BigNum('2.125e' + n)
  assert.equal(
    a
      .mul(8)
      .div(17)
      .cmp('1e' + n),
    0,
  )
  assert.equal(new BigNum(10).pow(n).cmp('1e' + n), 0)
  assert.equal(new BigNum(a.toJSON()).cmp(a), 0)
}
assert.equal(fmt(10000), '1万')
console.log('BigNum 10^12000 OK')
export function simulate(style: number, origin: number, seed: number) {
  let now = 1777777000000,
    s = fresh(origin, now, seed)
  let wins = 0,
    losses = 0,
    attempts = 0,
    elapsed = 0
  const advance = (dt: number) => {
    now += dt
    elapsed += dt
    s = settle(s, now)
  }
  function doIt(c: Command, id = 0) {
    const result = play(s, { type: c, id }, now)
    s = result.state
    if (result.battle) {
      assert(result.battle.rounds.length > 0 && result.battle.rounds.length < 150)
      for (const r of result.battle.rounds)
        assert(r.hp >= 0 && r.hp <= 100 && r.foe >= 0 && r.foe <= 100 && Number.isFinite(r.damage))
      if (result.battle.won) wins++
      else losses++
    }
  }
  doIt('speed', 5)
  doIt('style', style)
  while (s.level < maxLevel || s.boss < enemies.length) {
    assert(++attempts < 500, 'progress stalled at ' + s.level + ' ' + s.boss)
    if (s.level < maxLevel) {
      const ep = realm(s).epoch
      advance(12000)
      if (s.cave < 5 && s.stone > 100 * (s.cave + 1) + 60) doIt('cave')
      if (s.items.length < 6 && s.stone >= 20) doIt('fish')
      if (s.tales < 12) doIt('tale')
      if (s.story < kalpas.length) doIt('plot', s.level % 2)
      if (s.dao > 10 && s.laws.length < 120) doIt('law', s.laws.length)
      if (ep >= 6 && s.fused.length < 24) doIt('fuse', s.fused.length)
      if (ep >= 7) {
        if (!s.worlds.length) doIt('world', style % 4)
        else doIt('harvest', 0)
      }

      if (ep === 3 && levels[s.level + 1].epoch === 4) doIt('path', style % 3)
      if (breakthrough(s) && s.pills === 0) doIt('craft', 0)
      if (percent(s) < 100) advance(95000)
      assert.equal(percent(s), 100)
      doIt('break')
    }
    doIt('equip', 1)
    if (s.boss < enemies.length) doIt('fight')
    assert.equal(s.style, style)
    finite(s)
  }
  assert.equal(realm(s).epoch, 8)
  assert.equal(s.level, maxLevel)
  assert.equal(wins, enemies.length)
  assert(s.worlds.length > 0 && s.fused.length > 0)
  assert.deepEqual(decode(encode(s)), s)
  doIt('tower')
  return {
    style: styles[style],
    origin: origins[origin].name,
    level: s.level + 1,
    cleared: s.boss,
    losses,
    attempts,
    minutes: +(elapsed / 60000).toFixed(1),
    power: fmt(stats(s).power),
  }
}
const results = styles.map((_, i) => simulate(i, i % 5, 24601 + i))
console.table(results)
console.log('Reached', levels[maxLevel].realm, 'in all builds')
for (let side = 0; side <= 1; side++) {
  let s = fresh(0, 0)
  for (let i = 0; i < kalpas.length; i++) s = play(s, { type: 'plot', id: side }, 0).state
  assert.equal(s.endings.length, 8)
  assert.equal(s.story, kalpas.length)
  finite(s)
  assert.deepEqual(decode(encode(s)), s)
}
const base = fresh(0, 1000)
const away = settle(base, 19543, true),
  online = settle(settle(base, 1700), 19543)
assert.equal(away.xp, online.xp)
assert(Math.abs(away.dao - online.dao) < 1e-8)
assert.equal(settle(away, 19543, true), away)
assert.throws(() => decode('not-valid!'))
console.log('Roundtrip, idle, endings and invalid save tests passed')
