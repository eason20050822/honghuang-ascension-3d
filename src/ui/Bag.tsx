import { useMemo, useRef, useState } from 'react'
import { Axe, Bell, Castle, CircleDot, Disc, Fish, Flower2, Gift, Hammer, ScrollText, Sword } from 'lucide-react'
import { styles, treasures } from '../data'
import { affixes, glossary, powerOf, stats, worn } from '../engine/gameLoop'
import type { UI } from '../types/ui'

const icons = {
  sword: Sword,
  bell: Bell,
  orb: CircleDot,
  pagoda: Castle,
  disc: Disc,
  axe: Axe,
  lotus: Flower2,
  scroll: ScrollText,
}
const sources = [
  ['fish', Fish, '混沌垂钓', 20, 0],
  ['chest', Gift, '秘境开匣', 80, 0],
  ['forge', Hammer, '炼器', 40, 3],
] as const
const effects = ['修炼 +10%', '灵石产出 +15%', '道韵产出 +15%', '渡劫 +3 个百分点', '战力 +8%', '评分 +6']
const grades = ['下品', '中品', '上品', '极品', '至宝']
const gradeColors = ['#cee1e6', '#83ebbb', '#89ccff', '#d5b6ff', '#ffd58a']
const grade = (seal: number) => Math.floor((seal - 1) / 12)
const styleNotes = styles.map((style) => glossary.find(([name]) => name === style)?.[1])
const pageSize = 6

export function Bag(u: UI) {
  const { s, act } = u
  const [mode, setMode] = useState('最新入阁')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)
  const [pending, confirm] = useState<number | null>(null)
  const list = useRef<HTMLDivElement>(null)
  const gear = worn(s),
    { power, harmony } = stats(s)
  const spirit = s.origin === 3
  const consume = spirit ? '吞噬' : '分解'
  const items = useMemo(() => {
    const text = query.trim()
    return s.items
      .filter((item) => {
        const [name, , , , style, art] = treasures[item.id]
        if (mode === '已装备' && !s.equip.includes(item.uid)) return false
        if (mode === '未装备' && s.equip.includes(item.uid)) return false
        if (mode === '同脉法宝' && style !== s.style) return false
        return (
          !text ||
          [name, styles[style], art, affixes[item.affix], grades[grade(item.seal)]].some((word) =>
            word.includes(text),
          )
        )
      })
      .sort((a, b) => (mode === '评分优先' ? powerOf(b) - powerOf(a) || b.uid - a.uid : b.uid - a.uid))
  }, [s.items, s.style, s.equip, query, mode])
  const pages = Math.max(1, Math.ceil(items.length / pageSize))
  const current = Math.min(page, pages - 1)
  function changePage(n: number) {
    setPage(n)
    confirm(null)
    list.current?.scrollIntoView({ block: 'start' })
  }
  function reset() {
    setQuery('')
    setMode('最新入阁')
    setPage(0)
    confirm(null)
  }
  const pager = pages > 1 && (
    <div className="actions">
      <button disabled={!current} onClick={() => changePage(current - 1)}>
        上一页
      </button>
      <span className="muted">
        {current + 1} / {pages}
      </span>
      <button disabled={current === pages - 1} onClick={() => changePage(current + 1)}>
        下一页
      </button>
    </div>
  )
  return (
    <div className="stack">
      <div className="row">
        <h3>藏宝 {s.items.length} / 250</h3>
        <span className="gold">
          灵石 {Math.floor(s.stone)}　星砂 {s.ore}
        </span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 8 }}>
        {sources.map(([cmd, Icon, title, cost, ore]) => (
          <button
            key={cmd}
            style={{ padding: '10px 2px', background: 'linear-gradient(165deg,#23656577,#102d40)' }}
            disabled={s.stone < cost || s.ore < ore}
            onClick={() => {
              reset()
              act(cmd)
            }}
          >
            <Icon aria-hidden className="gold" size={22} style={{ margin: '0 auto 6px' }} />
            <span>{title}</span>
            <small className="mint" style={{ display: 'block', marginTop: 4 }}>
              {cost} 灵石{ore > 0 && ' + 3 星砂'}
            </small>
          </button>
        ))}
      </div>
      <div className="muted">垂钓得一件随机法宝。炼器必得一件上品或更高品阶的法宝，开匣再多得一件随机法宝。</div>
      {s.items.length >= 249 && (
        <div className="danger">超出容量时，最早入阁且未装备的法宝会自动换成 2 份星砂。</div>
      )}

      <div className="card stack">
        <div className="row">
          <h3>随身法宝 · {gear.length}/3</h3>
          <span className="gold">战力 {power.format()}</span>
        </div>
        <div className="actions">
          {gear.length ? (
            gear.map((item) => (
              <span key={item.uid} className="pill">
                {treasures[item.id][0]}
              </span>
            ))
          ) : (
            <span className="muted">尚未佩戴。可先从混沌垂钓中寻宝。</span>
          )}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(76px,1fr))', gap: 6 }}>
          {styles.map((name, i) => (
            <button
              key={name}
              aria-pressed={s.style === i}
              className={s.style === i ? 'active' : ''}
              style={{ paddingInline: 2 }}
              onClick={() => {
                setPage(0)
                confirm(null)
                act('style', i)
              }}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="muted">
          {styleNotes[s.style]}{' '}
          <span className="mint">
            同脉 {harmony} 件 · 战力 +{harmony * 10}%
          </span>
        </div>
        <div className="actions">
          <button
            className="primary"
            disabled={!s.items.length}
            onClick={() => {
              reset()
              act('equip')
            }}
          >
            一键穿戴最强
          </button>
          <button
            disabled={!s.items.length}
            onClick={() => {
              reset()
              act('equip', 1)
            }}
          >
            按当前流派配装
          </button>
        </div>
        <small className="muted">
          一键穿戴会自动选择流派。{gear[2] && '再装备一件会换下' + treasures[gear[2].id][0] + '。'}
        </small>
      </div>

      {s.items.length > 0 && (
        <div className="stack" ref={list}>
          <div className="row">
            <h3>阁中法宝 · {items.length}</h3>
            {pager}
          </div>
          <div className="actions">
            <select
              aria-label="筛选与排序"
              style={{ width: 'auto' }}
              value={mode}
              onChange={(e) => {
                setMode(e.target.value)
                setPage(0)
                confirm(null)
              }}
            >
              {['最新入阁', '评分优先', '已装备', '未装备', '同脉法宝'].map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
            <input
              type="search"
              aria-label="搜索法宝"
              placeholder="宝名、流派、词缀或品阶"
              style={{ flex: '1 1 140px', minWidth: 0 }}
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setPage(0)
                confirm(null)
              }}
            />
          </div>
          <div className="muted">
            禁制每 12 道分一品，从下品至极品，满 49 道为至宝。花 25 灵石精炼，最多增加 3 道。
          </div>
          {!items.length && (
            <div className="actions">
              未找到相符的法宝。<button onClick={reset}>查看全部</button>
            </div>
          )}
          <div className="grid2">
            {items.slice(current * pageSize, (current + 1) * pageSize).map((item) => {
              const { uid, seal, affix } = item
              const [name, desc, tint, shape, style, art] = treasures[item.id]
              const Icon = icons[shape],
                tier = grade(seal)
              const on = s.equip.includes(uid)
              return (
                <div
                  key={uid}
                  className={'card stack' + (on ? ' active' : '')}
                  style={{ borderLeft: '3px solid ' + gradeColors[tier] }}
                >
                  <div className="row">
                    <h4 className="actions">
                      <Icon color={tint} size={21} />
                      {name}
                    </h4>
                    <small style={{ color: gradeColors[tier] }}>
                      {grades[tier]} · 评分 {powerOf(item)}
                    </small>
                  </div>
                  <div className="actions">
                    {on && <span className="pill">已装备</span>}
                    <span className={style === s.style ? 'mint' : 'muted'}>
                      {styles[style]} · {art}
                    </span>
                  </div>
                  <div className="muted" style={{ flex: 1 }}>
                    {desc}
                  </div>
                  <small>
                    禁制 {seal}/49　
                    <span className="mint">
                      {affixes[affix]} · {effects[affix]}
                    </span>
                  </small>
                  {pending === uid ? (
                    <div className="stack" style={{ gap: 6 }}>
                      <small className="danger">
                        {on ? '卸下并' : ''}
                        {consume}后法宝消失，
                        {spirit ? '本命品阶 +' + Math.ceil(seal / 10) : '获得 3 星砂和 10 灵石'}。
                      </small>
                      <div className="actions">
                        <button onClick={() => confirm(null)}>取消</button>
                        <button
                          className="danger"
                          onClick={() => {
                            confirm(null)
                            act('consume', uid)
                          }}
                        >
                          确认{consume}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="actions">
                      <button
                        className={on ? '' : 'active'}
                        onClick={() => {
                          confirm(null)
                          act('wear', uid)
                        }}
                      >
                        {on ? '卸下' : '装备'}
                      </button>
                      <button
                        disabled={seal === 49 || s.stone < 25}
                        onClick={() => {
                          confirm(null)
                          act('refine', uid)
                        }}
                      >
                        {seal === 49 ? '已圆满' : '精炼 +' + Math.min(3, 49 - seal)}
                      </button>
                      <button className="danger" onClick={() => confirm(uid)}>
                        {consume}
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
          {pager}
        </div>
      )}
    </div>
  )
}
