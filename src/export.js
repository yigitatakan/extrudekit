import { zipSync, strToU8 } from 'fflate'
import { part, dowel, plan, names } from './geometry.js'
const round = (x) => Math.round(x * 1e6) / 1e6
export function orient(m, axis) {
  const v = m.vertices.map(([x, y, z]) =>
    axis === 'x' ? [z, x, y] : axis === 'y' ? [x, z, -y] : [x, y, z],
  )
  const min = [0, 1, 2].map((i) => v.reduce((a, p) => Math.min(a, p[i]), Infinity))
  const vertices = v.map((p) => p.map((x, i) => round(x - min[i])))
  const size = min.map((_, i) => vertices.reduce((a, p) => Math.max(a, p[i]), 0))
  return { vertices, faces: m.faces, size }
}
export function stl(m) {
  const data = new Uint8Array(84 + m.faces.length * 50),
    out = new DataView(data.buffer)
  out.setUint32(80, m.faces.length, true)
  let i = 84
  for (const f of m.faces) {
    const [u, v, w] = f.map((j) => m.vertices[j])
    const [a, b, c] = v.map((x, j) => x - u[j]),
      [d, e, g] = w.map((x, j) => x - u[j])
    const n = [b * g - c * e, c * d - a * g, a * e - b * d],
      mag = Math.hypot(...n)
    for (const x of [...n.map((t) => t / mag), ...u, ...v, ...w]) {
      out.setFloat32(i, x, true)
      i += 4
    }
    i += 2
  }
  return data
}
const xml = '<?xml version="1.0" encoding="UTF-8"?>'
export function threeMF(items) {
  const objs = items
    .map(
      ({ m, name }, idx) =>
        '<object type="model" id="' +
        (idx + 1) +
        '" name="' +
        name +
        '"><mesh><vertices>' +
        m.vertices.map(([x, y, z]) => `<vertex x="${x}" y="${y}" z="${z}"/>`).join('') +
        '</vertices><triangles>' +
        m.faces.map(([i, j, k]) => `<triangle v1="${i}" v2="${j}" v3="${k}"/>`).join('') +
        '</triangles></mesh></object>',
    )
    .join('')
  const build = items
    .map(
      ({ x, y }, idx) =>
        `<item objectid="${idx + 1}" transform="1 0 0 0 1 0 0 0 1 ${round(x)} ${round(y)} 0"/>`,
    )
    .join('')
  const model =
    xml +
    '<model unit="millimeter" xml:lang="tr-TR" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"><resources>' +
    objs +
    '</resources><build>' +
    build +
    '</build></model>'
  return zipSync(
    {
      '[Content_Types].xml': strToU8(
        xml +
          '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>',
      ),
      '_rels/.rels': strToU8(
        xml +
          '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>',
      ),
      '3D/3dmodel.model': strToU8(model),
    },
    { level: 4 },
  )
}
export function layout(items, s) {
  const plates = [[]],
    spacing = 12,
    w = s.x - s.margin * 2,
    h = s.y - s.margin * 2
  let x = 0,
    y = 0,
    next = 0
  for (const obj of items) {
    const [dx, dy, dz] = obj.m.size
    if (dx > w + 0.00001 || dy > h + 0.00001 || dz > s.z - s.margin + 0.00001)
      throw Error('Model baskı hacmini aşıyor.')
    if (x + dx > w + 0.00001) {
      x = 0
      y = next
    }
    if (y + dy > h + 0.00001) {
      plates.push([])
      x = y = next = 0
    }
    plates.at(-1).push({ ...obj, x, y })
    x += dx + spacing
    next = Math.max(next, y + dy + spacing)
  }
  for (const plate of plates) {
    const cx = (s.x - Math.max(...plate.map((o) => o.x + o.m.size[0]))) / 2
    const cy = (s.y - Math.max(...plate.map((o) => o.y + o.m.size[1]))) / 2
    for (const o of plate) {
      o.x += cx
      o.y += cy
    }
  }
  return plates
}
export function models(s, a, selected) {
  const items = [],
    memo = {}
  for (let i = 0; i < a.count; i++) {
    if (selected != null && i !== selected) continue
    const key = i === 0 ? 'start' : i === a.count - 1 ? 'end' : 'inner'
    const m = (memo[key] ??= orient(part(s, a, i), s.axis))
    items.push({ name: 'P' + String(i + 1).padStart(2, '0') + '_' + s.profile, m })
  }
  if (a.pins && selected == null) {
    const m = orient(dowel(s, a), s.axis)
    for (let i = 0; i < a.pins; i++) items.push({ name: 'Dowel_' + (i + 1), m })
  }
  return items
}
export function files(s, format, selected) {
  let a = plan(s)
  if (a.error) throw Error(a.error)
  const trial = format === 'trial'
  if (trial) {
    const l = Math.min(a.max - Math.max(a.extra, s.mode === 'pin' ? 0 : s.depth), s.depth + 9)
    if (l < s.depth + 3 || (2 * s.depth > a.max && s.mode === 'pin'))
      throw Error('Test için baskı alanı yetersiz.')
    a = { ...a, length: l, count: 2, pins: s.mode === 'pin' ? a.anchors : 0 }
  }
  const items = models(s, a, format === 'single' ? selected : null)
  const base =
    'ExtrudeKit_' +
    s.profile +
    '_' +
    (trial ? 'Test' : round(s.boltLength ?? a.length * (a.count || 1)) + 'mm')
  if (format === 'single') return [base + '_' + items[0].name + '.stl', stl(items[0].m)]
  if (format === '3mf' || trial) {
    const plates = layout(items, s)
    if (plates.length === 1) return [base + '.3mf', threeMF(plates[0])]
    return [
      base + '_3MF.zip',
      zipSync(Object.fromEntries(plates.map((p, i) => ['Plate_' + (i + 1) + '.3mf', threeMF(p)])), {
        level: 0,
      }),
    ]
  }
  const spec = a.d.metric
    ? 'M' +
      a.d.metric.d +
      ' × ' +
      a.d.metric.pitch +
      ' mm' +
      (s.boltLength ? ' • L ' + s.boltLength + ' mm' : '') +
      (a.d.code === 'hexnut' ? ' • Δr +' + s.gap + ' mm' : '')
    : null
  const readme = `ExtrudeKit • ${s.profile} • ${spec ?? 'T kanal ' + s.slot + ' mm'}
${s.custom ? 'İç genişlik ' + s.chamber + ' mm • Dudak kalınlığı ' + s.lip + ' mm' : ''}
Toplam ${round(a.length * a.count)} mm = ${a.count} × ${round(a.length)} mm
Baskı ekseni ${s.axis.toUpperCase()} • ${s.x} × ${s.y} × ${s.z} mm
${a.count > 1 ? names[s.mode] + ' • Tek tarafta ' + s.gap + ' mm boşluk • Geçme derinliği ' + s.depth + ' mm' : 'Tek parça'}
${a.count > 1 ? (a.pins ? 'Her ek yerine ' + a.anchors + ' adet kavela takın.' : 'P01’den başlayın. Her parçanın çıkıntısını bir sonraki parçanın yuvasına geçirin.') : ''}
${s.axis === 'z' ? 'Dikey baskıda tabla tutunmasını ve brim ihtiyacını kontrol edin.' : 'Yatay baskıda kanallar ve çıkıntılar destek gerektirebilir.'}
Parçaları mm biriminde, ölçeklemeden açın. Dilimleme önizlemesinde yuvaları ve destekleri kontrol edin.
Önce kısa bir bağlantı testi basın. PLA prototip taşıyıcı kullanıma uygun değildir.

Dosya • Baskı ölçüleri (X × Y × Z, mm)
${items.map((o) => o.name + '.stl • ' + o.m.size.join(' × ')).join('\n')}`
  const english = `ExtrudeKit • ${s.profile} • ${spec ?? s.slot + ' mm'}
${a.count} × ${round(a.length)} mm per set. Print ${s.qty || 1} set(s).
${a.count > 1 ? s.mode + ' • ' + s.gap + ' mm clearance per side • ' + s.depth + ' mm insertion per joint' : ''}
${a.pins ? 'Insert ' + a.anchors + ' dowel(s) per joint.' : a.count > 1 ? 'Start with P01 and insert each keyed end into the next socket.' : ''}
Keep units in millimetres. Check adhesion on tall prints and supports on horizontal prints. Test fit first. Non-structural prototypes only.
${items.map((o) => o.name + '.stl • ' + o.m.size.join(' × ') + ' mm').join('\n')}`
  const entries = { 'Assembly.txt': strToU8(english + '\n\n' + readme) }
  for (const { name, m } of items) entries[name + '.stl'] = stl(m)
  return [base + '_STL.zip', zipSync(entries, { level: 3 })]
}
