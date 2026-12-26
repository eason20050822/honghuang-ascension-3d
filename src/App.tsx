import { useCallback, useRef, useEffect, useState } from 'react'
import type { Game, Stage, Panel, Battle } from './types'
import type { UI, Act } from './types/ui'
import { fresh, play, settle, realm } from './engine/gameLoop'
import { persist, restore } from './engine/save'
import { sound, setAudio } from './engine/audio'
import { World } from './scenes/World'
import { Hud } from './ui/Hud'
import { Dialogs } from './ui/Dialogs'
import { Definitions } from './ui/Definitions'
import { Eye } from 'lucide-react'
function boot() {
  try {
    const saved = restore()
    if (saved) return { s: settle(saved, Date.now(), true), offline: Date.now() - saved.last > 5000 }
  } catch {
    return { s: fresh(), bad: true }
  }
  return { s: fresh() }
}
export function App() {
  const [{ s: initial, offline, bad }] = useState(boot)
  const state = useRef<Game>(initial),
    [s, draw] = useState(initial)
  const [stage, setStage] = useState<Stage>(0),
    [panel, open] = useState<Panel>(''),
    [selected, pick] = useState(0)
  const [fx, setFx] = useState({ name: '', stamp: 0 }),
    [hidden, hide] = useState(false),
    [audio, audible] = useState(false)
  const [battle, setBattle] = useState<Battle>(),
    [round, setRound] = useState(-1)
  const [toast, setToast] = useState(offline ? s.logs[0] : bad ? '本地存档读取失败，请导入备份。' : '')
  const [canSave, allow] = useState(!bad),
    saving = useRef(!bad)
  const timer = useRef(0)
  const notify = useCallback((v: string) => {
    setToast(v)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToast(''), 3000)
  }, [])
  const commit = useCallback((v: Game) => {
    state.current = v
    draw(v)
  }, [])
  const go = useCallback((next: Stage) => {
    pick(0)
    open('')
    setStage(next)
    sound('click')
  }, [])
  function replace(v: Game) {
    saving.current = true
    allow(true)
    commit(settle(v, Date.now(), true))
    persist(state.current)
    go(0)
    setBattle(undefined)
    notify('存档已恢复')
  }

  const act: Act = useCallback(
    (type, id, second) => {
      const now = Date.now()
      const result = play(state.current, { type, id, second }, now)
      const { effect, message, battle } = result
      commit(result.state)
      if (effect) setFx({ name: effect, stamp: now })
      switch (effect) {
        case 'storm':
          sound('thunder')
          go(0)
          window.setTimeout(() => sound('bell'), 1400)
          break
        case 'path':
          open('path')
          break
        case 'breath':
        case 'sword':
        case 'fire':
        case 'bell':
        case 'loot':
          sound(effect)
          break
        case 'collapse':
          open('')
          sound('thunder')
          break
        default:
          sound('click')
      }
      if (type === 'rebirth' && state.current.origin === id) {
        setBattle(undefined)
        go(0)
      }
      if (type === 'path') open('')
      if (battle) {
        setBattle(battle)
        setRound(-1)
        go(2)
      } else if (message) notify(message)
      if (type !== 'breath' && saving.current && !persist(state.current)) allow(false)
    },
    [commit, notify, go],
  )
  useEffect(() => {
    if (!battle) return
    const period = 380
    const handle = window.setInterval(() => {
      const n = Math.floor((Date.now() - battle.start) / period)
      if (n >= battle.rounds.length) {
        window.clearInterval(handle)
        notify(battle.won ? '斗法得胜，奖励已入宝阁。' : '惜败，尝试强化法宝后再战。')
      } else if (n % 3 === 0) sound('sword')
      setRound(Math.min(n, battle.rounds.length - 1))
    }, period / 2)
    return () => window.clearInterval(handle)
  }, [battle, notify])

  useEffect(() => {
    if (offline || bad) notify(offline ? initial.logs[0] : '存档异常，已暂停覆盖，请导入备份。')
    const update = () => {
      if (!document.hidden) commit(settle(state.current, Date.now()))
    }
    const save = () => {
      if (saving.current) allow(persist(state.current))
    }
    const visibility = () => {
      if (document.hidden) save()
      else commit(settle(state.current, Date.now(), true))
    }
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        hide(false)
        open('')
      }
    }
    const t = window.setInterval(update, 350),
      a = window.setInterval(save, 3500)
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('pagehide', save)
    window.addEventListener('keydown', key)
    return () => {
      clearInterval(t)
      clearInterval(a)
      clearTimeout(timer.current)
      setAudio(false)
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('pagehide', save)
      window.removeEventListener('keydown', key)
    }
  }, [notify, commit, initial, offline, bad])
  const ui: UI = { s, act, stage, go, panel, open, selected, pick, notify, replace, battle, round, fx, hidden }
  const toggle = () => {
    setAudio(!audio)
    audible(!audio)
  }
  return (
    <main data-stage={stage} data-epoch={realm(s).epoch}>
      <div className="backdrop-art" />
      <World {...ui} />
      <div className="shade" />
      <div className="veil-transition" key={stage} />
      {hidden ? (
        <button className="restore" title="显示界面" onClick={() => hide(false)}>
          <Eye />
        </button>
      ) : (
        <>
          <Definitions />
          <Hud {...ui} mute={!audio} toggleAudio={toggle} hide={() => hide(true)} />
          {!canSave && <div className="save-alert">自动存档暂停，请导出备份</div>}
          {panel && <Dialogs key={panel} {...ui} />}
          {toast && (
            <div key={toast + fx.stamp} role="status" className="toast">
              {toast}
            </div>
          )}
        </>
      )}
    </main>
  )
}
