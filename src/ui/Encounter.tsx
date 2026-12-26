import type { UI } from '../types/ui'
import { places } from '../data/world'
import { npcs, chapters } from '../data'

export function Encounter({ s, act, pick, selected, go, stage, open }: UI) {
  const p = places[selected] || places[0]
  const broken = s.story >= 143 && selected === 0
  const chapter = Math.min(7, Math.floor(s.story / 26))
  return (
    <div className="stack">
      <div className="card stack">
        <div className="row">
          <h3>{p[0]}</h3>
          <span className="pill">{s.visited.includes(selected) ? '已探访' : '初至'}</span>
        </div>
        <p>{broken ? '天柱已断，山巅倾落在半空。五彩石织成的光幕兜住倒悬的天河。' : p[4]}</p>
        <p className="muted">探索消耗 15 灵石，可得灵草、星砂与随机机缘。首次到访另得 20 功德。</p>
        <div className="actions">
          <button className="primary" onClick={() => act('seek', selected)}>
            探索秘境
          </button>
          <button
            onClick={() => {
              open('social')
            }}
          >
            拜访{npcs[p[5]][0]}
          </button>
          <button onClick={() => open('story')}>{chapters[chapter]}</button>
        </div>
      </div>
      <h3>
        地标名录 · {s.visited.length} / {places.length}
      </h3>
      <div className="actions">
        {places.map(([name], i) => (
          <button
            key={name}
            className={selected === i ? 'active' : ''}
            onClick={() => {
              if (stage !== 1) go(1)
              pick(i)
            }}
          >
            {s.visited.includes(i) ? '✦ ' : ''}
            {name}
          </button>
        ))}
      </div>
      <button onClick={() => open('')}>返回山河图</button>
    </div>
  )
}
