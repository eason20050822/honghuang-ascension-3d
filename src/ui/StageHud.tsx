import { useState } from 'react'
import type { UI } from '../types/ui'
import { realm, places, worldTypes, stats } from '../engine/gameLoop'
import { enemies, laws, styles } from '../data'
import { Lock, Compass, ChevronLeft, ChevronRight, Swords, Orbit, Globe, ChevronDown } from 'lucide-react'
export function StageHud(u: UI) {
  const { s, act, open, stage, go, selected, pick, battle, round } = u
  const [logs, show] = useState(false)
  const ep = realm(s).epoch
  const done = !battle || round === battle.rounds.length - 1
  const last = battle?.rounds[round]
  const next = enemies[Math.min(s.boss, enemies.length - 1)]
  const place = places[selected] || places[0],
    law = laws[selected] || laws[0]
  const w = s.worlds[selected]
  return (
    <>
      <section className="stage-note pane">
        {stage === 1 && (
          <>
            <h3>
              <Compass />
              九州行记
            </h3>
            <p>
              已游历 {s.visited.length} / {places.length} 处胜境
            </p>
            <p className="scene-tip">轻点山河间的地标，御风前往。拖动可环顾九州。</p>
            <button onClick={() => open('encounter')}>
              地标名录 <ChevronRight />
            </button>
          </>
        )}
        {stage === 2 && (
          <>
            <h3>
              <Swords />
              {styles[s.style]}
            </h3>
            <p>
              {stats(s).harmony} 件同脉法宝 · 胜 {s.boss} 关
            </p>
            <p className="scene-tip">{next[4]}</p>
            <button onClick={() => open('bag')}>
              更换法宝 <ChevronRight />
            </button>
          </>
        )}
        {stage === 3 && (
          <>
            <h3>
              <Orbit />
              三千大道
            </h3>
            <p>
              领悟 {s.laws.length} / 120　融合 {s.fused.length} / 24
            </p>
            <p className="scene-tip">点亮相邻星辰，牵引金色星轨。第六纪可融合至高大道。</p>
            <button onClick={() => open('stars')}>
              法则星谱 <ChevronRight />
            </button>
          </>
        )}

        {stage === 4 && (
          <>
            <h3>
              <Globe />
              万界本源
            </h3>
            <p>
              本源 {s.source}　鸿蒙紫气 {s.qi}
            </p>
            <p className="scene-tip">选择主导法则，开辟一界。待星火聚为圣人，即可收割本源。</p>
            <button onClick={() => open('worlds')}>
              诸天图册 <ChevronRight />
            </button>
          </>
        )}
      </section>
      {stage === 2 && battle && (
        <div className="hp">
          <span>
            我方 {last?.hp ?? 100}%<i style={{ width: (last?.hp ?? 100) + '%' }} />
          </span>
          <span>
            {battle.name} {last?.foe ?? 100}%<i style={{ width: (last?.foe ?? 100) + '%' }} />
          </span>
        </div>
      )}
      <section className="stage-actions pane">
        {stage === 1 && (
          <>
            <button onClick={() => pick((selected + places.length - 1) % places.length)} title="上一处">
              <ChevronLeft />
            </button>
            <h3>{place[0]}</h3>
            <button onClick={() => pick((selected + 1) % places.length)} title="下一处">
              <ChevronRight />
            </button>
            <button className="main-action" onClick={() => open('encounter')}>
              探访秘境
            </button>
          </>
        )}
        {stage === 2 && (
          <>
            <h3>{done ? (s.boss >= enemies.length ? '诸敌尽破' : next[0]) : (last?.skill ?? '凝气')}</h3>
            <button className="main-action" disabled={!done} onClick={() => act('fight')}>
              <Swords />
              {done ? '开始斗法' : '交战中'}
            </button>
            {ep >= 8 && (
              <button disabled={!done} onClick={() => act('tower')}>
                虚无塔 {s.tower + 1} 层
              </button>
            )}
            {battle && (
              <button onClick={() => show(!logs)}>
                战报 <ChevronDown />
              </button>
            )}
            {battle && logs && (
              <div className="roundlog">
                {battle.rounds
                  .slice(0, round + 1)
                  .reverse()
                  .map((h, i) => (
                    <p key={i}>
                      {h.actor === 'self' ? '我方' : battle.name} · {h.skill}　{h.crit ? '暴击 ' : ''}
                      {h.damage}
                    </p>
                  ))}
              </div>
            )}
          </>
        )}

        {stage === 3 && (
          <>
            <h3 style={{ color: law[2] }}>{law[0]}法则</h3>
            <button
              className="main-action"
              onClick={() => (s.laws.includes(selected) ? open('stars') : act('law', selected))}
            >
              {s.laws.includes(selected) ? '已点亮 · 星谱' : '点亮 · 10 道韵'}
            </button>
            <button onClick={() => open('stars')}>融合大道</button>
          </>
        )}
        {stage === 4 &&
          (ep < 7 ? (
            <>
              <h3>
                <Lock />
                第七纪 · 鸿蒙纪元开启
              </h3>
              <button className="main-action" onClick={() => go(0)}>
                返回修炼
              </button>
            </>
          ) : (
            <>
              {w && <h3>{worldTypes[w.type][0]}</h3>}
              <button className="main-action" onClick={() => open('worlds')}>
                开辟子洪荒
              </button>
              {w && <button onClick={() => act('harvest', selected)}>收割 {Math.floor(w.bank)}</button>}
            </>
          ))}
      </section>
    </>
  )
}
