import { memo, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as T from 'three'
import { realm, worldTypes } from '../engine/gameLoop'
import type { Point, SceneProps } from '../types/ui'

const tau = Math.PI * 2
const additive = { transparent: true, depthWrite: false, blending: T.AdditiveBlending }

// Three whorls of cupped petals share a single subdivided surface.
const Lotus = memo(function Lotus() {
  const petals = useRef<T.InstancedMesh>(null!)
  useLayoutEffect(() => {
    const petal = new T.Object3D()
    let index = 0
    for (let tier = 0; tier < 3; tier++) {
      const n = 15 - tier * 3
      for (let k = 0; k < n; k++) {
        petal.rotation.y = (tau * (k + tier * 0.42)) / n
        petal.scale.set(0.52 - tier * 0.045, 0.58 + tier * 0.49, 2.08 - tier * 0.61)
        petal.updateMatrix()
        petals.current.setMatrixAt(index++, petal.matrix)
      }
    }
    petals.current.instanceMatrix.needsUpdate = true
  }, [])
  useFrame((_, dt) => {
    petals.current.rotation.y += dt * 0.061
  })
  return (
    <instancedMesh ref={petals} args={[undefined, undefined, 36]} frustumCulled={false}>
      <planeGeometry args={[1, 1, 16, 24]} />
      <shaderMaterial
        side={T.DoubleSide}
        transparent
        depthWrite={false}
        forceSinglePass
        vertexShader={`
        varying vec2 st;
        void main(){
          st=uv;
          float u=2.*uv.x-1., v=uv.y;
          float span=pow(max(0.,sin(v*3.14159)),.73);
          vec3 p=vec3(u*span, v*v+.16*span*u*u, .06+v+.13*span);
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
        }`}
        fragmentShader={`
        varying vec2 st;
        void main(){
          float x=abs(st.x*2.-1.), y=st.y;
          float edge=smoothstep(.94,.99,x)+smoothstep(.95,1.,y);
          float rib=pow(max(0.,cos(16.*x+y*2.)),16.);
          vec3 jade=mix(vec3(.004,.052,.08),vec3(.035,.65,.53),y*y);
          jade+=vec3(1.4,.76,.25)*(edge+.23*exp(-55.*x)+.065*rib);
          gl_FragColor=vec4(jade,.72+.18*edge);
          #include <colorspace_fragment>
        }`}
      />
    </instancedMesh>
  )
})

// Each instance is a camera-facing glint. A negative second scale marks diffuse gas.
const starVertex = `
  varying vec2 p;
  varying vec3 shade;
  varying float haze;
  uniform float time;
  void main(){
    p=uv*2.-1.;
    haze=step(instanceMatrix[1].y,0.);
    vec4 center=modelViewMatrix*instanceMatrix[3];
    float diameter=instanceMatrix[0].x*length(modelViewMatrix[0].xyz);
    center.xy+=position.xy*diameter;
    shade=instanceColor*(.84+.16*sin(time*2.+instanceMatrix[3].z*63.));
    gl_Position=projectionMatrix*center;
  }
`
const starFragment = `
  varying vec2 p;
  varying vec3 shade;
  varying float haze;
  void main(){
    float d=length(p);
    float ray=exp(-60.*abs(p.x*p.y))*max(0.,1.-d);
    float glow=exp(-7.*d*d);
    float spark=exp(-44.*d*d)+.42*ray+.23*glow;
    gl_FragColor=vec4(shade,mix(spark,.067*glow,haze));
    #include <colorspace_fragment>
  }
`

const Spiral = memo(function Spiral({
  type,
  quality,
  life = 0,
  saints = 0,
}: {
  type: number
  quality: number
  life?: number
  saints?: number
}) {
  const ref = useRef<T.InstancedMesh>(null!)
  const uniforms = useMemo(() => ({ time: { value: 0 } }), [])
  const origin = type < 0
  const n = (origin ? [720, 1560, 2800] : [96, 232, 416])[quality]
  useLayoutEffect(() => {
    let seed = 158 + type
    const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
    const mesh = ref.current,
      m = new T.Matrix4(),
      color = new T.Color()
    const arms = origin ? 5 : [2, 3, 5, 4][type]
    const tint = origin ? '#42efda' : worldTypes[type][2]
    const size = origin ? 2.82 : 0.88
    for (let i = 0; i < n + 48; i++) {
      const soul = i >= n,
        saint = i >= n + 40,
        mist = !soul && i % 6 === 0
      const r = soul ? 0.35 + rand() * 0.47 : rand() ** 0.85
      const angle =
        (i * tau) / arms +
        r * (origin ? 4.7 : 3.1 + type * 0.42) +
        (rand() - 0.5) * (soul ? 4 : 0.36 + rand() ** 3)
      const diameter =
        i === 0
          ? 1.37
          : i === 1
            ? 0.54
            : saint
              ? 0.31
              : soul
                ? 0.12
                : mist
                  ? 0.37 + rand() * 0.36
                  : 0.017 + rand() ** 4 * 0.095
      const h = (rand() - 0.5) * (soul ? 0.6 : 0.056 + 0.24 * (1 - r) ** 2)
      const d = diameter * size
      m.makeScale(d, mist ? -d : d, d)
      if (i > 1) m.setPosition(size * r * Math.cos(angle), size * h, size * r * Math.sin(angle))
      mesh.setMatrixAt(i, m)
      color.set(
        i < 2 || saint ? '#ffd583' : soul ? '#fffad5' : i % 7 === 0 ? '#ffbb6c' : i % 5 === 0 ? '#9289ff' : tint,
      )
      color.multiplyScalar(i === 0 ? 3.3 : saint ? 5 : soul ? 2.4 : mist ? 1.1 : rand() * 1.7 + 0.34)
      mesh.setColorAt(i, color)
    }
    mesh.instanceMatrix.needsUpdate = true
    mesh.instanceColor!.needsUpdate = true
  }, [type, n, origin])
  useFrame(({ clock }, dt) => {
    uniforms.time.value = clock.elapsedTime
    ref.current.rotation.y += dt * (origin ? -0.068 : 0.16 + type * 0.076)
  })
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, n + 48]} count={n + life + saints} frustumCulled={false}>
      <planeGeometry />
      <shaderMaterial
        {...additive}
        vertexShader={starVertex}
        fragmentShader={starFragment}
        uniforms={uniforms}
        onUpdate={(m) => {
          m.uniforms = uniforms
        }}
      />
    </instancedMesh>
  )
})

const gilding = (() => {
  const points: number[] = []
  function segment(a: number, r: number, b: number, s: number) {
    points.push(Math.cos(a) * r, 0, Math.sin(a) * r, Math.cos(b) * s, 0, Math.sin(b) * s)
  }
  for (let i = 0; i < 240; i++) {
    const a = (tau * i) / 240,
      b = (tau * (i + 1)) / 240
    segment(a, 1.12, b, 1.12)
    if (i % 20 < 16) segment(a, 1.17, b, 1.17)
    if (i % 4 === 0) segment(a, 1.12, a, i % 20 === 0 ? 1.23 : 1.145)
    if (i % 20 === 0)
      for (const dir of [-1, 1]) {
        segment(a, 1.12, a + dir * 0.025, 1.18)
        segment(a + dir * 0.025, 1.18, a, 1.27)
      }
  }
  return new Float32Array(points)
})()
function Halo() {
  const ring = useRef<T.LineSegments>(null!)
  useFrame((_, dt) => {
    ring.current.rotation.y += dt * 0.18
  })
  return (
    <lineSegments ref={ring}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[gilding, 3]} />
      </bufferGeometry>
      <lineBasicMaterial {...additive} color={[1.6, 0.87, 0.3]} opacity={0.84} />
    </lineSegments>
  )
}

const veilVertex = `
  varying vec3 n, eye;
  void main(){
    vec4 mv=modelViewMatrix*vec4(position,1.);
    n=normalMatrix*normal;
    eye=-mv.xyz;
    gl_Position=projectionMatrix*mv;
  }
`
const veilFragment = `
  varying vec3 n, eye;
  uniform vec3 tint;
  void main(){
    vec3 normal=normalize(n);
    float edge=1.-clamp(dot(normal,normalize(eye)),0.,1.);
    float fresnel=pow(edge,2.6);
    float glint=pow(max(0.,dot(normal,normalize(vec3(-.56,.68,.46)))),64.);
    vec3 hue=mix(tint,vec3(.93,1.,.88),.46*fresnel+glint);
    gl_FragColor=vec4(hue*(.36+1.9*fresnel+glint),.13+.79*fresnel+.46*glint);
    #include <colorspace_fragment>
  }
`

function Bubble({
  type,
  age,
  quality,
  active,
  visit,
}: {
  type: number
  age: number
  quality: number
  active: boolean
  visit: () => void
}) {
  const uniforms = useMemo(() => ({ tint: { value: new T.Color(worldTypes[type][2]) } }), [type])
  const life = Math.min(40, Math.floor((age * 40) / 15))
  const saints = age < 15 ? 0 : Math.min(8, 1 + Math.floor((age - 15) / 90))
  return (
    <>
      <mesh
        onClick={(e) => {
          e.stopPropagation()
          if (e.delta < 5) visit()
        }}
      >
        <sphereGeometry args={[1, quality ? 48 : 28, quality ? 32 : 20]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          uniforms={uniforms}
          vertexShader={veilVertex}
          fragmentShader={veilFragment}
        />
      </mesh>
      <group rotation={[0.32 + type * 0.13, 0, [-0.48, 0.21, 0.56, -0.26][type], 'ZXY']}>
        <Spiral type={type} quality={quality} life={life} saints={saints} />
        {active && <Halo />}
      </group>
    </>
  )
}

// Fixed seats preserve the target of a tour when another world is created.
const seats: Point[] = [5, 1, 7, 11, 3, 9, 0, 6, 2, 8, 4, 10].map((slot) => {
  const angle = (tau * slot) / 12,
    y = Math.sin(angle)
  const z = (slot % 2 ? -0.73 : 0.86) - y * 1.12
  return [3.38 * Math.cos(angle), 0.32 + y * 2.72 + z * 0.32, z]
})

export function Genesis({ s, pick, selected, focus }: SceneProps) {
  const worlds = realm(s).epoch >= 7 ? s.worlds.slice(0, 12) : []
  const quality = s.quality,
    empty = !worlds.length
  const ratio = useThree(({ size }) => size.width / size.height)
  const zoom = Math.min(2.1, Math.max(1, 0.87 / ratio))
  const target = useRef(-1),
    previous = useRef(selected)
  const radius = worlds.length <= 6 ? 0.92 : 0.64
  function visit(i: number) {
    pick(i)
    previous.current = i
    if (target.current === i) {
      target.current = -1
      focus([0, 0, 0], 12.65 * zoom)
    } else {
      target.current = i
      focus(seats[i], 4.85 * radius * zoom)
    }
  }
  useEffect(() => {
    if (previous.current !== selected && worlds[selected]) {
      previous.current = target.current = selected
      focus(seats[selected], 4.85 * radius * zoom)
    }
  }, [selected, worlds.length, focus, radius, zoom])
  return (
    <>
      <group position={[0, 0.32, 0]} scale={empty ? 1.46 : 0.76}>
        <group position={[0, -1.24, 0]}>
          <Lotus />
        </group>
        <group rotation={[0.16, 0, -0.17]}>
          <Spiral type={-1} quality={quality} />
        </group>
        <group rotation={[0.68, 0, 0.29]} scale={0.88}>
          <Halo />
        </group>
        <group rotation={[-0.51, 0, -0.68]} scale={0.82}>
          <Halo />
        </group>
      </group>
      {worlds.map((w, i) => (
        <group key={i} position={seats[i]} scale={radius}>
          <Bubble type={w.type} age={w.age} quality={quality} active={selected === i} visit={() => visit(i)} />
        </group>
      ))}
    </>
  )
}
