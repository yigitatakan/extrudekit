import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, plan, profiles, names } from '../src/geometry.js'
import { files, models, layout } from '../src/export.js'
import { unzipSync, strFromU8 } from 'fflate'

test('U1, 1 m, 10 mm plugs', () => {
  const a = plan(initial)
  assert.equal(a.count, 4)
  const items = models(initial, a)
  assert.deepEqual(
    items.map((o) => o.m.size[2]),
    [260, 260, 260, 250],
  )
  assert.equal(layout(items, initial).length, 1)
  const [name, data] = files(initial, '3mf')
  assert.match(name, /\.3mf$/)
  const xml = strFromU8(unzipSync(data)['3D/3dmodel.model'])
  assert.equal(xml.match(/<item /g).length, 4)
  assert.equal(xml.match(/<object /g).length, 4)
  const zip = unzipSync(files(initial, 'stl')[1])
  assert.equal(Object.keys(zip).length, 5)
  for (const [name, bytes] of Object.entries(zip)) {
    if (!name.endsWith('.stl')) continue
    assert.equal(new DataView(bytes.buffer, bytes.byteOffset).getUint32(80, true) * 50 + 84, bytes.length)
  }
})

test('limits, axis, invalid input and single piece', () => {
  assert.equal(plan({ ...initial, length: 265 }).count, 1)
  assert.equal(plan({ ...initial, length: 265.01 }).count, 2)
  assert.equal(plan({ ...initial, length: 520 }).count, 3)
  assert.equal(plan({ ...initial, length: 520, mode: 'pin' }).count, 2)
  assert.equal(plan({ ...initial, axis: 'y', y: 230 }).count, 5)
  for (const overrides of [
    { x: NaN },
    { gap: 1 },
    { y: 30, margin: 6 },
    { length: 0 },
    { length: Infinity },
    { axis: 'x', z: 32, profile: 4040 },
    { custom: true, slot: 12 },
    { z: 30, margin: 24 },
  ])
    assert.ok(plan({ ...initial, ...overrides }).error)
})

test('print orientation, no overlaps, all modes and sections', () => {
  for (const profile in profiles)
    for (const axis of ['x', 'y', 'z'])
      for (const mode in names) {
        const s = {
          ...initial,
          axis,
          mode,
          profile,
          slot: profiles[profile][2],
          length: 1254.3,
          x: 250,
          y: 250,
          z: 231,
        }
        const a = plan(s)
        assert.ok(Math.abs(a.length * a.count - s.length) < 1e-8)
        const items = models(s, a)
        assert.equal(items.length, a.count + (mode === 'pin' ? (a.count - 1) * a.anchors : 0))
        for (const plate of layout(items, s))
          plate.forEach(({ m, x, y }, i) => {
            const [w, h, d] = m.size
            assert.ok(
              x >= s.margin - 1e-6 &&
                x + w <= s.x - s.margin + 1e-6 &&
                y >= s.margin - 1e-6 &&
                y + h <= s.y - s.margin + 1e-6 &&
                d <= s.z - s.margin + 1e-6,
            )
            for (const p of plate.slice(i + 1))
              assert.ok(x + w <= p.x || y + h <= p.y || p.x + p.m.size[0] <= x || p.y + p.m.size[1] <= y)
          })
      }
})
