import test from 'node:test'
import assert from 'node:assert/strict'
import { T, v } from '../src/core.js'
import { wet, snowfall, snow, night, cloud } from '../src/climate.js'
import { moisture } from '../src/moisture.js'
import { collectRain, pools, puddleAt } from '../src/puddles.js'
import { surfaceAt } from '../src/footsteps.js'
import { gait } from '../src/locomotion.js'

test.afterEach(() => {
  for (const uniform of [wet, snowfall, snow, night, cloud, pools]) uniform.value = 0
})

test('Both travellers take on rain and snow independently and dry in shelter', async (t) => {
  t.mock.method(T.TextureLoader.prototype, 'load', () => new T.Texture())
  const { makeYuna } = await import('../src/yuna.js')
  const party = [makeYuna(), makeYuna(3)]
  for (const hero of party) {
    const { root, damp, update } = hero
    assert.equal(damp.state.length(), 0)
    wet.value = 1
    snowfall.value = 0
    const frame = (dt, exposed) =>
      update(0, dt, 0, false, false, false, 0, false, 0, 0, 0, Infinity, 1, exposed)
    frame(0.05, false)
    assert.equal(damp.state.length(), 0)
    for (let k = 0; k < 90; k++) frame(0.05, true)
    assert.ok(damp.state.x > 0.8 && damp.state.y > 0.72)
    const before = damp.state.clone()
    frame(0, true)
    assert.deepEqual(damp.state, before)
    wet.value = 0
    snowfall.value = 1
    for (let k = 0; k < 110; k++) frame(0.05, true)
    assert.ok(damp.frost.value > 0.7)
    for (const name of ['train', 'Hair', 'sleeve']) {
      const shader = {
        uniforms: {},
        vertexShader: T.ShaderLib.lambert.vertexShader,
        fragmentShader: T.ShaderLib.lambert.fragmentShader,
      }
      root.getObjectByName(name).material.onBeforeCompile(shader)
      assert.equal(shader.uniforms.frost, damp.frost)
      assert.equal(shader.uniforms.moisture.value, damp.state)
    }
    const cold = damp.frost.value
    frame(0.05, false)
    assert.ok(damp.frost.value < cold && damp.frost.value > 0)
    damp.step(1, true, 1, false, 0)
    assert.ok(damp.frost.value < 0.001)
    assert.ok(damp.state.y > 0.99)
  }
})

test('Thaw adds moisture, then evaporation restores the dry material', () => {
  for (const hz of [20, 60, 120]) {
    const { state, frost, step } = moisture()
    snowfall.value = 1
    for (let k = 0; k < hz * 8; k++) step(1 / hz, false, 0, false, 0, true)
    assert.ok(frost.value > 0.84 && state.length() === 0)
    snowfall.value = 0
    for (let k = 0; k < hz * 5; k++) step(1 / hz, false, 0, false, 0, true)
    assert.ok(frost.value > 0.3 && frost.value < 0.49)
    assert.ok(state.x > 0.12 && state.y > 0.2)
    for (let k = 0; k < hz * 42; k++) step(1 / hz, false, 0, false, 0, true)
    assert.equal(frost.value, 0)
    assert.equal(state.length(), 0)
  }
})

test('Foot contacts alternate at walking and running speeds and stop in midair', () => {
  for (const male of [false, true])
    for (const hz of [20, 60, 120])
      for (const speed of [1.72, 5.15, 9.2]) {
        const steps = gait(male)
        const hits = []
        for (let k = 0; k < hz * 4; k++) {
          steps.advance(1 / hz, speed, false, 0, 0)
          if (steps.strike) hits.push(steps.strike)
        }
        assert.ok(hits.length > 7 && hits.length < 21)
        for (let k = 1; k < hits.length; k++) assert.equal(hits[k], -hits[k - 1])
        for (let k = 0; k < hz; k++) assert.equal(steps.advance(1 / hz, speed, true, 0, 1).strike, 0)
        assert.equal(steps.advance(1 / hz, speed, false, 0, 0).strike, 2)
        assert.equal(steps.advance(0, speed, false, 0, 0).strike, 0)
      }
})

test('Puddles fill and drain on gentle terrain and boots distinguish covered surfaces', () => {
  collectRain(1, 1, 0, 0)
  assert.ok(pools.value > 0 && pools.value < 0.5)
  collectRain(4, 1, 0, 0)
  assert.equal(pools.value, 1)
  const spot = v(0, 6, 42)
  assert.ok(puddleAt(0, 42, 1) > 0.38)
  assert.equal(surfaceAt(spot, 1, false), 'puddle')
  assert.equal(surfaceAt(spot, 1, true), 'wood')
  assert.equal(puddleAt(0, 42, 0.8), 0)
  assert.equal(puddleAt(-175, -175, 1), 0)
  snow.value = 1
  assert.equal(surfaceAt(spot, 1, false), 'snow')
  collectRain(5, 0, 1, 0)
  assert.equal(pools.value, 0)
  snow.value = 0
  assert.equal(surfaceAt(spot, 1, false), 'dirt')
  collectRain(5, 1, 0, 0)
  collectRain(25, 0, 0, 0)
  assert.equal(pools.value, 0)
})
