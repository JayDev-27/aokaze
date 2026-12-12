import test from 'node:test'
import assert from 'node:assert/strict'
import { advance, avoidAnimals, homes, resident, accompany, release } from '../src/habitat.js'
import { bridge, lotAt, soil } from '../src/land.js'
import { solids } from '../src/core.js'

test('All 45 residents move independently, forage and stay on dry terrain with a visitor nearby', () => {
  const herd = homes().map((site, i) => resident(...site, i))
  assert.equal(herd.length, 45)
  assert.ok(herd.every(Boolean))
  for (const a of herd) {
    let length = 0
    const activities = new Set()
    const p = { x: a.homeX + 1.8, z: a.homeZ + 1.1, y: a.y }
    for (let frame = 0; frame < 1600; frame++) {
      const { x, y, z } = a
      p.y = y
      advance(a, p, 0.05, herd)
      const d = Math.hypot(x - a.x, z - a.z)
      assert.ok(d <= a.escape * 0.05 + 0.0001)
      assert.ok(Math.abs(y - a.y) <= d * 0.95 + 0.009)
      assert.ok(a.y >= 0.26 && !bridge(a.x, a.z) && !lotAt(a.x, a.z))
      assert.equal(a.y, soil(a.x, a.z))
      activities.add(a.mode)
      length += d
    }
    assert.ok(length > 6, 'Travel distance for species ' + a.species + ' was ' + length)
    assert.ok(activities.has(a.activity))
  }
})

test('A visitor can greet a resident, which then steps away and resumes its route', () => {
  for (let i = 0; i < 8; i++) {
    const a = resident(...homes()[i * 5], i)
    const p = { x: a.x + 2.1, z: a.z, y: a.y }
    advance(a, p, 1 / 60, [a], true)
    assert.equal(a.mode, 'greet')
    p.x = a.x + 0.45
    for (let j = 0; j < 100; j++) advance(a, p, 0.04, [a])
    assert.ok(Math.hypot(p.x - a.x, p.z - a.z) > a.radius + 0.32)
    assert.notEqual(a.mode, 'greet')
  }
})

test('Sprinting straight at a resident slides past it without moving its feet', () => {
  for (const hz of [17, 30, 60, 120])
    for (const size of [0.21, 0.43, 0.61, 0.88]) {
      const q = { x: 0, y: 2, z: 0 }
      const contacts = [{ position: q, userData: { radius: size, clearance: 1.5 } }]
      const p = { x: 0, z: 4, y: 2 }
      for (let j = 0; j < hz * 2; j++) {
        ;[p.x, p.z] = avoidAnimals(p, p.x, p.z - 9.2 / hz, contacts)
        assert.ok(Math.hypot(p.x, p.z) >= size + 0.32 - 1e-6)
      }
      assert.ok(p.z < -3)
      assert.deepEqual(q, { x: 0, z: 0, y: 2 })
      assert.deepEqual(avoidAnimals({ x: 0, z: 0.9, y: 5 }, 0, 0.5, contacts), [0, 0.5])
    }
})
test('Spawning on a rock chooses a nearby patch, and the animal avoids the obstacle', () => {
  const site = homes()[5]
  const [, x, z] = site
  solids.push([x, z, 1.25, 100])
  try {
    const a = resident(...site, 17)
    for (let frame = 0; frame < 800; frame++) {
      advance(a, { x: 0, y: 0, z: 0 }, 0.05, [a])
      assert.ok(Math.hypot(a.x - x, a.z - z) >= 1.25 + a.radius)
    }
  } finally {
    solids.pop()
  }
})

test('Each land species can approach for a pet, follow, wait across water and regroup on dry terrain', () => {
  for (let i = 0; i < 8; i++) {
    const a = resident(...homes()[5 * i], i)
    let p = { x: a.x - 2.3, z: a.z, y: a.y }
    const step = (pet = false) => accompany(a, p, 1 / 60, [a], pet)
    for (let k = 0; k < 160; k++) step(true)
    assert.equal(a.mode, 'pet')
    assert.ok(Math.hypot(a.x - p.x, a.z - p.z) < a.radius + 0.6)
    for (let k = 0; k < 140; k++) {
      p.x -= 0.036
      p.y = soil(p.x, p.z)
      step()
      assert.equal(a.y, soil(a.x, a.z))
    }
    assert.ok(Math.hypot(a.x - p.x, a.z - p.z) < 3.5)
    p = { x: -21, z: 13, y: -1 }
    for (let k = 0; k < 200; k++) step()
    assert.ok(a.y > 0.2 && Math.hypot(a.x - p.x, a.z - p.z) > 100)
    p = { x: 0, z: 42, y: soil(0, 42) }
    step()
    assert.ok(Math.hypot(a.x - p.x, a.z - p.z) < 5)
    assert.equal(a.y, soil(a.x, a.z))
    release(a)
    assert.equal(a.homeX, a.x)
    assert.equal(a.homeZ, a.z)
    assert.equal(a.mode, 'roam')
  }
})
