import { test } from 'node:test'
import assert from 'node:assert/strict'
import { T } from '../src/core.js'
import { skinMaterial } from '../src/portrait.js'

test('Both travellers use their own skin tone on the face, neck and ears', async (t) => {
  t.mock.method(T.TextureLoader.prototype, 'load', () => new T.Texture())
  const { makeYuna } = await import('../src/yuna.js')
  for (const style of [0, 3]) {
    const male = style === 3
    const { root } = makeYuna(style)
    const head = skinMaterial(male, true),
      body = skinMaterial(male)
    assert.equal(head.map, null)
    assert.ok(head.color.equals(body.color))
    const parts = []
    root.traverse((o) => {
      if (o.material === body) parts.push(o)
    })
    assert.ok(
      parts.some((o) => o.geometry.attributes.position.getY(0) > 0.6),
      'neck',
    )
    assert.equal(parts.filter((o) => o.geometry.type === 'SphereGeometry').length, 2, 'ears')
    assert.equal(
      parts.filter((o) => o.geometry.type === 'TubeGeometry').length,
      male ? 0 : 8,
      'bare fingers',
    )
    const actual = root.getObjectByName('Face').material
    assert.equal(actual.map, null)
    assert.ok(actual.color.equals(body.color))
  }
})
