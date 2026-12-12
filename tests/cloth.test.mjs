import { test } from 'node:test'
import assert from 'node:assert/strict'
import { T, v } from '../src/core.js'

test('Both outfits keep their seams pinned and respond to gusts, sprinting and gliding', async (t) => {
  t.mock.method(T.TextureLoader.prototype, 'load', () => new T.Texture())
  const { makeYuna } = await import('../src/yuna.js')
  for (const style of [0, 3]) {
    const { root, update } = makeYuna(style)
    const panels = []
    root.traverse((m) => {
      if (m.userData.flexible) panels.push(m)
    })
    assert.equal(panels.length, style === 3 ? 8 : 9)
    const anchors = panels.map(({ geometry: g }) =>
      g.attributes.position.array.slice(0, 3 * g.index.array[1]),
    )
    const sash = root.getObjectByName('sash').geometry.attributes.position
    const tip = () => v().fromBufferAttribute(sash, sash.count - 1)
    let time = 0
    for (const hz of [20, 60]) {
      function pose(n, speed, air = false, glide = false, turn = 0, vy = 0) {
        for (let i = 0; i < n; i++) {
          time += 1 / hz
          update(time, 1 / hz, speed, air, glide, false, 0, false, turn, vy)
        }
      }
      pose(hz, 0)
      const rest = tip()
      pose(Math.ceil(hz / 2), 0)
      assert.ok(tip().distanceTo(rest) > 0.002)
      pose(hz, 9)
      assert.ok(tip().z > rest.z + 0.12)
      pose(hz / 4, 9, true, false, 0, 7)
      pose(hz, 10, true, true, 1, -1)
      const bank = tip()
      pose(hz, 10, true, true, -1, -1)
      assert.ok(tip().x > bank.x + 0.08)
      for (const [i, m] of panels.entries()) {
        const { position, normal } = m.geometry.attributes
        assert.deepEqual(position.array.slice(0, anchors[i].length), anchors[i])
        assert.ok(position.array.every(Number.isFinite) && normal.array.every(Number.isFinite))
      }
      const held = tip()
      update(time, 0, 0, false, false)
      assert.deepEqual(tip(), held)
    }
  }
})

test('Gloves, legs and folding wings stay clear of moving garment panels', async (t) => {
  t.mock.method(T.TextureLoader.prototype, 'load', () => new T.Texture())
  const { makeYuna } = await import('../src/yuna.js')
  for (const style of [0, 3]) {
    const { root, update } = makeYuna(style)
    const wings = root.getObjectsByProperty('name', 'Wing'),
      chest = wings[0].parent
    const thighs = ['Right thigh', 'Left thigh'].map((n) => root.getObjectByName(n))
    const panels = []
    root.traverse((m) => {
      if (m.userData.flexible) panels.push(m)
    })
    const p = v(),
      q = v(),
      matrix = new T.Matrix4()
    for (let k = 0; k < 112; k++) {
      const air = k >= 25 && k < 96,
        glide = k >= 33 && k < 86
      update(
        k / 30,
        1 / 30,
        k < 100 ? 9 : 0,
        air,
        glide,
        false,
        0,
        false,
        Math.sin(k * 0.19),
        k < 33 ? 7 : -4,
      )
      if (k % 4 && !((k >= 33 && k < 40) || (k >= 86 && k < 94))) continue
      root.updateMatrixWorld(true)
      const inv = chest.matrixWorld.clone().invert()
      const legs = thighs.map((thigh) => thigh.matrixWorld.clone().invert())
      if (wings[0].visible)
        for (const wing of wings) {
          const pos = wing.children[0].geometry.attributes.position
          for (let i = 0; i < pos.count; i++) {
            p.fromBufferAttribute(pos, i).applyMatrix4(wing.matrix)
            assert.ok(
              Math.abs(p.x) > 0.131 + 0.335 * Math.max(0, p.z - 0.14),
              'inner feather clearance',
            )
          }
        }
      for (const m of panels) {
        const g = m.geometry,
          pos = g.attributes.position
        matrix.multiplyMatrices(inv, m.matrixWorld)
        for (let i = g.index.array[1]; i < pos.count; i++) {
          p.fromBufferAttribute(pos, i)
          if (m.name === 'sleeve') {
            assert.ok(p.x * p.x + p.z * p.z > 0.041 ** 2, 'sleeve clears glove')
          } else if (m.name === 'train' || m.name === 'wrap') {
            p.applyMatrix4(m.matrixWorld)
            for (const leg of legs) {
              q.copy(p).applyMatrix4(leg)
              if (q.y < 0.05 && q.y > -0.44)
                assert.ok(
                  q.x * q.x + q.z * q.z > (0.11 - 0.054 * (q.y / 0.441) ** 2) ** 2,
                  'thigh clearance',
                )
            }
          } else if (m.name === 'cape' && wings[0].visible) {
            p.applyMatrix4(matrix)
            if (p.y > 0.235 && p.y < 0.39) assert.ok(p.z < 0.13, 'cape stays beneath the wing mount')
            if (wings[0].scale.z > 0.29)
              assert.ok(
                Math.abs(p.x) < 0.13 + 0.335 * Math.max(0, p.z - 0.14),
                'cape clears inner feathers',
              )
          }
        }
      }
    }
  }
})
