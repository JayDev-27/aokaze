import test from 'node:test'
import assert from 'node:assert/strict'
import { T } from '../src/core.js'
import { splashes, streamFlow, streamContacts } from '../src/splashes.js'
import { moisture } from '../src/moisture.js'
import { waterline } from '../src/water.js'
import { cascades } from '../src/currents.js'

test('Drying respects the simulation clock, exposure and air speed', () => {
  for (const hz of [20, 60, 120]) {
    const coat = moisture()
    const { state, step } = coat
    for (let k = 0; k < hz; k++) step(1 / hz, true, 0, false, 0)
    assert.ok(state.x < 0.7 && state.y > 0.99)
    step(1, true, 1, false, 0)
    assert.ok(state.x > 0.99)
    const start = state.clone()
    step(0, false, 0, false, 9)
    assert.deepEqual(state, start)
    for (let k = 0; k < 15 * hz; k++) step(1 / hz, false, 0, false, 0)
    const idle = state.clone()
    assert.ok(idle.x > 0 && idle.x < idle.y)
    state.copy(start)
    for (let k = 0; k < 15 * hz; k++) step(1 / hz, false, 0, false, 9)
    assert.ok(state.y < idle.y && state.x < idle.x)
    step(1, false, 0, true, 0)
    assert.ok(state.x > 0.99 && state.y > 0.99)
    step(45, false, 0, false, 0)
    assert.deepEqual(state.toArray(), [0, 0])
  }
})

test('Both rigs carry independent moisture and emit from their moving joints', async (t) => {
  t.mock.method(T.TextureLoader.prototype, 'load', () => new T.Texture())
  const { makeYuna } = await import('../src/yuna.js')
  const fx = splashes()
  const { geometry } = fx.mesh
  const { profile, centerSize } = geometry.attributes
  const indices = (kind) =>
    Array.from({ length: geometry.instanceCount }, (_, i) => i).filter((i) => profile.getX(i) === kind)
  const party = [makeYuna(), makeYuna(3)]
  for (const hero of party) {
    const p = hero.root.position
    const dt = 1 / 30
    let time = 0
    function frame(speed, depth, climb = null, swimming = !climb) {
      time += dt
      hero.update(time, dt, speed, swimming || !!climb, false, swimming, depth, !!climb)
      fx.step(dt, hero, swimming, climb, speed, false)
      assert.ok(geometry.instanceCount <= 360)
    }
    assert.equal(hero.damp.state.y, 0)
    for (const name of ['Hair', 'train']) {
      const shader = {
        uniforms: {},
        vertexShader: T.ShaderLib.lambert.vertexShader,
        fragmentShader: T.ShaderLib.lambert.fragmentShader,
      }
      hero.root.getObjectByName(name).material.onBeforeCompile(shader)
      assert.equal(shader.uniforms.moisture.value, hero.damp.state)
    }
    p.set(0, waterline, 0)
    for (let k = 0; k < 48; k++) {
      p.z -= 0.13
      frame(3.9, 0)
    }
    assert.equal(fx.mesh.parent, hero.root)
    assert.ok(
      indices(2).some((i) => centerSize.getZ(i) > p.z + 1),
      'wake remains at stroke location',
    )
    assert.ok(indices(0).length, 'hand spray')
    const paused = profile.array.slice()
    fx.step(0, hero, true, null, 4, false)
    assert.deepEqual(profile.array, paused)
    p.y -= 1.6
    frame(0, 1)
    assert.ok(indices(1).length, 'entry bubbles')
    for (let k = 0; k < 65; k++) frame(4, 1)
    assert.ok(indices(1).length > 10 && !indices(2).length, 'only bubbles remain at depth')
    assert.ok(indices(1).every((i) => centerSize.getY(i) < 0))
    p.y = waterline
    frame(0, 0)
    assert.ok(indices(2).length && indices(0).length, 'resurfacing impact')
    const fall = cascades[0]
    for (let k = 0; k < 46; k++) {
      p.y += 6.6 * dt
      frame(0, 0, fall)
    }
    assert.ok(
      indices(2).some((i) => profile.getW(i) > 8),
      'grip disturbs falling water',
    )
    assert.ok(Math.abs(streamFlow.value.length() - 1) < 1e-6)
    assert.deepEqual(streamContacts.value[0], hero.contacts[1].getWorldPosition(new T.Vector3()))
    p.set(10, 0, 0)
    frame(0, 0, null, false)
    assert.equal(streamFlow.value.length(), 0)
    assert.equal(indices(2).length, 0, 'fast travel clears impacts')
    assert.ok(hero.damp.state.y > 0.95)
    for (let k = 0; k < 30; k++) frame(0, 0, null, false)
    assert.ok(indices(0).length, 'water drips off after leaving')
    hero.damp.step(60, false, 0, false, 0)
    for (let k = 0; k < 50; k++) frame(0, 0, null, false)
    assert.equal(fx.mesh.visible, false)
    assert.equal(geometry.instanceCount, 0)
    hero.damp.step(1, true, 1, false, 0)
  }
})
