import { memo, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'

function inscription(floor: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1536
  const g = canvas.getContext('2d')!
  g.translate(768, 768)
  const tau = Math.PI * 2
  const gold = '#ffcf75',
    pale = '#fff1bb',
    aqua = '#75fff4'
  function radial(count: number, draw: (i: number) => void) {
    for (let i = 0; i < count; i++) {
      g.save()
      g.rotate((i / count) * tau)
      draw(i)
      g.restore()
    }
  }
  function arc(r: number, w: number, c = gold, start = 0, end = tau) {
    g.beginPath()
    g.arc(0, 0, r, start, end)
    g.lineWidth = w
    g.strokeStyle = c
    g.stroke()
  }
  function line(xys: number[], c = gold, w = 2) {
    g.lineWidth = w
    g.strokeStyle = c
    g.beginPath()
    g.moveTo(xys[0], xys[1])
    for (let i = 2; i < xys.length; i += 2) g.lineTo(xys[i], xys[i + 1])
    g.stroke()
  }
  function glyph(text: string, y: number, size: number, c: string) {
    g.font = 'bold ' + size + 'px KaiTi, STKaiti, serif'
    g.textBaseline = 'middle'
    g.textAlign = 'center'
    g.fillStyle = c
    g.fillText(text, 0, -y)
  }
  if (floor) {
    const grad = g.createRadialGradient(0, 0, 60, 0, 0, 752)
    grad.addColorStop(0, '#194e5f')
    grad.addColorStop(0.43, '#123648')
    grad.addColorStop(0.65, '#246273')
    grad.addColorStop(0.68, '#112c42')
    grad.addColorStop(0.89, '#0a2131')
    grad.addColorStop(1, '#254459')
    g.fillStyle = grad
    g.beginPath()
    g.arc(0, 0, 752, 0, tau)
    g.fill()
    radial(96, (i) => {
      line([0, -215, 0, -745], i % 3 ? '#245265' : '#072639', i % 3 ? 1 : 4)
      if (i % 3 === 0) line([3, -429, 3, -749], '#417481', 1.5)
      line([0, -715, 0, -739], i % 3 ? gold : pale, 3)
    })
    arc(751, 8, gold)
    arc(741, 2)
    arc(711, 3)
    arc(706, 2)
    arc(674, 2)
    arc(494, 3, gold)
    arc(485, 7, aqua)
    arc(472, 2)
    arc(344, 2)
    arc(295, 6, aqua)
    radial(32, () => {
      line([-33, -672, -27, -701, 28, -701, 32, -672], gold, 2)
      line([-22, -691, -7, -691, -7, -682, 9, -682, 9, -691, 23, -691], gold, 2)
    })
    radial(16, () => {
      g.beginPath()
      g.moveTo(0, -190)
      g.bezierCurveTo(84, -245, 81, -372, 0, -469)
      g.bezierCurveTo(-81, -372, -84, -245, 0, -190)
      g.lineWidth = 3
      g.strokeStyle = '#72dace'
      g.stroke()
      line([0, -308, 28, -356, 0, -441, -28, -356, 0, -308], gold)
    })
  }

  if (!floor) {
    g.shadowColor = '#ff8a28'
    g.shadowBlur = 6
    arc(694, 3)
    arc(682, 1.8)
    arc(662, 3, pale)
    arc(530, 3)
    arc(518, 2)
    arc(492, 1.6)
    arc(407, 2)
    arc(403, 1.3, pale)
    arc(377, 3)
    radial(160, (i) => {
      line([0, -538, 0, -(i % 5 ? 553 : 566)], gold, i % 5 ? 1.4 : 3)
    })
    radial(64, (i) => {
      line([0, -660, 0, -674], pale, 2.5)
      if (i % 8 === 0) {
        line([0, -752, -16, -692, 0, -648, 16, -692, 0, -752], pale, 4)
        line([0, -724, 0, -675], gold, 6)
        line([-68, -687, -26, -700, 0, -751, 26, -700, 68, -687], gold)
      }
    })
    radial(24, (i) => {
      glyph('甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥道玄'[i], 606, 50, pale)
    })
    radial(8, () => {
      line([0, -485, 342, -342, 485, 0], gold, 2)
      line([0, -485, 100, -351, 342, -342], gold, 1.05)
      line([0, -432, 306, -306, 432, 0], pale)
    })
  }

  radial(8, (i) => {
    if (floor) glyph('乾兑离震巽坎艮坤'[i], 536, 51, pale)
    const y0 = floor ? 637 : 464
    for (let j = 0; j < 3; j++) {
      const y = -(y0 - j * (floor ? 25 : 18)),
        w = floor ? 70 : 45
      g.fillStyle = pale
      if ([7, 3, 5, 1, 6, 2, 4, 0][i] & (1 << j)) g.fillRect(-w, y, w * 2, floor ? 15 : 9)
      else {
        g.fillRect(-w, y, w - 9, floor ? 15 : 9)
        g.fillRect(9, y, w - 9, floor ? 15 : 9)
      }
    }
    if (floor) {
      g.rotate(Math.PI / 8)
      line([0, -504, 0, -669], gold, 3)
      line([0, -539, 30, -585, 0, -631, -30, -585, 0, -539], pale, 3)
    }
  })
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
function Etching({ floor = false }: { floor?: boolean }) {
  const map = useMemo(() => inscription(floor), [floor])
  const ref = useRef<T.Mesh>(null!)
  useFrame(({ clock }) => {
    ref.current.rotation.z = clock.elapsedTime * (floor ? 0.018 : -0.045)
  })
  return (
    <mesh ref={ref} scale={floor ? 7.06 : 4.84}>
      <planeGeometry />
      <meshBasicMaterial
        transparent
        map={map}
        depthWrite={floor}
        alphaTest={0.03}
        side={T.DoubleSide}
        color={floor ? [1.05, 1.16, 1.12] : [1.8, 1.51, 1.22]}
        toneMapped={false}
      />
    </mesh>
  )
}
export function Ring({
  r,
  y = 0,
  w = 0.011,
  color = '#ffc574',
  power = 1.32,
}: {
  r: number
  y?: number
  w?: number
  color?: string
  power?: number
}) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]}>
      <torusGeometry args={[r, w, 6, 160]} />
      <meshBasicMaterial color={new T.Color(color).multiplyScalar(power)} toneMapped={false} />
    </mesh>
  )
}

function JadeSteps() {
  const ref = useRef<T.InstancedMesh>(null!)
  const crowns = useRef<T.InstancedMesh>(null!)
  const temp = useMemo(() => new T.Object3D(), [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 0.032
    for (let i = 0; i < 48; i++) {
      const a = t + (i * Math.PI) / 24,
        major = i % 6 === 0
      const h = major ? 0.35 : 0.075
      temp.position.set(Math.sin(a) * 3.7, major ? 0.5 + Math.sin(t * 31 + i) * 0.13 : -0.18, Math.cos(a) * 3.7)
      temp.rotation.set(0, a + 12 * t, 0)
      temp.scale.set(h * 0.27, h, h * 0.27)
      temp.updateMatrix()
      ref.current.setMatrixAt(i, temp.matrix)
      if (major) {
        temp.scale.set(0.18, 0.18, 0.18)
        temp.rotation.set(0.3, 0, a + t * 31)
        temp.updateMatrix()
        crowns.current.setMatrixAt(i / 6, temp.matrix)
      }
    }
    ref.current.instanceMatrix.needsUpdate = true
    crowns.current.instanceMatrix.needsUpdate = true
  })
  return (
    <>
      <instancedMesh ref={ref} args={[undefined, undefined, 48]} frustumCulled={false}>
        <octahedronGeometry />
        <shaderMaterial
          toneMapped={false}
          vertexShader={`
 varying vec3 vLocal;
 varying vec3 vNormalJade;
 void main(){
   vLocal=position;
   vNormalJade=normalize(normalMatrix*mat3(instanceMatrix)*normal);
   gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
 }`}
          fragmentShader={`
 varying vec3 vLocal;
 varying vec3 vNormalJade;
 void main(){
   float edge=min(abs(vLocal.x),abs(vLocal.z));
   float c=smoothstep(-.8,.85,vLocal.y)+.22*vNormalJade.x;
   vec3 tint=mix(vec3(.006,.09,.14),vec3(.06,1.28,1.09),c);
   tint+=vec3(.2,.95,1.1)*(1.-smoothstep(.0,.045,edge));
   if(abs(vLocal.y)>.76||abs(vLocal.y)<.023)tint=vec3(2.3,1.4,.44);
   gl_FragColor=vec4(tint,1.);
   #include <colorspace_fragment>
 }`}
        />
      </instancedMesh>
      <instancedMesh ref={crowns} args={[undefined, undefined, 8]} frustumCulled={false}>
        <torusGeometry args={[1, 0.027, 4, 32]} />
        <meshBasicMaterial color={[1.8, 1.2, 0.5]} toneMapped={false} />
      </instancedMesh>
    </>
  )
}
export const Altar = memo(function Altar() {
  return (
    <group>
      <group rotation={[-Math.PI / 2, 0, 0]}>
        <Etching floor />
      </group>
      {[
        [3.46, 3.52, 0.11, -0.064],
        [3.49, 3.35, 0.23, -0.23],
        [3.43, 3.43, 0.08, -0.376],
        [3.35, 2.7, 0.46, -0.645],
        [2.82, 2.68, 0.2, -0.93],
      ].map(([r, b, h, y], i) => (
        <mesh position={[0, y, 0]} key={i}>
          <cylinderGeometry args={[r, b, h, 48]} />
          <meshStandardMaterial
            color={i % 2 ? '#16394c' : '#1a5260'}
            roughness={0.35}
            flatShading
            metalness={0.42}
          />
        </mesh>
      ))}
      <Ring r={3.46} y={-0.008} w={0.013} />
      <Ring r={3.525} y={-0.122} w={0.016} />
      <Ring r={3.45} y={-0.36} w={0.015} color="#5cfcfa" />
      <Ring r={3.375} y={-0.439} w={0.019} />
      <Ring r={2.81} y={-0.914} w={0.013} />
      <Ring r={3.7} y={-0.182} w={0.008} />
      <JadeSteps />
      <Ring r={1.53} y={0.025} color="#89fff6" w={0.018} />
      <Ring r={2.29} y={0.01} color="#acece5" w={0.011} />
      <group position={[0, 1.27, -0.88]} rotation={[-0.206, 0, 0]}>
        <Etching />
      </group>
    </group>
  )
})
