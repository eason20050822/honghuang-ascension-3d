import { useRef, useState } from 'react'
import { levels, origins } from '../data'
import { decode, encode } from '../engine/save'
import type { Game } from '../types'
import type { UI } from '../types/ui'

const qualities = ['极速', '均衡', '史诗辉光']

export function Settings(u: UI) {
  const [code, setCode] = useState('')
  const [preview, setPreview] = useState<Game>()
  const field = useRef<HTMLTextAreaElement>(null)

  function edit(value: string) {
    setPreview(undefined)
    setCode(value)
  }

  async function exportSave() {
    const raw = encode(u.s)
    edit(raw)
    try {
      await navigator.clipboard.writeText(raw)
      u.notify('存档码已复制，请粘贴到安全的地方保存。')
    } catch {
      requestAnimationFrame(() => {
        if (field.current?.value === raw) field.current.select()
      })
      u.notify('存档已导出，请手动复制框内的全部内容。')
    }
  }

  function checkSave() {
    try {
      setPreview(decode(code))
    } catch {
      setPreview(undefined)
      u.notify('存档校验失败，当前进度未变。请检查存档码是否完整。')
    }
  }

  return (
    <div className="stack">
      <section className="card stack">
        <h3>画质</h3>
        <div className="actions">
          {[2, 1, 0].map((id) => (
            <button
              key={id}
              aria-pressed={u.s.quality === id}
              className={u.s.quality === id ? 'active' : ''}
              onClick={() => u.act('quality', id)}
            >
              {qualities[id]}
            </button>
          ))}
        </div>
        <span className="muted">切换后立即生效。画面卡顿时可选「极速」。</span>
      </section>
      <section className="card stack">
        <h3>存档</h3>
        <p className="muted">进度每 3.5 秒自动保存在当前浏览器。更换设备或清除网站数据前，请先导出备份。</p>
        <textarea
          ref={field}
          value={code}
          onChange={(e) => edit(e.target.value)}
          aria-label="Base64 存档码"
          placeholder="粘贴完整的 Base64 存档码，校验后即可导入。"
          spellCheck={false}
          autoCapitalize="off"
        />
        {preview ? (
          <>
            <span className="mint">
              校验通过 · {origins[preview.origin].name} · {levels[preview.level].realm} ·{' '}
              {levels[preview.level].step}
            </span>
            <span className="danger">导入后将覆盖当前进度和画质设置。</span>
            <div className="actions">
              <button onClick={() => setPreview(undefined)}>取消</button>
              <button className="danger" onClick={() => u.replace(preview)}>
                确认导入
              </button>
            </div>
          </>
        ) : (
          <div className="actions">
            <button className="primary" onClick={exportSave}>
              导出并复制
            </button>
            <button disabled={!code.trim()} onClick={checkSave}>
              校验并导入
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
