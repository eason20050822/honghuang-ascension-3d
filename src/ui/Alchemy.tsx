import { Gem, Hammer, Leaf, Sparkles } from 'lucide-react'
import { materials, pills, percent } from '../engine/gameLoop'
import type { UI } from '../types/ui'

const stockKeys = ['herb', 'ore', 'stone', 'dao', 'merit', 'pills', 'qi', 'source', 'fruits'] as const
const supplies = [
  [2, Gem, '#99eaff'],
  [0, Leaf, '#87efc1'],
  [1, Sparkles, '#ffd58d'],
] as const
const colors = ['#ff967b', '#65e7c3', '#ba9cff', '#84c3ff', '#ffd064']

export function Alchemy(u: UI) {
  const { s, act, open } = u
  const progress = percent(s)
  const counts = stockKeys.map((key) => Math.floor(s[key]))
  const status = [
    `存有 ${s.pills} 枚`,
    `修为 ${Math.floor(progress)}%`,
    `道韵 ${counts[3]}`,
    `闭关 ${Math.ceil(s.retreat)} 秒`,
    `功德 ${s.merit}`,
  ]

  function action(stone: number, amount: number, id?: number) {
    const forge = id === undefined
    const [name, have] = forge ? (['星砂', s.ore] as const) : (['灵草', s.herb] as const)
    const full = id === 1 && progress >= 100
    const shortage = have < amount ? '缺' + name : s.stone < stone ? '缺灵石' : ''
    const label = forge ? '炼器' : '炼制'
    return (
      <div className="row">
        <small>
          <span className={s.stone < stone ? 'danger' : 'gold'}>{stone} 灵石</span>
          <span className="muted"> ＋ </span>
          <span className={have < amount ? 'danger' : 'mint'}>
            {amount} {name}
          </span>
        </small>
        <button
          className="primary"
          aria-label={forge ? label : label + pills[id][0]}
          disabled={full || !!shortage}
          onClick={() => (forge ? act('forge') : act('craft', id))}
        >
          {full ? '修为已满' : shortage || label}
        </button>
      </div>
    )
  }

  return (
    <div className="stack">
      <div className="row" style={{ fontVariantNumeric: 'tabular-nums' }}>
        {supplies.map(([i, Icon, color]) => (
          <span key={i} className="actions" style={{ gap: 5 }}>
            <Icon size={18} color={color} aria-hidden />
            {materials[i][0]} <b style={{ color }}>{counts[i]}</b>
          </span>
        ))}
      </div>
      <div className="muted">护劫丹可留到渡劫时服用，其余丹药炼成即生效。</div>
      <div className="grid2">
        {pills.map(([name, stone, herb, desc], id) => (
          <div className="card stack" key={name}>
            <div className="row">
              <h4 className="actions">
                <span
                  aria-hidden
                  style={{
                    width: 17,
                    height: 17,
                    borderRadius: '50%',
                    background: `radial-gradient(circle at 32% 25%,#fffde2,${colors[id]} 32%,#162837 88%)`,
                    boxShadow: `0 0 10px ${colors[id]}66`,
                  }}
                />
                {name}
              </h4>
              <span className="pill">{status[id]}</span>
            </div>
            <div className="muted" style={{ flex: 1 }}>
              {desc}
              {id === 1 ? '，上限为本阶圆满' : id === 3 ? '，自动修炼速度为平时的四倍' : ''}。
            </div>
            {action(stone, herb, id)}
          </div>
        ))}
        <div className="card stack" style={{ borderColor: 'var(--line)' }}>
          <div className="row">
            <h4 className="actions">
              <Hammer size={18} className="gold" aria-hidden />
              锻造法宝
            </h4>
            <span className="pill">藏品 {s.items.length} / 250</span>
          </div>
          <div className="muted" style={{ flex: 1 }}>
            随机获得一件上品或更高品阶的法宝，至少有 25 道禁制。
          </div>
          {s.items.length >= 250 && (
            <small className="danger">万宝阁已满，最早入阁且未装备的法宝将自动换成 2 份星砂。</small>
          )}
          {action(40, 3)}
        </div>
      </div>
      <div className="row">
        <small className="muted">每 30 秒收 1 株灵草，每 55 秒得 1 份星砂。</small>
        <div className="actions">
          <button onClick={() => u.go(1)}>去九州采集</button>
          <button onClick={() => open('bag')}>前往万宝阁</button>
        </div>
      </div>
      <details className="card">
        <summary>灵材图鉴与库存</summary>
        <div className="grid2" style={{ marginTop: 12 }}>
          {materials.map(([name, desc], i) => (
            <div key={name}>
              <div className="row">
                <h4>{name}</h4>
                <span className="mint">× {counts[i]}</span>
              </div>
              <p className="muted">
                {i === 1 && s.origin === 3
                  ? '探索九州可得星砂。你的本命之体吞噬法宝后提升品阶，无法从中取砂。'
                  : desc}
              </p>
            </div>
          ))}
        </div>
      </details>
    </div>
  )
}
