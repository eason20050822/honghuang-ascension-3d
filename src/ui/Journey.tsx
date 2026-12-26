import { useState } from 'react'
import { epochs, eras, levels, paths } from '../data'
import { cost, realm, chance, maxLevel } from '../engine/gameLoop'
import type { UI } from '../types/ui'
export function Journey({ s, open, go }: UI) {
  const l = realm(s)
  const [e, set] = useState(l.epoch - 1)
  const next = levels[s.level + 1]
  return (
    <div className="stack">
      <div className="card stack">
        <div className="row">
          <h3>
            {l.realm} · {l.step}
          </h3>
          <span className="pill">
            第 {s.level + 1} / {levels.length} 阶
          </span>
        </div>
        <p>{l.poem}</p>
        {s.path >= 0 && <p>证道之路 · {paths[s.path]}</p>}
        {next ? (
          <p className="muted">
            下阶为 {next.realm} · {next.step}，需 {cost(s).format()} 修为。
            {next.index === 0
              ? '渡劫把握 ' + chance(s) + '%，随身护劫丹 ' + s.pills + ' 枚。'
              : '小阶突破必定成功。'}
          </p>
        ) : (
          <p className="gold">万界同源，此心不灭。你已证得唯一真我。</p>
        )}
        <div className="actions">
          {s.level < maxLevel && <button onClick={() => open('alchemy')}>准备护劫丹</button>}
          {l.epoch >= 8 && <button onClick={() => go(2)}>挑战虚无塔</button>}
          <button onClick={() => open('identity')}>身世与天赋</button>
        </div>
      </div>
      <div className="tabs">
        {epochs.map((name, i) => (
          <button className={i === e ? 'active' : ''} key={i} onClick={() => set(i)}>
            {i + 1} · {name}
          </button>
        ))}
      </div>
      {eras[e].map(([name, poem, steps], i) => (
        <div key={i} className={'card ' + (name === l.realm ? 'active' : '')}>
          <div className="row">
            <h3>{name}</h3>
            <small>
              {e + 1 < l.epoch || (e + 1 === l.epoch && i < l.r)
                ? '已圆满'
                : l.realm === name
                  ? '当前境界'
                  : '尚未抵达'}
            </small>
          </div>
          <p className="muted">{poem}</p>
          <div className="actions">
            {steps.split(' ').map((text, j) => (
              <span className={l.realm === name && l.index === j ? 'pill' : 'muted'} key={j}>
                {text}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
