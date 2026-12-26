import assert from 'node:assert/strict'
import { chapters, kalpas } from '../../src/data'
import { fresh, play } from '../../src/engine/gameLoop'
import { decode, encode } from '../../src/engine/save'
import type { Game } from '../../src/types'

const plot = (s: Game, id: number) => play(s, { type: 'plot', id }, 0).state
const tale = (s: Game) => play(s, { type: 'tale' }, 0).state
assert.equal(chapters.length, 8)
assert.equal(kalpas.length, 208)

function finish(s: Game, route: number[]) {
  const jie = s.origin === 2
  const endings = [...s.endings],
    choices: number[] = [],
    fruits = s.fruits
  s.level = 21
  for (let i = 0; i < (jie ? 7 : 8); i++) s = tale(s)
  for (const [chapter, ending] of route.entries()) {
    // 甲 has 12 votes for 乙, 乙 has 13. The last vote always opposes the outcome.
    const votes = Array.from({ length: 26 }, (_, i) => Number(ending % 2 ? i < 13 : i >= 14))
    for (const [i, id] of votes.entries()) {
      if (jie && s.story === 181) {
        assert.equal(s.tales, 7)
        const missed = tale(plot(s, id))
        assert.equal(missed.luck, 0)
        assert.ok(!missed.endings.includes(16))
        s = tale(s)
      }
      choices.push(id)
      s = plot(s, id)
      if (i === 25) {
        endings.push(ending)
        if (chapter === 6) {
          assert.equal(s.tales, 8)
          if (jie) endings.push(16)
        }
      }
      assert.deepEqual(s.endings, endings, chapters[chapter])
      assert.equal(s.luck, jie && choices.length >= 182 ? 50 : 0)
      assert.equal(s.fruits, fruits + Math.floor(choices.length / 26))
    }
  }
  assert.equal(s.story, 208)
  assert.deepEqual(s.choices, choices)
  const before = structuredClone(s)
  for (const id of [0, 1]) assert.deepEqual(plot(s, id), before)
  return s
}

function rebirth(s: Game, id: number) {
  const next = play(decode(encode(s)), { type: 'rebirth', id }, 0).state
  assert.equal(next.origin, id)
  assert.deepEqual(next.endings, s.endings)
  assert.deepEqual([next.story, next.choices, next.tales, next.luck], [0, [], 0, 0])
  return next
}

const first = finish(fresh(0, 0, 1), [0, 3, 4, 7, 8, 11, 12, 15])
const second = finish(rebirth(first, 2), [1, 2, 5, 6, 9, 10, 13, 14])
assert.deepEqual(
  [...second.endings].sort((a, b) => a - b),
  [...Array(17).keys()],
)
let replay = rebirth(second, 0)
for (let i = 0; i < 26; i++) replay = plot(replay, 0)
assert.deepEqual(replay.endings, second.endings)
console.log('Story OK · 208 events, 16 branching endings, Jie secret, replay and rebirth')
