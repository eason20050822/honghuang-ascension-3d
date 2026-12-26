import type { FightResult } from '../engine/combat'
export interface Item {
  id: number
  uid: number
  seal: number
  roll: number
  affix: number
}
export interface World {
  type: number
  age: number
  bank: number
}
export interface Game {
  v: 1
  last: number
  seed: number
  level: number
  xp: string
  speed: 1 | 2 | 5
  quality: 0 | 1 | 2
  stone: number
  dao: number
  merit: number
  pills: number
  cave: number
  herb: number
  ore: number
  origin: number
  fragment: number
  talents: number[]
  tales: number
  body: number
  path: number
  failures: number
  story: number
  choices: number[]
  endings: number[]
  logs: string[]
  visited: number[]
  npc: number[]
  ally: number
  master: number
  items: Item[]
  equip: number[]
  nextId: number
  style: number
  skills: number[]
  skill: number
  boss: number
  tower: number
  duels: number
  laws: number[]
  fused: number[]
  worlds: World[]
  source: number
  qi: number
  sect: number
  disciples: number
  luck: number
  lives: number
  fruits: number
  legacy: number[]
  unlocked: boolean
  gamesec: number
  retreat: number
}
export type Battle = FightResult & { name: string; enemy: number; start: number; style: number }
export type Stage = 0 | 1 | 2 | 3 | 4
export type Panel =
  | ''
  | 'identity'
  | 'alchemy'
  | 'bag'
  | 'skills'
  | 'story'
  | 'social'
  | 'sect'
  | 'legacy'
  | 'settings'
  | 'help'
  | 'journey'
  | 'worlds'
  | 'stars'
  | 'encounter'
  | 'log'
  | 'path'
export type Command =
  | 'breath'
  | 'break'
  | 'speed'
  | 'retreat'
  | 'craft'
  | 'fish'
  | 'chest'
  | 'forge'
  | 'equip'
  | 'wear'
  | 'refine'
  | 'style'
  | 'skill'
  | 'law'
  | 'fuse'
  | 'world'
  | 'harvest'
  | 'change'
  | 'plot'
  | 'tale'
  | 'talent'
  | 'cave'
  | 'seek'
  | 'gift'
  | 'study'
  | 'ally'
  | 'master'
  | 'fight'
  | 'duel'
  | 'revenge'
  | 'tower'
  | 'sect'
  | 'disciple'
  | 'preach'
  | 'contest'
  | 'rebirth'
  | 'legacy'
  | 'path'
  | 'quality'
  | 'consume'
  | 'fragment'
export interface Action {
  type: Command
  id?: number
  second?: number
}
