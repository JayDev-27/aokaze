import { test } from 'node:test'
import assert from 'node:assert/strict'
import { T } from '../src/core.js'
import { hairMotion } from '../src/hair.js'

test('Ponytails stay anchored and bend with speed, turns and recovery at different frame rates', () => {
  for (const male of [true, false]) {
    for (const rate of [17, 30, 60, 120]) {
      const { pins, length, step } = hairMotion(male)
      const tip = pins.at(-1)
      let t = 0
      function simulate(speed, glide, turn) {
        for (let n = 0; n < rate; n++) {
          t += 1 / rate
          step(t, 1 / rate, speed, glide, turn, 0, 0, 0)
          assert.equal(pins[0].length(), 0)
          for (let j = 1; j < pins.length; j++)
            assert.ok(Math.abs(pins[j].distanceTo(pins[j - 1]) - length) < 1e-6)
        }
      }
      simulate(0, 0, 0)
      const idle = tip.z
      t += 1 / rate
      step(t, 1 / rate, 9, 0, 0, 0, 0, 0)
      assert.ok(Math.abs(tip.z - idle) < 0.06, 'the end of the ponytail should lag behind')
      simulate(9, 0, 0)
      assert.ok(tip.z > idle + 0.32)
      simulate(10, 1, 1)
      assert.ok(tip.x < -0.1)
      simulate(10, 1, -1)
      assert.ok(tip.x > 0.1)
      simulate(0, 0, 0)
      assert.ok(tip.z < idle + 0.1)
      const held = tip.clone()
      step(t, 0, 10, 1, 1, 0, 0, 0)
      assert.deepEqual(held, tip)
    }
  }
})

function uniforms(material) {
  const shader = {
    uniforms: {},
    vertexShader: T.ShaderLib.lambert.vertexShader,
    fragmentShader: T.ShaderLib.lambert.fragmentShader,
  }
  material.onBeforeCompile(shader)
  return shader.uniforms
}

test('Hair, locomotion and expressions respond independently on both playable rigs', async (t) => {
  t.mock.method(T.TextureLoader.prototype, 'load', () => new T.Texture())
  const { makeYuna } = await import('../src/yuna.js')
  const guide = makeYuna(1)
  const guideFace = uniforms(guide.root.getObjectByName('Face').material)
  for (const style of [0, 3]) {
    const { root, update, emote } = makeYuna(style)
    const hair = root.getObjectByName('Hair')
    assert.ok(hair.userData.filaments > 400)
    assert.equal(root.getObjectsByProperty('name', 'Hair').length, 1)
    const { mood, gaze } = uniforms(root.getObjectByName('Face').material)
    const { chain } = uniforms(hair.material)
    const hand = root.getObjectByName('Right hand')
    const foot = root.getObjectByName('Right foot')
    let time = 0
    function pose(frames, speed, jump = false, glide = false, turn = 0, vertical = 0) {
      for (let k = 0; k < frames; k++)
        update((time += 1 / 60), 1 / 60, speed, jump, glide, false, 0, false, turn, vertical)
      root.updateMatrixWorld(true)
      root.traverse((o) => assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
    }
    pose(60, 0)
    const idle = chain.value.at(-1).z
    pose(75, 9)
    assert.ok(chain.value.at(-1).z > idle + 0.32)
    assert.ok(mood.value.y > 0.65)
    let cross = 0
    for (let k = 0; k < 60; k++) {
      pose(1, 9)
      cross += foot.matrixWorld.elements[14] * hand.matrixWorld.elements[14]
    }
    assert.ok(cross < 0, 'the arm swings forward as the same-side foot travels back')
    pose(18, 9, true, false, 0, 7)
    pose(60, 10, true, true, 0.9, -1)
    assert.ok(gaze.value.x < -3)
    assert.ok(root.children[0].rotation.z > 0.15)
    pose(24, 0, true, false, 0, -9)
    pose(4, 0)
    const landing = root.children[0].position.y
    pose(55, 0)
    assert.ok(root.children[0].position.y > landing + 0.05)
    emote(2)
    pose(65, 0)
    assert.ok(mood.value.x > 0.9 && mood.value.z > 0.85 && mood.value.w > 0.9)
    assert.equal(guideFace.mood.value.x, 0)
    pose(65, 5)
    assert.ok(mood.value.x < 0.01)
    pose(60, 0)
    emote(6, 1)
    pose(62, 0)
    assert.ok(mood.value.x > 0.85)
  }
})
