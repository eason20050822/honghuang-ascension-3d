import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Html } from './Label'
import * as T from 'three'
import { laws, fusions } from '../data'
import type { SceneProps } from '../types/ui'

const tau = Math.PI * 2
const arms = laws.length / 10
const polar = (a: number, r: number, z = 0) => new T.Vector3(r * Math.cos(a), r * Math.sin(a), z)
function along(arm: number, step: number) {
  const r = 1.08 + 0.421 * step
  const a = (tau * arm) / arms + Math.log(r) * 1.13 + 0.18
  return polar(a, r, 0.055 * step * Math.sin(a * 2 + step * 0.43) + 0.084 * Math.cos(arm * 2.5 + step))
}
const stars = laws.map((_, i) => along(Math.floor(i / 10), i % 10))
const pairs = laws.map((_, i) => {
  const id = fusions.findIndex((f) => f.a === i || f.b === i)
  if (id >= 0) return { id, target: fusions[id].a === i ? fusions[id].b : fusions[id].a }
})

// All twelve trails and the two engraved dials share one line buffer.
function engraving(dial: boolean) {
  const points: number[] = []
  function path(n: number, sample: (k: number) => T.Vector3) {
    let p = sample(0)
    for (let k = 1; k <= n; k++) {
      const q = sample(k / n)
      points.push(p.x, p.y, p.z, q.x, q.y, q.z)
      p = q
    }
  }
  if (!dial) {
    for (let i = 0; i < arms; i++) path(132, (k) => along(i, 11 * k - 0.84))
  } else {
    for (const r of [0.45, 0.5, 0.83, 5.22, 5.3]) path(256, (k) => polar(tau * k, r))
    for (let i = 0; i < arms; i++) {
      const a = (tau * i) / arms
      for (const sign of [-1, 1]) {
        path(16, (k) => polar(a + sign * 0.166 * Math.sin(k * Math.PI), 0.5 + 0.31 * k))
        path(8, (k) => polar(a + sign * 0.085 * Math.sin(k * Math.PI), 0.55 + 0.16 * k))
        path(2, (k) => polar(a + sign * 0.024 * Math.sin(k * Math.PI), 5.12 + 0.27 * k))
      }
      path(20, (k) => polar(a + 0.04 + k * (tau / arms - 0.08), 5.4))
    }
    for (let i = 0; i < 144; i++) path(1, (k) => polar((tau * i) / 144, 5.19 - k * (i % 3 === 0 ? 0.12 : 0.05)))
  }
  return new Float32Array(points)
}
const paths = engraving(false),
  dial = engraving(true)

const Meridian = memo(function Meridian() {
  return (
    <>
      {[paths, dial].map((buffer, i) => (
        <lineSegments key={i}>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[buffer, 3]} />
          </bufferGeometry>
          <lineBasicMaterial
            color={i ? '#ffc784' : '#80edff'}
            transparent
            opacity={i ? 0.42 : 0.55}
            depthWrite={false}
            blending={T.AdditiveBlending}
          />
        </lineSegments>
      ))}
    </>
  )
})

// A jade and ivory taiji at the heart of the spiral.
const Heart = memo(function Heart() {
  const ref = useRef<T.Mesh>(null!)
  useFrame((_, dt) => {
    ref.current.rotation.z += dt * 0.32
  })
  return (
    <mesh ref={ref}>
      <circleGeometry args={[0.408, 64]} />
      <shaderMaterial
        side={T.DoubleSide}
        vertexShader={`
      varying vec2 p;
      void main(){p=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `}
        fragmentShader={`
      varying vec2 p;
      void main(){
        float r=length(p), a=distance(p,vec2(0.,.5)), b=distance(p,vec2(0.,-.5));
        float mark=smoothstep(-.014,.014,p.x);
        mark=mix(1.,mark,smoothstep(.48,.51,a))*smoothstep(.48,.51,b);
        mark=mix(1.-mark,mark,smoothstep(.102,.128,min(a,b)));
        vec3 c=mix(vec3(.008,.075,.103),vec3(1.45,1.03,.54),mark);
        c+=vec3(.05,.41,.37)*pow(r,4.)+vec3(1.3,.82,.27)*smoothstep(.91,.96,r);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }
    `}
      />
    </mesh>
  )
})

// Billboard sizes are expressed in local units so the halo follows zoom and collapse.
const lightVertex = `
  varying vec2 p;
  varying vec3 tint;
  uniform float clock;
  void main(){
    p=uv*2.-1.;
    vec4 m=modelViewMatrix*instanceMatrix[3];
    float s=length(modelViewMatrix[0].xyz)*instanceMatrix[0].x;
    tint=instanceColor*(.84+.16*sin(clock*1.8+instanceMatrix[3].x*28.));
    m.xy+=position.xy*s;
    gl_Position=projectionMatrix*m;
  }
`
const lightFragment = `
  varying vec2 p;
  varying vec3 tint;
  void main(){
    float r=length(p);
    float beam=pow(max(0.,1.-abs(p.x*p.y)*61.),5.)*pow(max(0.,1.-r),2.);
    float a=pow(max(0.,1.-r),3.)+beam*.6;
    gl_FragColor=vec4(tint,a);
    #include <colorspace_fragment>
  }
`
function useClock() {
  const u = useMemo(() => ({ clock: { value: 0 } }), [])
  useFrame(({ clock }) => {
    u.clock.value = clock.elapsedTime
  })
  return u
}

const Nebula = memo(function Nebula({ quality }: { quality: number }) {
  const dust = useRef<T.InstancedMesh>(null!)
  const n = [950, 2240, 3900][quality],
    clock = useClock()
  useLayoutEffect(() => {
    let seed = 36
    const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
    const matrix = new T.Matrix4(),
      color = new T.Color()
    const mesh = dust.current
    for (let i = 0; i < n; i++) {
      const mist = i < 168
      const p = along(i % arms, random() * 11.7 - 0.97)
      const spread = 0.08 + random() ** 3 * 0.79
      p.x += (random() - 0.5) * spread
      p.y += (random() - 0.5) * spread
      p.z += (random() - 0.5) * spread * 1.36
      const size = mist ? 1.05 + random() * 0.84 : 0.035 + random() ** 3 * 0.148
      color.set(i % 3 === 1 ? '#6f74fb' : i % 5 === 0 ? '#ffbf77' : '#3cf3f9')
      color.multiplyScalar(mist ? 0.098 : random() * 1.9 + 0.2)
      mesh.setMatrixAt(i, matrix.makeScale(size, size, size).setPosition(p))
      mesh.setColorAt(i, color)
    }
    mesh.instanceMatrix.needsUpdate = true
    mesh.instanceColor!.needsUpdate = true
  }, [n])
  return (
    <instancedMesh ref={dust} args={[undefined, undefined, n]} frustumCulled={false}>
      <planeGeometry />
      <shaderMaterial
        transparent
        depthWrite={false}
        blending={T.AdditiveBlending}
        uniforms={clock}
        onUpdate={(m) => {
          m.uniforms = clock
        }}
        vertexShader={lightVertex}
        fragmentShader={lightFragment}
      />
    </instancedMesh>
  )
})

const Bonds = memo(function Bonds({ lit }: { lit: string }) {
  const links = useRef<T.InstancedMesh>(null!)
  useLayoutEffect(() => {
    const ids = new Set(lit.split(',').filter(Boolean).map(Number))
    const up = new T.Vector3(0, 1, 0),
      piece = new T.Object3D()
    let count = 0
    for (const i of ids) {
      if (i % 10 === 0 || !ids.has(i - 1)) continue
      for (let k = 0; k < 6; k++) {
        const a = along(Math.floor(i / 10), (i % 10) - 1 + k / 6),
          b = along(Math.floor(i / 10), (i % 10) - 1 + (k + 1) / 6)
        piece.position.lerpVectors(a, b, 0.5)
        piece.scale.y = a.distanceTo(b) + 0.004
        piece.quaternion.setFromUnitVectors(up, b.sub(a).normalize())
        piece.updateMatrix()
        links.current.setMatrixAt(count++, piece.matrix)
      }
    }
    links.current.count = count
    links.current.instanceMatrix.needsUpdate = true
  }, [lit])
  return (
    <instancedMesh ref={links} args={[undefined, undefined, laws.length * 6]} frustumCulled={false}>
      <cylinderGeometry args={[0.017, 0.017, 1, 5]} />
      <meshBasicMaterial color={[3.2, 1.61, 0.22]} toneMapped={false} />
    </instancedMesh>
  )
})

function Marker({ index }: { index: number }) {
  const ring = useRef<T.Group>(null!)
  useFrame(({ camera, clock }) => {
    const g = ring.current
    g.parent!.getWorldQuaternion(g.quaternion).invert().multiply(camera.quaternion)
    g.rotateZ(clock.elapsedTime * 0.58)
    g.scale.setScalar(1 + 0.068 * Math.sin(clock.elapsedTime * 3.6))
  })
  return (
    <group position={stars[index]} ref={ring}>
      <mesh>
        <ringGeometry args={[0.216, 0.228, 48]} />
        <meshBasicMaterial color="#fff3b9" side={T.DoubleSide} />
      </mesh>
      <mesh rotation-z={Math.PI / 4}>
        <ringGeometry args={[0.276, 0.3, 4]} />
        <meshBasicMaterial color={[1.5, 0.78, 0.19]} side={T.DoubleSide} />
      </mesh>
    </group>
  )
}

function useStarInput(root: React.RefObject<T.Group>, { pick, act, notify }: SceneProps) {
  const { camera, gl } = useThree()
  const [hover, show] = useState(-1),
    [drag, pull] = useState(-1)
  const pointer = useRef(new T.Vector3())
  useEffect(() => {
    const el = gl.domElement,
      projected = new T.Vector3()
    let press: { x: number; y: number; id: number; star: number; moved: boolean } | undefined
    // Screen-space picking gives small crystals a useful touch target at every zoom.
    function hit(e: PointerEvent, only = -1) {
      const box = el.getBoundingClientRect()
      let best = -1,
        nearest = Infinity
      const threshold = (e.pointerType === 'touch' ? 17 : 12) + (only >= 0 ? 6 : 0)
      root.current.updateWorldMatrix(true, false)
      const px =
        box.height * camera.projectionMatrix.elements[5] * root.current.matrixWorld.getMaxScaleOnAxis() * 0.075
      for (let i = 0; i < stars.length; i++) {
        if (only >= 0 && i !== only) continue
        projected.copy(stars[i]).applyMatrix4(root.current.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
        const limit = Math.max(threshold, px / -projected.z)
        projected.applyMatrix4(camera.projectionMatrix)
        if (Math.abs(projected.z) > 1) continue
        const dx = ((1 + projected.x) * box.width) / 2 + box.left - e.clientX
        const dy = ((1 - projected.y) * box.height) / 2 + box.top - e.clientY
        const d = Math.hypot(dx, dy)
        if (d < limit && d < nearest) {
          nearest = d
          best = i
        }
      }
      return best
    }
    function clear() {
      if (press && el.hasPointerCapture(press.id)) el.releasePointerCapture(press.id)
      press = undefined
      show(-1)
      pull(-1)
      el.style.cursor = ''
    }
    function down(e: PointerEvent) {
      if (!e.isPrimary || e.button !== 0 || press) return
      const star = hit(e)
      if (star < 0) return
      // Claim only star presses before OrbitControls starts rotating the view.
      e.stopImmediatePropagation()
      el.setPointerCapture(e.pointerId)
      press = { star, x: e.clientX, y: e.clientY, id: e.pointerId, moved: false }
      show(star)
    }
    function move(e: PointerEvent) {
      if (!press) {
        if (e.pointerType === 'mouse') {
          const i = e.buttons ? -1 : hit(e)
          show(i)
          el.style.cursor = i < 0 ? '' : 'pointer'
        }
        return
      }
      if (press.id !== e.pointerId) return
      e.stopImmediatePropagation()
      const { x, y, star } = press
      if (!press.moved && Math.hypot(e.clientX - x, e.clientY - y) < 6) return
      press.moved = true
      if (!pairs[star]) return
      const rect = el.getBoundingClientRect(),
        local = pointer.current
      root.current.localToWorld(local.copy(stars[star])).project(camera)
      local.x = (2 * (e.clientX - rect.left)) / rect.width - 1
      local.y = 1 - (2 * (e.clientY - rect.top)) / rect.height
      root.current.worldToLocal(local.unproject(camera))
      pull(star)
      el.style.cursor = 'grabbing'
    }
    function up(e: PointerEvent) {
      if (!press || press.id !== e.pointerId) return
      e.stopImmediatePropagation()
      const { star, x, y } = press,
        pair = pairs[star]
      const moved = press.moved || Math.hypot(e.clientX - x, e.clientY - y) >= 6
      clear()
      pick(star)
      if (!moved) act('law', star)
      else if (pair && hit(e, pair.target) === pair.target) act('fuse', pair.id)
      else if (pair) notify('将「' + laws[star][0] + '」拖至「' + laws[pair.target][0] + '」可融合')
    }
    const leave = () => {
      if (!press) clear()
    }
    el.addEventListener('pointerdown', down, true)
    el.addEventListener('pointermove', move, true)
    el.addEventListener('pointerup', up, true)
    el.addEventListener('pointercancel', clear, true)
    el.addEventListener('pointerleave', leave)
    el.addEventListener('lostpointercapture', clear)
    window.addEventListener('blur', clear)
    return () => {
      el.removeEventListener('pointerdown', down, true)
      el.removeEventListener('pointermove', move, true)
      el.removeEventListener('pointerup', up, true)
      el.removeEventListener('pointercancel', clear, true)
      el.removeEventListener('pointerleave', leave)
      el.removeEventListener('lostpointercapture', clear)
      window.removeEventListener('blur', clear)
      if (press && el.hasPointerCapture(press.id)) el.releasePointerCapture(press.id)
      el.style.cursor = ''
    }
  }, [camera, gl, root, pick, act, notify])
  return { hover, drag, pointer }
}

export function Galaxy(props: SceneProps) {
  const { s, selected, hidden, fx } = props
  const starsGroup = useRef<T.Group>(null!),
    gems = useRef<T.InstancedMesh>(null!)
  const halo = useRef<T.InstancedMesh>(null!),
    wave = useRef<T.Mesh<T.RingGeometry, T.MeshBasicMaterial>>(null!)
  const { hover, drag, pointer } = useStarInput(starsGroup, props)
  const mobile = useThree(({ size }) => size.width / size.height < 1.16)
  const lit = s.laws.join(','),
    merged = s.fused.join(',')
  const crystal = useMemo(() => new T.Object3D(), []),
    matrix = useMemo(() => new T.Matrix4(), [])
  const light = useClock()
  const hint = drag >= 0 ? pairs[drag]!.target : hover
  const active = hint >= 0 ? hint : selected
  const strengths = useMemo(() => {
    const known = new Set(lit.split(',').filter(Boolean).map(Number))
    const woven = new Set(merged.split(',').filter(Boolean).map(Number))
    return pairs.map((p, i) => (p && woven.has(p.id) ? 2 : known.has(i) ? 1 : 0))
  }, [lit, merged])

  useLayoutEffect(() => {
    const c = new T.Color(),
      gold = new T.Color('#ffbd3e')
    laws.forEach((law, i) => {
      const level = strengths[i]
      c.set(law[2])
      if (level === 2) c.lerp(gold, 0.75)
      gems.current.setColorAt(i, c.clone().multiplyScalar(level ? 1.2 : 0.49))
      halo.current.setColorAt(i, c.multiplyScalar(level ? 2 : 0.59))
    })
    gems.current.instanceColor!.needsUpdate = true
    halo.current.instanceColor!.needsUpdate = true
  }, [strengths])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const age = fx.name === 'collapse' ? Math.max(0, (Date.now() - fx.stamp) / 1000) : 3
    const shrink = age < 0.85 ? (age / 0.85) ** 2 : Math.max(0, 1 - (age - 0.85) / 1.15) ** 3
    starsGroup.current.scale.setScalar(1 - 0.95 * shrink)
    starsGroup.current.rotation.z = shrink * 1.7
    const ring = wave.current
    ring.visible = age >= 0.85 && age < 2
    if (ring.visible) {
      const progress = (age - 0.85) / 1.15
      ring.scale.setScalar(0.13 + 7 * Math.sqrt(progress))
      ring.material.opacity = 1 - progress
    }
    for (let i = 0; i < stars.length; i++) {
      const p = i === drag ? pointer.current : stars[i]
      const scale = i === active || i === drag ? 0.175 : strengths[i] ? 0.143 : 0.109
      crystal.position.copy(p)
      crystal.rotation.set(0.68 + 0.18 * Math.sin(i + t), i + t * 0.61, Math.sin(i * 14) * 0.39)
      crystal.scale.set(scale, scale * 1.56, scale)
      crystal.updateMatrix()
      gems.current.setMatrixAt(i, crystal.matrix)
      const diameter = scale * (strengths[i] ? 8 : 6)
      halo.current.setMatrixAt(i, matrix.makeScale(diameter, diameter, diameter).setPosition(p))
    }
    gems.current.instanceMatrix.needsUpdate = true
    halo.current.instanceMatrix.needsUpdate = true
  })

  return (
    <group
      position={[0, mobile ? 0.15 : 0.65, 0]}
      rotation={[mobile ? -0.64 : -1.06, 0.08, -0.04]}
      scale={mobile ? 0.78 : 0.91}
    >
      <Heart />
      <mesh ref={wave} visible={false}>
        <ringGeometry args={[0.966, 1, 96]} />
        <meshBasicMaterial
          color={[3, 1.7, 0.5]}
          side={T.DoubleSide}
          transparent
          depthWrite={false}
          blending={T.AdditiveBlending}
        />
      </mesh>
      <group ref={starsGroup}>
        <Meridian />
        <Nebula quality={s.quality} />
        <Bonds lit={lit} />
        <instancedMesh ref={gems} args={[undefined, undefined, laws.length]} frustumCulled={false}>
          <octahedronGeometry />
          <meshStandardMaterial roughness={0.23} metalness={0.13} flatShading />
        </instancedMesh>
        <instancedMesh ref={halo} args={[undefined, undefined, laws.length]} frustumCulled={false}>
          <planeGeometry />
          <shaderMaterial
            transparent
            depthWrite={false}
            blending={T.AdditiveBlending}
            uniforms={light}
            onUpdate={(m) => {
              m.uniforms = light
            }}
            vertexShader={lightVertex}
            fragmentShader={lightFragment}
          />
        </instancedMesh>
        {stars[active] && <Marker index={active} />}
        {!hidden && hint >= 0 && (
          <Html position={stars[hint]} center style={{ pointerEvents: 'none' }} zIndexRange={[1, 0]}>
            <div
              style={{
                whiteSpace: 'nowrap',
                fontSize: 13,
                color: '#ffedbd',
                background: '#041423e3',
                padding: '4px 9px',
                border: '1px solid #e6bc7c91',
                borderRadius: 3,
                transform: 'translateY(-38px)',
                pointerEvents: 'none',
              }}
            >
              {drag >= 0
                ? '拖至「' + laws[hint][0] + '」融合 · 30 道韵'
                : laws[hint][0] + ' · ' + (strengths[hint] ? '已点亮' : '10 道韵')}
            </div>
          </Html>
        )}
      </group>
    </group>
  )
}
