import { useEffect, useState } from 'react'
import { glossary } from '../data/world'

const ordered = glossary.slice().sort(([a], [b]) => b.length - a.length)
type Note = { name: string; desc: string; x: number; y: number }
export function Definitions() {
  const [note, set] = useState<Note>()
  useEffect(() => {
    let timer = 0
    const clear = () => {
      window.clearTimeout(timer)
      set((v) => (v ? undefined : v))
    }
    const read = (e: PointerEvent) => {
      clear()
      if (
        e.pointerType !== 'mouse' ||
        !(e.target instanceof Element) ||
        e.target.closest('canvas,textarea,input,.universe,.veil [title]')
      )
        return
      const { clientX: x, clientY: y } = e
      timer = window.setTimeout(() => {
        const range = document.caretRangeFromPoint?.(x, y)
        if (!range || range.startContainer.nodeType !== Node.TEXT_NODE) return
        const content = range.startContainer.textContent || '',
          idx = range.startOffset
        for (const [name, desc] of ordered) {
          const begin = content.lastIndexOf(name, idx)
          if (begin < 0 || begin + name.length < idx) continue
          range.setStart(range.startContainer, begin)
          range.setEnd(range.startContainer, begin + name.length)
          const box = range.getBoundingClientRect()
          if (box.top - 2 > y || box.bottom + 2 < y || box.left - 2 > x || box.right + 2 < x) return
          set({ name, desc, x: Math.max(12, Math.min(innerWidth - 254, x - 116)), y: y < 132 ? y + 22 : y - 112 })
          return
        }
      }, 480)
    }
    document.addEventListener('pointermove', read)
    document.addEventListener('pointerdown', clear)
    document.addEventListener('scroll', clear, true)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('pointermove', read)
      document.removeEventListener('pointerdown', clear)
      document.removeEventListener('scroll', clear, true)
    }
  }, [])
  return note ? (
    <div className="term" role="tooltip" style={{ top: note.y, left: note.x }}>
      <div>{note.name}</div>
      {note.desc}
    </div>
  ) : null
}
