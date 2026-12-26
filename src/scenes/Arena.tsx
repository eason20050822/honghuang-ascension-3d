import { memo, useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Html } from './Label'
import * as T from 'three'
import { enemies, techniques, treasures } from '../data'
import { realm, worn } from '../engine/gameLoop'
import type { Battle } from '../types'
import type { SceneProps, Point } from '../types/ui'
import { Cultivator } from './Cultivator'
import { Relic } from './Relic'

const tau = 2 * Math.PI,
  distance = 2.05,
  beat = 380
const gold = '#f4c477',
  ivory = '#fff0c4',
  ink = '#0f1526'
const hues = ['#ff3442', '#93fffb', '#ff431c', '#9eacff', '#ffce44', '#e39eff']
const bell = treasures.findIndex((t) => t[0] === '混沌钟')
const lotus = treasures.findIndex((t) => t[0] === '十二品功德金莲')
const disc = treasures.findIndex((t) => t[3] === 'disc')
const unit = (n: number) => Math.max(0, Math.min(1, n))
const smooth = (n: number) => {
  const u = unit(n)
  return u * u * (3 - 2 * u)
}
const sides = [-1, 1]
type Tint = string | T.Color
type Knot = [number, number, number, number]

// Pack all of a creature's facets into one vertex-coloured mesh, including its armour.
class Sculpture {
  private xyz: number[] = []
  private rgb: number[] = []
  private stone = new T.IcosahedronGeometry(1, 1)
  private gem = new T.OctahedronGeometry()
  private vertex(v: T.Vector3, c: T.Color) {
    this.xyz.push(v.x, v.y, v.z)
    this.rgb.push(c.r, c.g, c.b)
  }
  add(g: T.BufferGeometry, at: Point, size: Point, color: Tint, rot: Point = [0, 0, 0]) {
    const matrix = new T.Matrix4().compose(
      new T.Vector3(...at),
      new T.Quaternion().setFromEuler(new T.Euler(...rot)),
      new T.Vector3(...size),
    )
    const v = new T.Vector3(),
      c = new T.Color(color),
      p = g.getAttribute('position')
    for (let i = 0; i < (g.index?.count ?? p.count); i++) {
      this.vertex(v.fromBufferAttribute(p, g.index ? g.index.getX(i) : i).applyMatrix4(matrix), c)
    }
  }
  oval(at: Point, size: Point, c: Tint, rot: Point = [0, 0, 0]) {
    this.add(this.stone, at, size, c, rot)
  }
  facet(at: Point, size: Point, c: Tint, rot: Point = [0, 0, 0]) {
    this.add(this.gem, at, size, c, rot)
  }
  // Swept, tapered sections for tusks, whiskers, spines, claws and tails.
  curve(nodes: Knot[], color: Tint, n = 8) {
    const path = new T.CatmullRomCurve3(nodes.map(([x, y, z]) => new T.Vector3(x, y, z)))
    const steps = (nodes.length - 1) * 4,
      frames = path.computeFrenetFrames(steps, false)
    const c = new T.Color(color)
    let last: T.Vector3[] = []
    for (let j = 0; j <= steps; j++) {
      const p = path.getPointAt(j / steps),
        f = j / 4,
        k = Math.min(nodes.length - 2, Math.floor(f))
      const r = T.MathUtils.lerp(nodes[k][3], nodes[k + 1][3], f - k)
      const row = Array.from({ length: n }, (_, i) =>
        p
          .clone()
          .addScaledVector(frames.normals[j], Math.cos((i * tau) / n) * r)
          .addScaledVector(frames.binormals[j], Math.sin((i * tau) / n) * r),
      )
      if (j > 0)
        for (let i = 0; i < n; i++) {
          const m = (i + 1) % n
          for (const v of [last[i], last[m], row[i], row[i], last[m], row[m]]) this.vertex(v, c)
        }
      last = row
    }
  }
  finish() {
    this.stone.dispose()
    this.gem.dispose()
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.rgb, 3))
    g.computeVertexNormals()
    return g
  }
}

function creature(form: number, tint: string) {
  const b = new Sculpture()
  const tone = (k: number) => new T.Color(tint).multiplyScalar(k)
  const plate = tone(0.76),
    dark = tone(0.24).add(new T.Color('#192339')),
    trim = tone(1.6)
  const fire = new T.Color('#ff5326').multiplyScalar(5)
  function eyes(x: number, y: number, z: number) {
    for (const d of sides) {
      b.oval([d * x, y, z], [0.144, 0.075, 0.081], ink, [0, d * 0.44, d * 0.35])
      b.oval([d * x, y, z + 0.036], [0.117, 0.041, 0.07], fire, [0, d * 0.44, d * 0.35])
      b.facet([d * x, y + 0.088, z + 0.01], [0.235, 0.078, 0.104], gold, [0, d * 0.42, d * 0.37])
    }
  }
  function legs(lion: boolean) {
    for (const d of sides)
      for (const f of sides) {
        const x = d * 0.42,
          z = f * 0.62
        b.oval([x, 0.74, z], [0.32, 0.57, 0.37], dark, [f * 0.21, 0, 0])
        b.oval([x, 0.39, z + 0.035], [0.23, 0.33, 0.251], plate)
        b.oval([x, 0.29, z + 0.03], [0.245, 0.076, 0.267], gold)
        b.oval([x, 0.157, z + 0.092], [0.27, 0.177, 0.314], ink)
        for (let j = -1; j <= 1; j++)
          b.facet([x + 0.13 * j, 0.1, z + 0.34], [0.069, 0.095, lion ? 0.2 : 0.118], lion ? ivory : trim, [
            0.26,
            0,
            j * 0.04,
          ])
      }
  }
  if (form === 0) {
    // Armoured mountain rhinoceros
    legs(false)
    b.oval([0, 1.05, -0.18], [0.75, 0.67, 1.17], dark)
    for (let i = 0; i < 4; i++) {
      const z = 0.51 - i * 0.39,
        y = 1.11 - i * 0.048
      b.oval([0, y, z], [0.807 - i * 0.044, 0.7, 0.48], i % 2 ? dark : plate)
      for (const d of sides) {
        b.curve(
          [
            [d * 0.17, y + 0.55, z, 0.034],
            [d * 0.64, y + 0.37, z, 0.029],
            [d * (0.79 - i * 0.041), y, z, 0.019],
          ],
          gold,
          5,
        )
        b.facet([d * (0.8 - i * 0.04), y + 0.02, z], [0.037, 0.2, 0.098], trim, [0.24, 0, 0])
      }
      b.curve(
        [
          [0, y + 0.48, z, 0.25],
          [0, y + 0.83, z - 0.1, 0.127],
          [0, y + 1.09 - i * 0.085, z - 0.32, 0],
        ],
        i % 2 ? gold : trim,
      )
    }
    b.oval([0, 1.21, 0.82], [0.59, 0.58, 0.68], dark, [0.3, 0, 0])
    b.oval([0, 0.985, 1.29], [0.418, 0.31, 0.409], plate)
    b.oval([0, 0.94, 1.546], [0.37, 0.18, 0.185], ink)
    b.facet([0, 1.47, 1.175], [0.36, 0.323, 0.18], plate, [-0.32, 0, 0])
    b.curve(
      [
        [0, 1.13, 1.417, 0.205],
        [0, 1.54, 1.57, 0.143],
        [0, 1.89, 1.596, 0.077],
        [0, 2.21, 1.498, 0],
      ],
      ivory,
      10,
    )
    b.oval([0, 1.272, 1.483], [0.222, 0.089, 0.185], gold, [0.34, 0, 0])
    for (const d of sides) {
      b.facet([d * 0.492, 1.592, 0.785], [0.117, 0.319, 0.151], plate, [-0.22, 0, -d * 0.64])
      b.curve(
        [
          [d * 0.3, 0.88, 1.34, 0.09],
          [d * 0.46, 0.999, 1.502, 0.056],
          [d * 0.483, 1.207, 1.536, 0],
        ],
        gold,
      )
    }
    eyes(0.399, 1.33, 1.239)
  } else if (form === 1) {
    // Saber-toothed guardian with a flame mane and a long, raised tail
    legs(true)
    b.oval([0, 0.94, -0.13], [0.62, 0.53, 1.084], plate)
    b.curve(
      [
        [0, 0.989, -0.87, 0.139],
        [0.17, 1.246, -1.454, 0.09],
        [0.313, 1.88, -1.507, 0.066],
        [0.263, 2.05, -1.19, 0.05],
      ],
      plate,
    )
    b.facet([0.235, 2.113, -1.139], [0.13, 0.11, 0.33], trim, [0.3, 0, 0])
    b.oval([0, 1.402, 0.562], [0.654, 0.76, 0.56], dark)
    for (let i = 0; i < 19; i++) {
      const a = (i * tau) / 19,
        x = Math.sin(a),
        y = Math.cos(a)
      b.curve(
        [
          [0.42 * x, 1.379 + 0.49 * y, 0.74, 0.205],
          [0.65 * x, 1.37 + 0.7 * y, 0.43, 0.148],
          [0.945 * x, 1.39 + 0.92 * y, 0.016, 0],
        ],
        i % 3 === 0 ? gold : i % 2 ? plate : trim,
        6,
      )
    }
    b.oval([0, 1.496, 0.94], [0.531, 0.513, 0.421], plate)
    b.oval([0, 1.211, 1.238], [0.298, 0.207, 0.19], ink)
    for (const d of sides) {
      b.facet([d * 0.393, 1.863, 0.97], [0.194, 0.338, 0.134], gold, [-0.22, 0, -d * 0.36])
      b.oval([d * 0.144, 1.339, 1.345], [0.189, 0.146, 0.165], ivory)
      b.curve(
        [
          [d * 0.234, 1.313, 1.429, 0.079],
          [d * 0.256, 1.117, 1.485, 0.046],
          [d * 0.216, 0.985, 1.475, 0],
        ],
        ivory,
      )
    }
    b.facet([0, 1.44, 1.461], [0.132, 0.098, 0.08], ink)
    b.facet([0, 1.811, 1.283], [0.08, 0.183, 0.08], gold)
    eyes(0.229, 1.588, 1.275)
  } else if (form === 2) {
    // Coiled dragon
    const coils: Knot[] = [
      [1.206, 0.73, 0.467, 0],
      [0.795, 0.265, -0.513, 0.12],
      [-0.31, 0.18, -0.87, 0.19],
      [-0.909, 0.237, 0.19, 0.214],
      [-0.125, 0.26, 0.823, 0.226],
      [0.613, 0.406, 0.239, 0.259],
      [0.347, 0.899, -0.409, 0.284],
      [-0.338, 1.226, -0.383, 0.274],
      [-0.424, 1.71, 0.043, 0.292],
      [0, 1.881, 0.48, 0.287],
    ]
    b.curve(coils, plate, 12)
    const spine = new T.CatmullRomCurve3(coils.map(([x, y, z]) => new T.Vector3(x, y, z)))
    for (let j = 3; j < 28; j++) {
      const p = spine.getPointAt(j / 28),
        r = 0.083 + 0.196 * Math.min(1, j / 17)
      b.facet([p.x, p.y + r, p.z], [0.146, 0.218, 0.149], j % 3 === 0 ? gold : dark, [-0.59, 0, 0.27])
    }
    b.oval([0, 1.886, 0.658], [0.42, 0.369, 0.485], dark)
    b.oval([0, 1.749, 1.087], [0.254, 0.169, 0.345], plate)
    eyes(0.239, 1.97, 0.976)
    for (const d of sides) {
      b.curve(
        [
          [d * 0.19, 2.04, 0.613, 0.105],
          [d * 0.391, 2.32, 0.43, 0.073],
          [d * 0.458, 2.56, 0.084, 0],
        ],
        gold,
      )
      b.curve(
        [
          [d * 0.36, 2.261, 0.462, 0.055],
          [d * 0.506, 2.423, 0.5, 0],
        ],
        ivory,
      )
      b.curve(
        [
          [d * 0.156, 1.77, 1.327, 0.029],
          [d * 0.494, 1.7, 1.189, 0.022],
          [d * 0.86, 1.545, 1, 0.018],
          [d * 1.046, 1.745, 0.767, 0],
        ],
        gold,
        5,
      )
      b.facet([d * 0.156, 1.616, 1.259], [0.046, 0.128, 0.041], ivory)
      for (let j = 0; j < 5; j++)
        b.facet([d * (0.342 + 0.049 * j), 1.964 - j * 0.097, 0.604], [0.127, 0.149, 0.43], j % 2 ? trim : plate, [
          j * 0.17,
          -d * 0.69,
          0,
        ])
    }
  } else if (form === 3) {
    // Twin-headed raptor
    b.oval([0, 1.173, 0], [0.449, 0.67, 0.522], dark, [-0.38, 0, 0])
    for (let i = -3; i <= 3; i++)
      b.facet([i * 0.147, 0.667, -0.564], [0.131, 0.218, 0.817], i % 2 ? trim : plate, [-0.58, i * -0.234, 0])
    for (const d of sides) {
      b.curve(
        [
          [d * 0.141, 1.36, 0.07, 0.213],
          [d * 0.284, 1.733, 0.224, 0.142],
          [d * 0.326, 1.843, 0.488, 0.169],
        ],
        plate,
      )
      b.oval([d * 0.33, 1.876, 0.498], [0.232, 0.23, 0.283], ivory)
      b.curve(
        [
          [d * 0.337, 1.838, 0.681, 0.142],
          [d * 0.346, 1.807, 0.948, 0.079],
          [d * 0.346, 1.675, 1.015, 0],
        ],
        gold,
      )
      b.facet([d * 0.355, 2.011, 0.29], [0.147, 0.112, 0.371], trim, [0.438, -d * 0.335, 0])
      b.facet([d * 0.486, 1.936, 0.668], [0.066, 0.055, 0.121], fire, [0.27, 0, 0])
      b.curve(
        [
          [d * 0.19, 0.99, 0.144, 0.122],
          [d * 0.251, 0.595, 0.283, 0.067],
          [d * 0.251, 0.435, 0.47, 0.059],
        ],
        gold,
      )
      for (let i = -1; i <= 1; i++)
        b.curve(
          [
            [d * 0.251, 0.457, 0.447, 0.044],
            [d * 0.251 + 0.079 * i, 0.369, 0.611, 0.037],
            [d * 0.251 + 0.11 * i, 0.231, 0.63, 0],
          ],
          ivory,
          5,
        )
    }
  } else {
    // Four-armed thunder spirit
    b.oval([0, 1.16, 0], [0.631, 0.813, 0.53], dark)
    b.oval([0, 1.876, 0.06], [0.391, 0.405, 0.323], plate)
    b.facet([0, 1.945, 0.284], [0.387, 0.41, 0.143], ink)
    eyes(0.153, 1.937, 0.357)
    b.add(new T.TorusGeometry(0.282, 0.046, 7, 35), [0, 1.173, 0.53], [1, 1, 1], gold)
    b.oval([0, 1.17, 0.501], [0.243, 0.243, 0.151], trim)
    b.facet([0, 1.17, 0.646], [0.052, 0.179, 0.035], ivory)
    for (const d of sides) {
      b.curve(
        [
          [d * 0.223, 2.048, 0.052, 0.139],
          [d * 0.477, 2.236, 0, 0.099],
          [d * 0.536, 2.576, 0.15, 0],
        ],
        gold,
      )
      b.curve(
        [
          [d * 0.284, 0.75, 0, 0.225],
          [d * 0.379, 0.388, -0.149, 0.16],
          [d * 0.328, 0.153, 0.209, 0.119],
        ],
        plate,
      )
      b.oval([d * 0.351, 0.145, 0.2], [0.211, 0.163, 0.282], dark)
      for (const f of sides) {
        const y = 1.273 + f * 0.242
        b.curve(
          [
            [d * 0.374, y, 0.008, 0.189],
            [d * 0.777, y + f * 0.088, 0, 0.161],
            [d * 0.994, y + 0.376 * f, 0.426, 0.139],
          ],
          plate,
        )
        b.oval([d * 0.604, y, 0.044], [0.239, 0.22, 0.252], gold)
        b.oval([d * 1.037, y + 0.404 * f, 0.496], [0.197, 0.186, 0.196], dark)
        for (let i = -1; i <= 1; i++)
          b.curve(
            [
              [d * 1.076 + i * 0.106, y + 0.409 * f, 0.578, 0.061],
              [d * 1.046 + i * 0.143, y + 0.443 * f, 0.774, 0.038],
              [d * 0.966 + i * 0.136, y + 0.353 * f, 0.906, 0],
            ],
            ivory,
            5,
          )
      }
    }
  }
  return b.finish()
}

function wing(tint: string) {
  const b = new Sculpture()
  b.curve(
    [
      [0, 0, 0, 0.139],
      [0.64, 0.549, -0.15, 0.132],
      [1.411, 0.97, -0.46, 0],
    ],
    gold,
  )
  for (let j = 0; j < 12; j++) {
    const a = j / 11
    b.facet(
      [0.396 + 0.69 * a, -0.117 + 0.767 * a, -0.217],
      [0.148, 0.699, 0.074],
      j % 3 ? new T.Color(tint).multiplyScalar(0.32 + 0.57 * a) : tint,
      [0.397, 0, 0.622 + 1.42 * a],
    )
    b.facet([0.323 + 0.515 * a, 0.027 + 0.544 * a, -0.028], [0.076, 0.364, 0.062], j % 3 ? gold : tint, [
      0.406,
      0,
      0.537 + 1.47 * a,
    ])
  }
  return b.finish()
}

function useShape(build: () => T.BufferGeometry, deps: (string | number)[]) {
  const shape = useMemo(build, deps)
  useEffect(() => () => shape.dispose(), [shape])
  return shape
}

const Beast = memo(function Beast({ form, tint }: { form: number; tint: string }) {
  const body = useShape(() => creature(form, tint), [form, tint])
  const plumage = useShape(() => (form === 3 ? wing(tint) : new T.BufferGeometry()), [form, tint])
  const pair = useRef<T.Group>(null!)
  useFrame(({ clock }) => {
    if (pair.current)
      for (const m of pair.current.children) m.rotation.z = m.scale.x * 0.21 * Math.sin(clock.elapsedTime * 3)
  })
  const finish = <meshStandardMaterial vertexColors roughness={0.48} metalness={0.24} side={T.DoubleSide} />
  return (
    <group rotation={[0, [-0.98, -0.74, -0.57, -0.37, -0.44][form], 0]} scale={[0.93, 0.97, 0.97, 0.93, 1][form]}>
      <mesh geometry={body}>{finish}</mesh>
      {form === 3 && (
        <group ref={pair} position={[0, 1.351, 0]}>
          {sides.map((d) => (
            <mesh key={d} position={[d * 0.127, 0, 0]} scale={[d, 1, 1]} geometry={plumage}>
              {finish}
            </mesh>
          ))}
        </group>
      )}
    </group>
  )
})

function dais() {
  const b = new Sculpture()
  for (const [a, c, h, y] of [
    [1.46, 1.49, 0.09, -0.048],
    [1.49, 1.29, 0.219, -0.199],
    [1.25, 0.914, 0.106, -0.373],
    [0.918, 0.438, 0.19, -0.528],
  ]) {
    b.add(new T.CylinderGeometry(a, c, h, 24), [0, y, 0], [1, 1, 1], y < -0.3 ? '#184050' : '#102d41')
  }
  for (const [r, y] of [
    [1.451, 0],
    [1.492, -0.094],
    [1.289, -0.306],
    [0.917, -0.42],
  ]) {
    b.add(new T.TorusGeometry(r, 0.016, 5, 72), [0, y, 0], [1, 1, 1], gold, [Math.PI / 2, 0, 0])
  }
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16,
      x = Math.sin(a),
      z = Math.cos(a)
    b.facet([0.69 * x, -0.49, 0.69 * z], [0.153, i % 2 ? 0.281 : 0.472, 0.134], i % 2 ? gold : '#28b4bc', [
      0.86,
      a,
      0,
    ])
    b.facet([1.383 * x, -0.212, 1.383 * z], [0.151, 0.149, 0.087], gold, [0, a, 0])
  }
  b.facet([0, -0.695, 0], [0.34, 0.6, 0.34], '#32ccd3')
  return b.finish()
}

function seal() {
  const b = new Sculpture()
  for (const [r, w] of [
    [0.673, 0.006],
    [0.711, 0.011],
    [0.89, 0.009],
    [0.922, 0.003],
    [1, 0.006],
  ]) {
    b.add(new T.TorusGeometry(r, w, 4, 120), [0, 0, 0], [1, 1, 1], 'white')
  }
  for (let i = 0; i < 96; i++) {
    const a = (tau * i) / 96,
      x = Math.sin(a),
      y = Math.cos(a)
    b.facet([0.957 * x, 0.957 * y, 0], [0.008, i % 4 ? 0.027 : 0.052, 0.005], 'white', [0, 0, -a])
    if (i % 4 === 0) {
      b.facet([0.796 * x, 0.796 * y, 0], [i % 3 ? 0.021 : 0.061, i % 3 ? 0.052 : 0.119, 0.01], 'white', [0, 0, -a])
      b.facet([0.657 * x, 0.657 * y, 0], [0.072, 0.016, 0.008], 'white', [0, 0, -a])
    }
    if (i % 12 === 0) {
      for (const d of sides) {
        b.facet([0.633 * x, 0.633 * y, 0], [0.016, 0.227, 0.008], 'white', [0, 0, -a + d * 0.742])
      }
      b.facet([1.04 * x, 1.04 * y, 0], [0.031, 0.125, 0.015], 'white', [0, 0, -a])
    }
  }
  return b.finish()
}

const Stages = memo(function Stages({ enemy }: { enemy: string }) {
  const stone = useShape(dais, [])
  const tracery = useShape(seal, [])
  const stage = useRef<T.Group>(null!)
  useFrame(({ clock }) => {
    for (const g of stage.current.children) {
      g.children[1].rotation.z = clock.elapsedTime * g.position.x * 0.029
      g.children[2].rotation.z = clock.elapsedTime * g.position.x * -0.067
    }
  })
  return (
    <group ref={stage}>
      {sides.map((d) => {
        const light = new T.Color(d === 1 ? enemy : '#5cfff3').multiplyScalar(1.83)
        return (
          <group key={d} position={[distance * d, -0.06, 0]}>
            <mesh geometry={stone}>
              <meshStandardMaterial vertexColors metalness={0.42} roughness={0.36} />
            </mesh>
            <mesh geometry={tracery} position={[0, 0.021, 0]} scale={1.58} rotation={[-Math.PI / 2, 0, 0]}>
              <meshBasicMaterial color={light} toneMapped={false} />
            </mesh>
            <mesh geometry={tracery} position={[0, 1.328, -0.935]} scale={1.423} rotation={[-0.181, 0, 0]}>
              <meshBasicMaterial
                color={light}
                transparent
                opacity={0.55}
                depthWrite={false}
                blending={T.AdditiveBlending}
                toneMapped={false}
              />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.321, 0]}>
              <torusGeometry args={[1.56, 0.009, 6, 112]} />
              <meshBasicMaterial color={light} toneMapped={false} />
            </mesh>
          </group>
        )
      })}
    </group>
  )
})

function blade() {
  const b = new Sculpture(),
    red = new T.Color('#ff1828').multiplyScalar(2.45)
  b.facet([0, 0.17, 0], [0.113, 0.73, 0.067], red)
  b.facet([0, 0.193, 0], [0.029, 0.682, 0.089], '#ffc996')
  b.facet([0, -0.47, 0], [0.048, 0.29, 0.043], '#e64225')
  for (const d of sides) b.facet([d * 0.115, -0.334, 0], [0.154, 0.052, 0.046], gold, [0, 0, d * 0.283])
  b.facet([0, -0.719, 0], [0.076, 0.118, 0.078], gold)
  return b.finish()
}

const Swords = memo(function Swords({ battle }: { battle?: Battle }) {
  const mesh = useRef<T.InstancedMesh>(null!)
  const shape = useShape(blade, [])
  const obj = useMemo(() => new T.Object3D(), [])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const tick = battle ? (Date.now() - battle.start) / beat : 0
    const cast = battle?.rounds[Math.floor(tick)]?.actor === 'self'
    for (let i = 0; i < 4; i++) {
      const a = (i - 1.5) * 0.739
      const p = cast ? unit(((tick % 1) - i * 0.033) * 1.14) : 0
      const fly = smooth(p / 0.531) * (1 - smooth((p - 0.65) / 0.35))
      const s = 1 - 0.995 * Math.sin(Math.PI * unit((p - 0.584) / 0.36))
      obj.position.set(
        T.MathUtils.lerp(-distance + Math.sin(a) * 1.29, distance - 0.22, fly),
        T.MathUtils.lerp(1.187 + 1.182 * Math.cos(a) + 0.058 * Math.sin(t * 1.65 + i), 1.2, fly) +
          Math.sin(fly * Math.PI) * a,
        -0.54 + 0.134 * Math.cos(a) + 1.153 * fly,
      )
      obj.rotation.set(0, 0.231 * Math.sin(t + i), T.MathUtils.lerp(Math.PI - a, -Math.PI / 2 - a * 0.496, fly))
      obj.scale.setScalar((0.63 + 0.28 * fly) * s)
      obj.updateMatrix()
      mesh.current.setMatrixAt(i, obj.matrix)
    }
    mesh.current.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh ref={mesh} args={[shape, undefined, 4]} frustumCulled={false}>
      <meshBasicMaterial vertexColors toneMapped={false} />
    </instancedMesh>
  )
})

function Damage({ battle, round }: { battle: Battle; round: number }) {
  const box = useRef<HTMLDivElement>(null)
  const hit = battle.rounds[round]
  useFrame(() => {
    if (!box.current) return
    const p = unit(((Date.now() - battle.start) / beat - round - 0.413) / 1.5)
    box.current.style.opacity = String(smooth(p / 0.09) * (1 - smooth((p - 0.55) / 0.45)))
    box.current.style.transform =
      'translateY(' + -p * 58 + 'px) scale(' + (1 + 0.297 * Math.sin(Math.PI * unit(p / 0.42))) + ')'
  })
  const color = !hit.damage ? '#91ffde' : hit.crit ? '#ffda67' : hit.actor === 'self' ? '#fff5d7' : '#ff8b76'
  return (
    <Html
      center
      position={[(hit.actor === 'self' ? 1 : -1) * (distance - 0.43), 1.866, 0.992]}
      zIndexRange={[2, 1]}
      pointerEvents="none"
      style={{ pointerEvents: 'none' }}
    >
      <div
        ref={box}
        style={{
          opacity: 0,
          color,
          whiteSpace: 'nowrap',
          fontSize: hit.crit ? 'clamp(24px,3.8vw,48px)' : 'clamp(21px,3vw,37px)',
          fontFamily: 'var(--ink)',
          textShadow: '0 3px 5px #14051a,0 0 12px #b95023',
        }}
      >
        {!hit.damage ? '闪避' : (hit.crit ? '暴击 ' : '') + '−' + hit.damage}
      </div>
    </Html>
  )
}

// The HUD polls the replay twice a turn. Sample the same clock here so the
// opening wind-up and very fast chained attacks also play between polls.
export function Arena({ s, battle, round, hidden }: SceneProps) {
  const ratio = useThree((w) => w.size.width / w.size.height)
  const scale = T.MathUtils.clamp(ratio * 0.927, 0.799, 1)
  const replay = battle && Date.now() < battle.start + beat * (battle.rounds.length + 2) ? battle : undefined
  const style = replay?.style ?? s.style
  const enemy = enemies[replay?.enemy ?? Math.min(s.boss, enemies.length - 1)]
  const gear = worn(s),
    art = techniques[s.skill]
  const count = [28, 57, 96][s.quality]
  const hero = useRef<T.Group>(null!),
    foe = useRef<T.Group>(null!)
  const relics = useRef<T.Group>(null!),
    sigil = useRef<T.Group>(null!)
  const orb = useRef<T.Group>(null!),
    rings = useRef<T.Group>(null!),
    cut = useRef<T.Mesh>(null!)
  const lamp = useRef<T.PointLight>(null!),
    trail = useRef<T.InstancedMesh>(null!)
  const flare = useRef<T.MeshBasicMaterial>(null!),
    wave = useRef<T.MeshBasicMaterial>(null!)
  const dummy = useMemo(() => new T.Object3D(), [])
  const mainColor = useMemo(() => new T.Color(hues[style]).multiplyScalar(2.28), [style])
  const artColor = useMemo(() => new T.Color(art?.[2] ?? hues[style]).multiplyScalar(2), [style, art])
  const foeColor = useMemo(() => new T.Color(enemy[2]).multiplyScalar(2.2), [enemy])
  useFrame(({ clock }) => {
    const now = clock.elapsedTime,
      tick = replay ? (Date.now() - replay.start) / beat : 0
    const step = Math.floor(tick),
      hit = replay?.rounds[step],
      self = hit?.actor === 'self'
    const p = hit ? tick - step : 0,
      sign = self ? 1 : -1,
      dodge = !!hit && !hit.damage
    const travel = smooth(p / 0.545),
      wavefront = unit((p - 0.453) / 0.547)
    const burst = Math.sin(wavefront * Math.PI) * (hit?.crit ? 1.35 : 1)
    const strength = smooth(p / 0.145) * (1 - smooth((p - 0.605) / 0.395))
    const charge = self && style === 2 ? travel * (1 - smooth((p - 0.604) / 0.396)) : 0
    const recoil = burst * (hit?.crit ? 0.344 : 0.197)
    const moving = self ? 0.116 * strength + charge * (2 * distance - 1.18) : -recoil
    hero.current.position.set(
      -distance + moving,
      0.095 + Math.sin(now * 1.672) * 0.05 + charge * 0.196,
      dodge ? -burst * 0.87 : 0,
    )
    hero.current.rotation.z = -0.163 * moving
    foe.current.position.set(
      distance + (self ? recoil : -0.365 * strength),
      0.073 + Math.sin(now * 1.89) * 0.068 + burst * 0.081,
      0,
    )
    foe.current.rotation.z = self ? -recoil * 0.672 : strength * 0.097
    foe.current.rotation.y = Math.sin(now * 0.824) * 0.068
    for (let i = 0; i < relics.current.children.length; i++) {
      const m = relics.current.children[i],
        a = now * 0.616 + (i * tau) / gear.length
      m.position.set(Math.cos(a) * 1.317, 1.173 + 0.463 * Math.sin(a + 0.717), Math.sin(a) * 0.892)
      m.rotation.set(0.225 * Math.sin(a), now * 1.171 + i, 0.194 * Math.cos(a))
    }
    const special = self && (step === 0 || hit?.skill === art?.[0]) ? art?.[3] : undefined
    const hue = self ? mainColor : foeColor
    const cx = sign * (distance - 0.279),
      x = T.MathUtils.lerp(-cx, cx, travel)
    const y = 1.326 + 0.221 * Math.sin(Math.PI * travel)
    const magic = sigil.current
    magic.visible = !!hit && (self || dodge) && (style === 1 || style === 3 || style === 4)
    magic.position.set(
      style === 3 ? -1.031 : style === 4 ? (dodge ? -distance : cx) : x,
      style === 4 ? 0.39 : y,
      0.539,
    )
    magic.rotation.set(
      style === 4 ? 0.131 : 0,
      style === 1 ? -0.316 : now,
      style === 1 ? now * 6.3 : style === 3 ? 0.238 * Math.sin(11 * p) : 0,
    )
    magic.scale.setScalar((style === 4 ? 1.69 : 1.064) * strength)
    const missile = orb.current
    missile.visible = !!hit && !dodge && p < 0.805
    missile.position.set(x, y, 0.556)
    const beam = self && (style === 4 || style === 5)
    missile.scale.set(0.421 * strength, 0.148 * strength, 0.148 * strength)
    if (beam) missile.scale.set((0.116 + travel * 1.68) * strength, 0.064 * strength, 0.064 * strength)
    if (beam) missile.position.x -= travel * 1.48
    flare.current.color.copy(hue)
    lamp.current.color.copy(dodge ? mainColor : hue)
    lamp.current.position.set(x, y, 0.935)
    lamp.current.intensity = hit ? strength * 1.55 + burst * 4 : 0
    const bellWave = self && style === 3
    const aoe = bellWave || special === 'wave' || special === 'shield' || dodge
    rings.current.visible = !!hit && (aoe || burst > 0.01)
    rings.current.position.set(dodge ? -distance : bellWave ? x : cx, 1.266, 0.42)
    rings.current.rotation.y = bellWave ? 1.172 : -0.229 * sign
    rings.current.rotation.x = aoe ? 0.217 : 1.072
    rings.current.scale.setScalar(
      (aoe ? 0.596 + travel * 0.56 : 0.177 + wavefront * 1.034) * (hit?.crit ? 1.22 : 1),
    )
    wave.current.color.copy(dodge ? mainColor : special ? artColor : hue)
    wave.current.opacity = aoe ? strength : burst * 0.714
    const split = self && (style === 5 || special === 'slash')
    cut.current.visible = !!hit && !dodge && (split || (style === 2 && self) || hit?.crit === true)
    cut.current.position.set(cx, 1.241, 1.095)
    cut.current.scale.set(0.046 * burst, burst * (split ? 1.62 : 0.91), 0.061 * burst)
    cut.current.rotation.z = (step % 2 ? -1 : 1) * (0.54 + 0.411 * wavefront)

    const points = trail.current
    points.visible = !!hit
    if (!hit) return
    for (let i = 0; i < count; i++) {
      const f = (i + 0.5) / count,
        a = i * 2.39996 + now * 2.165
      const dx = Math.cos(a),
        dy = Math.sin(a),
        dz = Math.sin(5.21 * i)
      if (i % 3 === 0) {
        const r = wavefront * (0.554 + 1.137 * f)
        dummy.position.set(cx + dx * r, 1.311 + dy * r, 0.494 + dz * r)
        dummy.rotation.set(0, 0, a)
        dummy.scale.set(0.117 * burst, 0.027 * burst, 0.025 * burst)
      } else {
        const u = smooth((p - f * 0.278) / 0.548)
        const arc = Math.sin(u * Math.PI)
        const rad = 0.04 + 0.301 * f
        let py = 1.326 + 0.221 * arc + dy * rad,
          pz = 0.44 + dz * rad
        if (special === 'spiral') {
          py = 1.319 + Math.cos(15 * u + now * 7) * 0.421
          pz = 0.51 + 0.397 * Math.sin(15 * u + now * 7)
        } else if (special === 'bolt') py += Math.sin(Math.floor(u * 12) * 17.3) * 0.231
        else if (special === 'flame') py += 0.682 * f * f
        if (self && style === 4) {
          py = 0.34 + f * 2.638
          pz = 0.643 + dz * 0.651
        }
        const px = self && style === 4 ? cx + dx * 0.771 : sign * T.MathUtils.lerp(-1.655, 1.812, u)
        dummy.position.set(px, py, pz)
        dummy.rotation.set(0, 0, self && style === 4 ? Math.PI / 2 : dy * 0.096)
        dummy.scale.set(
          (self && style === 4 ? 0.524 : 0.283) * strength * (1.108 - f),
          0.021 * strength,
          0.02 * strength,
        )
      }
      dummy.updateMatrix()
      points.setMatrixAt(i, dummy.matrix)
      points.setColorAt(i, self && i % 3 ? artColor : dodge ? mainColor : hue)
    }
    points.instanceMatrix.needsUpdate = true
    if (points.instanceColor) points.instanceColor.needsUpdate = true
  })
  return (
    <group scale={scale}>
      <Stages enemy={enemy[2]} />
      <group ref={hero} position={[-distance, 0.1, 0]}>
        <group rotation={[0, -2.182, 0]} scale={0.978}>
          <Cultivator epoch={realm(s).epoch} />
        </group>
        <group ref={relics}>
          {gear.map((item) => (
            <group key={item.uid} scale={0.389}>
              <Relic id={item.id} />
            </group>
          ))}
        </group>
      </group>
      <group ref={foe} position={[distance, 0.1, 0]}>
        <Beast form={enemy[3]} tint={enemy[2]} />
      </group>
      {style === 0 && <Swords battle={replay} />}
      <group ref={sigil} visible={false}>
        {style === 1 && <Relic id={disc} />}
        {style === 3 && <Relic id={bell} />}
        {style === 4 && <Relic id={lotus} />}
      </group>
      <group ref={orb} visible={false}>
        <mesh>
          <icosahedronGeometry args={[1, 1]} />
          <meshBasicMaterial ref={flare} toneMapped={false} />
        </mesh>
        <mesh scale={[1.57, 0.47, 0.47]}>
          <octahedronGeometry />
          <meshBasicMaterial color={[3, 2.3, 1.4]} toneMapped={false} />
        </mesh>
      </group>
      <group ref={rings} visible={false}>
        <mesh>
          <torusGeometry args={[1, 0.019, 5, 64]} />
          <meshBasicMaterial
            ref={wave}
            transparent
            depthWrite={false}
            blending={T.AdditiveBlending}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[0, 0, -0.413]}>
          <torusGeometry args={[0.695, 0.012, 5, 64]} />
          <meshBasicMaterial color={ivory} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0, -0.747]}>
          <torusGeometry args={[0.473, 0.008, 5, 64]} />
          <meshBasicMaterial color={ivory} toneMapped={false} />
        </mesh>
      </group>
      <mesh ref={cut} visible={false}>
        <octahedronGeometry />
        <meshBasicMaterial color={[3, 2.7, 2.5]} toneMapped={false} />
      </mesh>
      <instancedMesh
        key={count}
        ref={trail}
        args={[undefined, undefined, count]}
        frustumCulled={false}
        visible={false}
      >
        <octahedronGeometry />
        <meshBasicMaterial
          toneMapped={false}
          transparent
          opacity={0.871}
          depthWrite={false}
          blending={T.AdditiveBlending}
        />
      </instancedMesh>
      <pointLight ref={lamp} intensity={0} distance={4} />
      {!hidden &&
        replay &&
        [round, round - 1].map(
          (index) =>
            replay.rounds[index] && <Damage key={replay.start + '-' + index} battle={replay} round={index} />,
        )}
    </group>
  )
}
