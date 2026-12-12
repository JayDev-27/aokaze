import { test } from 'node:test'
import assert from 'node:assert/strict'
import { height } from '../src/land.js'
import {
  locate,
  region,
  zones,
  edge,
  camp,
  caldera,
  rangeHeight,
  start,
  transition,
} from '../src/range.js'

test('All eight destinations land in their own biome with room to move', () => {
  assert.equal(zones.length, 8)
  assert.equal(new Set(zones.map((row) => row[3])).size, 8)
  for (let i = 0; i < zones.length; i++) {
    const [x, z] = locate(i)
    assert.equal(region(x, z), i)
    assert.ok(height(x, z) > 1)
    for (let a = 0; a < Math.PI * 2; a += 0.25) {
      assert.ok(Math.abs(height(x + 2 * Math.cos(a), z + 2 * Math.sin(a)) - height(x, z)) < 0.7)
    }
  }
})
test('The mountain trail forms a continuous dry loop including the northern seam', () => {
  let previous = height(...locate(0))
  for (let i = 1; i <= 4096; i++) {
    const pos = locate(i / 512)
    const h = height(...pos)
    assert.ok(h > 0 && Math.abs(h - previous) < 2)
    assert.equal(h, rangeHeight(...pos))
    previous = h
  }
})
test('Each pass has a submerged beach approach and terrain at the outer limit', () => {
  for (let i = 0; i < 8; i += 0.05) {
    assert.ok(height(...locate(i, start)) < 0)
    assert.ok(height(...locate(i, edge)) > 0)
    const [left, right, w] = transition(...locate(i, camp))
    assert.ok(zones[left] && zones[right] && w >= 0 && w <= 1)
  }
})
test('The volcanic rim rises above the basin and the travel point', () => {
  assert.ok(caldera(...locate(7)) > 40)
  assert.ok(height(-168, -168) > height(-175, -175))
  assert.ok(height(-168, -168) > height(...locate(7)) + 30)
})
