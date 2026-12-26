import { z } from 'zod'
import { levels, npcs, enemies, treasures, kalpas, techniques } from '../data'
import { places, caves, sects } from '../data/world'
import { BigNum } from './bignum'
import type { Game } from '../types'

const val = z.number().nonnegative().max(1e18),
  num = z.int().nonnegative(),
  id = (n: number) => num.max(n - 1),
  opt = (n: number) =>
    z
      .int()
      .min(-1)
      .max(n - 1)
const unique = (n: number) =>
  z
    .array(id(n))
    .max(n)
    .refine((v) => v.length === new Set(v).size)
export const SAVE_KEY = 'honghuang:1'
const schema = z
  .object({
    v: z.literal(1),
    last: num,
    seed: num.max(4294967295),
    level: id(levels.length),
    xp: z
      .string()
      .max(80)
      .regex(/^\d+(?:\.\d+)?(?:e-?\d{1,6})?$/)
      .refine((x) => new BigNum(x).toString() === x),
    speed: z.literal([1, 2, 5]),
    quality: z.literal([0, 1, 2]),
    stone: val,
    merit: val,
    dao: val,
    cave: id(caves.length),
    pills: num,
    herb: num,
    ore: num,
    origin: id(5),
    fragment: id(3),
    tales: num.max(12),
    talents: unique(6),
    body: num,
    path: opt(3),
    failures: num,
    story: num.max(kalpas.length),
    choices: z.array(id(2)).max(kalpas.length),
    endings: unique(17),
    logs: z.array(z.string().max(600)).max(60),
    visited: unique(places.length),
    npc: z.array(z.int()).length(npcs.length),
    master: opt(npcs.length),
    ally: opt(npcs.length),
    items: z
      .array(
        z.object({
          id: id(treasures.length),
          uid: num,
          roll: num.max(15),
          affix: id(6),
          seal: num.min(1).max(49),
        }),
      )
      .max(250),
    equip: z.array(num).max(3),
    nextId: num,
    style: id(6),
    skills: unique(techniques.length),
    skill: opt(techniques.length),
    boss: num.max(enemies.length),
    tower: num,
    duels: num,

    laws: unique(120),
    fused: unique(24),
    worlds: z.array(z.object({ type: id(4), age: val, bank: val })).max(12),
    source: num,
    qi: num,
    sect: opt(sects.length),
    disciples: num,
    luck: num,
    lives: num,
    fruits: num,
    legacy: z.array(num.max(20)).length(4),
    unlocked: z.boolean(),
    gamesec: val,
    retreat: val,
  })
  .refine(
    (s) =>
      s.equip.every((uid) => s.items.some((i) => i.uid === uid)) &&
      s.choices.length === s.story &&
      new Set(s.equip).size === s.equip.length &&
      new Set(s.items.map((i) => i.uid)).size === s.items.length &&
      s.items.every((i) => i.uid < s.nextId) &&
      (s.skill === -1 || s.skills.includes(s.skill)),
  )
export function encode(s: Game) {
  const bytes = new TextEncoder().encode(JSON.stringify(s))
  let raw = ''
  for (let i = 0; i < bytes.length; i += 4096) raw += String.fromCharCode(...bytes.subarray(i, i + 4096))
  return btoa(raw)
}
export function decode(raw: string): Game {
  if (raw.length > 500000) throw new Error('存档过大')
  const decoded = new TextDecoder('utf-8', { fatal: true }).decode(
    Uint8Array.from(atob(raw.trim()), (c) => c.charCodeAt(0)),
  )
  return schema.parse(JSON.parse(decoded))
}
export function persist(s: Game) {
  try {
    localStorage.setItem(SAVE_KEY, encode(s))
    return true
  } catch {
    return false
  }
}
export function restore() {
  const raw = localStorage.getItem(SAVE_KEY)
  return raw ? decode(raw) : null
}
