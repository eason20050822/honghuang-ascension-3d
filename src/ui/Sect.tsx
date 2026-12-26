import { useState } from 'react'
import { caves, disciples, realm, sects, stats } from '../engine/gameLoop'
import type { UI } from '../types/ui'

export function Sect(u: UI) {
  const { s, act } = u
  const [choice, choose] = useState(0)
  const [home, scene] = caves[s.cave]
  const next = caves[s.cave + 1],
    cost = 100 * (s.cave + 1)
  const saint = realm(s).epoch >= 4
  const [name, vow] = sects[s.sect < 0 ? choice : s.sect]
  const count = s.disciples
  const [visitor, story] = disciples[count % disciples.length]
  // 会盟以 0 至 99 的整数掷点，严格小于门槛即胜。
  const odds = count ? Math.ceil(Math.min(95, 35 + count * 5 + stats(s).strength * 2)) : 0

  return (
    <div className="stack">
      <div className="row">
        <span className="gold">灵石 {Math.floor(s.stone)}</span>
        <span>道韵 {Math.floor(s.dao)}</span>
        <span>功德 {Math.floor(s.merit)}</span>
      </div>
      <div className="card stack">
        <div className="row">
          <h3>{home}</h3>
          <span className="pill">
            洞府 · {s.cave + 1} / {caves.length}
          </span>
        </div>
        <span className="muted">{scene}</span>
        <span className="mint">
          修炼加成 +{s.cave * 22}% · 灵石产速 +{s.cave * 15}%
        </span>
        {s.origin === 1 && (
          <span className="muted">
            出身修炼倍率 ×{(1.4 + s.cave * 0.04).toFixed(2)}
            {next && '，升级后 ×' + (1.4 + (s.cave + 1) * 0.04).toFixed(2)}
          </span>
        )}
        {next ? (
          <div className="row">
            <span>迁入{next[0]} · 修炼 +22% · 灵石产速 +15%</span>
            <button className="primary" disabled={s.stone < cost} onClick={() => act('cave')}>
              升级洞府 · {cost} 灵石
            </button>
          </div>
        ) : (
          <span className="gold">洞府已臻圆满</span>
        )}
      </div>

      {s.sect < 0 ? (
        <div className="stack">
          <div className="row">
            <h3>圣人立教</h3>
            <span className="pill">{saint ? '已证混元' : '第四纪 · 混元圣人开启'}</span>
          </div>
          <div className="actions">
            {sects.map(([title], id) => (
              <button
                key={title}
                className={choice === id ? 'active' : ''}
                aria-pressed={choice === id}
                onClick={() => choose(id)}
              >
                {title}
              </button>
            ))}
          </div>
          <div className="card stack">
            <h4>{name} · 祖训</h4>
            <span>“{vow}”</span>
            <span className="muted">此生只能立一教。立教后可收徒、传道，参与教派会盟。</span>
            <span className={s.luck > 10 ? 'danger' : 'mint'}>
              立教后气运 {s.luck} → 10，每点气运可提升 0.3% 修炼速度。
            </span>
            <button className="primary" disabled={!saint || s.merit < 100} onClick={() => act('sect', choice)}>
              创立{name} · 100 功德
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="card stack">
            <div className="row">
              <h3>{name}</h3>
              <span className="pill">
                门下 {count} 人 · 气运 {s.luck}
              </span>
            </div>
            <span className="muted">“{vow}”</span>
            <span className="mint">
              修炼 +{(s.luck * 0.3).toFixed(1)}% · 战力 +{count * 3}% · 道韵产速 +{count * 2}%
            </span>
          </div>
          <div className="card stack">
            <div className="row">
              <h4>山门求道 · {visitor}</h4>
              <button className="primary" disabled={!saint || s.stone < 100} onClick={() => act('disciple')}>
                收徒 · 100 灵石
              </button>
            </div>
            <span>{story}</span>
            <span className="muted">每收一徒，战力加成 +3%，道韵产速 +2%。</span>
          </div>
          {count === 0 ? (
            <span className="muted">收下首徒，即可开坛传道、争夺气运。</span>
          ) : (
            <>
              <div className="grid2">
                <button disabled={!saint || s.dao < 15} onClick={() => act('preach')}>
                  开坛传道 · 15 道韵
                  <br />
                  <span className="mint">
                    气运 +{count} · 功德 +{count * 5}
                  </span>
                </button>
                <button disabled={!saint || s.merit < 20} onClick={() => act('contest')}>
                  气运争夺 · 20 功德
                  <br />
                  <span className="muted">
                    胜算 {odds}% · 胜 +20 / 败 −{Math.min(3, s.luck)}
                  </span>
                </button>
              </div>
              <details>
                <summary>弟子名录 · 共 {count} 人</summary>
                <div className="grid2">
                  {disciples.slice(0, count).map(([title, bio], id) => {
                    const copies = Math.ceil((count - id) / disciples.length)
                    return (
                      <div className="card" key={title}>
                        <strong className="mint">
                          {title}
                          {copies > 1 && ' × ' + copies}
                        </strong>
                        <p className="muted">{bio}</p>
                      </div>
                    )
                  })}
                </div>
              </details>
            </>
          )}
        </>
      )}
    </div>
  )
}
