import { BigNum as B, fmt } from './bignum'
import { fight } from './combat'
import {
  levels,
  origins,
  laws,
  fusions,
  treasures,
  techniques as arts,
  npcs,
  enemies,
  kalpas,
  paths,
  styles,
} from '../data'
import type { Game, Item, Action, Battle } from '../types'
import { places, worldTypes, pills, caves, sects, materials, disciples, glossary } from '../data/world'
export { places, worldTypes, pills, caves, sects, materials, disciples, glossary }
export const maxLevel = levels.length - 1
export const target = (level: number) =>
  new B(120).mul(new B(2).pow(level)).mul(new B('1e' + Math.floor(level ** 3 / 750)))
export const realm = (s: Game) => levels[s.level]
export const cost = (s: Game) => target(s.level)
export const percent = (s: Game) => Math.min(100, Number(new B(s.xp).div(cost(s)).mul(100).toString()))
export const affixes = ['凝神', '重光', '流霞', '天赐', '镇岳', '破军']
export const powerOf = (i: Item) => i.seal + i.roll + (i.affix === 5 ? 6 : 0)
export const worn = (s: Game) => s.equip.map((uid) => s.items.find((i) => i.uid === uid)!).filter(Boolean)
export const has = (s: Game, type: number) =>
  Number(s.talents.some((t) => origins[s.origin].talents[t][2] === type))
const nodes = (s: Game, e: number) => s.laws.filter((i) => laws[i][3] === e).length
export const links = (s: Game) => s.laws.filter((i) => i % 10 !== 0 && s.laws.includes(i - 1)).length
export function fresh(origin = 0, now = Date.now(), seed = Math.floor(Math.random() * 4294967295)): Game {
  return {
    v: 1,
    last: now,
    seed,
    level: 0,
    xp: '0',
    speed: 1,
    quality: 1,
    stone: 120,
    dao: 10,
    merit: 0,
    pills: 0,
    cave: 0,
    herb: 5,
    ore: 3,
    origin,
    fragment: 0,
    talents: [],
    tales: 0,
    body: 0,
    path: -1,
    failures: 0,
    story: 0,
    choices: [],
    endings: [],
    visited: [],
    npc: Array(npcs.length).fill(0),
    ally: -1,
    master: -1,
    items: [],
    equip: [],
    nextId: 1,
    style: 0,
    skills: [],
    skill: -1,
    boss: 0,
    tower: 0,
    duels: 0,
    laws: [],
    fused: [],
    worlds: [],
    source: 0,
    qi: 0,
    sect: -1,
    disciples: 0,
    luck: 0,
    lives: 0,
    fruits: 0,
    legacy: [0, 0, 0, 0],
    unlocked: false,
    gamesec: 0,
    retreat: 0,
    logs: [
      '踏入洪荒，先从吐纳天地灵气开始。',
      '群山浮于云海，聚灵阵已开启。',
      '你以「' + origins[origin].name + '」之身入世。',
    ],
  }
}

export function chance(s: Game) {
  const major = levels[s.level + 1]?.index === 0
  return Math.min(
    100,
    (major ? 78 - realm(s).epoch * 2 : 100) +
      s.failures * 15 +
      has(s, 4) * 3 +
      s.legacy[2] * 3 +
      (s.pills > 0 ? 40 : 0) +
      (s.path === 0 ? 8 : 0) +
      Math.min(10, Math.floor(s.merit / 120)) +
      worn(s).filter((i) => i.affix === 3).length * 3,
  )
}
export const breakthrough = (s: Game) => levels[s.level + 1]?.index === 0
export const earning = (s: Game) => Math.floor(s.level / 5) + Math.floor(s.tower / 3)
export const stats = (s: Game) => {
  const gear = worn(s),
    ep = realm(s).epoch
  const harmony = gear.filter((i) => treasures[i.id][4] === s.style).length
  const asc = s.origin === 4 ? (ep < 4 ? 0.75 : ep >= 5 ? 3 : 1) : 1
  const factor =
    (1 +
      s.cave * 0.22 +
      s.legacy[0] * 0.2 +
      has(s, 0) * 0.15 +
      nodes(s, 0) * 0.04 +
      links(s) * 0.01 +
      s.fused.length * 0.14 +
      s.tales * 0.035 +
      s.body * 0.01 +
      (s.master >= 0 ? 0.2 : 0) +
      s.luck * 0.003 +
      s.source * 0.001 +
      s.qi * 0.02 +
      gear.filter((i) => i.affix === 0).length * 0.1) *
    asc *
    (s.origin === 1 ? 1.4 + s.cave * 0.04 : 1) *
    (s.path === 1 ? 1.5 : 1) *
    (s.origin === 4 && s.fragment === 0 ? 1.5 : 1)
  const strength =
    (1 +
      gear.reduce((v, i) => v + powerOf(i), 0) / 100 +
      s.skills.length * 0.02 +
      (s.skill >= 0 ? (arts[s.skill][4] === s.style ? 0.3 : 0.12) : 0) +
      nodes(s, 1) * 0.06 +
      has(s, 2) * 0.12 +
      harmony * 0.1 +
      s.fused.length * 0.17 +
      s.body * 0.02 +
      s.legacy[1] * 0.15 +
      gear.filter((i) => i.affix === 4).length * 0.08 +
      s.disciples * 0.03 +
      s.qi * 0.03 +
      (s.ally >= 0 ? 0.25 : 0) +
      (s.origin === 2 && s.style === 0 ? 0.45 : 0) +
      (s.path === 2 ? 0.7 : 0) +
      (s.origin === 4 && s.fragment === 2 ? 0.5 : 0)) *
    asc
  return {
    rate: cost(s)
      .mul(factor)
      .div(50 + s.level * 2),
    strength,
    power: cost(s).mul(strength),
    harmony,
    stoneRate:
      (1 +
        has(s, 1) * 0.2 +
        s.legacy[3] * 0.25 +
        nodes(s, 2) * 0.1 +
        s.cave * 0.15 +
        gear.filter((i) => i.affix === 1).length * 0.15) *
      1.2,
    daoRate:
      (1 +
        has(s, 3) * 0.2 +
        nodes(s, 3) * 0.06 +
        (s.origin === 4 && s.fragment === 1 ? 1 : 0) +
        s.disciples * 0.02 +
        gear.filter((i) => i.affix === 2).length * 0.15) *
      0.16,
  }
}
function gain(s: Game, amount: B) {
  const v = new B(s.xp).add(amount)
  s.xp = (v.cmp(cost(s)) > 0 ? cost(s) : v).toString()
}
function log(s: Game, line: string) {
  s.logs = [line, ...s.logs].slice(0, 60)
}

export function settle(state: Game, now: number, offline = false): Game {
  if (now <= state.last) return state
  const s = { ...state, last: now }
  const elapsed = (now - state.last) / 1000
  // One tick is one tenth of a millisecond, including fractional offline multipliers.
  const delta =
    Math.round(elapsed * s.speed * (offline ? 1 + has(s, 5) * 0.3 + (s.origin === 1 ? 0.5 : 0) : 1) * 10000) /
    10000
  const boost = Math.min(delta, s.retreat)
  const { rate, stoneRate, daoRate } = stats(s)
  gain(s, rate.mul(delta + boost * 3))
  s.retreat = Math.round((s.retreat - boost) * 10000) / 10000
  const exact = (v: number) => (Math.abs(v - Math.round(v)) < 1e-8 ? Math.round(v) : v)
  s.stone = exact(s.stone + stoneRate * delta)
  s.dao = exact(s.dao + daoRate * delta)
  s.gamesec = Math.round((delta + s.gamesec) * 10000) / 10000
  s.herb += Math.floor(s.gamesec / 30) - Math.floor(state.gamesec / 30)
  s.ore += Math.floor(s.gamesec / 55) - Math.floor(state.gamesec / 55)
  s.worlds = s.worlds.map((w) => ({
    ...w,
    age: Math.round((w.age + delta * (w.type === 3 ? 2 : 1)) * 10000) / 10000,
    bank: exact(w.bank + (delta * (1 + w.type * 0.2)) / 15),
  }))
  if (offline && elapsed > 5)
    log(
      s,
      '离线 ' +
        Math.floor(elapsed) +
        ' 秒，修为 +' +
        fmt(new B(s.xp).sub(state.xp)) +
        '，灵石 +' +
        Math.floor(s.stone - state.stone) +
        '，道韵 +' +
        Math.floor(s.dao - state.dao) +
        '。',
    )
  return s
}
function roll(s: Game, n: number) {
  s.seed = (Math.imul(s.seed, 1664525) + 1013904223) >>> 0
  return Math.floor((s.seed / 4294967296) * n)
}
function loot(s: Game, better = false) {
  const i: Item = {
    id: roll(s, treasures.length),
    uid: s.nextId++,
    roll: 1 + roll(s, 15),
    seal: better ? 25 + roll(s, 25) : 1 + roll(s, 49),
    affix: roll(s, affixes.length),
  }
  s.items.push(i)
  if (s.items.length > 250) {
    const old = s.items.findIndex((v) => !s.equip.includes(v.uid))
    s.items.splice(old, 1)
    s.ore += 2
  }
  return treasures[i.id][0] + ' · ' + i.seal + ' 道禁制'
}

export function play(state: Game, { type, id = 0, second = 0 }: Action, now = Date.now()) {
  let s = structuredClone(settle(state, now))
  let message = '',
    battle: Battle | undefined,
    effect = ''
  const ep = realm(s).epoch,
    org = origins[s.origin],
    stat = stats(s)
  function pay(n: number, k: 'stone' | 'dao' | 'merit' | 'fruits' = 'stone') {
    if (s[k] < n) {
      message =
        '还需 ' + Math.ceil(n - s[k]) + { stone: ' 灵石', dao: ' 道韵', merit: ' 功德', fruits: ' 枚轮回道果' }[k]
      return false
    }
    s[k] -= n
    return true
  }
  function reward(r: number) {
    switch (r) {
      case 0:
        s.stone += 160
        return '灵石 +160'
      case 1:
        s.dao += 30
        return '道韵 +30'
      case 2: {
        const n = s.origin === 0 ? 120 : 50
        s.merit += n
        return '功德 +' + n
      }
      case 3:
        gain(s, cost(s).mul(0.5))
        return '修为 +50%'
      case 4:
        effect = 'loot'
        return loot(s, true)
      default:
        s.pills += 2
        return '护劫丹 +2'
    }
  }
  switch (type) {
    case 'quality':
      if ([0, 1, 2].includes(id)) s.quality = id as Game['quality']
      break
    case 'speed':
      if ([1, 2, 5].includes(id)) s.speed = id as Game['speed']
      break
    case 'breath': {
      const n = stat.rate.mul(6)
      const before = s.xp
      gain(s, n)
      s.dao += 0.35
      effect = 'breath'
      message =
        before === s.xp ? '修为已满，吐纳获得 0.35 道韵' : '吐纳  +' + fmt(new B(s.xp).sub(before)) + ' 修为'
      break
    }
    case 'retreat':
      if (s.retreat > 0) message = '闭关中，修炼速度为平日四倍。'
      else if (pay(50)) {
        s.retreat = 90
        message = '入定闭关，90 秒内自动修炼速度 ×4。'
      }
      break
    case 'path':
      if (levels[s.level + 1]?.epoch === 4 && ep === 3 && s.path < 0 && paths[id]) {
        s.path = id
        message = '立下大愿，走上' + paths[id] + '之路。'
      }
      break
    case 'break': {
      if (s.level === maxLevel) {
        message = '已证唯一真我，前往虚无塔再战。'
        break
      }
      if (new B(s.xp).cmp(cost(s)) < 0) {
        message = '修为尚未圆满，可点击吐纳或闭关。'
        break
      }
      if (ep === 3 && levels[s.level + 1].epoch === 4 && s.path < 0) {
        message = '先择一条成圣之路。'
        effect = 'path'
        break
      }
      const ok = roll(s, 100) < chance(s)
      if (breakthrough(s) && s.pills) s.pills--
      effect = breakthrough(s) ? 'storm' : 'bell'
      if (!ok) {
        s.failures++
        s.xp = cost(s).mul(0.8).toString()
        message = '渡劫未成，保留八成修为，下次把握 +15%。'
        break
      }
      s.level++
      s.xp = '0'
      s.failures = 0
      s.dao += 3
      s.stone += 25
      s.merit += 5
      if (s.level >= 90) s.unlocked = true
      message = '破境成功 · ' + realm(s).realm + ' · ' + realm(s).step
      if (ep !== realm(s).epoch) {
        s.pills += 3
        message += '，获护劫丹三枚。'
      }
      break
    }

    case 'fish':
    case 'chest':
    case 'forge': {
      if (type === 'forge' && s.ore < 3) {
        message = '需要三份星砂，可去九州探索。'
        break
      }
      if (pay(type === 'fish' ? 20 : type === 'chest' ? 80 : 40)) {
        if (type === 'forge') s.ore -= 3
        const result = loot(s, type !== 'fish')
        message = '获得 ' + result + (type === 'chest' ? '、' + loot(s) : '')
        effect = 'loot'
      }
      break
    }
    case 'style':
      if (styles[id]) {
        s.style = id
        message = '改修' + styles[id]
      }
      break
    case 'equip': {
      const best = s.items.slice().sort((a, b) => powerOf(b) - powerOf(a))
      if (!best.length) {
        message = '先去混沌垂钓，收集法宝。'
        break
      }
      const sets = styles.map((_, st) => {
        const score = (i: Item) => powerOf(i) + (i.affix === 4 ? 8 : 0) + (treasures[i.id][4] === st ? 10 : 0)
        const items = best
          .slice()
          .sort((a, b) => score(b) - score(a))
          .slice(0, 3)
        return {
          st,
          items,
          score:
            items.reduce((a, i) => a + score(i), 0) +
            (st === 0 && s.origin === 2 ? 45 : 0) +
            (s.skill >= 0 && arts[s.skill][4] === st ? 18 : 0),
        }
      })
      const set = id === 1 ? sets[s.style] : sets.sort((a, b) => b.score - a.score)[0]
      s.style = set.st
      s.equip = set.items.map((i) => i.uid)
      message = styles[s.style] + ' · 已装备 ' + set.items.length + ' 件法宝。'
      break
    }
    case 'wear':
    case 'refine':
    case 'consume': {
      const item = s.items.find((i) => i.uid === id)
      if (!item) break
      if (type === 'wear') {
        s.equip = s.equip.includes(id) ? s.equip.filter((k) => k !== id) : [id, ...s.equip.slice(0, 2)]
        message = (s.equip.includes(id) ? '已佩戴 ' : '已卸下 ') + treasures[item.id][0]
      } else if (type === 'consume') {
        s.items = s.items.filter((i) => i !== item)
        s.equip = s.equip.filter((k) => k !== id)
        if (s.origin === 3) {
          s.body += Math.ceil(item.seal / 10)
          message = '吞宝入体，本命品阶升至 ' + s.body + '。'
        } else {
          s.ore += 3
          s.stone += 10
          message = '分解得星砂 ×3、灵石 ×10。'
        }
      } else if (item.seal >= 49) message = '四十九道禁制已满。'
      else if (pay(25)) {
        item.seal = Math.min(49, item.seal + 3)
        message = '炼器成功 · ' + item.seal + ' 道禁制'
        effect = 'fire'
      }
      break
    }

    case 'craft': {
      const recipe = pills[id]
      if (!recipe) break
      if (s.herb < recipe[2]) {
        message = '灵草不足，探索九州或等待药圃成熟。'
        break
      }
      if (pay(recipe[1])) {
        s.herb -= recipe[2]
        if (id === 0) s.pills++
        if (id === 1) gain(s, cost(s).mul(0.65))
        if (id === 2) s.dao += 30
        if (id === 3) s.retreat += 240
        if (id === 4) s.merit += 80
        message = recipe[0] + ' 炼成 · ' + recipe[3]
        effect = 'fire'
      }
      break
    }
    case 'skill':
      if (arts[id] && (s.skills.includes(id) || pay(12 + Math.floor(id / 10) * 3, 'dao'))) {
        if (!s.skills.includes(id)) s.skills.push(id)
        s.skill = id
        message = '已运转 ' + arts[id][0]
        effect = 'sword'
      }
      break
    case 'law':
      if (!laws[id] || s.laws.includes(id)) break
      if (pay(10, 'dao')) {
        s.laws.push(id)
        message = '参透「' + laws[id][0] + '」法则'
        effect = 'bell'
      }
      break
    case 'fuse': {
      const f = fusions[id]
      if (!f || s.fused.includes(id)) break
      if (ep < 6) message = '第六纪起可融合至高大道。'
      else if (!s.laws.includes(f.a) || !s.laws.includes(f.b))
        message = '须先点亮 ' + laws[f.a][0] + ' 与 ' + laws[f.b][0]
      else if (pay(30, 'dao')) {
        s.fused.push(id)
        message = '凝聚至高大道 · ' + f.name
        effect = 'collapse'
      }
      break
    }
    case 'world':
    case 'change':
      if (ep < 7 || !worldTypes[id]) {
        message = '踏入第七纪，方能掌中创世。'
        break
      }
      if (type === 'change' && !s.worlds[second]) break
      if (type === 'change') {
        s.worlds[second].type = id
        message = '世界主律已更替。'
      } else if (s.worlds.length >= 12) message = '掌中十二界已满。'
      else if (pay(50, 'dao')) {
        s.worlds.push({ type: id, age: 0, bank: 0 })
        message = '开辟第 ' + s.worlds.length + ' 界 · ' + worldTypes[id][0]
        effect = 'bell'
      }
      break
    case 'harvest': {
      const w = s.worlds[id]
      if (!w || w.bank < 1) {
        message = '生灵初生，本源尚未凝成。'
        break
      }
      const n = Math.floor(w.bank)
      const purple = Math.floor((s.source + n) / 3) - Math.floor(s.source / 3)
      w.bank -= n
      s.source += n
      s.qi += purple
      if (w.type === 0) s.body += Math.floor(n / 3)
      if (w.type === 1) s.merit += n * 8
      if (w.type === 2) s.dao += n * 4
      gain(s, cost(s).mul(0.05 * n))
      message = '收获本源 ' + n + '、鸿蒙紫气 ' + purple
      effect = 'loot'
      break
    }

    case 'plot': {
      const ev = kalpas[s.story]
      if (!ev || ![0, 1].includes(id)) break
      const result = id ? ev[6] : ev[3]
      message = result + ' · ' + reward(id ? ev[7] : ev[4])
      s.choices.push(id)
      s.story++
      if (s.story % 26 === 0) {
        const side = s.choices.slice(-26).reduce((a, b) => a + b, 0) > 12 ? 1 : 0
        const ending = (s.story / 26 - 1) * 2 + side
        if (!s.endings.includes(ending)) s.endings.push(ending)
        s.fruits++
        s.merit += 80
        message += ' · 结局入册，道果 +1'
      }
      if (s.story === 182 && s.origin === 2 && s.tales >= 8) {
        s.endings = [...new Set([...s.endings, 16])]
        s.luck += 50
        message += ' · 万仙归山，截教气运 +50'
      }
      break
    }
    case 'tale':
      if (s.tales >= org.story.length) break
      if (s.level < s.tales * 3) {
        message = '再突破 ' + (s.tales * 3 - s.level) + ' 阶可续写身世。'
        break
      }
      message = org.story[s.tales][0] + ' · ' + reward([2, 4, 1, 0, 3][s.origin])
      if (s.origin === 3) s.body += 5
      if (s.origin === 2)
        for (const [i, n] of npcs.entries()) if (/三霄|云霄|琼霄|碧霄|赵公明|通天/.test(n[0])) s.npc[i] += 5
      s.tales++
      break
    case 'talent':
      if (!org.talents[id] || s.talents.includes(id)) break
      if (id > 1 && !s.talents.includes(id - 2)) message = '请先点亮此脉前一重。'
      else if (pay(10 + Math.floor(id / 2) * 15, 'dao')) {
        s.talents.push(id)
        message = '觉醒天赋 · ' + org.talents[id][0]
      }
      break
    case 'cave':
      if (s.cave < caves.length - 1 && pay(100 * (1 + s.cave))) {
        s.cave++
        message = '迁入' + caves[s.cave][0] + '，修行更快了。'
      }
      break
    case 'seek':
      if (places[id] && pay(15)) {
        const first = !s.visited.includes(id)
        if (first) s.visited.push(id)
        s.herb += 2
        s.ore++
        s.merit += first ? 20 : 2
        if (s.origin === 1) s.body++
        message =
          places[id][0] +
          ' · ' +
          reward(roll(s, 100) < (s.origin === 1 ? 50 : 22) ? 4 : roll(s, 4)) +
          '，灵草 +2，星砂 +1'
      }
      break
    case 'gift':
    case 'study':
    case 'ally':
    case 'master': {
      const n = npcs[id]
      if (!n) break
      const favor = s.npc[id]
      if (type === 'gift' && pay(30)) {
        s.npc[id] += 15
        message = '赠予' + n[0] + n[4] + '，好感 +15。'
      }
      if (type === 'study' && pay(20)) {
        s.npc[id] += 3
        s.dao += 6
        gain(s, stat.rate.mul(10))
        message = n[0] + '论道 · 道韵 +6，好感 +3'
      }
      if (type === 'master') {
        if (favor < 45) message = '好感达到 45 才能拜师。'
        else {
          s.master = id
          message = '拜入' + n[0] + '门下，修炼加成 +20%。'
        }
      }
      if (type === 'ally') {
        if (favor < 30) message = '好感达到 30 才能邀请助战。'
        else {
          s.ally = id
          message = n[0] + '将与你并肩作战。'
        }
      }
      break
    }

    case 'duel':
    case 'revenge':
    case 'fight':
    case 'tower': {
      if (type === 'tower' && ep < 8) {
        message = '虚无塔将在第八纪开启。'
        break
      }
      const social = type === 'duel' || type === 'revenge'
      if (social && !npcs[id]) break
      const enemy = social
        ? id
        : type === 'tower'
          ? s.tower % enemies.length
          : Math.min(s.boss, enemies.length - 1)
      const name = social ? npcs[id][0] : enemies[enemy][0]
      const resistance = social
        ? 1.15 + id * 0.04
        : type === 'tower'
          ? 3 + s.tower * 0.18
          : Math.max(0.65, 0.76 + enemy * 0.026 + (enemy * 1.3 - s.level) * 0.18)
      const result = fight(s.style, stat.strength / resistance, roll(s, 4294967296))
      if (!social) {
        const hit = result.rounds.find((r) => r.actor === 'enemy' && r.damage > 0)
        if (hit) hit.skill = enemies[enemy][1]
      }
      if (s.skill >= 0) {
        const hit = result.rounds.find((r) => r.actor === 'self')
        if (hit) hit.skill = arts[s.skill][0]
      }
      battle = { ...result, name, enemy, start: now, style: s.style }
      if (social) {
        s.duels++
        if (type === 'revenge') {
          s.npc[id] = Math.max(-100, s.npc[id] - 40)
          if (s.ally === id) s.ally = -1
          if (s.master === id) s.master = -1
        } else s.npc[id] += result.won ? 6 : 2
      }
      if (result.won) {
        if (type === 'fight') s.boss = Math.min(s.boss + 1, enemies.length)
        if (type === 'tower') {
          s.tower++
          s.fruits++
        }
        s.merit += 10
        s.stone += 35
        s.dao += 4
        message = '击败' + name + ' · ' + loot(s, type === 'tower' || type === 'revenge')
      } else message = '败于' + name + '，精炼法宝或提升境界再战。'
      effect = 'sword'
      break
    }

    case 'sect':
    case 'disciple':
    case 'preach':
    case 'contest':
      if (ep < 4) {
        message = '踏入第四纪即可立教。'
        break
      }
      if (type === 'sect' && sects[id] && s.sect < 0 && pay(100, 'merit')) {
        s.sect = id
        s.luck = 10
        message = '创立' + sects[id][0]
      }
      if (s.sect < 0) break
      if (type === 'disciple' && pay(100)) {
        s.disciples++
        message = '收徒 · ' + disciples[(s.disciples - 1) % disciples.length][0]
      }
      if (type === 'preach' && s.disciples && pay(15, 'dao')) {
        s.luck += s.disciples
        s.merit += s.disciples * 5
        message = '传道授业，气运 +' + s.disciples
      }
      if (type === 'contest' && s.disciples && pay(20, 'merit')) {
        const won = roll(s, 100) < Math.min(95, 35 + s.disciples * 5 + stat.strength * 2)
        s.luck = Math.max(0, s.luck + (won ? 20 : -3))
        message = won ? '教派会盟夺魁，气运 +20。' : '论战失利，气运 -3。'
      }
      break
    case 'legacy':
      if (id >= 0 && id < 4 && s.legacy[id] < 20 && pay(1 + s.legacy[id], 'fruits')) {
        s.legacy[id]++
        message = '道果入命，永久强化已生效。'
      }
      break
    case 'rebirth': {
      if (!origins[id] || (id === 4 && (!(s.unlocked || s.lives) || ![0, 1, 2].includes(second)))) break
      const n = earning(s),
        old = s
      s = {
        ...fresh(id, now, s.seed),
        fragment: id === 4 ? second : 0,
        fruits: s.fruits + n,
        legacy: s.legacy,
        lives: s.lives + 1,
        unlocked: true,
        endings: s.endings,
        quality: s.quality,
      }
      if (id === 4) s.laws = [second]
      message = '第 ' + (old.lives + 1) + ' 次轮回 · 道果 +' + n
      break
    }
  }
  if (message && type !== 'breath') log(s, message)
  return { state: s, message, battle, effect }
}
