import test from 'node:test'
import assert from 'node:assert/strict'
import { journal, trials } from '../src/trials.js'
import { sites, lodgeMove, lodgeFloor, lodgeCeiling, lodgeCamera } from '../src/lodges.js'
import { locate, rangeHeight } from '../src/range.js'
import { plots, height } from '../src/land.js'

test('Every terrain plot supports the full slab and all three stair treads', () => {
  for (const [x, z, size, n] of plots) {
    const s = Math.max(size, n > 1 ? 1 : 0.73)
    for (const side of [-1, 1]) {
      for (const end of [-1, 1])
        assert.equal(height(x + side * s * 3.42, z + end * s * 3.42), height(x, z))
      for (let j = 0; j < 3; j++)
        assert.equal(height(x + 1.3 * s * side, z + (3.76 + 0.32 * j) * s), height(x, z))
    }
  }
})

test('Each lodge has a grounded porch, walkable door, solid table and walls and indoor camera clearance', () => {
  for (const site of sites) {
    const { i, x, y, z, c, s } = site
    for (let u of [-3.62, 3.62])
      for (let w of [-3.15, 3.15]) assert.equal(rangeHeight(...locate(i, 211 - w, u)), y)
    const player = { x, y: y + 0.19, z }
    assert.equal(lodgeFloor(x, z, y, y), player.y)
    assert.ok(lodgeCeiling(player, 1.96) > player.y + 0.5)
    assert.ok(lodgeFloor(x, z, y + 12, y) > y + 3.3)
    assert.ok(lodgeCamera(player, player.y + 1.25, c, 0, s, 5) < 3.1)
    const move = (from, to, side) => {
      const [a, b] = locate(i, 211 - from, side)
      const [u, w] = lodgeMove({ x: a, z: b, y: y + 0.19 }, ...locate(i, 211 - to, side))
      return Math.hypot(u - a, w - b)
    }
    assert.ok(move(3.32, 3.11, 0) > 0.2)
    assert.ok(move(3.32, 3.11, 1.9) < 0.001)
    assert.ok(move(-1.17, -1.3, 0) < 0.001)
  }
})
test('All eight adventures save separately, finish once and reset together', () => {
  const storage = {
    getItem() {
      return this.value
    },
    setItem(_, v) {
      this.value = v
    },
  }
  const book = journal(storage)
  assert.equal(new Set(trials.map((t) => t.house)).size, 8)
  for (const [i, t] of trials.entries()) {
    for (let k = 0; k < t.route.length + 2; k++) {
      assert.equal(book.done(i), false)
      book.advance(i, k)
    }
    book.advance(i, 7)
    assert.equal(book.done(i), true)
    assert.equal(journal(storage).count, i + 1)
  }
  book.reset()
  assert.equal(journal(storage).count, 0)
  storage.value = '[67,-1,1.5,{}]'
  assert.ok(journal(storage).steps.every((k) => k === 0))
})
test('Timing out, travelling away or reloading restarts the gate run at the first ring', () => {
  const storage = {
    getItem() {
      return this.value
    },
    setItem(_, v) {
      this.value = v
    },
  }
  const book = journal(storage)
  book.advance(4, 1)
  book.advance(4, 12)
  assert.equal(book.expire(4, 25), false)
  assert.equal(journal(storage).steps[4], 1)
  assert.equal(book.expire(4, 26), true)
  book.advance(4, 27)
  assert.equal(book.expire(1, 28), true)
  assert.equal(book.steps[4], 1)
})
