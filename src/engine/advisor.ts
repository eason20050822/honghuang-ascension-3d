export interface AdvisorState {
  level: number
  progress: number
  chance: number
  stone: number
  pills: number
  items: number
  equipped: number
  laws: number
  dao: number
  story: number
  worlds: number
  epoch: number
}

export type AdvisorAction = 'breath' | 'break' | 'craft' | 'equip' | 'law' | 'story' | 'world' | 'fish'

export function advisor(s: AdvisorState): { text: string; action: AdvisorAction } {
  const ready = s.progress >= 100
  const needsPill = s.chance < 90 && s.pills === 0
  if (ready && needsPill && s.stone >= 30) {
    return { text: `破境把握仅${Math.floor(s.chance)}%，先炼丹护体。`, action: 'craft' }
  }
  if (ready) {
    return {
      text: s.chance === 100 ? '修为圆满，趁此良机破境。' : `修为已满，破境有${Math.floor(s.chance)}%把握。`,
      action: 'break',
    }
  }
  if (s.items > 0 && s.equipped <= 0) {
    return { text: '已有灵宝，穿戴后再去斗法。', action: 'equip' }
  }
  if (s.epoch >= 7 && s.worlds === 0) {
    return { text: '鸿蒙初开，开辟一方世界，积攒本源。', action: 'world' }
  }
  if (s.progress >= 80 && needsPill && s.stone >= 30) {
    return { text: '将近圆满，先备一枚丹药助你破境。', action: 'craft' }
  }
  if (s.progress >= 85 || (s.level === 0 && s.progress < 25)) {
    return {
      text: s.level === 0 ? '先点吐纳，引灵气入体，积攒修为。' : '离圆满只差一步，吐纳补足修为。',
      action: 'breath',
    }
  }
  if (s.items === 0 && s.stone >= 20) {
    return { text: '手中尚无法宝，试试混沌垂钓。', action: 'fish' }
  }
  if (s.dao >= 10 && s.laws < 120) {
    return { text: s.laws === 0 ? '用道韵点亮第一颗法则星辰。' : '点亮相邻法则，连成星轨。', action: 'law' }
  }
  if (s.story < Math.min(200, s.level + 1)) {
    return { text: '量劫中藏着机缘，去看看眼前的抉择。', action: 'story' }
  }
  return { text: '凝神吐纳，早日修至圆满。', action: 'breath' }
}
