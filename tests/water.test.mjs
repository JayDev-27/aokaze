import test from 'node:test'
import assert from 'node:assert/strict'
import { bridgeCamera, bridgeClearance, waterFloor, waterline, frozen, onDeck } from '../src/water.js'
import { deck, height } from '../src/land.js'
test('Crossing the channel from either side stays below the bridge, even mid-dive', () => {
  for (const dir of [-1, 1])
    for (let x = -5; x < 5; x += 0.13)
      for (const y of [waterline, -3, -5]) {
        assert.equal(waterFloor(dir * x, 4.5, y, 0), height(dir * x, 4.5))
        assert.ok(bridgeClearance(dir * x, 4.5, y, 1.96) > waterline)
        assert.equal(onDeck(dir * x, 4.5, y), false)
      }
})
test('Walking and landing from above still use the arched deck', () => {
  for (const sign of [-1, 1])
    for (let z = -6.98; z < 15.95; z += 0.15) {
      assert.equal(waterFloor(0, z, deck(z + sign * 0.15), 0), deck(z))
      assert.equal(waterFloor(0, z, 17, 1), deck(z))
    }
})
test('The bridge blocks upward jumps and the camera from below', () => {
  assert.ok(bridgeClearance(0, 4.5, waterline, 1.96) + 1.96 < deck(4.5))
  assert.ok(bridgeCamera({ x: 0, z: 4.5 }, 0.81, 0, 1, 0, 5) < 1.85)
  assert.equal(bridgeCamera({ x: 0, z: 4.5 }, 0.81, 1, 0, 0, 5), 5)
})
test('Snow freezes the lake, channel and pond and leaves the outer sea open', () => {
  for (const [x, z] of [
    [-19, 24],
    [0, 4.5],
    [-8.6, 75.5],
  ]) {
    assert.equal(waterFloor(x, z, waterline, 1), 0)
    assert.equal(waterFloor(x, z, 0, 0), height(x, z))
    assert.ok(height(x, z) < -1.25)
  }
  assert.equal(frozen(-71, 0, 1), false)
  assert.ok(height(-19, 24) < -10)
  assert.ok(waterFloor(-19, 24, -6, 1) < -10)
})
import { diveLimits } from '../src/water.js'
test('The hull blocks descent, and the arch has a swim-through opening', () => {
  assert.ok(diveLimits(-20.4, 17.4, -7)[0] > height(-20.4, 17.4))
  const [bottom, top] = diveLimits(-22, 7, -10)
  assert.ok(bottom < -10 && top > -10 && top < -8)
  assert.ok(diveLimits(-22, 7, -3)[0] > -7)
})
