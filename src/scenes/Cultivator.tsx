import { useFrame } from '@react-three/fiber'
import { memo, useMemo, useRef } from 'react'
import * as T from 'three'
type V = [number, number, number]
type Row = [number, number, number, number, number]
const gold = '#efb957',
  ink = '#071422',
  cloth = '#ccf1f6',
  jade = '#14697b'
function Satin({
  rows,
  color,
  fold = 0.06,
  glow = 0,
}: {
  rows: Row[]
  color: string
  fold?: number
  glow?: number
}) {
  const geo = useMemo(() => {
    const pts: number[] = [],
      faces: number[] = [],
      uv: number[] = []
    const rings = rows.map((p) => new T.Vector3(p[1], p[0], p[2]))
    const spine = new T.CatmullRomCurve3(rings),
      rad = new T.CatmullRomCurve3(rows.map((p) => new T.Vector3(p[3], p[4], 0)))
    const n = 72,
      m = rows.length * 5
    for (let i = 0; i <= m; i++) {
      const t = i / m,
        c = spine.getPoint(t),
        r = rad.getPoint(t)
      for (let j = 0; j <= n; j++) {
        const a = (j / n) * 2 * Math.PI,
          k =
            1 +
            fold *
              (Math.cos(a * 12 + 3 * t) * 0.7 + Math.cos(a * 22 - 2 * t) * 0.35 + Math.sin(a * 7 + 2 * t) * 0.65)
        pts.push(c.x + Math.cos(a) * r.x * k, c.y, c.z + Math.sin(a) * r.y * k)
        uv.push(j / n, t)
        const b = i * (n + 1) + j
        if (j < n && i < m) faces.push(b, b + 1, b + n + 1, b + 1, b + n + 2, b + n + 1)
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(faces)
    g.computeVertexNormals()
    return g
  }, [rows, fold])
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial
        color={color}
        side={T.DoubleSide}
        roughness={0.57}
        metalness={0.22}
        emissive={color}
        emissiveIntensity={glow}
      />
    </mesh>
  )
}

function Trim({ path, color = gold, r = 0.012 }: { path: V[]; color?: string; r?: number }) {
  const curve = useMemo(() => new T.CatmullRomCurve3(path.map((v) => new T.Vector3(...v))), [path])
  return (
    <mesh>
      <tubeGeometry args={[curve, 32, r, 5, false]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={color === gold ? 0.48 : 0.13}
        metalness={0.48}
      />
    </mesh>
  )
}
function Oval({ p, size, color, angle = 0 }: { p: V; size: V; color: string; angle?: number }) {
  return (
    <mesh position={p} rotation={[0, 0, angle]} scale={size}>
      <sphereGeometry args={[1, 28, 20]} />
      <meshStandardMaterial color={color} metalness={0.17} roughness={0.5} />
    </mesh>
  )
}
function Sleeve({ d, accent }: { d: number; accent: string }) {
  return (
    <group scale={[d, 1, 1]}>
      <Satin
        color={cloth}
        fold={0.092}
        rows={[
          [1.42, 0.32, 0, 0.04, 0.06],
          [1.34, 0.405, 0, 0.175, 0.178],
          [1.05, 0.54, -0.04, 0.209, 0.25],
          [0.72, 0.65, -0.12, 0.22, 0.32],
          [0.42, 0.8, -0.11, 0.237, 0.41],
          [0.24, 0.86, 0.016, 0.3, 0.48],
          [0.1, 0.9, 0.1, 0.33, 0.54],
          [0.065, 0.896, 0.08, 0.07, 0.08],
        ]}
      />
      <Satin
        color={accent}
        rows={[
          [1.43, 0.29, 0, 0.063, 0.11],
          [1.36, 0.4, 0.002, 0.175, 0.199],
          [1.24, 0.458, -0.009, 0.205, 0.215],
          [1.17, 0.47, -0.01, 0.165, 0.205],
        ]}
      />
      <Trim
        path={[
          [0.1, 1.46, 0.135],
          [0.36, 1.4, 0.212],
          [0.53, 1.3, 0.203],
          [0.64, 1.23, 0.112],
          [0.71, 1.11, -0.07],
        ]}
      />
      <Trim
        color={accent}
        r={0.036}
        path={[
          [0.31, 1.34, 0.185],
          [0.5, 1.07, 0.233],
          [0.61, 0.78, 0.236],
          [0.77, 0.41, 0.35],
          [1.02, 0.18, 0.468],
          [1.22, 0.107, 0.23],
        ]}
      />
      <Trim
        path={[
          [0.349, 1.32, 0.21],
          [0.552, 1.07, 0.235],
          [0.66, 0.77, 0.233],
          [0.815, 0.41, 0.35],
          [1.07, 0.18, 0.468],
          [1.23, 0.1, 0.23],
        ]}
      />
      <Oval p={[0.61, 0.68, -0.46]} size={[0.225, 0.14, 0.27]} color={jade} />
      <Oval p={[0.55, 0.685, -0.665]} size={[0.155, 0.065, 0.145]} angle={0.2} color="#f1c4a3" />
      <Trim
        path={[
          [0.55, 0.71, -0.725],
          [0.61, 0.779, -0.736],
          [0.64, 0.845, -0.719],
          [0.63, 0.862, -0.68],
          [0.59, 0.815, -0.67],
          [0.559, 0.75, -0.679],
        ]}
        color="#ebbb9d"
        r={0.023}
      />
    </group>
  )
}

function Ribbon({ d, accent }: { d: number; accent: string }) {
  const ref = useRef<T.Group>(null!)
  useFrame(({ clock }) => {
    ref.current.rotation.x = Math.sin(clock.elapsedTime * 1.1 + d) * 0.08
    ref.current.rotation.z = Math.sin(clock.elapsedTime * 0.91 + d) * 0.08
  })
  return (
    <group position={[0, 1.94, 0.05]} scale={[d, 1, 1]} ref={ref}>
      <Satin
        color={accent}
        fold={0.02}
        rows={[
          [0, 0.04, 0, 0.03, 0.03],
          [-0.08, 0.25, 0.13, 0.03, 0.05],
          [-0.23, 0.42, 0.27, 0.053, 0.03],
          [-0.325, 0.79, 0.25, 0.095, 0.05],
          [-0.43, 1.06, 0.13, 0.055, 0.07],
          [-0.54, 1.32, 0.16, 0.019, 0.04],
          [-0.84, 1.65, 0.25, 0.001, 0.001],
        ]}
      />
      <Trim
        r={0.008}
        path={[
          [0.06, 0, 0.01],
          [0.25, -0.1, 0.14],
          [0.43, -0.24, 0.28],
          [0.8, -0.33, 0.26],
          [1.06, -0.431, 0.19],
          [1.305, -0.556, 0.185],
          [1.64, -0.84, 0.239],
        ]}
      />
    </group>
  )
}

export const Cultivator = memo(function Cultivator({ epoch = 1 }: { epoch?: number }) {
  const accent = epColors[epoch - 1] || jade
  return (
    <group>
      <Satin
        color="#143953"
        rows={[
          [0.66, 0, 0, 0.36, 0.32],
          [0.49, 0, 0, 0.73, 0.5],
          [0.31, 0, 0.035, 0.89, 0.51],
          [0.17, 0, 0.078, 0.98, 0.574],
          [0.05, 0, 0.105, 1.145, 0.68],
          [0.04, 0, 0.1, 0.01, 0.02],
        ]}
      />
      <Satin
        color={cloth}
        fold={0.084}
        rows={[
          [0.78, 0, 0, 0.324, 0.264],
          [0.44, 0, 0.06, 0.62, 0.49],
          [0.236, 0, 0.072, 0.997, 0.65],
          [0.075, 0, 0.097, 1.244, 0.807],
          [0.052, 0, 0.11, 1.26, 0.815],
        ]}
      />
      <Oval p={[0, 0.303, -0.46]} size={[0.92, 0.218, 0.335]} color="#bee2e5" />
      <Oval p={[0, 0.268, -0.69]} size={[0.752, 0.119, 0.213]} color={accent} angle={0.12} />
      <Oval p={[0, 0.265, -0.7]} size={[0.738, 0.119, 0.208]} color="#e1f6f5" angle={-0.12} />
      <Satin
        color={cloth}
        rows={[
          [1.499, 0, 0, 0.147, 0.14],
          [1.402, 0, 0, 0.38, 0.2],
          [1.3, 0, 0, 0.456, 0.218],
          [1.09, 0, 0, 0.373, 0.253],
          [0.85, 0, 0, 0.29, 0.251],
          [0.633, 0, 0, 0.38, 0.286],
        ]}
      />
      <Satin
        color={accent}
        rows={[
          [0.89, 0, 0, 0.309, 0.269],
          [0.705, 0, 0, 0.36, 0.287],
        ]}
      />
      <Satin
        color={gold}
        glow={0.35}
        rows={[
          [0.773, 0, 0, 0.356, 0.286],
          [0.749, 0, 0, 0.361, 0.293],
        ]}
      />

      <Oval p={[0, 1.52, 0]} size={[0.113, 0.22, 0.122]} color="#ffd3ad" />
      <Oval p={[0, 1.744, -0.018]} size={[0.209, 0.26, 0.212]} color="#ffd1ae" />
      <Oval p={[0, 1.816, 0.03]} size={[0.239, 0.263, 0.234]} color={ink} />
      <Oval p={[0, 2.121, 0.07]} size={[0.14, 0.152, 0.125]} color={ink} />
      <Oval p={[0, 1.73, -0.222]} size={[0.03, 0.049, 0.034]} color="#f1c2a5" />
      <Trim
        path={[
          [-0.041, 1.62, -0.205],
          [0, 1.617, -0.21],
          [0.041, 1.62, -0.205],
        ]}
        r={0.007}
        color="#a45046"
      />
      <Satin
        color="#091329"
        fold={0.064}
        rows={[
          [1.94, 0, 0.075, 0.197, 0.152],
          [1.67, 0.015, 0.13, 0.212, 0.176],
          [1.37, 0, 0.245, 0.221, 0.11],
          [1.1, 0.01, 0.292, 0.197, 0.092],
          [0.79, 0.09, 0.347, 0.22, 0.084],
          [0.56, 0.21, 0.502, 0.159, 0.041],
          [0.35, 0.285, 0.656, 0.15, 0.024],
          [0.187, 0.208, 0.796, 0.001, 0.001],
        ]}
      />
      <Satin
        color={gold}
        glow={0.4}
        fold={0.12}
        rows={[
          [2.18, 0, 0.067, 0.145, 0.132],
          [2.105, 0, 0.07, 0.133, 0.12],
          [2.055, 0, 0.07, 0.156, 0.146],
        ]}
      />
      <Trim
        path={[
          [-0.279, 2.072, 0.068],
          [0, 2.104, 0.062],
          [0.269, 2.14, 0.052],
        ]}
        r={0.013}
      />
      {[-1, 1].map((d) => (
        <group key={d}>
          <Sleeve d={d} accent={accent} />
          <Ribbon d={d} accent={accent} />
          <group scale={[d, 1, 1]}>
            <Trim
              path={[
                [0.155, 1.51, -0.04],
                [0.23, 1.37, -0.19],
                [0.055, 1.13, -0.245],
                [-0.25, 0.91, -0.17],
              ]}
              color={accent}
              r={0.054}
            />
            <Trim
              path={[
                [0.151, 1.54, -0.035],
                [0.212, 1.36, -0.212],
                [0.055, 1.136, -0.299],
                [-0.246, 0.92, -0.2],
              ]}
              r={0.009}
            />
            <Trim
              path={[
                [0.03, 1.761, -0.225],
                [0.091, 1.743, -0.213],
                [0.151, 1.77, -0.168],
              ]}
              color={ink}
              r={0.008}
            />
            <Trim
              path={[
                [0.038, 1.803, -0.23],
                [0.106, 1.801, -0.206],
                [0.16, 1.821, -0.177],
              ]}
              color={ink}
              r={0.012}
            />
            <Trim
              path={[
                [0.05, 2.0, -0.095],
                [0.175, 1.89, -0.155],
                [0.206, 1.655, -0.139],
                [0.189, 1.4, -0.202],
                [0.231, 1.109, -0.242],
              ]}
              color={ink}
              r={0.022}
            />
            <Trim
              path={[
                [0.163, 1.85, 0.131],
                [0.211, 1.53, 0.196],
                [0.238, 1.24, 0.264],
                [0.333, 0.81, 0.337],
                [0.472, 0.581, 0.472],
                [0.486, 0.241, 0.733],
              ]}
              color={ink}
              r={0.029}
            />

            <Trim
              path={[
                [0.1, 2.086, 0.134],
                [0.15, 2.16, 0.12],
                [0.115, 2.26, 0.12],
                [0.06, 2.192, 0.161],
                [0, 2.167, 0.191],
              ]}
            />
            <Trim
              path={[
                [0, 2.25, 0.13],
                [0.023, 2.302, 0.107],
                [0.056, 2.35, 0.092],
              ]}
            />
            <Trim
              path={[
                [0.31, 0.73, 0.187],
                [0.384, 0.473, 0.49],
                [0.602, 0.25, 0.636],
                [0.801, 0.09, 0.708],
              ]}
              color={accent}
              r={0.036}
            />
            <Trim
              path={[
                [0.29, 0.74, 0.206],
                [0.342, 0.48, 0.51],
                [0.56, 0.249, 0.684],
                [0.762, 0.08, 0.73],
              ]}
            />
            <Trim
              path={[
                [0.199, 1.398, 0.264],
                [0.33, 1.258, 0.242],
                [0.32, 1.135, 0.253],
                [0.26, 1.189, 0.234],
                [0.49, 0.988, 0.226],
              ]}
              r={0.009}
            />
          </group>
        </group>
      ))}
      <mesh position={[0, 2.137, 0.193]} scale={[0.044, 0.075, 0.044]}>
        <octahedronGeometry />
        <meshBasicMaterial color="#73fff0" toneMapped={false} />
      </mesh>
    </group>
  )
})
const epColors = ['#186282', '#17818e', '#4c548e', '#c68939', '#7751ad', '#3a56ac', '#9951ce', '#e99650']
