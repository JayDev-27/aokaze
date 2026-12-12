import { test } from 'node:test'
import assert from 'node:assert/strict'
import { T, v } from '../src/core.js'

async function rig(t, style) {
  t.mock.method(T.TextureLoader.prototype, 'load', () => new T.Texture())
  const { makeYuna } = await import('../src/yuna.js')
  const { root, update } = makeYuna(style)
  const body = root.children[0]
  const hair = root.getObjectByName('Hair')
  const shader = {
    uniforms: {},
    vertexShader: T.ShaderLib.lambert.vertexShader,
    fragmentShader: T.ShaderLib.lambert.fragmentShader,
  }
  hair.material.onBeforeCompile(shader)
  let time = 0
  function frame(speed, depth, velocity = 0, remaining = Infinity, bank = 0, dt = 1 / 30) {
    const climb = Number.isFinite(remaining)
    time += dt
    update(time, dt, speed, true, false, !climb, depth, climb, bank, 0, velocity, remaining)
    root.updateMatrixWorld(true)
  }
  return { root, body, frame, uniforms: shader.uniforms, update }
}

for (const [style, name] of [
  [0, 'Yuna'],
  [3, 'Ren'],
]) {
  test(
    name + ' alternates surface strokes, pitches into dives and braces on the final pull',
    async (t) => {
      const { root, body, frame, update } = await rig(t, style)
      const left = root.getObjectByName('Left hand'),
        right = root.getObjectByName('Right hand')
      const chin = root.getObjectByName('Hair').parent
      const reach = () =>
        v().setFromMatrixPosition(left.matrixWorld).z - v().setFromMatrixPosition(right.matrixWorld).z
      const arms = []
      for (let n = 0; n < 64; n++) {
        frame(3.65, 0)
        if (n < 18) continue
        arms.push(reach())
        assert.ok(v().setFromMatrixPosition(chin.matrixWorld).y > 1.31, 'head above water')
      }
      assert.ok(Math.min(...arms) < -0.63 && Math.max(...arms) > 0.63, 'alternating reach')
      for (const velocity of [-3.65, 0, 4.55]) {
        for (let n = 0; n < 32; n++) frame(velocity ? 0 : 4, 1, velocity)
        if (velocity < 0) assert.ok(body.rotation.x < -2)
        else if (velocity > 0) assert.ok(body.rotation.x > -0.75)
        else assert.ok(Math.abs(body.rotation.x + 1.43) < 0.12)
      }
      const pulls = []
      for (let n = 0; n < 48; n++) {
        frame(0, 0, 6.6, 15 - n * 0.22)
        if (n < 16) continue
        pulls.push(left.getWorldPosition(v()).y - right.getWorldPosition(v()).y)
      }
      assert.ok(Math.min(...pulls) < -0.33 && Math.max(...pulls) > 0.33, 'alternating grips')
      for (let n = 0; n < 16; n++) frame(0, 0, 4.2, 2.2 - 0.14 * n)
      assert.ok(root.getObjectByName('Right thigh').rotation.x > 1)
      assert.ok(Math.abs(left.getWorldPosition(v()).y - right.getWorldPosition(v()).y) < 0.15)
      for (let n = 0; n < 32; n++) update(6 + n / 30, 1 / 30, 0, false, false)
      assert.ok(Math.abs(body.rotation.x) < 0.001, 'returns to land')
    },
  )

  test(
    name + ' keeps hair and fabric anchored through swimming, turns and waterfall transitions',
    async (t) => {
      const { root, frame, uniforms } = await rig(t, style)
      const panel = root.getObjectByName('train').geometry
      const position = panel.attributes.position,
        width = panel.index.array[1]
      const seam = position.array.slice(0, 3 * width)
      const chain = uniforms.chain.value
      const tips = [],
        hems = []
      const p = v(),
        q = v()
      const thighs = ['Left thigh', 'Right thigh'].map((n) => root.getObjectByName(n))
      const toHip = root.getObjectByName('train').parent.parent
      for (let k = 0; k < 100; k++) {
        const deep = k >= 20 && k < 75,
          climb = k >= 75
        frame(
          climb ? 0 : 3.65,
          Number(deep),
          climb ? 6.6 : k < 30 ? -2 : 0,
          climb ? (100 - k) * 0.21 : Infinity,
          Math.sin(k * 0.17),
          1 / 24,
        )
        assert.deepEqual(position.array.slice(0, seam.length), seam)
        assert.equal(chain[0].length(), 0)
        for (let j = 1; j < chain.length; j++)
          assert.ok(Math.abs(chain[j].distanceTo(chain[j - 1]) - uniforms.segmentLength.value) < 1e-6)
        if (k >= 35 && k < 75) {
          tips.push(chain.at(-1).x)
          hems.push(position.getX(position.count - width))
        }
        const inv = thighs.map((leg) => leg.matrixWorld.clone().invert().multiply(toHip.matrixWorld))
        for (let j = width; j < position.count; j += 3) {
          p.fromBufferAttribute(position, j)
          assert.ok(Number.isFinite(p.lengthSq()))
          for (const matrix of inv) {
            q.copy(p).applyMatrix4(matrix)
            if (q.y < 0.03 && q.y > -0.44)
              assert.ok(Math.hypot(q.x, q.z) > 0.11 - 0.054 * (q.y / 0.441) ** 2, 'train clears thigh')
          }
        }
      }
      assert.ok(Math.max(...tips) - Math.min(...tips) > 0.12)
      assert.ok(Math.max(...hems) - Math.min(...hems) > 0.045)
    },
  )
}
