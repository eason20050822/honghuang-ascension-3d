import { useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef, type ReactNode, type CSSProperties } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { Group, Vector3 } from 'three'

interface Props {
  children: ReactNode
  position?: [number, number, number] | Vector3
  center?: boolean
  zIndexRange?: [number, number]
  pointerEvents?: string
  style?: CSSProperties
  calculatePosition?: () => number[]
}

/** Render HTML in screen space without unmounting a nested DOM root during the fiber commit. */
export function Html({ position, style, children, zIndexRange, center, calculatePosition }: Props) {
  const holder = useRef<Group>(null!)
  const root = useRef<Root | null>(null)
  const dom = useRef<HTMLDivElement | null>(null)
  const gl = useThree((s) => s.gl)
  const point = useMemo(() => new Vector3(), [])
  useLayoutEffect(() => {
    const element = document.createElement('div')
    Object.assign(element.style, {
      position: 'absolute',
      left: 0,
      top: 0,
      pointerEvents: 'none',
      width: 'max-content',
      visibility: 'hidden',
    })
    gl.domElement.parentElement!.appendChild(element)
    const renderer = createRoot(element)
    root.current = renderer
    dom.current = element
    return () => {
      root.current = null
      dom.current = null
      element.remove()
      queueMicrotask(() => renderer.unmount())
    }
  }, [gl])
  useLayoutEffect(() => {
    root.current?.render(<div style={style}>{children}</div>)
  }, [children, style])
  useFrame(({ camera, size }) => {
    const node = dom.current
    if (!node || !holder.current) return
    holder.current.getWorldPosition(point).project(camera)
    const [x, y] = calculatePosition?.() || [((point.x + 1) * size.width) / 2, ((1 - point.y) * size.height) / 2]
    node.style.visibility = !calculatePosition && (point.z < -1 || point.z > 1) ? 'hidden' : 'visible'
    node.style.zIndex = String(zIndexRange?.[0] ?? 1)
    node.style.transform =
      'translate3d(' + Math.round(x) + 'px,' + Math.round(y) + 'px,0)' + (center ? ' translate(-50%,-50%)' : '')
  })
  return <group ref={holder} position={position} />
}
