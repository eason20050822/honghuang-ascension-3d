import { Component, memo, Suspense, useState, useEffect, useRef, useCallback, type ReactNode } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import type { OrbitControls as Controls } from 'three-stdlib'
import * as T from 'three'
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing'
import type { UI, Point, SceneProps } from '../types/ui'
import { Altar } from './Altar'
import { Cultivator } from './Cultivator'
import { realm } from '../engine/gameLoop'
import { Evolution } from './Evolution'
import { Storm } from './Storm'
import { Particles } from './Particles'
import { Atlas } from './Atlas'
import { Arena } from './Arena'
import { Galaxy } from './Galaxy'
import { Genesis } from './Genesis'

class Guard extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
const positions: Point[] = [
  [0, 3.85, 10],
  [0, 9, 11],
  [0, 3.4, 10],
  [0, 2, 13],
  [0, 4, 12],
]
const targets: Point[] = [
  [0, 1.08, 0],
  [0, 0, 0],
  [0, 0.95, 0],
  [0, 0, 0],
  [0, 0, 0],
]

const Sanctuary = memo(function Sanctuary({ epoch }: { epoch: number }) {
  return (
    <>
      <Altar />
      <group scale={epoch > 4 ? 1 + (epoch - 4) * 0.08 : 1} position={[0, 0.055, 0]}>
        <Cultivator epoch={epoch} />
      </group>
    </>
  )
})
function Space(ui: UI & { onLoss: () => void }) {
  const { stage, s, fx, battle, round } = ui
  const ref = useRef<Controls>(null!)
  const { gl, camera, size } = useThree()
  const fly = useRef<{ to: T.Vector3; eye: T.Vector3 } | null>(null)
  const focus = useCallback((p: Point, d: number) => {
    const to = new T.Vector3(...p),
      eye = new T.Vector3(0.18, 0.5, 1).normalize().multiplyScalar(d).add(to)
    fly.current = { to, eye }
  }, [])
  const small = size.width / size.height < 0.95
  useEffect(() => {
    const c = ref.current
    fly.current = null
    c.target.set(...targets[stage])
    camera.position.set(...positions[stage])
    if (small) {
      const ratio = Math.min(2.1, (0.87 * size.height) / size.width)
      camera.position.sub(c.target).multiplyScalar(ratio).add(c.target)
    }
    camera.lookAt(c.target)
    c.update()
  }, [stage, camera, size.width, size.height, small])
  useEffect(() => {
    const el = gl.domElement
    const loss = (e: Event) => {
      e.preventDefault()
      ui.onLoss()
    }
    el.addEventListener('webglcontextlost', loss)
    return () => el.removeEventListener('webglcontextlost', loss)
  }, [gl, ui.onLoss])
  useFrame((_, dt) => {
    const c = ref.current,
      f = fly.current
    if (f) {
      const k = 1 - Math.exp(-5 * dt)
      c.target.lerp(f.to, k)
      camera.position.lerp(f.eye, k)
      c.update()
      if (camera.position.distanceToSquared(f.eye) < 0.001) fly.current = null
    }
    const shake =
      (stage === 0 && fx.name === 'storm' && Date.now() - fx.stamp < 1500) ||
      (stage === 2 && battle?.rounds[round]?.crit && Date.now() - battle!.start < round * 380 + 300)
    if (shake) {
      camera.rotateZ(Math.sin(Date.now() * 0.046) * 0.012)
    }
  })

  const p: SceneProps = { ...ui, focus }
  const quality = s.quality
  return (
    <>
      <OrbitControls
        ref={ref}
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        rotateSpeed={0.55}
        minDistance={stage === 0 ? 3.6 : 2}
        maxDistance={36}
        maxPolarAngle={stage === 0 ? 1.55 : 2.98}
        onStart={() => {
          fly.current = null
        }}
      />
      <hemisphereLight args={['#caeeff', '#3b7ba9', 1.65]} />
      <directionalLight position={[-3, 6, 2]} intensity={2.25} color="#fff1d1" />
      <pointLight position={[1, 2, -1]} color="#5dffff" intensity={9} />
      <Particles {...p} />
      {stage === 0 && (
        <>
          <Sanctuary epoch={realm(s).epoch} />
          <Evolution {...p} />
          {fx.name === 'storm' && <Storm key={fx.stamp} {...p} />}
        </>
      )}
      {stage === 1 && <Atlas {...p} />}
      {stage === 2 && <Arena {...p} />}
      {stage === 3 && <Galaxy {...p} />}
      {stage === 4 && <Genesis {...p} />}
      {quality > 0 && (
        <EffectComposer key={quality} multisampling={quality === 2 ? 4 : 0} enableNormalPass={false}>
          <Bloom mipmapBlur luminanceThreshold={0.83} intensity={quality === 2 ? 1.07 : 0.61} radius={0.62} />
          <Vignette offset={0.25} darkness={0.21} />
        </EffectComposer>
      )}
    </>
  )
}

export function World(ui: UI) {
  const [lost, setLost] = useState(false),
    [version, reload] = useState(0)
  const onLoss = useCallback(() => setLost(true), [])
  const fallback = (
    <section className="fallback">
      三维渲染已暂停，修炼仍在继续。
      <button
        onClick={() => {
          ui.act('quality', 0)
          reload((n) => n + 1)
          setLost(false)
        }}
      >
        极速模式重试
      </button>
    </section>
  )
  const q = ui.s.quality
  return (
    <div className="universe">
      {lost ? (
        fallback
      ) : (
        <Guard key={version} fallback={fallback}>
          <Canvas
            fallback={fallback}
            dpr={q === 2 ? [1, 1.75] : q === 1 ? [1, 1.25] : 0.78}
            gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
            camera={{ position: positions[0], fov: 41, near: 0.08, far: 140 }}
          >
            <Suspense fallback={null}>
              <Space {...ui} onLoss={onLoss} />
            </Suspense>
          </Canvas>
        </Guard>
      )}
    </div>
  )
}
