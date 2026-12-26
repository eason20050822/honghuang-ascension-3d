import { useState } from 'react'
import { npcs } from '../data'
import type { UI } from '../types/ui'

const roster = npcs.map(([name, title, , , gift], id) => ({ id, name, keywords: [name, title, gift].join(' ') }))
const find = (text: string) => roster.filter((n) => n.keywords.includes(text.trim()))

export function Social(u: UI) {
  const { s, act } = u
  const [id, select] = useState(() => (npcs[u.selected] ? u.selected : 0))
  const [query, search] = useState('')
  const [confirming, confirmWar] = useState(false)
  const matches = find(query)
  const [name, title, greeting, bio, gift] = npcs[id]
  const favor = s.npc[id]
  const master = s.master === id,
    ally = s.ally === id
  const fighting = !!u.battle && u.round < u.battle.rounds.length - 1

  function visit(next: number) {
    select(next)
    search('')
    confirmWar(false)
  }

  function filter(text: string) {
    search(text)
    const results = find(text)
    if (results.length && !results.some((n) => n.id === id)) select(results[0].id)
    confirmWar(false)
  }

  return (
    <div className="stack">
      <div className="row">
        <span className="gold">
          洪荒大能 · {matches.length} / {npcs.length}
        </span>
        <span>
          灵石 {Math.floor(s.stone)}　道韵 {Math.floor(s.dao)}
        </span>
      </div>
      <div className="grid2">
        <input
          type="search"
          aria-label="查找大能"
          placeholder="搜姓名、称号或心仪之物"
          value={query}
          onChange={(e) => filter(e.target.value)}
        />
        <select
          aria-label="选择大能"
          disabled={!matches.length}
          value={matches.length ? id : ''}
          onChange={(e) => visit(Number(e.target.value))}
        >
          {!matches.length && <option value="">查无此人</option>}
          {matches.map((n) => (
            <option value={n.id} key={n.id}>
              {n.name} · 好感 {s.npc[n.id]}
            </option>
          ))}
        </select>
      </div>
      {(s.master >= 0 || s.ally >= 0) && (
        <div className="actions">
          {s.master >= 0 && (
            <button className={master ? 'active' : ''} onClick={() => visit(s.master)}>
              师尊 · {npcs[s.master][0]}
            </button>
          )}
          {s.ally >= 0 && (
            <button className={ally ? 'active' : ''} onClick={() => visit(s.ally)}>
              助战 · {npcs[s.ally][0]}
            </button>
          )}
        </div>
      )}
      {!matches.length ? (
        <button onClick={() => visit(id)}>清空搜索，查看众仙</button>
      ) : (
        <>
          <div className="card stack">
            <div className="row">
              <div className="actions">
                <h3>{name}</h3>
                <span className="muted">{title}</span>
              </div>
              <span className={favor < 0 ? 'danger' : 'pill'}>
                {favor < 0 ? '结怨 · ' : ''}好感 {favor}
              </span>
            </div>
            <p>“{greeting}”</p>
            <p className="muted">{bio}</p>
            <div className="grid2">
              <button className="primary" disabled={s.stone < 30} onClick={() => act('gift', id)}>
                赠礼 · {gift}
                <br />
                30 灵石 · 好感 +15
              </button>
              <button disabled={s.stone < 20} onClick={() => act('study', id)}>
                听道 · 20 灵石
                <br />
                好感 +3 · 道韵 +6 · 修为 +10 秒
              </button>
              <button disabled={ally || favor < 30} onClick={() => act('ally', id)}>
                {ally ? '已助战' : s.ally >= 0 ? '更换助战' : '邀请助战'} · 战力加成 +25%
                <br />需 30 好感
              </button>
              <button disabled={master || favor < 45} onClick={() => act('master', id)}>
                {master ? '已拜师' : s.master >= 0 ? '改拜师尊' : '拜师'} · 修炼加成 +20%
                <br />需 45 好感
              </button>
            </div>
          </div>
          <div className="card stack">
            <div className="row">
              <h4>斗法恩怨</h4>
              <span className="muted">与众仙共交手 {s.duels} 场</span>
            </div>
            <p className="muted">胜得法宝一件、35 灵石、10 功德与 4 道韵。开战得胜，法宝至少有 25 道禁制。</p>
            {confirming ? (
              <div className="stack">
                <p className="danger">
                  与{name}开战，无论胜负，好感将降至 {Math.max(-100, favor - 40)}。
                  {(master || ally) && '你与对方的师徒或助战关系也会解除。'}
                </p>
                <div className="actions">
                  <button className="danger" disabled={fighting} onClick={() => act('revenge', id)}>
                    确认开战
                  </button>
                  <button onClick={() => confirmWar(false)}>收手</button>
                </div>
              </div>
            ) : (
              <div className="actions">
                <button disabled={fighting} onClick={() => act('duel', id)}>
                  切磋 · 好感胜 +6 / 败 +2
                </button>
                <button disabled={fighting} className="danger" onClick={() => confirmWar(true)}>
                  开战 · 好感 −40
                </button>
              </div>
            )}
            {fighting && <span className="muted">当前斗法结束后可再约战。</span>}
          </div>
        </>
      )}
    </div>
  )
}
