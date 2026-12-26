import assert from 'node:assert/strict'
import { enemies, styles } from '../../src/data'
import { fight, type FightResult } from '../../src/engine/combat'
import { fresh, play } from '../../src/engine/gameLoop'

let battles = 0,
  hits = 0,
  longest = 0
function audit({ rounds, won }: FightResult, label: string) {
  assert(rounds.length > 0 && rounds.length <= 32 * 5, label)
  assert.equal(rounds[0].actor, 'self', label)
  let hp = 100,
    foe = 100
  for (const r of rounds) {
    assert(hp > 0 && foe > 0, label)
    assert(r.skill.trim() && typeof r.crit === 'boolean', label)
    assert(Number.isInteger(r.damage) && r.damage >= 0, label)
    assert.equal(r.damage === 0, r.skill === '功德护体·闪避', label)
    if (r.actor === 'self') foe -= r.damage
    else {
      assert.equal(r.actor, 'enemy', label)
      hp -= r.damage
    }
    assert(hp >= 0 && foe >= 0, label)
    assert.equal(r.hp, hp, label)
    assert.equal(r.foe, foe, label)
  }
  assert.equal(won, foe === 0, label)
  assert.equal(won, hp > 0, label)
  battles++
  hits += rounds.length
  longest = Math.max(longest, rounds.length)
}

const ratios = [-Infinity, -1, NaN, 0, 0.01, 0.3, 0.85, 1, 1.5, 4, 100, Number.MAX_VALUE, Infinity]
const seeds = [...Array(256).keys(), 0x7fffffff, 0x80000000, 0xffffffff]
const signatures = [
  '绝仙一击',
  '太极图·借力返震',
  '十二祖巫·暴血追击',
  '时停·再动',
  '功德护体·闪避',
  '大道·归墟斩灭',
]
assert.equal(styles.length, signatures.length)
for (const [style, name] of styles.entries()) {
  let wins = 0,
    signature = false
  for (const seed of seeds)
    for (const ratio of ratios) {
      const label = `${name} ratio=${ratio} seed=${seed}`
      const result = fight(style, ratio, seed)
      audit(result, label)
      assert.deepEqual(fight(style, ratio, seed), result, label)
      if (!(ratio > 0.01)) assert.equal(result.won, false, label)
      if (ratio >= 100) assert.equal(result.won, true, label)
      if (ratio === 1 && result.won) wins++
      signature ||= result.rounds.some((r) => r.skill === signatures[style])
    }
  assert(signature, name)
  assert(wins > 0 && wins < seeds.length, name)

  // Check the decorated replay and settlement through the player-facing command.
  const state = play(fresh(0, 0, 2), { type: 'style', id: style }, 0).state
  const saved = structuredClone(state)
  const outcome = play(state, { type: 'fight' }, 0)
  assert.deepEqual(state, saved)
  assert.deepEqual(play(saved, { type: 'fight' }, 0), outcome)
  assert(outcome.battle)
  assert.equal(outcome.battle.style, style)
  audit(outcome.battle, name)
  if (style === 4) {
    // Seed 2 dodges the opening blow. The first landed hit carries the boss skill.
    const incoming = outcome.battle.rounds.filter((r) => r.actor === 'enemy')
    assert.equal(incoming[0].skill, '功德护体·闪避')
    assert.equal(incoming.find((r) => r.damage > 0)?.skill, enemies[0][1])
  }
  assert.equal(outcome.state.boss, Number(outcome.battle.won))
  assert.equal(outcome.state.items.length, Number(outcome.battle.won))
  console.log(name, '等战力胜场', wins, '/', seeds.length)
}
console.log('战斗回放校验通过', { battles, hits, longest })
