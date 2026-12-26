import { useState } from 'react'
import { laws, fusions } from '../data'
import { links, realm } from '../engine/gameLoop'
import type { UI } from '../types/ui'

const effects = ['修炼速度 +4%', '战力 +6%', '灵石产量 +10%', '道韵产量 +6%']
const stars = laws.map(([name, desc, , type], id) => ({
  id,
  name,
  terms: [name, desc, effects[type]].join(' '),
}))
const paths = fusions.map(({ name, a, b }, id) => ({
  id,
  name,
  terms: [name, laws[a][0], laws[b][0]].join(' '),
}))

export function Stars(u: UI) {
  const { s, act } = u
  const [merging, setMerging] = useState(false)
  const [query, search] = useState('')
  const [star, selectStar] = useState(u.stage === 3 && laws[u.selected] ? u.selected : 0)
  const [path, selectPath] = useState(0)
  const select = merging ? selectPath : selectStar
  const matches = (merging ? paths : stars).filter((item) => item.terms.includes(query.trim()))
  const index = Math.max(
    0,
    matches.findIndex((item) => item.id === (merging ? path : star)),
  )
  const size = merging ? 8 : 10,
    page = Math.floor(index / size),
    pages = Math.ceil(matches.length / size)
  const id = matches[index]?.id ?? 0
  const owned = merging ? s.fused : s.laws
  const [name, desc, color, type] = laws[id]
  const recipe = fusions.findIndex((f) => f.a === id || f.b === id)
  const fusion = fusions[merging ? id : path]
  const ready = s.laws.includes(fusion.a) && s.laws.includes(fusion.b)
  const unlocked = realm(s).epoch >= 6

  function switchTab(merge: boolean, target?: number) {
    search('')
    setMerging(merge)
    if (target !== undefined) (merge ? selectPath : selectStar)(target)
  }

  return (
    <div className="stack">
      <div className="tabs">
        <button className={!merging ? 'active' : ''} onClick={() => switchTab(false)}>
          法则星谱 {s.laws.length}/{laws.length}
        </button>
        <button className={merging ? 'active' : ''} onClick={() => switchTab(true)}>
          融合大道 {s.fused.length}/{fusions.length}
        </button>
        <span className="gold" style={{ marginLeft: 'auto' }}>
          道韵 {Math.floor(s.dao)}
        </span>
      </div>
      <div className="grid2">
        <input
          type="search"
          aria-label={merging ? '检索大道' : '检索法则'}
          placeholder={merging ? '搜大道名称或前置法则' : '搜法则名称、描述或加成'}
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        {!!matches.length && (
          <div className="row">
            <button disabled={!page} onClick={() => select(matches[(page - 1) * size].id)}>
              上一页
            </button>
            <span className="muted">
              {page + 1} / {pages} 页
            </span>
            <button disabled={page + 1 >= pages} onClick={() => select(matches[(page + 1) * size].id)}>
              下一页
            </button>
          </div>
        )}
      </div>
      {!matches.length ? (
        <button onClick={() => search('')}>未找到匹配项，清空搜索</button>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(108px,1fr))', gap: 8 }}>
            {matches.slice(page * size, (page + 1) * size).map((item) => (
              <button
                key={item.id}
                aria-pressed={id === item.id}
                className={id === item.id ? 'active' : ''}
                onClick={() => select(item.id)}
              >
                {owned.includes(item.id) && <span className="gold">✓ </span>}
                {item.name}
              </button>
            ))}
          </div>
          {merging ? (
            <div className="card stack">
              <div className="row">
                <h3>{fusion.name}</h3>
                <span className="mint">修炼速度 +14% · 战力 +17%</span>
              </div>
              <p>{fusion.desc}</p>
              <div className="actions">
                <span className="muted">前置法则</span>
                {[fusion.a, fusion.b].map((i) => (
                  <button key={i} onClick={() => switchTab(false, i)}>
                    {laws[i][0]} · {s.laws.includes(i) ? '已点亮' : '去点亮'}
                  </button>
                ))}
              </div>
              <div className="actions">
                {s.fused.includes(id) ? (
                  <span className="pill">已融合</span>
                ) : (
                  <>
                    <button
                      className="primary"
                      disabled={!ready || !unlocked || s.dao < 30}
                      onClick={() => act('fuse', id)}
                    >
                      融合 · 30 道韵
                    </button>
                    <span className="muted">
                      {!unlocked
                        ? '第六纪开启融合'
                        : !ready
                          ? '先点亮两条前置法则'
                          : s.dao < 30
                            ? '还差 ' + Math.ceil(30 - s.dao) + ' 道韵'
                            : '融合后保留两条法则'}
                    </span>
                  </>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="card stack">
                <div className="row">
                  <h3 style={{ color }}>{name}法则</h3>
                  <span className="mint">{effects[type]}</span>
                </div>
                <p>{desc}</p>
                <div className="actions">
                  {s.laws.includes(id) ? (
                    <span className="pill">已点亮</span>
                  ) : (
                    <button className="primary" disabled={s.dao < 10} onClick={() => act('law', id)}>
                      点亮 · 10 道韵
                    </button>
                  )}
                  <button
                    onClick={() => {
                      u.go(3)
                      u.pick(id)
                    }}
                  >
                    前往聚焦
                  </button>
                  {recipe >= 0 && (
                    <button onClick={() => switchTab(true, recipe)}>查看融合 · {fusions[recipe].name}</button>
                  )}
                </div>
              </div>
              <p className="muted">同一星轨上，每点亮一对相邻法则，修炼速度额外 +1%。已连成 {links(s)} 对。</p>
            </>
          )}
        </>
      )}
    </div>
  )
}
