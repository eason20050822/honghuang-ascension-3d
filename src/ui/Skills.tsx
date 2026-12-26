import { useMemo, useRef, useState } from 'react'
import { Flame, Shield, Sword, Tornado, Waves, Zap } from 'lucide-react'
import { styles, techniques } from '../data'
import type { UI } from '../types/ui'

const effects = {
  slash: [Sword, '剑斩'],
  wave: [Waves, '气浪'],
  shield: [Shield, '护盾'],
  bolt: [Zap, '雷光'],
  flame: [Flame, '烈焰'],
  spiral: [Tornado, '旋涡'],
} as const
const pageSize = 10
const catalog = techniques.map(([name, desc, color, fx, style], id) => {
  const [Icon, effect] = effects[fx]
  return { id, name, desc, color, Icon, effect, style, cost: 12 + Math.floor(id / 10) * 3 }
})

export function Skills(u: UI) {
  const { s, act } = u
  const [style, setStyle] = useState(-1)
  const [learnedOnly, setLearnedOnly] = useState(false)
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)
  const list = useRef<HTMLDivElement>(null)
  const learned = useMemo(() => new Set(s.skills), [s.skills])
  const matches = useMemo(() => {
    const text = query.trim()
    return catalog.filter(
      (art) =>
        (style < 0 || art.style === style) &&
        (!learnedOnly || learned.has(art.id)) &&
        (!text || [art.name, art.desc, styles[art.style], art.effect].some((word) => word.includes(text))),
    )
  }, [query, style, learnedOnly, learned])
  const pages = Math.max(1, Math.ceil(matches.length / pageSize))
  const current = Math.min(page, pages - 1)
  const active = catalog[s.skill]
  const visible = matches.slice(current * pageSize, (current + 1) * pageSize)
  function turn(next: number) {
    setPage(next)
    list.current?.scrollIntoView({ block: 'start' })
  }
  function reset() {
    setQuery('')
    setStyle(-1)
    setLearnedOnly(false)
    setPage(0)
  }
  const pager = pages > 1 && (
    <div className="actions">
      <button disabled={current === 0} onClick={() => turn(current - 1)}>
        上一页
      </button>
      <select
        aria-label="功法页码"
        style={{ width: 'auto', padding: 7 }}
        value={current}
        onChange={(e) => turn(Number(e.target.value))}
      >
        {Array.from({ length: pages }, (_, i) => (
          <option key={i} value={i}>
            {i + 1} / {pages}
          </option>
        ))}
      </select>
      <button disabled={current === pages - 1} onClick={() => turn(current + 1)}>
        下一页
      </button>
    </div>
  )
  return (
    <div className="stack">
      <div className="row">
        <h3>
          已学 {learned.size} / {catalog.length} 门
        </h3>
        <span className="gold">道韵 {Math.floor(s.dao)}</span>
      </div>
      <div className="card stack">
        <div className="row">
          <h4>{active ? '运转中 · ' + active.name : '尚未运转功法'}</h4>
          <span className="pill">当前流派 · {styles[s.style]}</span>
        </div>
        <div className="actions">
          <span className="mint">已学战力 +{learned.size * 2}%</span>
          {active && <span className="gold">运转战力 +{active.style === s.style ? 30 : 12}%</span>}
        </div>
        <div className="muted">
          每学一门，战力加成累积 2%。修习后立即运转，斗法首击使出此招。每次只能运转一门，已学功法可免费切换。
        </div>
      </div>
      <div className="stack" ref={list}>
        <div className="actions">
          <select
            aria-label="按流派筛选"
            style={{ width: 'auto' }}
            value={style}
            onChange={(e) => {
              setStyle(Number(e.target.value))
              setPage(0)
            }}
          >
            <option value={-1}>全部流派</option>
            {styles.map((name, i) => (
              <option key={name} value={i}>
                {name}
                {s.style === i ? ' · 当前' : ''}
              </option>
            ))}
          </select>
          <button
            aria-pressed={learnedOnly}
            className={learnedOnly ? 'active' : ''}
            onClick={() => {
              setLearnedOnly(!learnedOnly)
              setPage(0)
            }}
          >
            只看已学
          </button>
          <input
            type="search"
            aria-label="搜索功法"
            style={{ flex: '1 1 180px', minWidth: 0 }}
            placeholder="名称、招式描述或特效"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setPage(0)
            }}
          />
        </div>
        <div className="row">
          <span className="muted">共 {matches.length} 门</span>
          {visible.some((art) => !learned.has(art.id) && s.dao < art.cost) && (
            <button onClick={() => act('breath')}>吐纳 · 道韵 +0.35</button>
          )}
          {pager}
        </div>
        {!matches.length && (
          <div className="card row">
            <p>{learnedOnly && !learned.size ? '尚未修习功法。' : '未找到符合条件的功法。'}</p>
            <button onClick={reset}>查看全部</button>
          </div>
        )}
        <div className="grid2">
          {visible.map(({ id, name, desc, Icon, effect, color, style: school, cost }) => {
            const running = id === s.skill
            const known = learned.has(id)
            const same = school === s.style
            return (
              <div
                key={id}
                className={'card stack' + (running ? ' active' : '')}
                style={{
                  borderLeft: '3px solid ' + color,
                  background: 'linear-gradient(125deg,' + color + '15,#0b223476)',
                }}
              >
                <div className="row">
                  <h4 className="actions">
                    <Icon aria-hidden size={21} color={color} />
                    {name}
                  </h4>
                  <small style={{ color }}>首击 · {effect}</small>
                </div>
                <div className="muted" style={{ flex: 1 }}>
                  {desc}
                </div>
                <div className="row">
                  <span className={same ? 'mint' : 'muted'}>
                    {styles[school]}
                    {same ? ' · 同脉' : ''}
                  </span>
                  <span className="gold">运转 +{same ? 30 : 12}%</span>
                </div>
                <div className="row">
                  <span className={known ? 'mint' : 'muted'}>
                    {running ? '运转中' : known ? '已学' : cost + ' 道韵'}
                  </span>
                  <button
                    className={running ? 'active' : known ? '' : 'primary'}
                    disabled={running || (!known && s.dao < cost)}
                    onClick={() => act('skill', id)}
                  >
                    {running ? '已运转' : known ? '免费运转' : '修习并运转'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
        {pager}
      </div>
    </div>
  )
}
