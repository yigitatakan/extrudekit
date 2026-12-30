import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, profiles, plan, part, dowel } from '../src/geometry.js'

function check(m) {
  const edges = new Set()
  let volume = 0
  for (const f of m.faces) {
    let [[a, b, c], [d, e, g], [h, i, j]] = f.map((id) => m.vertices[id])
    volume += a * (e * j - g * i) - b * (d * j - g * h) + c * (d * i - e * h)
    assert.ok(
      Math.hypot(
        (e - b) * (j - c) - (g - c) * (i - b),
        (d - a) * (j - c) - (g - c) * (h - a),
        (d - a) * (i - b) - (e - b) * (h - a),
      ) > 1e-9,
      'zero area',
    )
    for (let k = 0; k < 3; k++) {
      const x = f[k],
        y = f[(k + 1) % 3]
      assert.ok(!edges.has(x + ',' + y), 'repeated edge')
      edges.add(x + ',' + y)
    }
  }
  assert.ok(volume > 0)
  for (const key of edges) {
    const [u, v] = key.split(',')
    if (!edges.has(v + ',' + u))
      assert.fail('unmatched edge ' + JSON.stringify([m.vertices[u], m.vertices[v]]))
  }
}
for (const profile in profiles)
  for (const mode of ['plug', 'pin', 'snap']) {
    test(profile + ' ' + mode, () => {
      for (const slot of profiles[profile].slice(2))
        for (const gap of [0.05, 0.2, 0.4]) {
          const s = { ...initial, profile, slot, mode, gap },
            a = plan(s)
          for (const i of [0, 1, 3]) check(part(s, a, i))
          check(dowel(s, a))
          check(part(s, plan({ ...s, length: 100 }), 0))
        }
    })
  }

test('custom channels and extremes', () => {
  for (const profile in profiles)
    for (const scale of [0.2, 0.4]) {
      const k = profiles[profile][0] / 20
      const s = {
        ...initial,
        profile,
        custom: true,
        slot: scale * 20 * k,
        chamber: (scale === 0.2 ? 9 : 12.1) * k,
        lip: (scale === 0.2 ? 1.2 : 2.35) * k,
      }
      const a = plan(s)
      assert.ifError(a.error)
      check(part(s, a, 1))
    }
})

import { entries } from '../src/catalog.js'
test('hardware solids and closed variants', () => {
  for (const d of entries)
    for (const gap of [0.05, 0.2, 0.4]) {
      const s = { ...initial, profile: d.id, slot: d.slots[0], weight: 'heavy', closed: [1, 2], gap }
      const a = plan(s)
      if (d.code === 'hexnut' && gap >= 0.49 * d.metric.pitch) {
        assert.match(a.error, /Diş/)
        continue
      }
      assert.ifError(a.error)
      check(part(s, a, 0))
    }
})
