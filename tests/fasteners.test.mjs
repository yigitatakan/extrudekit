import test from 'node:test'
import assert from 'node:assert/strict'
import { metric, threadRadius, defaults } from '../src/fasteners.js'
import { plan, part } from '../src/geometry.js'
import { frame, fitSample, make, parseProject, pairAt, blank, bom, validate } from '../src/project.js'
import { files } from '../src/export.js'
const near = (a, b, tol = 1e-5) => assert.ok(Math.abs(a - b) < tol, a + ' vs ' + b)
test('nominal coarse sizes, hex heads, sockets, drive recesses and commercial lengths', () => {
  for (const [d, P, af, key] of [
    [3, 0.5, 5.5, 2.5],
    [4, 0.7, 7, 3],
    [5, 0.8, 8, 4],
    [6, 1, 10, 5],
    [8, 1.25, 13, 6],
    [10, 1.5, 16, 8],
    [12, 1.75, 18, 10],
  ]) {
    const m = metric[d]
    assert.deepEqual([m.pitch, m.af, m.drive], [P, af, key])
    for (const c of ['cap', 'hex', 'flat', 'hexnut']) {
      const s = make(c + '-M' + d),
        a = plan(s)
      if (c === 'hex' || c === 'hexnut') near(a.h, af)
      if (c === 'cap' || c === 'flat') {
        near(Math.max(...a.shape.holes[0].map((v) => v[1])) * 2, c === 'cap' ? key : m.flatDrive)
        assert.ok(a.shape.recess < a.shape.headHeight)
      }
      if (c !== 'hexnut') near(a.length, c === 'flat' ? 20 : 20 + a.shape.headHeight)
      else near(a.length, m.nutHeight)
    }
    assert.throws(() => validate({ ...make('flat-M' + d), boltLength: d * 0.62 + P }))
    assert.throws(() => validate({ ...make('hex-M' + d), boltLength: 81 }))
    assert.doesNotThrow(() => validate({ ...make('hexnut-M' + d), gap: 0 }))
  }
})
test('one right-handed start, 60° flanks and radial clearance', () => {
  for (const m of Object.values(metric)) {
    const P = m.pitch,
      gap = defaults(m)
    for (let i = 0; i < 48; i++) {
      const turn = i / 48,
        z = (2 + turn) * P
      near(threadRadius(m, z, turn), m.d / 2)
      near(threadRadius(m, z + P, turn), m.d / 2)
      near(threadRadius(m, z + P * 0.5, turn), m.d / 2 - (((17 / 24) * Math.sqrt(3)) / 2) * P)
      near(
        (threadRadius(m, z + 0.1 * P, turn) - threadRadius(m, z + 0.2 * P, turn)) / (0.1 * P),
        Math.sqrt(3),
      )
      for (let j = 0; j < 100; j++) {
        const u = z + (j * P) / 100
        assert.ok(threadRadius(m, u, turn, true, gap) - threadRadius(m, u, turn) >= gap - 1e-6)
      }
    }
  }
})
// Inspect the actual threaded mesh independently of the analytic profile.
test('exported M5, M6 and M8 crests advance by P/4 per quarter turn', () => {
  for (const p of [20, 30, 40]) {
    const [, , , bolt, nut] = frame(400, 300, p),
      a = plan(bolt),
      m = a.d.metric
    for (const s of [bolt, nut]) {
      const shape = plan(s),
        mesh = part(s, shape, 0)
      const [name, binary] = files(s, 'single', 0)
      assert.match(name, /\.stl$/)
      assert.equal(binary.length, 84 + mesh.faces.length * 50)
      for (let turn = 0; turn < 1; turn += 0.25) {
        const radius = m.d / 2 + (s === nut ? nut.gap : 0)
        for (const cycle of [1, 2, 3]) {
          const z = (shape.shape.headHeight || 0) + (cycle + turn) * m.pitch
          assert.ok(
            mesh.vertices.some(
              ([x, y, h]) =>
                Math.abs(h - z) < 1e-5 &&
                Math.hypot(
                  x - radius * Math.cos(turn * 2 * Math.PI),
                  y - radius * Math.sin(turn * 2 * Math.PI),
                ) < 1e-5,
            ),
          )
        }
      }
    }
  }
})
test('frame T-head fits cavity and plate with positive thread engagement, latch or interference', () => {
  for (const p of [20, 30, 40])
    for (const fit of ['threaded', 'snap', 'press']) {
      const items = frame(400, 300, p, undefined, fit)
      const [rail, , plate, male, female] = items
      const a = plan(male),
        b = plan(female),
        k = p / 20
      assert.equal(pairAt(items, 4).fit, fit)
      assert.equal(pairAt(items, 3).i, 3)
      assert.equal(fitSample(rail.slot, fit).length, 4)
      assert.ok(a.w > rail.slot && a.w < 12.1 * k - 2 * (a.shape.headHeight - k))
      const grip = 1.85 * k + plate.length
      const hole = rail.slot - 0.9 + 2 * plate.gap
      if (fit === 'threaded') {
        const m = a.d.metric
        assert.ok(m.d < hole && hole < m.af)
        assert.ok(a.shape.shaft - grip - b.length >= 1.5 * m.pitch)
        assert.equal(m, b.d.metric)
        assert.ok(bom(items).includes('M' + m.d + ',' + m.pitch))
      } else if (fit === 'snap') {
        assert.ok(a.shape.bead * 2 < hole)
        assert.ok(a.shape.bead > b.shape.throat && b.shape.throat > a.shape.neck)
        assert.ok(a.shape.land > grip + b.length)
      } else {
        near(2 * (a.shape.stem[0][0] - b.shape.holes[0][0][0]), 0.1)
        assert.ok(a.length > a.shape.headHeight + grip + b.length)
        female.gap = 0.2 // Legacy project with zero nominal clearance
      }
      assert.deepEqual(parseProject({ ...blank(), items }).items, items)
    }
})
