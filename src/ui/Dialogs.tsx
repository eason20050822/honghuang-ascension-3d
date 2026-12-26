import { X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { UI } from '../types/ui'
import { places } from '../data/world'
import { paths } from '../data'
import { Identity } from './Identity'
import { Alchemy } from './Alchemy'
import { Bag } from './Bag'
import { Skills } from './Skills'
import { Story } from './Story'
import { Social } from './Social'
import { Sect } from './Sect'
import { Legacy } from './Legacy'
import { Settings } from './Settings'
import { Help } from './Help'
import { Journey } from './Journey'
import { Worlds } from './Worlds'
import { Stars } from './Stars'
import { Encounter } from './Encounter'
function Chronicle({ s }: UI) {
  return (
    <div className="stack">
      {s.logs.map((l, i) => (
        <p className={i === 0 ? 'gold' : ''} key={i}>
          {l}
        </p>
      ))}
    </div>
  )
}
function Path({ act }: UI) {
  return (
    <div className="stack">
      <p>三尸归一，眼前有三条证道之路。此生只能择其一。</p>
      {paths.map((path, i) => (
        <button
          className="card"
          key={path}
          onClick={() => {
            act('path', i)
            act('break')
          }}
        >
          <h3>{path}</h3>
          <p>
            {
              [
                '天道在上，渡劫把握提高 8 个百分点。',
                '愿力相随，修炼速度提升 50%。',
                '一力破万法，战力加成提高 70%。',
              ][i]
            }
          </p>
        </button>
      ))}
    </div>
  )
}
const panels = {
  identity: ['出身与天赋', Identity],
  alchemy: ['丹房与炼器', Alchemy],
  bag: ['万宝阁', Bag],
  skills: ['功法神通', Skills],
  story: ['量劫天书', Story],
  social: ['仙缘录', Social],
  sect: ['洞府与宗门', Sect],
  legacy: ['万古轮回', Legacy],
  settings: ['画质与存档', Settings],
  help: ['洪荒辞典', Help],
  journey: ['八纪修行录', Journey],
  worlds: ['掌中创世', Worlds],
  stars: ['大道星谱', Stars],
  encounter: ['洪荒九州', Encounter],
  log: ['洪荒纪事', Chronicle],
  path: ['证道之路', Path],
} as const

export function Dialogs(u: UI) {
  const close = useRef<HTMLButtonElement>(null!)
  useEffect(() => {
    close.current?.focus()
  }, [])
  if (!u.panel) return null
  const [title, Content] = panels[u.panel]
  return (
    <div
      className="veil"
      onClick={(e) => {
        if (e.target === e.currentTarget) u.open('')
      }}
    >
      <section role="dialog" aria-modal="true" aria-label={title} className="dialog">
        <div className="dialog-title">
          <h2>{title}</h2>
          <button title="关闭" ref={close} onClick={() => u.open('')}>
            <X size={19} />
          </button>
        </div>
        <div className="dialog-body">
          <Content
            {...u}
            selected={u.panel === 'social' ? (u.stage === 1 ? (places[u.selected]?.[5] ?? 0) : 0) : u.selected}
          />
        </div>
      </section>
    </div>
  )
}
