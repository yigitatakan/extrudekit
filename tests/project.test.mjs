import test from 'node:test'
import assert from 'node:assert/strict'
import { make, parseProject, history, properties, plates, blank, dxf } from '../src/project.js'
import { entries } from '../src/catalog.js'
import { unzipSync, strFromU8 } from 'fflate'
test('history and edits', () => {
  const h = history()
  assert.deepEqual(h.current.items, [])
  h.edit((p) => p.items.push(make('2040')))
  h.edit((p) => (p.items[0].length = 1500))
  h.undo()
  assert.equal(h.current.items[0].length, 1000)
  h.redo()
  assert.equal(h.current.items[0].length, 1500)
  h.undo()
  h.edit((p) => (p.items[0].length = 900))
  assert.equal(h.future, 0)
})
test('all catalog items have positive area moments and volume', () => {
  for (const d of entries) {
    const s = make(d.id)
    const a = properties(s)
    assert.ok(a.area > 0 && a.Ix > 0 && a.Iy > 0 && a.volume > 0, d.id)
    assert.ok(dxf(s).includes('LWPOLYLINE'))
  }
})
test('roundtrip all items and reject invalid entries', () => {
  for (const d of entries) {
    const p = { ...blank(), items: [make(d.id)] }
    assert.deepEqual(parseProject(JSON.parse(JSON.stringify(p))), p)
  }
  assert.throws(() => parseProject({ ...blank(), items: [{ ...make('2020'), profile: '../bad' }] }))
  assert.throws(() => parseProject({ ...blank(), items: [{ ...make('2020'), qty: -1 }] }))
})
test('project plates include all quantities', () => {
  const p = {
    ...blank(),
    items: [
      { ...make('2020'), qty: 2 },
      { ...make('L-6'), qty: 4 },
    ],
  }
  const sheets = Object.entries(unzipSync(plates(p))).filter(([k]) => k.endsWith('3mf'))
  let count = 0
  for (const [, b] of sheets) count += strFromU8(unzipSync(b)['3D/3dmodel.model']).match(/<item /g).length
  assert.equal(count, 12)
})
import { frame } from '../src/project.js'
test('three compatible frame series and assembly dimensions', () => {
  for (const p of [20, 30, 40]) {
    const items = frame(400, 300, p)
    assert.equal(items[1].length + 2 * p, 300)
    assert.ok(items.every((s) => s.slot === items[0].slot))
    assert.equal(items[2].qty * 3, items[3].qty)
  }
  assert.throws(() => frame(45, 70, 20))
})
