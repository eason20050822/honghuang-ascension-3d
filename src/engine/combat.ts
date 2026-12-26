export interface CombatRound {
  actor: 'self' | 'enemy'
  skill: string
  damage: number
  crit: boolean
  hp: number
  foe: number
}

export interface FightResult {
  won: boolean
  rounds: CombatRound[]
}

/** Deterministic replay. Each entry is one resolved hit, with both health bars after impact. */
export function fight(style: number, ratio: number, seed: number): FightResult {
  let state = seed >>> 0
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return (state ^ (state >>> 16)) >>> 0
  }
  // Disperse adjacent encounter seeds before the opening critical roll.
  random()
  random()
  const roll = () => random() / 4294967296
  const scale = Math.sqrt(Math.max(0.01, Math.min(100, ratio || 0)))
  const rounds: CombatRound[] = []
  let hp = 100,
    foe = 100
  function hit(actor: CombatRound['actor'], skill: string, power: number, crit = false) {
    if (!hp || !foe) return
    const damage = Math.min(actor === 'self' ? foe : hp, Math.max(power > 0 ? 1 : 0, Math.round(power)))
    if (actor === 'self') foe -= damage
    else hp -= damage
    rounds.push({ actor, skill, damage, crit, hp, foe })
  }
  function attack(skill: string, power: number, chance = 0.1, multiplier = 1.6) {
    const crit = roll() < chance
    hit('self', skill, power * scale * (0.84 + 0.32 * roll()) * (crit ? multiplier : 1), crit)
  }

  for (let turn = 1; turn <= 32 && hp && foe; turn++) {
    switch (style) {
      case 0:
        attack(['诛仙剑阵', '戮仙剑气', '陷仙剑光', '绝仙一击'][(turn - 1) % 4]!, 12.3, 0.36, 2.3)
        break
      case 1:
        attack('太极图·阴阳逆转', 7.3)
        break
      case 2:
        attack('祖巫·撼地', 7.3)
        attack('祖巫·崩天', 7.3)
        if (hp <= 50 || roll() < 0.22) attack('十二祖巫·暴血追击', 5)
        break
      case 3:
        attack('岁月如梭', 10)
        // Successive time stops are bounded so even an unlucky seed always terminates.
        for (let i = 0; i < 3 && foe && roll() < 0.45; i++) attack('时停·再动', 10)
        break
      case 4:
        attack('功德金莲', 11.4)
        break
      default:
        if (foe <= 24) hit('self', '大道·归墟斩灭', foe, true)
        else hit('self', '大道·破甲真伤', 4 + scale * (11 + 5 * roll()))
    }
    if (!foe) break
    if (style === 4 && roll() < 0.36) {
      hit('enemy', '功德护体·闪避', 0)
      continue
    }
    const crit = roll() < 0.15
    const incoming = ((13 + roll() * 6.8) * (crit ? 1.6 : 1)) / scale
    const skill = ['裂空爪', '震魂啸', '焚天劫火'][(turn - 1) % 3]!
    hit('enemy', skill, incoming * (style === 1 ? 0.69 : 1), crit)
    if (style === 1 && hp) hit('self', '太极图·借力返震', Math.max(1, incoming * 0.29 * scale))
  }
  return { won: foe === 0, rounds }
}
