import test from 'node:test'
import assert from 'node:assert/strict'
import { v } from '../src/core.js'
import { patrol } from '../src/guardians.js'
import {
  roofHeight,
  roofPoint,
  roofs,
  roofCeiling,
  roofSupport,
  roofCamera,
  sweepRoofs,
} from '../src/roofs.js'
const hall = { x: 4, z: 9, y: 5, s: 1, entry: true, top: true }
roofs.push(hall)
test('Tile contact follows the mesh on each roof slope including its turned corners', () => {
  for (const top of [false, true])
    for (const u of [-1, -0.6, 0, 0.4, 1])
      for (const t of [0, 0.25, 0.75, 1]) {
        const [x, y, z] = roofPoint(u, t, top)
        for (const [a, b] of [
          [x, z],
          [z, -x],
          [-x, -z],
          [-z, x],
        ]) {
          const h = roofHeight({ ...hall, top }, 4 + a, 9 + b, 0.00001)
          assert.ok(Math.abs(h - 5 - y) < 0.00001)
        }
      }
})
test('A falling player lands above tiles, a jumping player stays below beams', () => {
  const tile = roofHeight(hall, 4, 13)
  assert.ok(roofSupport(4, 13, 20) > tile)
  assert.equal(roofSupport(4, 13, 5), -Infinity)
  assert.ok(roofCeiling(4, 13, 5, 1.96) + 1.96 < tile)
  assert.equal(roofCeiling(4, 13, 20, 1.96), Infinity)
  assert.ok(roofCamera(v(4, 5, 13), 6.5, 0, 1, 0, 6) < 1.4)
})
test('A glide cannot cross the lip, walking under or up the roof is allowed', () => {
  const p = v(4, 7, 14.4)
  sweepRoofs(p, 4, 13, 1.96, false)
  assert.ok(p.z > 13.77)
  p.y = 5.4
  sweepRoofs(p, 4, 13, 1.96, true)
  assert.ok(Math.abs(p.z - 13) < 0.001)
  p.y = roofSupport(p.x, p.z, 30)
  sweepRoofs(p, 4, 11, 1.96, true)
  assert.ok(p.y > roofHeight(hall, p.x, p.z))
})
test('Both guardian routes stay clear of the tower and at separate altitudes', () => {
  for (let t = 0; t < 90; t += 0.5)
    for (let z = 0; z <= 36; z += 1.25) {
      const red = patrol(t, z, false),
        blue = patrol(t, z, true)
      for (const p of [red, blue]) assert.ok(Math.hypot(p.x + 39, p.z + 100) > 20)
      assert.ok(blue.y > red.y)
    }
})
