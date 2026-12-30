import { initial, plan, section } from './geometry.js'
import { railMetric, fitTypes, fitOf, defaults, metricTypes } from './fasteners.js'
import { catalog } from './catalog.js'
import { models, stl, layout, threeMF } from './export.js'
import { zipSync, strToU8 } from 'fflate'
export function make(id, old = initial) {
  const d = catalog[id]
  const s = {
    ...initial,
    profile: d.id,
    slot: d.slots[0],
    closed: [],
    weight: 'light',
    qty: 1,
    lip: +(d.p * 0.0925).toFixed(3),
    chamber: +(d.p * 0.605).toFixed(3),
  }
  for (const key of ['x', 'y', 'z', 'margin', 'axis', 'gap', 'depth', 'mode']) s[key] = old[key]
  if (s.gap < 0.05) s.gap = 0.2
  if (d.hardware) {
    if (d.adjustable) s.boltLength = 20
    if (d.metric || fitOf(d.code))
      s.gap = d.code === 'hexnut' ? defaults(d.metric) : d.code === 'lock' ? 0.15 : 0.2
    s.axis = 'z'
    s.length = plan(s).shape.length
  }
  return s
}
export function label(d, tr = false) {
  if (d.metric) return (tr ? d.tr : d.en) + ' · M' + d.metric.d
  return d.hardware ? (tr ? d.tr : d.en) + ' · ' + d.slots[0] + ' mm' : d.h + ' × ' + d.w
}
export function validate(s) {
  if (!s || typeof s.profile !== 'string' || !Object.hasOwn(catalog, s.profile))
    throw Error('Unknown profile')
  const a = make(s.profile),
    v = {}
  for (const [k, x] of Object.entries(a)) {
    if (k === 'closed') {
      if (
        !Array.isArray(s.closed) ||
        s.closed.length > 4 ||
        s.closed.some((i) => ![0, 1, 2, 3].includes(i))
      )
        throw Error('Faces')
    } else if (typeof x !== typeof s[k] || (typeof x === 'number' && !Number.isFinite(s[k])))
      throw Error('Bad field ' + k)
    v[k] = s[k]
  }
  if (
    !Number.isInteger(v.qty) ||
    v.qty < 1 ||
    v.qty > 100 ||
    !['light', 'heavy'].includes(v.weight) ||
    !['x', 'y', 'z'].includes(v.axis) ||
    !['pin', 'plug', 'snap'].includes(v.mode) ||
    v.printer !== initial.printer
  )
    throw Error('Bad values')
  const d = catalog[s.profile]
  if ((v.custom && d.kind !== 'sigma') || (!v.custom && !d.slots.includes(v.slot))) throw Error('Bad slot')
  const p = plan(v)
  if (p.error) throw Error(p.error)
  if (d.hardware) v.length = p.length
  return v
}
export function parseProject(obj) {
  if (
    obj?.version !== 1 ||
    !Array.isArray(obj.items) ||
    obj.items.length > 100 ||
    typeof obj.name !== 'string'
  )
    throw Error('Invalid project')
  return {
    version: 1,
    name: obj.name.slice(0, 60),
    items: obj.items.map(validate),
    idx: Math.max(0, Math.min(obj.items.length - 1, Number.isInteger(obj.idx) ? obj.idx : 0)),
  }
}
export const blank = () => ({ name: '', version: 1, items: [], idx: 0 })
export function history() {
  let back = [],
    forward = [],
    current = blank()
  return {
    get current() {
      return current
    },
    get past() {
      return back.length
    },
    get future() {
      return forward.length
    },
    edit(fn) {
      const next = structuredClone(current)
      fn(next)
      if (JSON.stringify(next) === JSON.stringify(current)) return
      back.push(current)
      if (back.length > 80) back.shift()
      forward = []
      current = next
    },
    undo() {
      if (back.length) {
        forward.push(current)
        current = back.pop()
      }
    },
    redo() {
      if (forward.length) {
        back.push(current)
        current = forward.pop()
      }
    },
  }
}
// Integrals of closed polygon loops, translated to centroidal axes.
export function properties(s) {
  const a = plan(s),
    { outer, holes, bores } = section(s, a)
  let area = 0,
    mx = 0,
    my = 0,
    Ix = 0,
    Iy = 0
  for (const [i, poly] of [outer, ...holes, ...bores].entries()) {
    const sign = i ? -1 : 1
    for (let j = 0; j < poly.length; j++) {
      const [x, y] = poly[j],
        [u, v] = poly[(j + 1) % poly.length],
        cross = sign * (x * v - y * u)
      area += cross / 2
      mx += ((x + u) * cross) / 6
      my += ((y + v) * cross) / 6
      Ix += ((y * y + v * y + v * v) * cross) / 12
      Iy += ((x * x + u * x + u * u) * cross) / 12
    }
  }
  let volume = 0
  const vols = new Map()
  for (const { m } of models(s, a)) {
    if (!vols.has(m)) {
      let six = 0
      for (const f of m.faces) {
        const [[a, b, c], [d, e, f1], [g, h, i]] = f.map((j) => m.vertices[j])
        six += a * (e * i - f1 * h) - b * (d * i - f1 * g) + c * (d * h - e * g)
      }
      vols.set(m, six / 6)
    }
    volume += vols.get(m)
  }
  return {
    area,
    cx: mx / area,
    cy: my / area,
    Ix: Ix - (my * my) / area,
    Iy: Iy - (mx * mx) / area,
    volume,
  }
}
export function dxf(s) {
  const { outer, holes, bores } = section(s)
  const lines = [0, 'SECTION', 2, 'HEADER', 9, '$INSUNITS', 70, 4, 0, 'ENDSEC', 0, 'SECTION', 2, 'ENTITIES']
  for (const ring of [outer, ...holes, ...bores]) {
    lines.push(
      0,
      'LWPOLYLINE',
      100,
      'AcDbEntity',
      8,
      'SECTION',
      100,
      'AcDbPolyline',
      90,
      ring.length,
      70,
      1,
    )
    for (const [x, y] of ring) lines.push(10, x.toFixed(6), 20, y.toFixed(6))
  }
  lines.push(0, 'ENDSEC', 0, 'EOF', '')
  return lines.join('\r\n')
}
export function bom(items) {
  const rows = [
    'part,code,slot_mm,quantity,unit_mm,sections_each,section_mm,connection,dowels_each,axis,print_max_mm,metric,pitch_mm,reference,nominal_length_mm,radial_clearance_mm,diameter_interference_mm',
  ]
  items.forEach((s, i) => {
    const a = plan(s)
    rows.push(
      [
        i + 1,
        s.profile,
        a.d.kind === 'metric' ? '' : s.slot,
        s.qty,
        a.hardware ? a.length : s.length,
        a.count,
        a.length.toFixed(5),
        a.count > 1 ? s.mode : fitOf(a.d.code) || (a.d.metric ? 'threaded' : 'none'),
        a.pins,
        s.axis.toUpperCase(),
        (a.length + a.extra).toFixed(5),
        a.d.metric ? 'M' + a.d.metric.d : '',
        a.d.metric?.pitch ?? '',
        metricTypes[a.d.code]?.[2] ?? '',
        s.boltLength ?? a.shape.shaft ?? '',
        ['hexnut', 'catch'].includes(a.d.code) ? s.gap : '',
        a.d.code === 'lock' ? +(0.4 - 2 * s.gap).toFixed(3) : '',
      ].join(','),
    )
  })
  return rows.join('\r\n')
}
export function bundle(project) {
  const out = {
    'BOM.csv': strToU8(bom(project.items)),
    'project.json': strToU8(JSON.stringify(project, null, 2)),
  }
  let size = 0
  for (const [i, s] of project.items.entries()) {
    const a = plan(s),
      path = i + 1 + '_' + s.profile + '_x' + s.qty + '/'
    out[path + 'section.dxf'] = strToU8(dxf(s))
    const props = properties(s)
    out[path + 'section.json'] = strToU8(JSON.stringify(props, null, 2))
    for (const { name, m } of models(s, a)) {
      const body = stl(m)
      size += body.length
      if (size > 50000000) throw Error('50 MB')
      out[path + name + '.stl'] = body
    }
  }
  return zipSync(out, { level: 2 })
}

export function plates(project) {
  const first = project.items[0],
    items = []
  let bytes = 0
  const entries = { 'BOM.csv': strToU8(bom(project.items)) }
  for (const [i, s] of project.items.entries()) {
    if (['x', 'y', 'z', 'margin'].some((k) => s[k] !== first[k])) throw Error('mixed-bed')
    const a = plan(s)
    if (items.length + s.qty * (a.count + a.pins) > 600) throw Error('600')
    const set = models(s, a)
    for (let n = 0; n < s.qty; n++)
      for (const item of set) {
        bytes += item.m.faces.length * 95 + item.m.vertices.length * 82
        if (bytes > 50000000) throw Error('50 MB')
        items.push({ ...item, name: 'E' + (i + 1) + '_' + (n + 1) + '_' + item.name })
      }
  }
  const sheets = layout(
    items.sort((a, b) => b.m.size[1] - a.m.size[1] || b.m.size[0] - a.m.size[0]),
    first,
  )
  sheets.forEach((plate, i) => (entries['Plate_' + (i + 1) + '.3mf'] = threeMF(plate)))
  return zipSync(entries, { level: 0 })
}

export function pair(slot, fit, prior = initial, gap, qty = 12) {
  const [, , male, female] = fitTypes[fit]
  const result = [
    male + '-' + slot,
    fit === 'threaded' ? 'hexnut-M' + railMetric[slot] : female + '-' + slot,
  ].map((id) => make(id, prior))
  if (gap != null) result[1].gap = gap
  return result.map((s) => validate({ ...s, qty }))
}
export function pairAt(items, idx) {
  const code = catalog[items[idx].profile].code,
    fit = fitOf(code)
  if (!fit) return
  const i = idx - (fitTypes[fit][3] === code ? 1 : 0)
  const a = items[i],
    b = items[i + 1]
  if (
    a &&
    b &&
    a.slot === b.slot &&
    a.qty === b.qty &&
    catalog[a.profile].code === fitTypes[fit][2] &&
    catalog[b.profile].code === fitTypes[fit][3]
  )
    return { i, fit, slot: a.slot, gap: b.gap }
}
export function fitSample(slot, fit, prior, gap) {
  const p = catalog['L-' + slot].p
  return [
    validate({ ...make(String(p) + p, prior), slot, length: 2 * p, gap: 0.2 }),
    validate({ ...make('L-' + slot, prior), gap: 0.2 }),
    ...pair(slot, fit, prior, gap, 1),
  ]
}
// Two full-width rails enclose two inner rails. Each corner plate takes three pins.
export function frame(width, height, pitch, prior = initial, fit = 'threaded', gap) {
  const slot = { 20: 6, 30: 8, 40: 10 }[pitch]
  if (!slot || ![width, height].every((v) => Number.isFinite(v) && v >= pitch * 4 && v <= 5000))
    throw Error('Frame dimensions')
  return [
    [String(pitch) + pitch, 2, width],
    [String(pitch) + pitch, 2, height - 2 * pitch],
    ['L-' + slot, 4],
  ]
    .map(([id, n, length]) => {
      const part = make(id, prior)
      part.qty = n
      if (length) part.length = length
      else part.gap = 0.2
      return validate(part)
    })
    .concat(pair(slot, fit, prior, gap))
}
