import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useCursor } from '@react-three/drei'
import { Html } from './Label'
import * as T from 'three'
import { places } from '../data/world'
import type { Point, SceneProps } from '../types/ui'

const { sin, cos, PI, hypot, max, min } = Math
const tau = PI * 2,
  gold = '#ffd27d',
  pearl = '#fff3c2',
  jade = '#84fff3'
const spectrum = ['#ff7173', '#ffdb62', '#79ffaf', '#50dcff', '#cd95ff']
const up = new T.Vector3(0, 1, 0)
const unit = (v: number) => max(0, min(1, v))
const square = (x: number) => x * x

// Both the relief and shoal colours sample the same coastline.
function elevation(x: number, z: number) {
  const u = x + 0.19 * sin(z * 5 + x) + 0.11 * sin(14 * x - z * 6)
  const v = z + 0.22 * sin(4 * x + z) + 0.08 * cos(z * 9 + x * 8)
  function hill(a: number, b: number, w: number, h: number) {
    return 1 - square((u - a) / w) - square((v - b) / h)
  }
  const ridge = max(
    hill(-1.35, -0.18, 4.62, 2.4),
    hill(-4.8, 0.13, 1.67, 2.31),
    hill(-2.8, -1.4, 1.76, 1.54),
    hill(2.36, -0.55, 1.73, 2.31),
    hill(0.45, 2.39, 1.47, 1.59),
    hill(2.78, 3.44, 1.1, 1.08),
    hill(5.6, 1.23, 1.12, 0.98),
    hill(5.55, -3.76, 0.91, 0.83),
  )
  const river = Math.abs(u - 0.72 * sin(v * 1.75) + 1.45)
  const waves = 0.085 * sin(u * 5 + v * 2) + 0.052 * cos(v * 7 - u * 3) + 0.018 * sin(x * 25 - z * 21)
  return min(0.27, ridge * 0.48, (river - 0.19) * 0.75) + waves
}

// Name and horizontal coordinates come from places. The two celestial courts
// float on opposite sides of the central summit so both gates remain visible.
const sites = places.map(([name, x0, z, kind], id) => {
  const x = x0 + (id === 13 ? 0.88 : id === 9 ? -0.57 : 0)
  const base = [
    0.36, 0.83, 0.43, 0.56, 0.33, 0.32, 0, 0.39, 0, 0.84, 0, 0.57, 0, 0.73, 0.62, 0, 0.41, 0.17, 0.32, 0.33,
  ][id]
  const height = [
    2.65, 1.18, 1.03, 1.09, 1.52, 1.55, 0.93, 1.31, 1.01, 1.23, 1.48, 1.43, 1.03, 0.99, 1.28, 1.12, 1.27, 1.36,
    1.04, 1.21,
  ][id]
  return { id, x, z, base, height, name, kind }
})

type Record3D = { matrix: T.Matrix4; color: T.Color }
type Instances = Record3D[]
type Form = 'box' | 'stone' | 'cone' | 'rod' | 'jewel' | 'halo' | 'lamp' | 'orb' | 'mist' | 'firefly'
class Surface {
  positions: number[] = []
  colors: number[] = []
  indices: number[] = []
  vertex(x: number, y: number, z: number, c: T.Color) {
    this.positions.push(x, y, z)
    this.colors.push(c.r, c.g, c.b)
    return this.positions.length / 3 - 1
  }
  quad(a: number, b: number, c: number, d: number) {
    this.indices.push(a, b, d, b, c, d)
  }
  build() {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    geo.setIndex(this.indices)
    geo.computeVertexNormals()
    return geo
  }
}

function sculpt(quality: number, broken: boolean) {
  let seed = 6897
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const lit = new Surface(),
    sea = new Surface(),
    falls = new Surface()
  const parts: Record<Form, Instances> = {
    box: [],
    stone: [],
    cone: [],
    rod: [],
    jewel: [],
    halo: [],
    lamp: [],
    orb: [],
    mist: [],
    firefly: [],
  }
  const obj = new T.Object3D(),
    dir = new T.Vector3()
  function add(
    form: Form,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tint: string,
    rx = 0,
    ry = 0,
    rz = 0,
    power = 1,
  ) {
    obj.position.set(x, y, z)
    obj.scale.set(w, h, d)
    obj.rotation.set(rx, ry, rz, 'YXZ')
    obj.updateMatrix()
    parts[form].push({ matrix: obj.matrix.clone(), color: new T.Color(tint).multiplyScalar(power) })
  }
  function stick(a: Point, b: Point, r: number, color: string, light = false) {
    dir.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    obj.scale.set(r, dir.length(), r)
    obj.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
    obj.quaternion.setFromUnitVectors(up, dir.normalize())
    obj.updateMatrix()
    parts[light ? 'lamp' : 'rod'].push({ matrix: obj.matrix.clone(), color: new T.Color(color) })
  }
  function ring(x: number, y: number, z: number, r: number, color: string, pitch = PI / 2, tilt = 0) {
    add('halo', x, y, z, r, r, r, color, pitch, tilt, 0, 1.35)
  }
  function gem(x: number, y: number, z: number, s: number, color = gold) {
    add('jewel', x, y, z, s, s * 1.55, s, color, 0, 0, 0, 1.9)
  }
  function glow(x: number, y: number, z: number, size: number, color: string, intensity = 0.65) {
    add('orb', x, y, z, size, size, 1, color, 0, 0, 0, intensity)
  }
  function pine(x: number, y: number, z: number, s: number) {
    const tint = rand() < 0.5 ? '#226161' : '#124851'
    add('cone', x, y + 0.27 * s, z, 0.26 * s, 0.64 * s, 0.26 * s, tint)
    add('cone', x, y + 0.58 * s, z, 0.21 * s, 0.71 * s, 0.21 * s, '#388b79')
    if (quality) add('cone', x, y + 0.84 * s, z, 0.14 * s, 0.49 * s, 0.14 * s, '#7ac588')
  }
  const nx = [136, 200, 248][quality],
    nz = Math.round(nx * 0.75)
  const green = new T.Color('#33947e'),
    sand = new T.Color('#d5c188'),
    deep = new T.Color('#27445c')
  const c = new T.Color()
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      const x = 18 * (i / nx - 0.5),
        z = 13.5 * (j / nz - 0.5),
        y = elevation(x, z)
      const cold = unit(1.32 - hypot(x + 2.8, z + 1.6) * 0.7)
      c.copy(sand)
        .lerp(green, unit(y * 8))
        .lerp(deep, unit((y - 0.17) * 3.8))
        .lerp(new T.Color('#c6e9e6'), cold)
        .multiplyScalar(0.7 + rand() * 0.42)
      const a = lit.vertex(x, max(-0.54, y), z, c)
      sea.vertex(x, 0, z, c.setRGB(unit(0.96 + y * 2.6), 0, 0))
      if (i && j) {
        const b = a - nx - 1
        if (y > -0.44) lit.quad(b - 1, a - 1, a, b)
        sea.quad(b - 1, a - 1, a, b)
      }
    }
  for (let k = 0; k < (quality ? 2400 : 1100); k++) {
    const x = rand() * 14 - 7,
      z = rand() * 9.6 - 4.8,
      y = elevation(x, z)
    if (y > 0.09 && sites.every((s) => square(x - s.x) + square(z - s.z) > 0.49)) {
      pine(x, y - 0.056, z, 0.1 + 0.25 * rand())
    } else if (y > -0.26 && y < 0.08 && rand() < 0.37) {
      const r = 0.03 + rand() * 0.13
      add('stone', x, 0.01, z, r, r * 0.8, 0.68 * r, '#487e79', 0.4, rand() * 4)
    }
  }

  // Each cliff has continuous vertical ribs and independent rings of strata.
  function peak(
    x: number,
    bottom: number,
    z: number,
    r: number,
    h: number,
    tint = '#2d7675',
    cap = '#95c487',
    top = 0.19,
    lean = 0,
    fractured = false,
  ) {
    const n = r > 0.55 ? 22 : 12,
      bands = r > 0.55 ? 11 : 6
    const ribs = Array.from({ length: n }, () => 0.78 + 0.35 * rand())
    const stone = new T.Color(tint),
      rim = new T.Color(cap)
    const offset = lit.positions.length / 3
    for (let j = 0; j <= bands; j++)
      for (let i = 0; i < n; i++) {
        const t = j / bands,
          a = (tau * i) / n + 0.06 * sin(t * 12)
        const f = fractured ? max(0, t - 0.6) : 0
        const radius = r * ribs[i] * (top + (1 - top) * (1 - t) ** 1.38) * (0.91 + rand() * 0.18)
        const dx = sin(a) * radius + lean * t * t + h * f * 0.94
        const dz = cos(a) * radius
        const dy = h * (t - f * 0.86 + (rand() - 0.5) * (j === bands ? 0.018 : 0.074)) - f * sin(a) * radius * 2
        c.copy(stone)
          .lerp(rim, unit((t - 0.56 - 0.11 * sin(i * 8)) * 2.68))
          .multiplyScalar((0.43 + t * 0.45) * (0.82 + rand() * 0.48))
        const a0 = lit.vertex(x + dx, bottom + dy, z + dz, c)
        if (j) {
          const a1 = i === n - 1 ? a0 - n + 1 : a0 + 1
          lit.quad(a0 - n, a1 - n, a1, a0)
        }
      }
    const last = offset + n * bands
    for (let i = 1; i < n - 1; i++) lit.indices.push(last, last + i, last + i + 1)
  }
  function waterfall(x: number, y: number, z: number, width: number, bottom: number, reach: number) {
    for (let k = 0; k <= 10; k++) {
      const t = k / 10
      for (const side of [0, 1]) {
        const a = falls.vertex(
          x + (side - 0.5) * width * (1 + 0.18 * t),
          y + (bottom - y) * t * t,
          z + reach * (1 - (1 - t) ** 3),
          c.setRGB(side, t, 0),
        )
        if (k && side) falls.quad(a - 3, a - 2, a, a - 1)
      }
    }
    for (let i = 0; i < 8; i++) {
      add(
        'mist',
        x + (rand() - 0.5) * width * 1.6,
        bottom + rand() * 0.08,
        z + reach,
        width * 1.13,
        0.17,
        1,
        '#d3ffff',
      )
    }
    glow(x, bottom + 0.07, z + reach, width * 1.7, jade)
  }

  // Four swept, tiled roof planes share gilded corner ridges.
  function roof(x: number, y: number, z: number, s: number, tint: string) {
    const tiles = new T.Color(tint)
    for (let side = 0; side < 4; side++) {
      const angle = (side * PI) / 2,
        n = quality ? 10 : 6
      let previous: Point | undefined
      for (let i = 0; i <= n; i++) {
        const u = (i * 2) / n - 1
        let edge: Point | undefined
        for (let j = 0; j <= 4; j++) {
          const t = j / 4,
            span = 0.05 + t * 0.48
          const dx = span * (u * cos(angle) + sin(angle)),
            dz = span * (cos(angle) - u * sin(angle))
          const dy = 0.3 * square(1 - t) + 0.108 * u ** 4 * t * t
          const p: Point = [x + dx * s, y + dy * s, z + dz * 0.81 * s]
          const a = lit.vertex(...p, c.copy(tiles).multiplyScalar((i % 2 ? 1.26 : 0.85) * (1.45 - t * 0.62)))
          if (i && j) lit.quad(a - 6, a - 5, a, a - 1)
          if (!i && edge) stick(edge, p, 0.013 * s, gold, true)
          if (j === 4) {
            if (previous) stick(previous, p, 0.012 * s, gold, true)
            previous = p
            if (!i) {
              gem(p[0], p[1] + s * 0.044, p[2], 0.031 * s)
              stick(p, [p[0], p[1] - 0.15 * s, p[2]], 0.007 * s, gold)
              gem(p[0], p[1] - 0.156 * s, p[2], 0.026 * s, '#ff8143')
            }
          }
          edge = p
        }
      }
    }
  }
  function temple(x: number, y: number, z: number, s: number, levels: number, tint: string, gate = false) {
    const wood = '#b2442f'
    add('box', x, y + 0.047 * s, z, 1.04 * s, 0.1 * s, 0.79 * s, '#cbdfd8')
    for (let i = 0; i < 7; i++) {
      add(
        'box',
        x,
        y + s * (0.07 - i * 0.027),
        z + (0.4 + i * 0.057) * s,
        0.37 * s,
        0.06 * s,
        0.089 * s,
        '#c3d9d6',
      )
    }
    let floor = y + 0.1 * s
    for (let l = 0; l < levels; l++) {
      const w = s * 0.79 ** l,
        h = w * (gate && !l ? 0.65 : 0.32)
      if (!gate || l) {
        add('box', x, floor + h / 2, z, 0.58 * w, h, 0.42 * w, '#722e31')
        for (let n = -3; n <= 3; n++)
          for (const d of [-1, 1]) {
            add(
              'lamp',
              x + n * 0.077 * w,
              floor + h * 0.51,
              z + d * 0.214 * w,
              0.026 * w,
              h * 0.57,
              0.014 * w,
              '#ffc367',
            )
            if (n === 0) add('box', x, floor + h * 0.48, z + d * 0.235 * w, 0.56 * w, 0.014 * w, 0.022 * w, wood)
          }
      }
      for (const dx of [-0.36, -0.225, 0.225, 0.36])
        for (const dz of [-0.28, 0.28]) {
          add('rod', x + dx * w, floor + h / 2, z + dz * w, 0.024 * w, h, 0.024 * w, wood)
          add('rod', x + dx * w, floor + 0.033 * w, z + dz * w, 0.036 * w, 0.062 * w, 0.036 * w, gold)
        }
      floor += h
      add('box', x, floor - 0.036 * w, z, 0.89 * w, 0.076 * w, 0.66 * w, '#88332a')
      add('box', x, floor - 0.066 * w, z + 0.38 * w, 0.21 * w, 0.086 * w, 0.025 * w, '#103440')
      for (let n = -1; n < 2; n++) gem(x + n * w * 0.053, floor - 0.066 * w, z + 0.399 * w, 0.014 * w)
      roof(x, floor, z, w, tint)
      floor += w * (l === levels - 1 ? 0.31 : 0.14)
    }
    add('cone', x, floor + s * 0.044, z, 0.035 * s, 0.19 * s, 0.035 * s, gold)
    gem(x, floor + s * 0.125, z, s * 0.035)
  }

  function tree(x: number, y: number, z: number, s: number, id: number) {
    const bark = id === 4 ? '#ae4d23' : '#634137'
    const leaves =
      id === 4
        ? ['#ff6021', '#ffb326']
        : id === 11
          ? ['#7affd8', '#218476']
          : id === 16
            ? ['#f8bb4a', '#ffe5a3']
            : ['#62b957', '#c5db60']
    const root: Point = [x, y, z],
      fork: Point = [x - 0.09 * s, y + 0.45 * s, z + 0.03 * s]
    stick(root, fork, 0.098 * s, bark)
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4
      const mid: Point = [x + 0.27 * s * cos(a), y + (0.5 + i * 0.045) * s, z + 0.23 * sin(a) * s]
      const end: Point = [
        x + (0.6 - 0.045 * i) * s * cos(a),
        mid[1] + 0.22 * s,
        z + (0.49 - 0.042 * i) * sin(a) * s,
      ]
      stick([x + 0.37 * cos(a) * s, y - 0.04, z + 0.37 * sin(a) * s], [x, y + 0.13 * s, z], 0.042 * s, bark)
      stick(fork, mid, 0.049 * s, bark)
      stick(mid, end, 0.031 * s, bark)
      for (let k = 0; k < 6; k++) {
        const bx = end[0] + (rand() - 0.5) * 0.39 * s,
          by = end[1] + rand() * 0.15 * s,
          bz = end[2] + (rand() - 0.5) * 0.35 * s
        add('stone', bx, by, bz, 0.205 * s, 0.106 * s, 0.182 * s, leaves[k % 2], 0.14, a, 0.19)
        if (id === 11) {
          const tail: Point = [bx + 0.102, by - (0.3 + 0.39 * rand()) * s, bz + 0.079]
          stick([bx, by, bz], tail, 0.006, '#79ecc1', true)
          gem(...tail, 0.011, jade)
        } else if (k % 2 === 0) gem(bx, by - 0.124 * s, bz, 0.028 * s, id === 16 ? spectrum[i % 5] : pearl)
      }
    }
  }
  function lotus(x: number, y: number, z: number, s: number, red = false) {
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < 10; i++) {
        const a = ((i + 0.5 * k) * tau) / 10,
          r = (0.41 - 0.09 * k) * s
        add(
          'jewel',
          x + r * sin(a),
          y + (0.17 + 0.08 * k) * s,
          z + r * cos(a),
          0.16 * s,
          0.36 * s,
          0.088 * s,
          (red ? ['#d11643', '#fc3453', '#ff7847'] : ['#dc892d', gold, pearl])[k],
          1.12 - 0.32 * k,
          a,
          0,
          1.23,
        )
        gem(x + r * 1.78 * sin(a), y + (0.34 + 0.16 * k) * s, z + r * 1.78 * cos(a), 0.016 * s)
      }
    glow(x, y + 0.47 * s, z, 1.85 * s, red ? '#ff3128' : gold)
  }

  for (const { id, x, z, base: y, kind } of sites) {
    if (kind === 'palace' || kind === 'tree') {
      const sky = [9, 11, 13].includes(id)
      peak(
        x,
        sky ? y - 0.54 : -0.14,
        z,
        0.96,
        sky ? 0.54 : y + 0.14,
        sky ? '#43557c' : '#2e6a6b',
        id === 1 ? '#ffffff' : '#88c4a5',
        0.81,
      )
      if (sky) {
        for (let i = 0; i < 12; i++) {
          add(
            'cone',
            x + (rand() - 0.5) * 1.18,
            y - 0.48,
            z + (rand() - 0.5) * 0.8,
            0.17,
            0.34 + rand() * 0.68,
            0.17,
            '#386277',
            PI,
          )
        }
        waterfall(x - 0.45, y, z + 0.35, 0.14, -0.12, 0.59)
      }
    }
    if (kind === 'palace') {
      const tile =
        id === 9 ? '#6b478b' : id === 13 ? '#ba536a' : id === 2 ? '#0f9b85' : id === 14 ? '#ba7027' : '#256084'
      const gate = id === 14
      temple(x, y, z, id === 9 ? 0.89 : 0.98, id === 9 ? 3 : gate ? 1 : 2, tile, gate)
      for (const side of [-1, 1]) {
        temple(x + side * 0.656, y - 0.034, z + 0.156, 0.425, id === 3 ? 2 : 1, tile)
        if (id === 1) peak(x + side * 0.59, 0.06, z - 0.5, 0.55, 1.2, '#466885', '#ffffff')
        if (gate) {
          add('rod', x + side * 0.82, y + 0.52, z, 0.012, 1.15, 0.012, gold)
          add('box', x + side * 0.72, y + 0.83, z, 0.2, 0.39, 0.019, '#bd3524')
          gem(x + side * 0.72, y + 0.83, z + 0.016, 0.046)
        }
      }
      if (id === 13) for (let i = 0; i < 5; i++) gem(x - 0.24 + i * 0.12, y + 0.096, z + 0.53, 0.044, spectrum[i])
      if (id === 9 || id === 3) {
        ring(x, y + 0.49, z - 0.36, 0.73, '#deacff', 0.08)
        glow(x, y + 0.5, z - 0.41, 2.6, '#ab71ff')
      }
    } else if (kind === 'tree') {
      tree(x, y, z, 1, id)
      if (id === 4) {
        tree(x + 0.43, y, z + 0.1, 0.64, id)
        ring(x, y + 0.81, z - 0.33, 0.79, gold, 0)
        glow(x, y + 0.9, z, 3.3, '#ff7724', 1.48)
      } else if (id === 7) temple(x - 0.44, y, z + 0.43, 0.57, 1, '#285954')
      else if (id === 16) {
        for (const sign of [-1, 1]) tree(x + sign * 0.62, y - 0.06, z + 0.25, 0.45, id)
        lotus(x, y + 0.026, z + 0.46, 0.37)
      }
    } else if (id === 0) {
      peak(x, 0.04, z, 1.24, 2.91, '#245569', '#daf8ed', 0.11, -0.16, broken)
      for (let i = 0; i < 12; i++) {
        const a = i * 2.4,
          radius = 0.62 + 0.42 * rand()
        const h = 0.6 + rand() * 0.8 + 0.44 * cos(a)
        peak(x + radius * sin(a), 0.09, z - radius * cos(a), 0.42, h, '#245e66', '#9cd9ac')
        pine(x + radius * sin(a), h + 0.05, z - radius * cos(a), 0.19)
      }
      waterfall(x + 0.04, 1.75, z + 0.283, 0.23, 0.3, 0.96)
      waterfall(x - 0.15, 1.33, z + 0.375, 0.105, 0.33, 0.81)
      if (broken) {
        for (let i = 0; i < 5; i++) {
          let prev: Point | undefined
          for (let j = 0; j <= 26; j++) {
            const a = (j / 26 - 0.5) * PI
            const p: Point = [
              x + (1.01 + i * 0.097) * sin(a),
              2.03 + (0.84 + 0.103 * i) * cos(a),
              -0.34 + 0.23 * sin(a * 2),
            ]
            if (prev) stick(prev, p, 0.021, spectrum[i], true)
            if (!(j % 3)) glow(...p, 0.58, spectrum[i], 0.45)
            prev = p
          }
        }
        for (let i = 0; i < 19; i++)
          add(
            'stone',
            0.3 + rand(),
            1.58 + rand() * 0.73,
            rand() * 0.38,
            0.085,
            0.14,
            0.12,
            '#87b1a5',
            rand(),
            rand(),
          )
      }
    } else if (id === 5) {
      peak(x, 0.03, z, 1.01, 0.96, '#345e65', '#ebd598', 0.46)
      lotus(x, 0.96, z, 0.82)
      temple(x, 1.21, z, 0.5, 1, '#c69539')
      ring(x, 1.37, z - 0.24, 0.58, gold, 0.03)
    } else if (id === 6) {
      lotus(x, 0.03, z, 1.02, true)
      for (const side of [-1, 1]) {
        const tip: Point = [x + side * 0.53, 1.12, z]
        stick([x - side * 0.34, 0.14, z], tip, 0.024, pearl, true)
        stick([x - side * 0.28, 0.41, z], [x - side * 0.07, 0.21, z], 0.023, gold)
      }
      ring(x, 0.03, z, 0.89, '#f4473a')
    } else if (id === 8) {
      for (let i = 0; i < 10; i++) {
        const a = i * 2.4,
          r = i ? 0.48 + i * 0.08 : 0,
          h = i ? 0.15 + 0.41 * rand() : 0.69
        const bx = x + sin(a) * r,
          bz = z + cos(a) * r * 0.71
        peak(bx, -0.24, bz, i ? 0.32 : 0.44, h + 0.24, '#22747c', '#93d992', 0.49)
        if (i < 3) temple(bx, h, bz, 0.34, 1, '#266772')
        else pine(bx, h - 0.03, bz, 0.22)
      }
      waterfall(x, 0.68, z + 0.15, 0.14, 0.01, 0.36)
    } else if (id === 10) {
      glow(x, 0.77, z, 2.48, '#a442ff', 1.4)
      add('stone', x, 0.77, z, 0.38, 0.39, 0.38, '#4c225c')
      for (let i = 0; i < 3; i++) ring(x, 0.77, z, 0.61 + i * 0.14, i ? '#ca8aff' : gold, 0.3 + i, 0.6 - i * 0.44)
      stick([x - 0.36, 0.06, z], [x + 0.43, 1.58, z], 0.026, '#240e2d')
      gem(x + 0.43, 1.58, z, 0.08, '#e291ff')
    } else if (id === 12) {
      for (let i = 0; i < 28; i++) {
        const a = (i * tau) / 28
        add('stone', x + cos(a), 0.07, z + 0.74 * sin(a), 0.235, 0.11 + 0.32 * rand(), 0.23, '#a6e1f5', 0.3, a)
      }
      for (const side of [-1, 1])
        for (let i = 0; i < 8; i++) {
          add(
            'jewel',
            x + side * (0.12 + i * 0.076),
            0.39 + i * 0.049,
            z + i * 0.031,
            0.075,
            0.358,
            0.084,
            '#8dddfa',
            0.46,
            0,
            side * -0.81,
          )
        }
      glow(x, 0.28, z, 2, '#52d9fc')
      ring(x, 0.059, z, 0.58, jade)
    } else if (id === 15) {
      for (let i = 0; i < 6; i++) {
        const a = (i * tau) / 6
        add('cone', x + 0.72 * cos(a), 0.22, z + 0.72 * sin(a), 0.11, 0.49, 0.11, gold, 0.21, a)
        gem(x + 0.72 * cos(a), 0.48, z + 0.72 * sin(a), 0.041)
      }
      ring(x, 0.62, z, 0.51, gold, 0.15)
      ring(x, 0.62, z, 0.42, gold, 0.15)
      add('jewel', x, 0.62, z, 0.23, 0.23, 0.23, '#ffb341', 0, 0, 0, 2.7)
      glow(x, 0.62, z, 2.1, '#ff9d33')
    } else if (id === 17) {
      peak(x, -0.3, z, 0.91, 0.51, '#352c52', '#7b6a9d', 0.83)
      ring(x, 0.24, z, 0.71, gold)
      ring(x, 0.91, z, 0.75, gold, -0.16)
      for (let i = 0; i < 6; i++) {
        const a = (i * tau) / 6,
          dx = 0.47 * cos(a),
          dy = 0.47 * sin(a)
        ring(x + dx, 0.91 + dy, z, 0.208, i % 2 ? jade : '#e393ff', -0.16)
        gem(x + dx, 0.91 + dy, z, 0.053, i % 2 ? jade : gold)
      }
      glow(x, 0.91, z, 2.1, '#c469ff')
      gem(x, 0.91, z, 0.13, gold)
    } else {
      const hot = id === 18
      peak(x, 0.04, z, 0.91, 1.21, hot ? '#7c3627' : '#348073', hot ? '#ffa34b' : '#a0d68a', 0.42)
      add('stone', x, 0.54, z + 0.56, 0.31, 0.38, 0.16, '#071725')
      if (hot) {
        glow(x, 0.53, z + 0.74, 1.24, '#ff4d13', 1.94)
        for (let i = 0; i < 7; i++) {
          const a = (PI * i) / 6
          add('stone', x + 0.354 * cos(a), 0.46 + 0.44 * sin(a), z + 0.625, 0.13, 0.165, 0.135, '#bd5e3e', 0, 0, a)
        }
      } else {
        waterfall(x, 1.23, z + 0.22, 0.44, 0.012, 0.79)
        for (const side of [-1, 1]) {
          tree(x + side * 0.59, 0.34, z + 0.11, 0.48, 7)
          stick([x - 0.54, 0.35, z + 1 + side * 0.085], [x + 0.54, 0.35, z + 1 + side * 0.085], 0.024, gold)
        }
        add('box', x, 0.288, z + 1, 1.17, 0.075, 0.22, '#662e21')
      }
    }
    for (let i = 0; i < (quality ? 19 : 7); i++) {
      add(
        'firefly',
        x + rand() * 1.8 - 0.9,
        y + rand() * 1.22,
        z + rand() * 1.4 - 0.7,
        0.013,
        0.027,
        0.013,
        id === 6 ? '#ff5b3f' : i % 2 ? gold : jade,
        0,
        0,
        0,
        2,
      )
    }
  }
  for (let i = 0; i < (quality ? 86 : 40); i++) {
    const x = rand() * 15 - 7.5,
      z = rand() * 10 - 5
    add('mist', x, 0.11 + rand() * 0.64, z, 1.7 + rand() * 2.8, 0.19 + rand() * 0.4, 1, '#b7e4ec')
  }
  return { parts, land: lit.build(), sea: sea.build(), falls: falls.build() }
}

const fieldVertex = `
varying vec3 loc;
varying vec3 field;
void main(){
  loc = position;
  field = color;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
}`
const output = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
const waveFragment =
  `
varying vec3 loc;
varying vec3 field;
uniform float time;
void main(){
  vec2 p = loc.xz;
  vec2 q = p/vec2(8.9,6.65);
  float edge = dot(q*q,q*q);
  float alpha = 1.-smoothstep(.56,1.,edge);
  float tide = sin(p.y*40.+sin(14.*p.x-time)*.92+time*2.8) +
    sin(dot(p,vec2(7.,29.))-time*1.6)+sin(dot(p,vec2(-12.,67.))+time*2.);
  float foam = smoothstep(.86,1.02,field.r+tide*.047);
  float gleam = smoothstep(1.87,2.96,tide);
  vec3 col = mix(vec3(.009,.069,.135),vec3(.017,.395,.371),field.r);
  col += vec3(.04,.14,.145)*gleam+vec3(.37,.53,.49)*foam;
  vec2 abyss = p - vec2(-5.6,3.8);
  float r = length(abyss);
  float turn = sin(r*29.-time*2.5+atan(abyss.y,abyss.x)*4.+.5*tide);
  vec3 crimson = vec3(.19,.005,.032) + vec3(.23,.009,.015)*(.5+.5*turn+gleam);
  col = mix(col,crimson,1.-smoothstep(.9,2.55,r+.13*tide));
  col += vec3(.45,.18,.025)*(gleam+.13)*(1.-smoothstep(.3,1.9,length(p-vec2(5.7,-1.2))));
  alpha *= smoothstep(.77,2.48,length(p-vec2(-5.6,-3.7))+.06*tide);
  gl_FragColor = vec4(col,alpha);
` + output
const fallFragment =
  `
varying vec3 field;
uniform float time;
void main(){
  vec2 p = field.xy;
  float stream = sin(p.x*80.+p.y*3.) + sin(p.x*36.-p.y*4.);
  float light = sin(p.y*27.-time*8.+stream*1.4);
  vec3 color = mix(vec3(.045,.60,.83),vec3(1.1,1.4,1.4),.47+.15*stream+.18*light);
  gl_FragColor = vec4(color,smoothstep(0.,.14,min(p.x,1.-p.x))*(.69+.12*light));
` + output
const spriteVertex = `
uniform float time;
varying vec2 vUv;
varying vec3 tint;
varying float seed;
void main(){
  vUv = uv;
  tint = instanceColor;
  vec4 world = instanceMatrix[3];
  seed = world.x*1.13+world.z*5.;
  #ifdef CLOUD
    world.x += sin(.19*time+seed)*length(instanceMatrix[0].xyz)*.18;
  #endif
  vec4 eye = modelViewMatrix*world;
  eye.xy += position.xy * vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz))*length(modelMatrix[0].xyz);
  gl_Position = projectionMatrix*eye;
}`
const spriteFragment =
  `
uniform float time;
varying vec2 vUv;
varying vec3 tint;
varying float seed;
void main(){
  vec2 uv = 2.*vUv-1.;
  #ifdef CLOUD
    float x = uv.x*9.+seed+time*.17;
    uv.y += .16*sin(x)+.11*sin(x*2.13);
    float fog = .29+.066*sin(x*1.4+uv.y)+.036*sin(3.8*x-uv.y*4.);
    float a = fog*pow(max(0.,1.-dot(uv,uv)),2.);
  #else
    float a = pow(max(0.,1.-length(uv)),2.8)*(.92+.08*cos(seed+time*1.6));
  #endif
  gl_FragColor = vec4(tint,a);
` + output

function populate(mesh: T.InstancedMesh, data: Instances) {
  data.forEach(({ matrix, color }, i) => {
    mesh.setMatrixAt(i, matrix)
    mesh.setColorAt(i, color)
  })
  mesh.instanceMatrix.needsUpdate = true
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  mesh.computeBoundingSphere()
}
type Time = { time: { value: number } }
function Batch({ form, data, uniforms }: { form: Form; data: Instances; uniforms: Time }) {
  const ref = useRef<T.InstancedMesh>(null!)
  useLayoutEffect(() => populate(ref.current, data), [data])
  useFrame(({ clock }) => {
    if (form === 'firefly') {
      ref.current.position.set(
        0.088 * sin(clock.elapsedTime),
        0.14 * sin(clock.elapsedTime * 0.71),
        0.06 * cos(clock.elapsedTime),
      )
    }
  })
  const mist = form === 'mist',
    sprite = mist || form === 'orb'
  const lit = form === 'stone' || form === 'box' || form === 'rod' || form === 'cone'
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, data.length]} frustumCulled={!sprite}>
      {sprite ? (
        <planeGeometry />
      ) : form === 'box' ? (
        <boxGeometry />
      ) : form === 'stone' ? (
        <icosahedronGeometry />
      ) : form === 'cone' ? (
        <coneGeometry args={[1, 1, 6]} />
      ) : form === 'rod' || form === 'lamp' ? (
        <cylinderGeometry args={[1, 1, 1, 6]} />
      ) : form === 'halo' ? (
        <torusGeometry args={[1, 0.016, 5, 64]} />
      ) : (
        <octahedronGeometry />
      )}
      {sprite ? (
        <shaderMaterial
          uniforms={uniforms}
          onUpdate={(m) => {
            m.uniforms = uniforms
          }}
          defines={mist ? { CLOUD: 1 } : {}}
          vertexShader={spriteVertex}
          fragmentShader={spriteFragment}
          transparent
          depthWrite={false}
          toneMapped={false}
          blending={mist ? T.NormalBlending : T.AdditiveBlending}
        />
      ) : lit ? (
        <meshStandardMaterial roughness={0.76} flatShading />
      ) : (
        <meshBasicMaterial toneMapped={false} />
      )}
    </instancedMesh>
  )
}

const Landscape = memo(function Landscape({ quality, broken }: { quality: number; broken: boolean }) {
  const landscape = useMemo(() => sculpt(quality, broken), [quality, broken])
  const uniforms = useMemo(() => ({ time: { value: 0 } }), [])
  useFrame(({ clock }) => {
    uniforms.time.value = clock.elapsedTime
  })
  useEffect(
    () => () => {
      landscape.land.dispose()
      landscape.sea.dispose()
      landscape.falls.dispose()
    },
    [landscape],
  )
  return (
    <>
      <mesh geometry={landscape.land}>
        <meshStandardMaterial vertexColors flatShading roughness={0.84} side={T.DoubleSide} />
      </mesh>
      <mesh geometry={landscape.sea} renderOrder={-2}>
        <shaderMaterial
          vertexColors
          uniforms={uniforms}
          onUpdate={(m) => {
            m.uniforms = uniforms
          }}
          vertexShader={fieldVertex}
          fragmentShader={waveFragment}
          transparent
          depthWrite={false}
          side={T.DoubleSide}
          forceSinglePass
          toneMapped={false}
        />
      </mesh>
      <mesh geometry={landscape.falls} renderOrder={-1}>
        <shaderMaterial
          vertexColors
          uniforms={uniforms}
          onUpdate={(m) => {
            m.uniforms = uniforms
          }}
          vertexShader={fieldVertex}
          fragmentShader={fallFragment}
          transparent
          depthWrite={false}
          side={T.DoubleSide}
          forceSinglePass
          toneMapped={false}
        />
      </mesh>
      {(Object.keys(landscape.parts) as Form[]).map((form) => (
        <Batch key={form} form={form} data={landscape.parts[form]} uniforms={uniforms} />
      ))}
    </>
  )
})

function Markers({
  selected,
  visit,
  hidden,
  close,
  compact,
}: {
  selected: number
  visit: (id: number) => void
  hidden: boolean
  close: boolean
  compact: boolean
}) {
  const hit = useRef<T.InstancedMesh>(null!),
    pin = useRef<T.Group>(null!)

  const [hover, point] = useState(-1)
  useCursor(hover >= 0 && !hidden)
  useLayoutEffect(() => {
    const obj = new T.Object3D()
    populate(
      hit.current,
      sites.map(({ x, z, base, height }) => {
        obj.position.set(x, (height + base) * 0.5, z)
        obj.scale.set(0.92, (height + base) * 0.5 + 0.21, 0.87)
        obj.updateMatrix()
        return { matrix: obj.matrix.clone(), color: new T.Color() }
      }),
    )
  }, [])
  useFrame(({ clock }) => {
    pin.current.rotation.y = clock.elapsedTime * 0.7
    pin.current.position.y = 0.09 + 0.046 * sin(clock.elapsedTime * 2.4)
  })
  const s = sites[hover] ?? sites[selected] ?? sites[0]
  const labels = compact || close || hover >= 0 || s.id !== 0 ? [s] : [s, sites[7], sites[3]]
  return (
    <>
      <instancedMesh
        ref={hit}
        args={[undefined, undefined, sites.length]}
        onPointerMove={(e) => {
          e.stopPropagation()
          point(e.instanceId ?? -1)
        }}
        onPointerOut={() => point(-1)}
        onClick={(e) => {
          e.stopPropagation()
          if (e.delta > 5 || e.instanceId === undefined) return
          point(-1)
          visit(e.instanceId)
        }}
      >
        <sphereGeometry args={[1, 12, 9]} />
        <meshBasicMaterial visible={false} />
      </instancedMesh>
      <group visible={!hidden} position={[s.x, s.base + s.height, s.z]}>
        <group ref={pin}>
          <mesh>
            <octahedronGeometry args={[0.085]} />
            <meshBasicMaterial color={[2, 1.5, 0.48]} toneMapped={false} />
          </mesh>
          <mesh rotation={[PI / 2, 0, 0]}>
            <torusGeometry args={[0.15, 0.008, 5, 32]} />
            <meshBasicMaterial color={gold} toneMapped={false} />
          </mesh>
        </group>
      </group>
      {!hidden &&
        !close &&
        labels.map(({ id, x, z, base, height, name }) => (
          <Html
            key={id}
            position={[x, base + height + 0.42, z]}
            center
            zIndexRange={[0, 0]}
            style={{ pointerEvents: 'none', whiteSpace: 'nowrap' }}
          >
            <button
              onClick={() => visit(id)}
              style={{
                pointerEvents: 'auto',
                fontSize: compact ? 13 : 15,
                letterSpacing: '.1em',
                padding: '4px 12px',
                background: 'linear-gradient(90deg, transparent,#04212beb 14%,#04212beb 86%,transparent)',
                textShadow: '0 1px 4px #010a10',
                color: s.id === id ? pearl : '#e2fff9',
                borderBlock: '1px solid ' + (s.id === id ? '#fcd68b9e' : '#95ffe459'),
              }}
            >
              {name}
            </button>
          </Html>
        ))}
    </>
  )
}

export function Atlas({ s, pick, focus, selected, hidden }: SceneProps) {
  const { width, height } = useThree((state) => state.size)

  const aspect = width / height,
    compact = width <= 780
  const zoom = aspect < 0.95 ? min(2.1, 0.87 / aspect) : 1
  const scale = min(0.98, aspect * zoom * 0.66)
  const [close, setClose] = useState(false)
  const last = useRef(selected)
  const fly = useCallback(
    (id: number) => {
      const site = sites[id]
      if (!site) return
      setClose(true)
      const { x, z, base, height: h } = site
      const distance = id === 0 ? 6.36 : 3.65 + max(0, h - 1) * 0.68
      focus([x * scale, (base + h * 0.44) * scale, z * scale], max(2.12, scale * distance * max(1, 0.85 / aspect)))
    },
    [aspect, focus, scale],
  )
  useEffect(() => {
    if (selected !== last.current) {
      last.current = selected
      fly(selected)
    }
  }, [selected, fly])
  const visit = useCallback(
    (id: number) => {
      pick(id)
      if (id === selected) fly(id)
    },
    [selected, pick, fly],
  )
  const reset = () => {
    setClose(false)
    focus([0, 0.31 * scale, 0], max(13.9, (18.8 / aspect + 4.65) * scale))
  }
  return (
    <group scale={scale}>
      <Landscape quality={s.quality} broken={s.story >= 143} />
      <Markers selected={selected} visit={visit} hidden={hidden} close={close} compact={compact} />
      {!hidden && close && (
        <Html
          center
          zIndexRange={[0, 0]}
          calculatePosition={() => [width / 2, height - max(compact ? 165 : 179, 0.117 * height + 103)]}
          style={{ pointerEvents: 'none', whiteSpace: 'nowrap' }}
        >
          <button
            onClick={reset}
            style={{
              pointerEvents: 'auto',
              fontSize: compact ? 13 : 15,
              color: pearl,
              padding: '6px 17px',
              letterSpacing: '.08em',
              border: '1px solid #edc97c99',
              background: '#062234de',
              borderRadius: 3,
            }}
          >
            返回全景
          </button>
        </Html>
      )}
    </group>
  )
}
