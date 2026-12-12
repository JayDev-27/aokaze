import test from 'node:test'
import assert from 'node:assert/strict'
import {
  bridgeMove,
  underpass,
  diveLimits,
  bridgeCamera,
  bridgeClearance,
  waterFloor,
  waterline,
  frozen,
  onDeck,
} from '../src/water.js'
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
test('The hull blocks descent, and the arch has a swim-through opening', () => {
  assert.ok(diveLimits(-20.4, 17.4, -7)[0] > height(-20.4, 17.4))
  const [bottom, top] = diveLimits(-22, 7, -10)
  assert.ok(bottom < -10 && top > -10 && top < -8)
  assert.ok(diveLimits(-22, 7, -3)[0] > -7)
})

function step(p, dx, dz, stature, snow = 0) {
  ;[p.x, p.z] = bridgeMove(p, p.x + dx, p.z + dz, stature, snow)
  p.y = Math.max(waterline, waterFloor(p.x, p.z, p.y, snow))
}

test('Both travellers can reach either bank from below and leave on either side', () => {
  for (const stature of [1.8, 1.96])
    for (const bank of [-1, 1])
      for (const side of [-1, 1])
        for (const stride of [0.058, 0.21, 0.55]) {
          const p = { x: 0, z: 4.5, y: waterline }
          for (let j = 0; j < Math.ceil(12 / stride); j++) {
            step(p, 0, bank * stride, stature)
            assert.ok(underpass(p.x, p.z, p.y))
            assert.ok(p.y <= bridgeClearance(p.x, p.z, p.y, stature))
          }
          for (let j = 0; j < Math.ceil(6 / stride); j++) {
            step(p, side * stride, 0, stature)
            assert.ok(!onDeck(p.x, p.z, p.y))
          }
          assert.ok(side * p.x > 2.5, JSON.stringify(p))
        }
})
test('Both approaches guide an off-centre sprint down the deck, including along the rail', () => {
  for (const dir of [-1, 1])
    for (const side of [-1, 1]) {
      const p = { x: 2.06 * side, z: dir === 1 ? -7.2 : 16.2, y: 1.32 }
      for (let i = 0; i < 42; i++) {
        step(p, i ? side * 0.065 : 0, dir * 0.55, 1.96)
        assert.ok(onDeck(p.x, p.z, p.y))
        assert.ok(Math.abs(p.x) <= 1.93)
        assert.equal(p.y, deck(p.z))
      }
      step(p, 0, 0.55 * dir, 1.96)
      assert.ok(dir === 1 ? p.z > 16 : p.z < -7)
    }
})
test('A jump into the side cannot step up through the rail or block motion along it', () => {
  const p = { x: -2.6, z: 4.5, y: deck(4.5) - 0.22 }
  const [x, z] = bridgeMove(p, -2.13, 4.7, 1.8, 0)
  assert.ok(x <= -2.35 && z > 4.69)
  assert.ok(!onDeck(x, z, p.y))
})
test('Freezing under the ends still allows an escape into the open channel', () => {
  for (const z of [-3, 13]) {
    const p = { x: 0, y: 0, z }
    for (let i = 0; i < 50; i++) step(p, 0, Math.sign(4.5 - z) * 0.15, 1.96, 1)
    assert.ok(Math.abs(p.z - 4.5) < 1.1)
    assert.equal(p.y, 0)
    for (let i = 0; i < 30; i++) step(p, 0.15, 0, 1.96, 1)
    assert.ok(p.x > 3)
  }
})
