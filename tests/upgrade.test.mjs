import test from 'node:test'
import assert from 'node:assert/strict'
import { grove, height, isles, plots } from '../src/land.js'
import { cascades, nearFall, ascendFall, streamRadius } from '../src/currents.js'
import { houseStyle } from '../src/housecraft.js'
import { roofPoint, roofHeight } from '../src/roofs.js'
import { waterline } from '../src/water.js'
test('All nine waterfall ribbons meet a pool and admit a two-way approach', () => {
  assert.equal(cascades.length, 9)
  for (const f of cascades) {
    assert.ok(streamRadius(f.r, 0) < f.r)
    assert.ok(Math.abs(streamRadius(f.r, 1) - f.r - 4) < 0.05)
    const p = { x: f.x + f.dx * (f.r + 4), z: f.z + f.dz * (f.r + 4), y: waterline }
    assert.equal(nearFall(p), f)
    assert.equal(nearFall({ ...p, y: waterline - 1 }), undefined)
    assert.equal(nearFall({ ...p, x: f.x, z: f.z }), undefined)
    for (const hz of [20, 60, 120]) {
      let q = { ...p }
      let done = false
      for (let i = 0; i < hz * 10 && !done; i++) {
        const previous = q.y
        done = ascendFall(f, q, 1 / hz)
        assert.ok(q.y > previous && q.y <= f.y)
        if (i === hz) assert.equal(nearFall(q), f)
      }
      assert.ok(done)
      assert.equal(nearFall(q), undefined)
      assert.ok(Math.hypot(q.x - f.x, q.z - f.z) < f.r - 0.5)
    }
  }
  assert.equal(new Set(cascades.map((f) => f.island)).size, isles.length)
})
test('Residential identity, eave shape and roof contacts stay in sync', () => {
  const styles = Array.from({ length: plots.length + isles.length + 2 }, (_, id) =>
    houseStyle(id, plots[id]?.[3] ?? 2),
  )
  assert.equal(new Set(styles.map((s) => s.name)).size, 44)
  assert.equal(new Set(styles.map((s) => [s.wood, s.flare, s.design].join())).size, 44)
  for (const { flare } of styles) {
    const [x, y, z] = roofPoint(0.94, 0.33, true, flare)
    assert.ok(Math.abs(roofHeight({ x: 0, y: 0, z: 0, top: true, s: 1, flare }, x, z) - y) < 1e-6)
  }
})
test('Cherry Grove paths and treasure sites have dry, level support', () => {
  for (const [x, z] of [
    [0, 0],
    [-1.9, 14.4],
    [-5.72, 9.3],
    [6.46, 3.83],
    [-2.42, -6.32],
    [0, 7.2],
  ])
    assert.equal(height(grove[0] + x, grove[1] + z), 2.75)
  assert.ok(height(grove[0] + 27, grove[1]) < waterline)
})

import { advanceTime, skySequence } from '../src/climate.js'
import { stairHeight, storey, run, rise } from '../src/stairs.js'

test('Daylight is extended while night speed and the midnight rollover stay unchanged', () => {
  assert.equal(advanceTime(7, 45), 8)
  assert.equal(advanceTime(16, 45), 17)
  assert.equal(advanceTime(17, 15), 18)
  assert.equal(advanceTime(23, 15), 0)
  assert.equal(skySequence.filter((c) => c === 'rain').length, 1)
  assert.equal(skySequence.length, 12)
})

test('A slow approach to either stair flight has no bounce or sudden step at the sill', () => {
  for (const s of [1, 1.79]) {
    const h = { s, x: 18, z: 15, y: 7, n: 5 }
    for (let k = 0; k < 4; k++)
      for (const up of [true, false]) {
        const x = h.x + (up ? 0.81 : 1.98) * s
        let y = storey(h, k + Number(!up))
        for (let i = -10; i <= 200; i++) {
          const z = h.z + (run - (i * run) / 100) * s
          const next = stairHeight(h, x, z, y)
          assert.ok(Math.abs(next - y) <= (rise * s) / 400 + 1e-8)
          assert.ok(Math.abs(next - stairHeight(h, x, z, next)) < 1e-8)
          y = next
        }
        assert.ok(Math.abs(y - storey(h, k + 0.5)) < 1e-8)
      }
  }
})
