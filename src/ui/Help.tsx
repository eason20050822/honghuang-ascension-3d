import { useState } from 'react'
import type { UI } from '../types/ui'
import { glossary } from '../data/world'
export function Help({ open }: UI) {
  const [term, set] = useState('')
  const rows = glossary.filter(([k, v]) => k.includes(term.trim()) || v.includes(term.trim()))
  return (
    <div className="stack">
      <div className="card">
        <h3>初入洪荒</h3>
        <p>默认以先天人族入世。点左上头像选择出身、续写身世。吐纳积累修为，修满后突破，每个大境界都要渡劫。</p>
        <p>垂钓获得法宝，一键穿戴后再斗法。拖动场景环顾四周，滚轮或双指缩放。手机点右侧菜单展开功能。</p>
        <p className="muted">每次操作及每隔数秒自动存档。更换设备前，请在设置中导出存档码。</p>
        <div className="actions">
          <button onClick={() => open('identity')}>选择出身</button>
          <button onClick={() => open('journey')}>查阅境界</button>
          <button onClick={() => open('settings')}>备份存档</button>
        </div>
      </div>
      <input
        placeholder={'查找 ' + glossary.length + ' 个词条'}
        aria-label="查找词条"
        value={term}
        onChange={(e) => set(e.target.value)}
      />
      {!rows.length && <p>没有匹配的词条，试试「法宝」或「渡劫」。</p>}
      <div className="grid2">
        {rows.map(([name, desc]) => (
          <div key={name} title={desc} className="card">
            <h4>{name}</h4>
            <p className="muted">{desc}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
