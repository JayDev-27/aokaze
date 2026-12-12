import test from 'node:test'
import assert from 'node:assert/strict'
import { level, stairHeight, stairPath, storey, rise, flightSteps } from '../src/stairs.js'
import { gestureRig, emotes } from '../src/emotes.js'
import { T } from '../src/core.js'
import { plots } from '../src/land.js'

test('Every tier can be reached and descended one tread at a time', () => {
  for (const [x, z, scale, n] of [...plots, [-39, -100, 1.79, 5], [-15, -76, 1, 2]]) {
    if (n < 2) continue
    const h = { x, z, s: Math.max(scale, 1), n, y: 13 }
    const p = { x, z: z + 2 * h.s, y: storey(h, 0) }
    for (const up of [true, false]) {
      assert.deepEqual(stairPath(h, p, !up), [])
      for (let j = 1; j < n; j++) {
        const path = stairPath(h, p, up)
        for (const [X, Z] of path) {
          const dx = X - p.x,
            dz = Z - p.z,
            steps = Math.ceil(Math.hypot(dx, dz) / 0.04)
          for (let l = 0; l < steps; l++) {
            p.x += dx / steps
            p.z += dz / steps
            const previous = p.y
            p.y = stairHeight(h, p.x, p.z, p.y)
            assert.ok(Math.abs(previous - p.y) <= 0.19)
            assert.ok((up ? 1 : -1) * (p.y - previous) >= -1e-8)
          }
        }
        assert.equal(level(h, p.y), up ? j : n - j - 1)
        assert.ok(Math.abs(p.y - storey(h, up ? j : n - 1 - j)) < 1e-6)
      }
    }
  }
})
test('Flight separation and rails prevent crossing storeys from the wrong side', () => {
  const h = { x: 0, z: 0, s: 1.79, y: 26, n: 5 }
  for (let k = 0; k < 4; k++) {
    const landing = storey(h, k + 0.5)
    for (const x of [0.81, 1.42, 1.98])
      assert.equal(stairHeight(h, x * h.s, -1.9 * h.s, landing), landing)
    assert.equal(stairHeight(h, -1, 0, storey(h, k)), storey(h, k))
    assert.ok((rise * h.s) / 2 / flightSteps(h.s) <= 0.19)
  }
})
test('Emotes articulate wrists and fingers and yield to movement', () => {
  const bone = () => new T.Group()
  const arms = [1, -1].map((i) => [bone(), bone(), i, bone(), [bone(), bone(), bone(), bone()]])
  const rig = gestureRig(bone(), bone(), bone(), arms)
  for (let i = 0; i < emotes.length; i++) {
    rig.play(i)
    rig.step(0.71, false)
    assert.ok(Number.isFinite(arms[0][3].rotation.x))
    if (i === 0) {
      assert.notEqual(arms[0][3].rotation.x, 0)
      assert.notEqual(arms[0][4][0].rotation.x, arms[0][4][3].rotation.x)
    }
    rig.step(0.02, true)
    assert.equal(arms[0][1].rotation.z, 0)
  }
})
