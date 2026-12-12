import test from 'node:test'
import assert from 'node:assert/strict'
import { T, v } from '../src/core.js'
import { emotes } from '../src/emotes.js'

const point = v()
function sole(foot) {
  const height = (y, z) => point.set(0, y, z).applyMatrix4(foot.matrixWorld).y
  return Math.min(height(-0.073, 0.037), height(-0.056, -0.181), height(-0.052, -0.188))
}

test('Both travellers plant the sole, roll off the toe and increase lift as they accelerate', async (t) => {
  t.mock.method(T.TextureLoader.prototype, 'load', () => new T.Texture())
  const { makeYuna } = await import('../src/yuna.js')
  for (const style of [0, 3]) {
    const { root, update } = makeYuna(style)
    const foot = root.getObjectByName('Right foot')
    let time = 0,
      lastLift = 0
    for (const speed of [1.72, 5.15, 9.2]) {
      let contacts = 0,
        held = 0,
        peak = 0,
        prev = 0
      for (let frame = 0; frame < 118; frame++) {
        update((time += 1 / 60), 1 / 60, speed, false, false)
        root.updateMatrixWorld(true)
        const z = foot.matrixWorld.elements[14]
        if (frame > 34) {
          const y = sole(foot)
          assert.ok(y > -0.002, 'sole above ground')
          peak = Math.max(y, peak)
          if (y < 0.004) {
            contacts++
            if (Math.abs((z - prev) * 60 - speed) < 0.08) held++
          }
        }
        prev = z
      }
      assert.ok(held > 5 && held > contacts * 0.52, 'foot matches ground speed through stance')
      assert.ok(peak > lastLift + 0.036, 'progressive lift')
      lastLift = peak
    }
  }
})

test('Takeoff, descent, gliding and banking use different poses on both rigs', async (t) => {
  t.mock.method(T.TextureLoader.prototype, 'load', () => new T.Texture())
  const { makeYuna } = await import('../src/yuna.js')
  for (const style of [0, 3]) {
    const { root, update } = makeYuna(style)
    const body = root.children[0],
      arm = root.getObjectByName('Right arm')
    const foot = root.getObjectByName('Right foot')
    let time = 0
    function sample(glide, turn, vertical) {
      for (let i = 0; i < 21; i++)
        update((time += 1 / 60), 1 / 60, 5, true, glide, false, 0, false, turn, vertical)
      root.updateMatrixWorld(true)
      return {
        foot: foot.matrixWorld.elements[13],
        arm: arm.rotation.z,
        lean: body.rotation.x,
        bank: body.rotation.z,
      }
    }
    const takeoff = sample(false, 0, 7)
    const fall = sample(false, 0, -8)
    const rise = sample(true, 1, 7)
    const dive = sample(true, -1, -7)
    assert.ok(takeoff.foot > fall.foot + 0.1)
    assert.ok(rise.arm > takeoff.arm + 0.25)
    assert.ok(rise.lean > dive.lean + 0.23)
    assert.ok(rise.bank > 0.2 && dive.bank < -0.2)
  }
})

test('Every emote, including low and high petting, keeps fabric above the floor and boots planted', async (t) => {
  t.mock.method(T.TextureLoader.prototype, 'load', () => new T.Texture())
  const { makeYuna } = await import('../src/yuna.js')
  for (const style of [0, 3]) {
    const { root, update, emote } = makeYuna(style)
    const panels = []
    root.traverse((m) => {
      if (m.userData.flexible) panels.push(m)
    })
    const feet = ['Right', 'Left'].map((side) => root.getObjectByName(side + ' foot'))
    let time = 0
    for (const [id, name] of [...emotes, 'Pet rabbit', 'Pet deer'].entries()) {
      emote(Math.min(id, 6), id === 6 ? 0.35 : 2)
      for (let k = 0; k < (id === 4 || id === 5 ? 100 : 58); k++) {
        update((time += 1 / 18), 1 / 18, 0, false, false)
        if (k % 3) continue
        root.updateMatrixWorld(true)
        const low = Math.min(...feet.map(sole))
        assert.ok(low > -0.002 && low < 0.014, name + ' stance ' + low)
        for (const m of panels) {
          const pos = m.geometry.attributes.position
          for (let j = 0; j < pos.count; j++) {
            point.fromBufferAttribute(pos, j).applyMatrix4(m.matrixWorld)
            assert.ok(point.y >= 0.003, name + ' hem')
          }
        }
      }
    }
  }
})
