import poly2tri from 'poly2tri'

import { buildFastener } from './fasteners.js'
import { catalog, entries, hardwareShape } from './catalog.js'
export const profiles = Object.fromEntries(
  entries.filter((d) => !d.hardware).map((d) => [d.id, [d.p, d.n, ...d.slots]]),
)
export const initial = {
  profile: 2020,
  slot: 6,
  custom: false,
  lip: 1.85,
  chamber: 12.1,
  length: 1000,
  printer: 'Snapmaker U1',
  x: 270,
  y: 270,
  z: 270,
  axis: 'z',
  margin: 5,
  mode: 'plug',
  gap: 0.2,
  depth: 10,
}
export const names = { plug: 'Geçme', pin: 'Kavela', snap: 'Tırnaklı' }
export function plan(s) {
  const d = catalog[s.profile]
  if (!d || !['x', 'y', 'z'].includes(s.axis) || !Object.hasOwn(names, s.mode))
    return { error: 'Geçersiz profil veya yön.' }
  const { p, n, m, hardware } = d
  const shape = hardware ? hardwareShape(d, s.gap, s.boltLength) : d
  const { w, h } = shape
  if (hardware) s = { ...s, length: shape.length, custom: false }
  if (!s.custom && !d.slots.includes(s.slot)) return { error: 'Kanal seri ile uyumsuz.' }
  const [W, H, max] =
    s.axis === 'z'
      ? [w, h, s.z - s.margin]
      : s.axis === 'x'
        ? [null, w, s.x - 2 * s.margin]
        : [w, null, s.y - 2 * s.margin]
  const a = {
    p,
    n,
    m,
    d,
    hardware,
    shape,
    anchors: m === 1 ? n : 4,
    w,
    h,
    max,
    k: p / 20,
    bore: Math.min(3.4, p * 0.105),
    peg: Math.min(5.25, p * 0.1325),
  }
  const k = a.k
  if (
    s.custom &&
    !(
      s.slot >= 3.5 * k &&
      s.slot <= 8 * k &&
      s.lip >= 1.2 * k - 1e-6 &&
      s.lip <= 2.35 * k + 1e-6 &&
      s.chamber >= Math.max(s.slot + 2 * k, 9 * k) &&
      s.chamber <= 12.1 * k + 1e-6
    )
  )
    return { ...a, error: 'Kanal ölçülerini belirtilen aralıklara getirin.' }
  if (![s.x, s.y, s.z].every((v) => v >= 30 && v <= 2000))
    return { ...a, error: 'Her baskı ekseni 30–2000 mm arasında olmalı.' }
  if (!hardware && !(s.length >= 10 && s.length <= 20000))
    return { ...a, error: 'Uzunluğu 10–20.000 mm arasında girin.' }
  if (!(s.margin >= 0 && s.margin <= 50)) return { ...a, error: 'Kenar payı 0–50 mm arasında olmalı.' }
  if (
    max <= 0 ||
    (W && W > s.x - 2 * s.margin) ||
    (H && H > s.y - 2 * s.margin) ||
    (s.axis !== 'z' && h > s.z - s.margin)
  )
    return { ...a, error: 'Kesit baskı alanına sığmıyor. Yönü veya kenar payını değiştirin.' }
  if (d.adjustable && !(shape.shaft >= 3 * d.metric.pitch && (s.boltLength ?? 20) <= 80))
    return { ...a, error: 'Cıvata boyu en az üç diş içermeli ve 80 mm’yi aşmamalı.' }
  if (d.code === 'hexnut' && s.gap >= 0.49 * d.metric.pitch)
    return { ...a, error: 'Diş boşluğu çok büyük.' }
  if (hardware && s.length > max) return { ...a, error: 'Aksesuar baskı alanına sığmıyor.' }
  const joint = s.length > max
  if (!(s.gap >= (d.metric ? 0 : 0.05) && s.gap <= 0.4 && s.depth >= 6 && s.depth <= 20))
    return { ...a, error: 'Boşluk 0,05–0,40 mm, derinlik 6–20 mm olmalı.' }
  if (!hardware && s.mode === 'snap' && s.depth < 10)
    return { ...a, error: 'Tırnaklı bağlantıda en az 10 mm derinlik seçin.' }
  const extra = joint && s.mode !== 'pin' ? s.depth : 0
  if (max <= extra) return { ...a, error: 'Bağlantı için baskı boyu yetersiz.' }
  const count = Math.ceil(s.length / (max - extra)),
    length = s.length / count
  if (count > 200) return { ...a, error: 'En fazla 200 bölüm üretilebilir. Baskı boyunu artırın.' }
  if (
    joint &&
    (length < (s.mode === 'pin' ? 2 * (s.depth + 0.4) + 1 : s.depth + 3) ||
      (s.mode === 'pin' && 2 * s.depth > max))
  )
    return { ...a, error: 'Yuvalar için yer kalmadı. Derinliği azaltın veya baskı boyunu artırın.' }
  return { ...a, count, length, extra, pins: s.mode === 'pin' ? (count - 1) * a.anchors : 0 }
}

export function section(s, a = plan(s)) {
  if (a.hardware) return a.shape
  const { k, w, h, n, m, p, bore, d } = a
  const b = s.slot / 2,
    lip = s.custom ? s.lip : 1.85 * k,
    u = s.custom ? s.chamber / 2 : 6.05 * k,
    r = 1.25 * k
  const outer = [],
    holes = [],
    centers = []
  const v = d.kind === 'v' ? Math.min(k * 1.1, lip * 0.7) : 0
  const notch = [
    [-b - v, 0],
    ...(v ? [[-b, v]] : []),
    [-b, lip],
    [-u, lip],
    [-u, 2.85 * k],
    [-3.15 * k, 5.75 * k],
    [3.15 * k, 5.75 * k],
    [u, 2.85 * k],
    [u, lip],
    [b, lip],
    ...(v ? [[b, v]] : []),
    [b + v, 0],
  ]
  for (let i = 0; i < 4; i++) {
    const side = i % 2 ? m : n,
      len = i % 2 ? h : w
    const add = (x, y) =>
      outer.push(
        [
          [x, -h / 2 + y],
          [w / 2 - y, x],
          [-x, h / 2 - y],
          [-w / 2 + y, -x],
        ][i],
      )
    const cut = ['bevel', 'radius'].includes(d.kind)
    const closed = (s.closed || []).includes(i) || (cut && (i === 1 || i === 2))
    if (!closed) {
      if (i === 2 && ['rail', 'belt'].includes(d.kind)) {
        const tracks = d.kind === 'belt' ? 1 : Math.max(2, n)
        for (let t = 0; t < tracks; t++) {
          let x = -w / 2 + (t * w) / tracks + 2 * k,
            X = -w / 2 + ((t + 1) * w) / tracks - 2 * k
          add(x, 0)
          add(x, 2.7 * k)
          add(X, 2.7 * k)
          add(X, 0)
        }
      } else if (d.kind !== 'face' || i === 0) {
        for (let t = 0; t < side; t++)
          for (const [x, y] of notch) add(((t + 0.5 - side / 2) * len) / side + x, y)
      }
    }
    if (i === 1 && cut) {
      const R = 10 * k,
        steps = d.kind === 'bevel' ? 1 : 18
      for (let j = 0; j <= steps; j++)
        add(
          len / 2 - R + R * Math.sin((j * Math.PI) / 2 / steps),
          R - R * Math.cos((j * Math.PI) / 2 / steps),
        )
      continue
    }
    for (let j = 0; j <= 8; j++)
      add(len / 2 - r + r * Math.sin((j * Math.PI) / 16), r - r * Math.cos((j * Math.PI) / 16))
  }
  if (m === 1) {
    for (let i = 0; i < n; i++) {
      const x = (w * (i + 0.5 - n / 2)) / n
      centers.push([x, 0])
      if (i > 0 && s.weight !== 'heavy' && !['rail', 'belt'].includes(d.kind))
        holes.push(
          [
            [-1.8, -7.7],
            [1.8, -7.7],
            [5.65, -3.6],
            [5.65, 3.6],
            [1.8, 7.7],
            [-1.8, 7.7],
            [-5.65, 3.6],
            [-5.65, -3.6],
          ].map(([u, v]) => [x - p / 2 + u * k, v * k]),
        )
    }
  } else {
    for (const dx of [-1, 1])
      for (const dy of [-1, 1]) centers.push([(dx * (w - p)) / 2, (dy * (h - p)) / 2])
    const q = (s.weight === 'heavy' ? 10 : 7.8) * k,
      U = w / 2 - q,
      V = h / 2 - q,
      c = (s.weight === 'heavy' ? 8.8 : 11.5) * k
    holes.push([
      [-U + c, -V],
      [U - c, -V],
      [U, -V + c],
      [U, V - c],
      [U - c, V],
      [-U + c, V],
      [-U, V - c],
      [-U, -V + c],
    ])
  }
  if (s.weight !== 'heavy' && !['rail', 'belt'].includes(d.kind))
    for (const dx of [-1, 1])
      for (const dy of [-1, 1])
        if (!(dx > 0 && dy > 0 && ['bevel', 'radius'].includes(d.kind)))
          holes.push(circle(dx * (w / 2 - 2.06 * k), 0.94 * k, 24, dy * (h / 2 - 2.06 * k)))
  return { outer, holes, centers, bores: centers.map(([x, y]) => circle(x, bore, 48, y)) }
}
function circle(x, r, num = 64, y = 0) {
  return Array.from({ length: num }, (_, i) => [
    x + r * Math.cos((i * 2 * Math.PI) / num),
    y + r * Math.sin((i * 2 * Math.PI) / num),
  ])
}
const hex = (x, r) => circle(x, r / Math.cos(Math.PI / 6), 6)
const rect = (x, l, r, h) => [
  [x + l, -h],
  [x + r, -h],
  [x + r, h],
  [x + l, h],
]
class Solid {
  vertices = []
  faces = []
  index = new Map()
  loop(poly, z) {
    return poly.map(([x, y]) => {
      const v = [x, y, z].map((t) => Math.round(t * 1e6) / 1e6),
        key = v.join(',')
      if (!this.index.has(key)) this.index.set(key, this.vertices.push(v) - 1)
      return this.index.get(key)
    })
  }
  tri(i, j, k, reverse) {
    this.faces.push(reverse ? [k, j, i] : [i, j, k])
  }
  side(lo, hi, inner = false) {
    lo.forEach((a, i) => {
      let j = (i + 1) % lo.length
      this.tri(a, lo[j], hi[j], inner)
      this.tri(a, hi[j], hi[i], inner)
    })
  }
  cap(outer, holes = [], bottom = false) {
    const points = (loop) =>
      loop.map((id) => {
        const [x, y] = this.vertices[id]
        return Object.assign(new poly2tri.Point(x, y), { id })
      })
    const ctx = new poly2tri.SweepContext(points(outer))
    ctx.addHoles(holes.map(points))
    ctx.triangulate()
    for (const t of ctx.getTriangles()) {
      const [a, b, c] = t.getPoints()
      this.tri(a.id, b.id, c.id, bottom)
    }
  }
}
// Base at Z=0. Each inside step and end face shares its boundary with the adjacent wall.
export function part(s, a, index) {
  const { length: L, count, peg, gap = s.gap } = a
  const { outer, holes, bores, centers } = section(s, a)
  const solid = new Solid(),
    ring = (poly, z) => solid.loop(poly, z)
  if (a.d.metric || ['clip', 'catch'].includes(a.d.code)) return buildFastener(solid, a, gap)
  const base = ring(outer, 0),
    end = ring(outer, a.hardware && a.d.code === 'stud' ? a.shape.headHeight : L)
  solid.side(base, end)
  const low = [],
    high = []
  for (const poly of holes) {
    if (a.d.code === 'lock') {
      const mouth = ring(
        poly.map(([x, y]) => {
          const scale = 1 + 0.32 / Math.hypot(x, y)
          return [scale * x, scale * y]
        }),
        0,
      )
      const seat = ring(poly, 0.42)
      low.push(mouth)
      high.push(ring(poly, L))
      solid.side(mouth, seat, true)
      solid.side(seat, high.at(-1), true)
      continue
    }
    low.push(ring(poly, 0))
    high.push(ring(poly, L))
    solid.side(low.at(-1), high.at(-1), true)
  }
  if (a.hardware && a.d.code === 'stud') {
    const { headHeight, stem } = a.shape
    const ledge = ring(outer, headHeight),
      root = ring(stem, headHeight),
      chamfer = ring(stem, L - 0.45),
      tip = ring(
        stem.map(([x, y]) => {
          const scale = 1 - 0.35 / Math.hypot(x, y)
          return [scale * x, scale * y]
        }),
        L,
      )
    solid.faces = []
    solid.side(base, ledge)
    solid.cap(base, [], true)
    solid.cap(ledge, [root])
    solid.side(root, chamfer)
    solid.side(chamfer, tip)
    solid.cap(tip)
    return solid
  }
  const left = index > 0,
    right = index < count - 1,
    D = s.depth,
    snap = s.mode === 'snap'
  const wid = peg * 0.86,
    tall = a.bore + 0.05
  centers.forEach(([x, y], i) => {
    const ring = (poly, z) =>
      solid.loop(
        poly.map(([u, v]) => [u, v + y]),
        z,
      )
    const bore = bores[i].map(([u, v]) => [u, v - y])
    function socket(z, atBottom) {
      const dir = atBottom ? 1 : -1
      const shape = (offset) =>
        snap ? rect(x, -wid - offset, wid + offset, tall + gap) : hex(x, peg + offset)
      const collar = ring(shape(gap), z)
      const back = ring(shape(gap + (snap ? 0.38 : 0)), z + dir * (D + 0.35))
      if (snap) {
        const a = ring(shape(gap), z + D - 2.75),
          b = ring(shape(gap + 0.38), z + D - 2.3)
        solid.side(collar, a, true)
        solid.side(a, b, true)
        solid.side(b, back, true)
      } else solid.side(collar, back, atBottom)
      const small = ring(bore, z + dir * (D + 0.35))
      solid.cap(back, [small], atBottom)
      ;(atBottom ? low : high).push(collar)
      return small
    }
    let start
    if (left) start = socket(0, true)
    else {
      start = ring(bore, 0)
      low.push(start)
    }
    let stop
    if (!right) {
      stop = ring(bore, L)
      high.push(stop)
    } else if (s.mode === 'pin') stop = socket(L, false)
    else {
      stop = ring(bore, L - 2)
      solid.cap(stop, [], true)
      if (!snap) {
        const foot = ring(hex(x, peg), L),
          rim = ring(hex(x, peg), L + D - 0.65),
          tip = ring(hex(x, peg - 0.55), L + D)
        high.push(foot)
        solid.side(foot, rim)
        solid.side(rim, tip)
        solid.cap(tip)
      } else {
        // Two independent flexible arms. The lead-in compresses the barbs at the socket mouth.
        for (const sign of [-1, 1]) {
          const arm = (z, width) =>
            ring(sign < 0 ? rect(x, -width, -0.62, tall) : rect(x, 0.62, width, tall), L + z)
          let last = arm(0, wid)
          high.push(last)
          for (const [z, r] of [
            [D - 2.5, wid],
            [D - 1.85, wid + gap + 0.24],
            [D - 1.3, wid + gap + 0.24],
            [D, wid - 0.36],
          ]) {
            const next = arm(z, r)
            solid.side(last, next)
            last = next
          }
          solid.cap(last)
        }
      }
    }
    solid.side(start, stop, true)
  })
  solid.cap(base, low, true)
  solid.cap(end, high)
  return solid
}
export function dowel(s, a) {
  const m = new Solid(),
    P = a.peg,
    D = s.depth
  const rings = [
    [0, P - 0.5],
    [0.6, P],
    [D * 2 - 0.6, P],
    [D * 2, P - 0.5],
  ].map(([z, r]) => m.loop(hex(0, r), z))
  m.cap(rings[0], [], true)
  for (let i = 0; i < 3; i++) m.side(rings[i], rings[i + 1])
  m.cap(rings[3])
  return m
}
