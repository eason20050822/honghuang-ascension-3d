import { useState } from 'react'
import { laws, levels, origins } from '../data'
import { fresh } from '../engine/gameLoop'
import type { UI } from '../types/ui'

const gifts = [
  '每次获得功德类奇遇奖励时，得 120 功德。功德越多，渡劫越稳。',
  '修炼速度起步 ×1.4，洞府每升一级再加 0.04 倍。离线收益 +50%，寻宝可养本体。',
  '施展诛仙剑阵时战力 +45%。续写身世能增进与截教同门的情谊。',
  '可吞噬法宝提升本命品阶。每升一阶，修炼速度 +1%，战力 +2%。',
  '前三纪修炼速度与战力 ×0.75，第四纪恢复如常，第五纪起 ×3。开局自选一道法则。',
]
const rewards = [
  '功德 +120',
  '法宝一件（25 至 49 道禁制）',
  '道韵 +30，截教同门好感 +5',
  '灵石 +160，本命品阶 +5',
  '修为 +半阶（至多补满本阶）',
]
const fragments = ['修炼速度 ×1.5', '道韵收益 +100%', '战力 +50%']
const tabs = ['开局选择', '天赋树', '专属剧情']

export function Identity(u: UI) {
  const { s } = u
  const [tab, setTab] = useState(0)
  const [choice, choose] = useState(-1)
  const [fragment, setFragment] = useState(-1)
  const current = origins[s.origin]
  const selected = origins[choice]
  const hiddenOpen = s.unlocked || s.lives > 0
  const next = current.story[s.tales]
  const remaining = s.tales * 3 - s.level
  const canStart = !!selected && (choice !== 4 || (hiddenOpen && fragment >= 0 && fragment < 3))

  function restart() {
    if (!canStart) return
    const { quality, lives, unlocked, legacy, endings, fruits } = s
    const game = fresh(choice)
    if (choice === 4) {
      game.fragment = fragment
      game.laws = [fragment]
    }
    u.replace({ ...game, quality, lives, unlocked, legacy: [...legacy], endings: [...endings], fruits })
    u.notify('你以「' + selected.name + '」之身入世。')
  }

  return (
    <div className="stack">
      <div className="tabs">
        {tabs.map((title, i) => (
          <button
            key={title}
            className={tab === i ? 'active' : ''}
            aria-pressed={tab === i}
            onClick={() => {
              setTab(i)
              choose(-1)
            }}
          >
            {title}
          </button>
        ))}
      </div>
      <div className="row">
        <h3>{current.name}</h3>
        <span className="pill">
          {s.origin === 4
            ? laws[s.fragment][0] + '残律'
            : s.origin === 3
              ? '本命 ' + s.body + ' 阶'
              : current.title}
        </span>
      </div>

      {tab === 0 &&
        (!selected ? (
          <>
            <p className="muted">选择出身可预览开局。确认重开前，本世进度不变。</p>
            <div className="grid2">
              {origins.map((origin, i) => {
                const locked = i === 4 && !hiddenOpen
                return (
                  <button
                    key={i}
                    className={'card stack' + (s.origin === i ? ' active' : '')}
                    disabled={locked}
                    onClick={() => {
                      choose(i)
                      setFragment(-1)
                    }}
                  >
                    <span className="row">
                      <strong className="gold">{origin.name}</strong>
                      <span className="pill">{locked ? '未解锁' : s.origin === i ? '本世' : '预览'}</span>
                    </span>
                    <span>{gifts[i]}</span>
                    {locked && (
                      <span className="gold">
                        达到{levels[90].realm} · {levels[90].step}，或完成一次轮回即可解锁。
                      </span>
                    )}
                  </button>
                )
              })}
              <div className="card stack">
                <h4>万古轮回</h4>
                <span className="muted">
                  已轮回 {s.lives} 次 · 道果 {s.fruits} 枚
                </span>
                <button onClick={() => u.open('legacy')}>查看轮回与传承</button>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="card stack">
              <h3>新生 · {selected.name}</h3>
              <p>{selected.intro}</p>
              <h4>{selected.title}</h4>
              <p className="mint">{gifts[choice]}</p>
              {choice === 4 && (
                <>
                  <span>择一道残律，入世即点亮对应法则。</span>
                  <div className="actions">
                    {fragments.map((effect, i) => (
                      <button
                        key={i}
                        className={fragment === i ? 'active' : ''}
                        aria-pressed={fragment === i}
                        onClick={() => setFragment(i)}
                      >
                        {laws[i][0]} · {effect}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
            <div className="card stack">
              <strong className="danger">重开将覆盖本世存档，清空修为、物品、天赋和剧情进度。</strong>
              <span className="muted">
                保留轮回次数、传承、道果、已收录结局与身份解锁状态。重开不计轮回，也不发放道果。
              </span>
              <div className="actions">
                <button onClick={() => choose(-1)}>返回选择</button>
                <button disabled={!canStart} className="danger" onClick={restart}>
                  确认重开
                </button>
              </div>
            </div>
          </>
        ))}

      {tab === 1 && (
        <>
          <div className="row">
            <strong className="mint">道韵 {Math.floor(s.dao)}</strong>
            <span className="muted">
              已点亮 {s.talents.length} / {current.talents.length} · 两脉可分别修习
            </span>
          </div>
          <div className="grid2">
            {['左脉', '右脉'].map((branch, b) => (
              <div className="stack" key={branch}>
                {current.talents.map(([name, desc], i) => {
                  if (i % 2 !== b) return null
                  const rank = Math.floor(i / 2)
                  const cost = 10 + rank * 15
                  const learned = s.talents.includes(i)
                  const blocked = i > 1 && !s.talents.includes(i - 2)
                  return (
                    <div key={i} className={'card stack' + (learned ? ' active' : '')}>
                      <div className="row">
                        <h4>{name}</h4>
                        <small>
                          {branch} · {rank + 1} 重
                        </small>
                      </div>
                      <span className="muted">{desc}</span>
                      {learned ? (
                        <span className="mint">已点亮</span>
                      ) : (
                        <button disabled={blocked || s.dao < cost} onClick={() => u.act('talent', i)}>
                          {blocked ? '先学「' + current.talents[i - 2][0] + '」' : '点亮 · ' + cost + ' 道韵'}
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        </>
      )}

      {tab === 2 && (
        <>
          <div className="row">
            <h4>{current.title}</h4>
            <span className="pill">
              已历 {s.tales} / {current.story.length} 章
            </span>
          </div>
          {next ? (
            <div className="card stack">
              <h3>
                第 {s.tales + 1} 章 · {next[0]}
              </h3>
              {s.tales === 0 && <p className="muted">{current.intro}</p>}
              {remaining <= 0 && <p>{next[1]}</p>}
              <span className="mint">{rewards[s.origin]}，修炼速度 +3.5%</span>
              <button className="primary" disabled={remaining > 0} onClick={() => u.act('tale')}>
                {remaining > 0 ? '再突破 ' + remaining + ' 阶解锁' : '续写身世 · 领取本章奖励'}
              </button>
            </div>
          ) : (
            <p className="gold">此卷已完。十二章身世共为你增添 42% 修炼速度。</p>
          )}
          {s.tales > 0 && (
            <details className="card">
              <summary>回看前尘 · 已历 {s.tales} 章</summary>
              {current.story.slice(0, s.tales).map(([name, text], i) => (
                <div key={i}>
                  <h4>
                    第 {i + 1} 章 · {name}
                  </h4>
                  <p>{text}</p>
                </div>
              ))}
            </details>
          )}
        </>
      )}
    </div>
  )
}
