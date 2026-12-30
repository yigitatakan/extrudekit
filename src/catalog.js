// Dimensions in millimetres. Entries define nominal envelopes, pitches and mouth options.
export const series = [
  [15, 15, 1, 1, 5],
  [20, 20, 1, 1, 6, 5],
  [20, 40, 2, 1, 6, 5],
  [20, 60, 3, 1, 6, 5],
  [20, 80, 4, 1, 6, 5],
  [20, 100, 5, 1, 6],
  [25, 25, 1, 1, 6],
  [25, 50, 2, 1, 6],
  [25, 75, 3, 1, 6],
  [25, 100, 4, 1, 6],
  [30, 30, 1, 1, 8, 6],
  [30, 60, 2, 1, 8, 6],
  [30, 90, 3, 1, 8],
  [30, 120, 4, 1, 8],
  [30, 150, 5, 1, 8],
  [35, 35, 1, 1, 10, 8],
  [35, 70, 2, 1, 10, 8],
  [40, 40, 1, 1, 10, 8],
  [40, 80, 2, 1, 10, 8],
  [40, 120, 3, 1, 10, 8],
  [40, 160, 4, 1, 10, 8],
  [45, 45, 1, 1, 10, 8],
  [45, 60, 1, 1, 10],
  [45, 90, 2, 1, 10, 8],
  [45, 135, 3, 1, 10],
  [45, 180, 4, 1, 10],
  [50, 50, 1, 1, 10, 8],
  [50, 100, 2, 1, 10, 8],
  [60, 60, 2, 2, 8, 10],
  [60, 90, 3, 2, 8],
  [60, 120, 4, 2, 8],
  [60, 150, 5, 2, 8],
  [80, 80, 2, 2, 10, 8],
  [80, 120, 3, 2, 10, 8],
  [80, 160, 4, 2, 10, 8],
  [90, 90, 2, 2, 10, 8],
  [90, 135, 3, 2, 10],
  [90, 180, 4, 2, 10],
  [100, 100, 2, 2, 10],
  [100, 200, 4, 2, 10],
  [120, 120, 3, 3, 10],
  [135, 135, 3, 3, 10],
  [160, 160, 4, 4, 10],
  [180, 180, 4, 4, 10],
]
import { metric, metricTypes, railPitch, railMetric, fastenerShape } from './fasteners.js'
export const groups = {
  sigma: ['T-slot profiles', 'Sigma profiller'],
  radius: ['Rounded profiles', 'Radyuslu profiller'],
  bevel: ['Angled profiles', 'Açılı profiller'],
  v: ['V-slot profiles', 'V kanal profiller'],
  face: ['Surface profiles', 'Yüzey profilleri'],
  rail: ['Slide tracks', 'Sürgü profilleri'],
  belt: ['Conveyor rails', 'Konveyör profilleri'],
  metric: ['Metric bolts & nuts', 'Metrik cıvata ve somunlar'],
  nut: ['Slot nuts & keys', 'Kanal somunları ve kızaklar'],
  join: ['Accessories', 'Bağlantı aksesuarları'],
  angle: ['Corner brackets', 'Köşe bağlantıları'],
  plate: ['Joining plates', 'Bağlantı plakaları'],
}
export const catalog = {}
for (const [h, w, n, m, ...slots] of series) {
  const id = String(h) + w
  catalog[id] = { id, h, w, n, m, p: h / m, slots, kind: 'sigma' }
}
for (const [kind, codes] of Object.entries({
  v: ['2020', '2040', '2060', '2080'],
  face: ['2040', '2060', '2080', '30120', '40160'],
  rail: ['2040', '2060', '3030', '3060'],
  belt: ['2040', '3060', '4080', '4590'],
})) {
  for (const code of codes) {
    const id = kind + '-' + code
    catalog[id] = { ...catalog[code], id, kind }
  }
}
for (const [code, height, width, kind, slot] of [
  ['R20', 20, 20, 'radius', 6],
  ['R30', 30, 30, 'radius', 8],
  ['R45', 45, 45, 'radius', 10],
  ['A3045', 30, 45, 'bevel', 8],
  ['A40', 40, 40, 'bevel', 8],
  ['P2245', 22.5, 45, 'face', 8],
]) {
  catalog[code] = {
    id: code,
    h: height,
    w: width,
    kind,
    p: height,
    n: kind === 'face' ? 2 : 1,
    m: 1,
    slots: [slot],
  }
}
export const fittings = {
  nut: ['Slide-in nut blank', 'Kanal somunu gövdesi', 'nut'],
  key: ['T-slot key', 'Kanal kızağı', 'nut'],
  clip: ['Snap T-pin', 'Tırnaklı T pim', 'join'],
  catch: ['Snap washer', 'Tırnak bileziği', 'join'],
  stud: ['T-head push pin', 'T başlı geçme pim', 'join'],
  lock: ['Friction collar', 'Sıkı geçme bileziği', 'join'],
  stop: ['Slot cover', 'Kanal kapağı', 'join'],
  angle: ['90° angle', '90° köşebent', 'angle'],
  gusset: ['Triangular gusset', 'Üçgen köşebent', 'angle'],
  L: ['L plate', 'L plaka', 'plate'],
  T: ['T plate', 'T plaka', 'plate'],
  X: ['Cross plate', 'Artı plaka', 'plate'],
  I: ['Straight splice', 'Düz ek plakası', 'plate'],
}
for (const [code, [en, tr, kind]] of Object.entries(fittings)) {
  for (const [slot, p] of [
    [5, 20],
    [6, 20],
    [8, 30],
    [10, 40],
  ]) {
    const id = code + '-' + slot
    catalog[id] = { id, kind, p, slots: [slot], code, en, tr, n: 1, m: 1, hardware: true }
  }
}
for (const [b, p] of Object.entries(railPitch)) {
  const id = 'tbolt-' + b
  catalog[id] = {
    id,
    kind: 'join',
    p,
    slots: [+b],
    code: 'tbolt',
    en: 'T-bolt',
    tr: 'T cıvata',
    n: 1,
    m: 1,
    hardware: true,
    metric: metric[railMetric[b]],
  }
}
for (const m of Object.values(metric)) {
  for (const [code, [en, tr]] of Object.entries(metricTypes)) {
    const id = code + '-M' + m.d
    const slot = Number(Object.keys(railMetric).find((b) => railMetric[b] === m.d)) || 0
    catalog[id] = {
      id,
      kind: 'metric',
      p: railPitch[slot] || 20,
      slots: [slot],
      code,
      en,
      tr,
      n: 1,
      m: 1,
      hardware: true,
      metric: m,
      adjustable: code !== 'hexnut',
    }
  }
}
export const entries = Object.values(catalog)
export function hardwareShape(d, gap, size = 20) {
  if (d.metric || ['clip', 'catch'].includes(d.code)) return fastenerShape(d, gap, size)
  const {
      p,
      code,
      slots: [b],
    } = d,
    k = p / 20
  const t = 3 * k,
    stem = b - 0.9,
    fit = gap - 0.2,
    head = 8.5 * k - 2 * gap
  let w = p,
    h = p,
    length = t,
    outer,
    holes = [],
    headHeight = 1.7 * k
  const ring = (x, y, r) =>
    Array.from({ length: 40 }, (_, i) => [
      x + r * Math.cos((i * Math.PI) / 20),
      y + r * Math.sin((i * Math.PI) / 20),
    ])
  const rect = (w, h) => [
    [-w / 2, -h / 2],
    [w / 2, -h / 2],
    [w / 2, h / 2],
    [-w / 2, h / 2],
  ]
  if (code === 'nut') {
    w = head
    h = 14 * k
    length = headHeight
    holes = [ring(0, 0, (b - 1.5) / 2)]
  }
  if (code === 'stud') {
    w = head
    h = 10 * k
    length = headHeight + 1.85 * k + t + 3 * k
    outer = rect(w, h)
  }
  if (code === 'lock') {
    w = h = 9 * k
    length = 2.8 * k
    holes = [ring(0, 0, stem / 2 + fit)]
  }
  if (code === 'key' || code === 'stop') {
    w = code === 'key' ? head : b - 0.35
    h = code === 'key' ? 3.4 * k : 1.65 * k
    length = 30 * k
    if (code === 'key') {
      const a = w / 2,
        y = h / 2,
        q = b / 2 - gap
      outer = [
        [-a, -y],
        [a, -y],
        [a, 0],
        [q, 0],
        [q, y],
        [-q, y],
        [-q, 0],
        [-a, 0],
      ]
    }
  }
  if (code === 'angle' || code === 'gusset') {
    w = h = 1.6 * p
    length = p * 0.95
    const u = w / 2
    outer =
      code === 'angle'
        ? [
            [-u, -u],
            [u, -u],
            [u, -u + t],
            [-u + t, -u + t],
            [-u + t, u],
            [-u, u],
          ]
        : [
            [-u, -u],
            [u, -u],
            [-u, u],
          ]
    if (code === 'gusset') holes = [ring(-u * 0.38, -u * 0.38, stem / 2 + gap)]
  }
  if (['I', 'X', 'L', 'T'].includes(code)) {
    const r = p / 2
    w = p * (code === 'L' ? 2 : 3)
    h = p * { L: 2, I: 1, X: 3, T: 2 }[code]
    if (code === 'I')
      holes = [
        [-p, 0],
        [0, 0],
        [p, 0],
      ]
    if (code === 'L') {
      outer = [
        [-2, -2],
        [2, -2],
        [2, 0],
        [0, 0],
        [0, 2],
        [-2, 2],
      ]
      holes = [
        [-r, -r],
        [r, -r],
        [-r, r],
      ]
    }
    if (code === 'T') {
      outer = [
        [-1, -2],
        [1, -2],
        [1, 0],
        [3, 0],
        [3, 2],
        [-3, 2],
        [-3, 0],
        [-1, 0],
      ]
      holes = [
        [-p, r],
        [0, r],
        [p, r],
        [0, -r],
      ]
    }
    if (code === 'X') {
      outer = [
        [-1, -3],
        [1, -3],
        [1, -1],
        [3, -1],
        [3, 1],
        [1, 1],
        [1, 3],
        [-1, 3],
        [-1, 1],
        [-3, 1],
        [-3, -1],
        [-1, -1],
      ]
      holes = [
        [-p, 0],
        [0, 0],
        [p, 0],
        [0, -p],
        [0, p],
      ]
    }
    if (outer) outer = outer.map(([x, y]) => [x * r, y * r])
    holes = holes.map(([x, y]) => ring(x, y, stem / 2 + gap))
  }
  return {
    w,
    h,
    length,
    outer: outer || rect(w, h),
    holes,
    centers: [],
    bores: [],
    headHeight,
    stem: ring(0, 0, stem / 2),
  }
}
