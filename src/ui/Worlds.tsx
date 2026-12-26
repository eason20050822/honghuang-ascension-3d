import { useState } from 'react'
import { realm, worldTypes } from '../engine/gameLoop'
import type { UI } from '../types/ui'

const yieldPerCycle = (type: number) => 1 + type * 0.2

export function Worlds(u: UI) {
  const { s, act, selected, pick } = u
  const count = s.worlds.length
  const unlocked = realm(s).epoch >= 7
  const [law, setLaw] = useState(s.worlds[selected]?.type ?? 0)
  const [name, story, tint] = worldTypes[law]
  const full = count >= 12

  function create() {
    act('world', law)
    if (u.stage === 4) pick(count)
  }

  return (
    <div className="stack">
      {unlocked ? (
        <div className="row">
          <h3>掌中诸界 · {count} / 12</h3>
          <div className="actions">
            <span className="mint">道韵 {Math.floor(s.dao)}</span>
            <span className="gold">本源 {s.source}</span>
            <span style={{ color: '#ddb4ff' }}>鸿蒙紫气 {s.qi}</span>
          </div>
        </div>
      ) : (
        <div className="card stack">
          <h3>第七纪 · 鸿蒙初境开启</h3>
          <p>你尚在第 {realm(s).epoch} 纪。踏入鸿蒙初境后，每花 50 道韵可开辟一界，掌中最多容纳十二界。</p>
          <div className="actions">
            <button className="primary" onClick={() => u.go(0)}>
              返回修炼
            </button>
            <button onClick={() => u.open('journey')}>查看修行录</button>
          </div>
        </div>
      )}

      <div className="card stack">
        <div className="row">
          <h4>{unlocked && !full ? '择主律，开天地' : '四方主律'}</h4>
          <span style={{ color: tint }}>每 15 秒凝聚 {yieldPerCycle(law)} 本源</span>
        </div>
        <div className="actions">
          {worldTypes.map(([title, , color], i) => (
            <button
              key={title}
              aria-pressed={i === law}
              className={i === law ? 'active' : ''}
              onClick={() => setLaw(i)}
            >
              <span style={{ color }}>{title}</span>
            </button>
          ))}
        </div>
        <p>{story}</p>
        {unlocked &&
          (full ? (
            <span className="gold">掌中十二界已满</span>
          ) : (
            <div className="actions">
              <button className="primary" disabled={s.dao < 50} onClick={create}>
                开辟{name} · 50 道韵
              </button>
              {s.dao < 50 && (
                <button onClick={() => act('breath')}>吐纳 · 还差 {Math.ceil(50 - s.dao)} 道韵</button>
              )}
            </div>
          ))}
      </div>
      <p className="muted">
        演化满 15 秒，首位圣人出世。每收割 1 本源可补足本阶修为的 5%，修满为止。诸界累计每收 3 本源，凝成 1
        缕鸿蒙紫气。
      </p>

      {unlocked && count > 0 && (
        <>
          <div className="row">
            <h3>诸天图册</h3>
            <span className="muted">可免费更换主律，保留界龄和本源。</span>
          </div>
          <div className="grid2">
            {s.worlds.map(({ type, age, bank }, i) => {
              const color = worldTypes[type][2]
              const saints = age < 15 ? 0 : Math.min(8, 1 + Math.floor((age - 15) / 90))
              const n = Math.floor(bank)
              const purple = Math.floor((s.source + n) / 3) - Math.floor(s.source / 3)
              const wait = Math.ceil(((1 - bank + n) * 15) / yieldPerCycle(type) / s.speed)
              const extra = [
                n >= 3 ? '本体 +' + Math.floor(n / 3) + ' 级' : '单次满 3 本源可强化本体',
                '功德 +' + n * 8,
                '道韵 +' + n * 4,
                '界龄增长 ×2',
              ][type]
              return (
                <div className={'card stack' + (u.stage === 4 && selected === i ? ' active' : '')} key={i}>
                  <div className="row">
                    <h4 style={{ color }}>第 {i + 1} 界</h4>
                    <button
                      onClick={() => {
                        u.go(4)
                        pick(i)
                      }}
                    >
                      观界
                    </button>
                  </div>
                  <select
                    aria-label={'第 ' + (i + 1) + ' 界主律'}
                    value={type}
                    onChange={(e) => act('change', Number(e.target.value), i)}
                  >
                    {worldTypes.map(([title], j) => (
                      <option key={title} value={j}>
                        {title}
                      </option>
                    ))}
                  </select>
                  <div className="row">
                    <span>界龄 {Math.floor(age)} 秒</span>
                    <span className="pill">{saints ? '圣人 ' + saints + ' 位' : '生灵初现'}</span>
                  </div>
                  <div style={{ height: 4, background: '#04141f', borderRadius: 4, overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: (bank - n) * 100 + '%', background: color }} />
                  </div>
                  <span className="muted">
                    {n ? '紫气 +' + purple + ' · ' + extra : '约 ' + wait + ' 秒后凝成 1 本源'}
                  </span>
                  <button className={n ? 'primary' : ''} disabled={!n} onClick={() => act('harvest', i)}>
                    {n ? '收割 ' + n + ' 本源' : '本源凝聚中'}
                  </button>
                </div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
