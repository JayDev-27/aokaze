import test from 'node:test'
import assert from 'node:assert/strict'
import { isles, ground, height, deck, road } from '../src/land.js'
test('The bridge meets the trail at both ends', () => {
  for (let z of [-7, 16]) {
    assert.ok(Math.abs(deck(z) - height(0, z)) < 0.001)
    assert.equal(road(z), 0)
  }
  for (let z = -7; z <= 16; z += 0.1) assert.ok(ground(0, z) > 1.3)
})
test('All seven aerial destinations fit inside the flight area', () => {
  assert.equal(isles.length, 7)
  for (const [x, y, z, r] of isles) {
    assert.ok(Math.hypot(x, z) + r < 126)
    assert.ok(y < 58)
    assert.ok(y - height(x, z) > r)
  }
})
test('Initial trail and ground objectives stay above the lake', () => {
  for (let [x, z] of [
    [0, 42],
    [3.5, 29.5],
    [0, 1],
    [21, -20],
    [-27, -22],
    [31, 37],
    [0, -37],
  ])
    assert.ok(ground(x, z) > 0.5)
})
import { plots } from '../src/land.js'
import { hours } from '../src/climate.js'
test('The two extensions connect to the original trails without a swimming gap', () => {
  for (let z = 44; z <= 124; z += 0.5) assert.ok(ground(road(z), z) > 0.2)
  for (let x = 43; x <= 118; x += 0.5) assert.ok(ground(x, -21 - 2 * Math.sin(x * 0.18)) > 0.2)
})
test('Every ground floor has a level foundation', () => {
  assert.equal(plots.length, 35)
  for (const [x, z, s] of plots) {
    for (let i of [-1, 1])
      for (let j of [-1, 1])
        assert.ok(Math.abs(height(x + i * s * 2.6, z + j * s * 2.6) - height(x, z)) < 0.03)
  }
})
test('Automatic lighting wraps through midnight with warm dawn and dusk', () => {
  assert.deepEqual(hours(0), hours(24))
  assert.deepEqual(hours(12), { dark: 0, gold: 0 })
  assert.equal(hours(23).dark, 1)
  assert.equal(hours(6).gold, 1)
  assert.equal(hours(18).gold, 1)
})
