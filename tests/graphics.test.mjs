import test from 'node:test'
import assert from 'node:assert/strict'
import { adaptiveScale, initialPreset, renderScale } from '../src/graphics.js'
import { T, Batch, grid, gridBuilder } from '../src/core.js'
import { vase, cushion, tea } from '../src/furnishings.js'
import { coffer } from '../src/coffers.js'

test('Ultra is the fallback without storage and preserves Retina and phone pixels', () => {
  assert.equal(initialPreset(), 1)
  assert.equal(renderScale(1, 1470, 780, 2, false), 2)
  assert.equal(renderScale(1, 844, 390, 3, true), 3)
  assert.equal(renderScale(1, 3840, 2160, 1, false), 1)
  assert.ok(renderScale(1, 1920, 1080, 1, false) > 1)
  assert.ok(renderScale(2, 1920, 1080, 1, false) < 1)
})
test('Adaptive ignores pauses, scales down under load and recovers at steady frame rates', () => {
  const budget = adaptiveScale()
  budget.observe(10)
  assert.equal(budget.value, 1)
  for (let i = 0; i < 200; i++) budget.observe(1 / 24)
  assert.ok(budget.value < 1)
  assert.ok(renderScale(0, 1920, 1080, 1, false, budget.value) >= 1)
  for (let i = 0; i < 1300; i++) budget.observe(1 / 60)
  assert.equal(budget.value, 1)
})
test('Floral arrangements share geometry and reduce detail at distance', () => {
  const room = new T.Group()
  for (let i = 0; i < 5; i++) vase(room, i, 0, 0, 1, i)
  const copy = room.clone()
  for (const [i, arrangement] of room.children.entries()) {
    const [near, far] = arrangement.levels
    assert.equal(copy.children[i].levels[0].object.geometry, near.object.geometry)
    assert.ok(far.object.geometry.index.count < near.object.geometry.index.count / 4)
  }
})
test('Decorations and animated chest parts have finite geometry', () => {
  const room = new T.Group(),
    batch = new Batch()
  cushion(batch, 0, 0)
  batch.finish(room)
  tea(room, 0, 0, 0)
  for (let k = 0; k < 3; k++) {
    const { lid, contents } = coffer(room, k)
    assert.ok(lid.position.z < 0 && contents.children.length > 0)
  }
  room.traverse((m) => {
    if (!m.geometry) return
    for (const a of Object.values(m.geometry.attributes)) assert.ok(a.array.every(Number.isFinite))
  })
})

test('Terrain batches keep shared edges, normals and colors across startup frames', () => {
  const sample = (u, v) => [u, u * v, v, 0xffaa33]
  const terrain = gridBuilder(3, 2, sample)
  for (let row = 0; row <= 2; row++) {
    terrain.row(row)
    grid(1, 1, sample)
  }
  const mesh = terrain.finish()
  assert.equal(mesh.index.count, 36)
  assert.deepEqual([...mesh.index.array.slice(18, 24)], [4, 8, 5, 8, 9, 5])
  for (const key of ['position', 'uv', 'color', 'normal']) {
    assert.equal(mesh.attributes[key].count, 12)
    assert.ok(mesh.attributes[key].array.every(Number.isFinite))
  }
  assert.equal(mesh.attributes.position.getY(11), 1)
})
