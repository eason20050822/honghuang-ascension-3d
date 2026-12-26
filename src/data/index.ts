import epoch1 from './realms/epoch1'
import epoch2 from './realms/epoch2'
import epoch3 from './realms/epoch3'
import epoch4 from './realms/epoch4'
import epoch5 from './realms/epoch5'
import epoch6 from './realms/epoch6'
import epoch7 from './realms/epoch7'
import epoch8 from './realms/epoch8'
import o1 from './origins/o1'
import o2 from './origins/o2'
import o3 from './origins/o3'
import o4 from './origins/o4'
import o5 from './origins/o5'
import l1, { fusion as fl1 } from './laws/l1'
import l2, { fusion as fl2 } from './laws/l2'
import l3, { fusion as fl3 } from './laws/l3'
import l4, { fusion as fl4 } from './laws/l4'
import l5, { fusion as fl5 } from './laws/l5'
import l6, { fusion as fl6 } from './laws/l6'
import l7, { fusion as fl7 } from './laws/l7'
import l8, { fusion as fl8 } from './laws/l8'
import l9, { fusion as fl9 } from './laws/l9'
import l10, { fusion as fl10 } from './laws/l10'
import l11, { fusion as fl11 } from './laws/l11'
import l12, { fusion as fl12 } from './laws/l12'
import t1 from './treasures/t1'
import t2 from './treasures/t2'
import t3 from './treasures/t3'
import t4 from './treasures/t4'
import t5 from './treasures/t5'
import t6 from './treasures/t6'
import t7 from './treasures/t7'
import t8 from './treasures/t8'
import t9 from './treasures/t9'
import t10 from './treasures/t10'
import t11 from './treasures/t11'
import t12 from './treasures/t12'
import k1 from './techniques/k1'
import k2 from './techniques/k2'
import k3 from './techniques/k3'
import k4 from './techniques/k4'
import k5 from './techniques/k5'
import k6 from './techniques/k6'
import k7 from './techniques/k7'
import k8 from './techniques/k8'
import k9 from './techniques/k9'
import k10 from './techniques/k10'
import q1 from './kalpas/q1'
import q2 from './kalpas/q2'
import q3 from './kalpas/q3'
import q4 from './kalpas/q4'
import q5 from './kalpas/q5'
import q6 from './kalpas/q6'
import q7 from './kalpas/q7'
import q8 from './kalpas/q8'
import q9 from './kalpas/q9'
import q10 from './kalpas/q10'
import q11 from './kalpas/q11'
import q12 from './kalpas/q12'
import q13 from './kalpas/q13'
import q14 from './kalpas/q14'
import q15 from './kalpas/q15'
import q16 from './kalpas/q16'
import n1 from './npcs/n1'
import n2 from './npcs/n2'
import n3 from './npcs/n3'
import n4 from './npcs/n4'
import n5 from './npcs/n5'
import e1 from './enemies/e1'
import e2 from './enemies/e2'
import e3 from './enemies/e3'
import e4 from './enemies/e4'
import e5 from './enemies/e5'

export { paths } from './realms/epoch4'
type Realm = readonly [string, string, string]
type Origin = {
  name: string
  title: string
  intro: string
  talents: readonly (readonly [string, string, number])[]
  story: readonly (readonly [string, string])[]
}
type Law = readonly [string, string, string, number]
type Treasure = readonly [
  string,
  string,
  string,
  'sword' | 'bell' | 'orb' | 'pagoda' | 'disc' | 'axe' | 'lotus' | 'scroll',
  number,
  string,
]
type Technique = readonly [
  string,
  string,
  string,
  'slash' | 'wave' | 'shield' | 'bolt' | 'flame' | 'spiral',
  number,
]
type Plot = readonly [string, string, string, string, number, string, string, number]
type Npc = readonly [string, string, string, string, string]
type Boss = readonly [string, string, string, number, string]
export const eras: readonly (readonly Realm[])[] = [epoch1, epoch2, epoch3, epoch4, epoch5, epoch6, epoch7, epoch8]
export const origins: readonly Origin[] = [o1, o2, o3, o4, o5]
export const laws: readonly Law[] = [
  ...l1,
  ...l2,
  ...l3,
  ...l4,
  ...l5,
  ...l6,
  ...l7,
  ...l8,
  ...l9,
  ...l10,
  ...l11,
  ...l12,
]
export const recipes: readonly (readonly [string, string])[] = [
  ...fl1,
  ...fl2,
  ...fl3,
  ...fl4,
  ...fl5,
  ...fl6,
  ...fl7,
  ...fl8,
  ...fl9,
  ...fl10,
  ...fl11,
  ...fl12,
]
export const treasures: readonly Treasure[] = [
  ...t1,
  ...t2,
  ...t3,
  ...t4,
  ...t5,
  ...t6,
  ...t7,
  ...t8,
  ...t9,
  ...t10,
  ...t11,
  ...t12,
]
export const techniques: readonly Technique[] = [
  ...k1,
  ...k2,
  ...k3,
  ...k4,
  ...k5,
  ...k6,
  ...k7,
  ...k8,
  ...k9,
  ...k10,
]
export const kalpas: readonly Plot[] = [
  ...q1,
  ...q2,
  ...q3,
  ...q4,
  ...q5,
  ...q6,
  ...q7,
  ...q8,
  ...q9,
  ...q10,
  ...q11,
  ...q12,
  ...q13,
  ...q14,
  ...q15,
  ...q16,
]
export const npcs: readonly Npc[] = [...n1, ...n2, ...n3, ...n4, ...n5]
export const enemies: readonly Boss[] = [...e1, ...e2, ...e3, ...e4, ...e5]

export const epochs = '凡尘筑道 仙道长生 准圣证道 混元圣境 天道无极 混沌大道 鸿蒙纪元 终极超脱'.split(' ')
export const chapters = '开天余波 凶兽量劫 龙汉初劫 道魔之争 紫霄宫三讲 巫妖量劫 封神量劫 西游与无量量劫'.split(
  ' ',
)
export const styles = '诛仙剑阵 太极反伤 祖巫暴血 时间轮转 功德闪避 大道真伤'.split(' ')
export const levels = eras.flatMap((era, e) =>
  era.flatMap(([realm, poem, steps], r) =>
    steps.split(/\s+/).map((step, index) => ({ epoch: e + 1, realm, poem, step, index, r })),
  ),
)
export const fusions = recipes.map(([name, desc], i) => {
  const a = Math.floor(i / 2) * 10 + (i % 2) * 2
  return { name, desc, a, b: a + 1 }
})
