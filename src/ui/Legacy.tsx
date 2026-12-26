import { useState } from 'react'
import { enemies, laws, levels, origins } from '../data'
import { earning, realm } from '../engine/gameLoop'
import type { UI } from '../types/ui'

const branches = [
  ['聚灵', '修炼速度', 20],
  ['破军', '战力', 15],
  ['护道', '渡劫成功率', 3],
  ['生财', '灵石产速', 25],
] as const
const gifts = [
  '功德类奇遇可得 120 功德。',
  '初始修炼速度 ×1.4，离线收益 +50%。',
  '施展诛仙剑阵时，战力 +45%。',
  '吞噬法宝提升本命品阶，修炼与战力一同增长。',
  '前三纪修炼速度与战力 ×0.75，第四纪恢复，第五纪起 ×3。',
]
const fragments = ['修炼速度 ×1.5', '道韵产速 +100%', '战力 +50%']

export function Legacy(u: UI) {
  const { s, act } = u
  const [mode, setMode] = useState<'choose' | 'confirm' | 'tree'>('choose')
  const [origin, setOrigin] = useState(s.origin)
  const [fragment, setFragment] = useState(-1)
  const unlocked = s.unlocked || s.lives > 0
  const ready = origin !== 4 || (unlocked && fragment >= 0 && fragment < fragments.length)
  const gain = earning(s)
  const current = realm(s)
  const fighting = !!u.battle && u.round < u.battle.rounds.length - 1
  const towerOpen = current.epoch >= 8

  if (mode === 'confirm')
    return (
      <div className="stack">
        <h3>
          第 {s.lives + 1} 次轮回 · {origins[origin].name}
        </h3>
        <div className="card stack">
          <span>
            今生 · {origins[s.origin].name} · {current.realm} {current.step}
          </span>
          <span>
            来世 · {origins[origin].name}
            {origin === 4 && ' · ' + laws[fragment][0] + '残律'}
          </span>
          <strong className="gold">
            轮回道果 {s.fruits} → {s.fruits + gain} 枚（本次 +{gain}）
          </strong>
          {!unlocked && <span className="mint">转世后解锁「{origins[4].name}」。</span>}
        </div>
        <p className="danger">
          确认后将覆盖本世存档。境界、资源、装备、天赋、法则、剧情、仙缘、宗门、世界和塔层进度都会重置。
        </p>
        <p className="mint">保留轮回次数、道果、永久强化、已收录的结局和已解锁的出身。</p>
        <div className="actions">
          <button autoFocus onClick={() => setMode('choose')}>
            暂不转世
          </button>
          <button
            className="danger"
            disabled={!ready}
            onClick={() => act('rebirth', origin, origin === 4 ? fragment : 0)}
          >
            确认转世
          </button>
        </div>
      </div>
    )

  return (
    <div className="stack">
      <div className="row">
        <span>
          已轮回 {s.lives} 次 · {origins[s.origin].name}
        </span>
        <strong className="gold" aria-live="polite">
          轮回道果 {s.fruits} 枚
        </strong>
      </div>
      <div className="tabs">
        <button
          className={mode === 'choose' ? 'active' : ''}
          aria-pressed={mode === 'choose'}
          onClick={() => setMode('choose')}
        >
          转世投生
        </button>
        <button
          className={mode === 'tree' ? 'active' : ''}
          aria-pressed={mode === 'tree'}
          onClick={() => setMode('tree')}
        >
          永久强化
        </button>
      </div>
      {mode === 'choose' ? (
        <>
          <div className="row">
            <h3>择来世出身</h3>
            <span className="pill">此刻转世 · 道果 +{gain}</span>
          </div>
          <span className="muted">随时可转世。每突破 5 阶、每闯过 3 层虚无塔，转世时各得 1 枚道果。</span>
          <div className="actions">
            {origins.map(({ name }, i) => (
              <button
                key={name}
                className={origin === i ? 'active' : ''}
                aria-pressed={origin === i}
                disabled={i === 4 && !unlocked}
                onClick={() => setOrigin(i)}
              >
                {name}
                {i === 4 && !unlocked ? ' · 未解锁' : ''}
              </button>
            ))}
          </div>
          {!unlocked && (
            <span className="gold">
              先以任一普通出身转世一次，或修至{levels[90].realm} · {levels[90].step}，即可选择魔神残魂。
            </span>
          )}
          <div className="card stack">
            <h4>{origins[origin].title}</h4>
            <span className="mint">{gifts[origin]}</span>
            {origin === 4 && (
              <>
                <span>择一道残律，入世即点亮对应法则。</span>
                <div className="actions">
                  {fragments.map((bonus, i) => (
                    <button
                      key={i}
                      className={fragment === i ? 'active' : ''}
                      aria-pressed={fragment === i}
                      onClick={() => setFragment(i)}
                    >
                      {laws[i][0]} · {bonus}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
          <span className="muted">重置本世进度，保留道果、永久强化与已收录结局。</span>
          <button className="primary" disabled={!ready} onClick={() => setMode('confirm')}>
            {ready ? '准备转世 · ' + origins[origin].name : '请先选择残律'}
          </button>
        </>
      ) : (
        <>
          <p className="muted">四脉可分别修习，强化立即生效，生生世世保留。每完成一卷量劫也可获得 1 枚道果。</p>
          <div className="grid2">
            {branches.map(([name, stat, step], i) => {
              const level = s.legacy[i],
                cost = level + 1,
                full = level >= 20
              const unit = i === 2 ? ' 个百分点' : '%'
              return (
                <div key={name} className="card stack">
                  <div className="row">
                    <h4>{name}</h4>
                    <span className="pill">{level} / 20 重</span>
                  </div>
                  <span className="mint">
                    {stat} +{level * step}
                    {!full && ' → +' + cost * step}
                    {unit}
                  </span>
                  <button disabled={full || s.fruits < cost} onClick={() => act('legacy', i)}>
                    {full ? '已圆满' : '提升一重 · ' + cost + ' 枚道果'}
                  </button>
                </div>
              )
            })}
          </div>
        </>
      )}
      <div className="card stack">
        <div className="row">
          <h4>虚无塔 · 已过 {s.tower} 层</h4>
          <button disabled={!towerOpen || fighting} onClick={() => act('tower')}>
            {!towerOpen ? '第八纪开启' : fighting ? '斗法中' : '挑战第 ' + (s.tower + 1) + ' 层'}
          </button>
        </div>
        <span className="muted">
          {towerOpen && '守塔者 · ' + enemies[s.tower % enemies.length][0] + '。'}每过一层即得 1 枚道果，再过{' '}
          {3 - (s.tower % 3)} 层可多结算 1 枚转世道果。
        </span>
      </div>
    </div>
  )
}
