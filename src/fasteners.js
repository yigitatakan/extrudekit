// Nominal ISO metric coarse family. Dimensions in mm. See README for source tables.
// d, P, width across flats, hex head height, nut height, cap diameter,
// cap drive/depth, countersunk drive/depth. 90° countersunk head uses 2d and 0.62d.
export const metric = Object.fromEntries(
  [
    [3, 0.5, 5.5, 2, 2.4, 5.5, 2.5, 1.3, 2, 1.05],
    [4, 0.7, 7, 2.8, 3.2, 7, 3, 2, 2.5, 1.49],
    [5, 0.8, 8, 3.5, 4.7, 8.5, 4, 2.7, 3, 1.86],
    [6, 1, 10, 4, 5.2, 10, 5, 3.3, 4, 2.16],
    [8, 1.25, 13, 5.3, 6.8, 13, 6, 4.3, 5, 2.85],
    [10, 1.5, 16, 6.4, 8.4, 16, 8, 5.5, 6, 3.6],
    [12, 1.75, 18, 7.5, 10.8, 18, 10, 6.6, 8, 4.35],
  ].map(([d, pitch, af, hexHeight, nutHeight, capDiameter, drive, recess, flatDrive, flatRecess]) => [
    d,
    { d, pitch, af, hexHeight, nutHeight, capDiameter, drive, recess, flatDrive, flatRecess },
  ]),
)
export const metricTypes = {
  hex: ['Hex bolt', 'Altıgen başlı', 'ISO 4017'],
  cap: ['Socket cap', 'Alyan başlı', 'ISO 4762'],
  flat: ['Countersunk', 'Havşa başlı', 'ISO 10642:1998'],
  hexnut: ['Hex nut', 'Altıgen somun', 'ISO 4032'],
}
export const railMetric = { 5: 4, 6: 5, 8: 6, 10: 8 }
export const railPitch = { 5: 20, 6: 20, 8: 30, 10: 40 }
export const fitTypes = {
  threaded: ['Threaded', 'Vidalı', 'tbolt', 'hexnut'],
  snap: ['Snap-fit', 'Tırnaklı', 'clip', 'catch'],
  press: ['Press-fit', 'Sıkı geçme', 'stud', 'lock'],
}
export function fitOf(code) {
  return Object.keys(fitTypes).find((key) => fitTypes[key].slice(2).includes(code))
}
export function designation(d) {
  return 'M' + d.metric.d + ' × ' + d.metric.pitch
}
export function defaults(m) {
  return m.d === 3 ? 0.1 : m.d < 6 ? 0.15 : 0.2
}
const polygon = (n, r) =>
  Array.from({ length: n }, (_, i) => [
    r * Math.cos((2 * Math.PI * i) / n),
    r * Math.sin((2 * Math.PI * i) / n),
  ])
const hex = (af) => polygon(6, af / Math.sqrt(3))
const rectangle = (w, h) => [
  [-w / 2, -h / 2],
  [w / 2, -h / 2],
  [w / 2, h / 2],
  [-w / 2, h / 2],
]
function shape(outer, holes, length, extra) {
  const w = 2 * Math.max(...outer.map(([x]) => Math.abs(x))),
    h = 2 * Math.max(...outer.map(([, y]) => Math.abs(y)))
  return { outer, holes, w, h, length, bores: [], centers: [], ...extra }
}
export function fastenerShape(def, gap, size) {
  const { code, p, metric: m } = def,
    k = p / 20
  const head = rectangle(9.6 * k, 12 * k),
    headHeight = 1.7 * k,
    grip = 4.85 * k
  if (code === 'clip' || code === 'catch') {
    // The bead is smaller than the plate hole. Only the removable washer flexes the two arms.
    const stem = def.slots[0] / 2 - 0.45,
      bead = stem + 0.06,
      neck = stem - 0.36,
      collar = 3.3 * k
    const throat = neck + gap,
      land = grip + collar + 0.15
    const slotHalf = 0.55 * k
    const dims = { headHeight, grip, bead, neck, collar, throat, land, slotHalf }
    if (code === 'catch')
      return shape(rectangle(10 * k, 10 * k), [polygon(48, throat + 0.38)], collar, dims)
    return shape(head, [], headHeight + land + 0.65 + 1.1 * k, dims)
  }
  const { d, af, pitch, nutHeight } = m
  if (code === 'hexnut') return shape(hex(af), [polygon(48, d / 2 + gap + 0.08)], nutHeight, {})
  if (code === 'tbolt') {
    const shaft = Math.ceil((grip + nutHeight + 1.5 * pitch) / 2) * 2
    return shape(head, [], headHeight + shaft, { headHeight, grip, shaft })
  }
  const flush = code === 'flat',
    socket = code === 'cap'
  const height = flush ? 0.62 * d : socket ? d : m.hexHeight
  const outer = flush ? polygon(48, d) : socket ? polygon(48, m.capDiameter / 2) : hex(af)
  const holes = code === 'hex' ? [] : [hex(flush ? m.flatDrive : m.drive)]
  return shape(outer, holes, flush ? size : size + height, {
    headHeight: height,
    shaft: flush ? size - height : size,
    recess: flush ? m.flatRecess : m.recess,
  })
}
// Right-handed, single start. P/8 flat crest, 60° flanks. Internal profile truncated
// at 5H/8, external root at 17H/24. Root fillets are approximated by a flat.
export function threadRadius(m, z, turn, inside = false, clearance = 0) {
  const phase = z / m.pitch - turn,
    delta = Math.abs(phase - Math.round(phase))
  const H = (Math.sqrt(3) / 2) * m.pitch
  return (
    m.d / 2 +
    (inside ? clearance : 0) -
    H * Math.min(inside ? 5 / 8 : 17 / 24, Math.max(0, 2 * (delta - 1 / 16)))
  )
}
// Sweep the actual creases of the thread. Clamp them at both planar end cuts.
// Adjacent azimuth columns share each clipped vertex, including the last-to-first seam.
function thread(solid, m, z0, L, inside, gap) {
  const N = 48,
    P = m.pitch,
    root = inside ? 3 / 8 : 5 / 12
  const columns = Array.from({ length: N }, () => new Map())
  const lead = 0.8 * P
  function vertex(j, z) {
    z = Math.max(0, Math.min(L, z))
    const c = columns[j % N],
      id = Math.round(z * 1e6)
    if (c.has(id)) return c.get(id)
    const turn = (j % N) / N,
      ang = 2 * Math.PI * turn
    const r0 = threadRadius(m, z, turn, inside, gap)
    const r = inside
      ? Math.max(r0, m.d / 2 + gap + 0.08 - (Math.min(z, L - z) * (0.68 * P + 0.08)) / lead)
      : Math.min(r0, m.d / 2 - 0.65 * P + ((L - z) * 0.65 * P) / lead)
    const v = solid.loop([[r * Math.cos(ang), r * Math.sin(ang)]], z0 + z)[0]
    c.set(id, v)
    return v
  }
  const ends = [0, L].map((z) => Array.from({ length: N }, (_, i) => vertex(i, z)))
  const stop = Math.ceil(L / P)
  for (let j = 0; j < N; j++) {
    let a = vertex(j, 0),
      b = vertex(j + 1, 0)
    function row(u, v) {
      const c = vertex(j, u),
        d = vertex(j + 1, v)
      if (b !== d) solid.tri(a, b, d, inside)
      if (a !== c) solid.tri(a, d, c, inside)
      a = c
      b = d
    }
    for (let turn = -1; turn <= stop; turn++) {
      const knots = [0, 1 / 16, 0.1875, root, 0.5, 1 - root, 0.8125, 15 / 16]
      for (const f of knots) {
        const z = P * (turn + f + j / N)
        row(z, z + P / N)
      }
    }
    row(L, L)
  }
  return ends
}
export function buildFastener(solid, a, gap) {
  const { code, metric: m } = a.d,
    { outer, holes, headHeight: H, shaft, recess, length: L } = a.shape
  const ring = (p, z) => solid.loop(p, z)
  const base = ring(outer, 0)
  if (code === 'hexnut' || code === 'catch') {
    let lo, hi
    if (code === 'hexnut') [lo, hi] = thread(solid, m, 0, L, true, gap)
    else {
      lo = ring(holes[0], 0)
      const inside = polygon(48, a.shape.throat)
      const bore = ring(inside, 0.48)
      hi = ring(inside, L)
      solid.side(lo, bore, true)
      solid.side(bore, hi, true)
    }
    const end = ring(outer, L)
    solid.side(base, end)
    solid.cap(base, [lo], true)
    solid.cap(end, [hi])
    return solid
  }
  const ledge = ring(code === 'flat' ? polygon(48, m.d / 2 + 0.09) : outer, H)
  if (code === 'flat') {
    const rim = ring(outer, H - m.d / 2 + 0.09)
    solid.side(base, rim)
    solid.side(rim, ledge)
  } else solid.side(base, ledge)
  if (holes.length) {
    const seat = ring(holes[0], 0),
      bottom = ring(holes[0], recess)
    solid.cap(base, [seat], true)
    solid.side(seat, bottom, true)
    solid.cap(bottom, [], true)
  } else solid.cap(base, [], true)
  if (code === 'clip') {
    const { neck, bead, slotHalf, land } = a.shape
    const roots = []
    for (const sign of [-1, 1]) {
      // Parallel inside flats and circular outside edges, open down to the T head.
      const section = (r, z) => {
        const arc = Math.acos(slotHalf / r)
        return ring(
          Array.from({ length: 21 }, (_, i) => {
            const theta = (i / 10 - 1) * arc
            return [sign * r * Math.cos(theta), sign * r * Math.sin(theta)]
          }),
          z,
        )
      }
      let last = section(neck, H)
      roots.push(last)
      for (const [r, z] of [
        [neck, H + land],
        [bead, H + land + 0.38],
        [bead, H + land + 0.65],
        [neck - 0.22, L],
      ]) {
        const next = section(r, z)
        solid.side(last, next)
        last = next
      }
      solid.cap(last)
    }
    solid.cap(ledge, roots)
    return solid
  }
  const [root, tip] = thread(solid, m, H, shaft, false, 0)
  solid.cap(ledge, [root])
  solid.cap(tip)
  return solid
}
