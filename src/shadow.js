import { T, v, grid, mesh, sat, paint } from './core.js'
import { night, cloud } from './climate.js'
// Capture only the animated silhouette, then drape it over the local ground.
export function characterShadow(floor) {
  const target = new T.WebGLRenderTarget(192, 192)
  const camera = new T.OrthographicCamera(-2.5, 2.5, 2.5, -2.5, 0.1, 17)
  camera.up.set(0, 0, -1)
  const m = camera.projectionMatrix.elements
  m[8] = 0.71 / 2.5
  m[9] = 0.47 / 2.5
  m[12] = m[8] * 8
  m[13] = m[9] * 8
  const shape = grid(15, 15, (u, t) => [(u - 0.5) * 5, 0, (0.5 - t) * 5])
  const shade = mesh(
    shape,
    new T.MeshBasicMaterial({
      map: target.texture,
      color: 0x151131,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1.2,
    }),
  )
  const pos = shape.attributes.position
  shade.frustumCulled = false
  return (renderer, hero, inside, battery) => {
    const p = hero.position,
      y = floor(p.x, p.z)
    shade.visible = !battery && !inside && hero.visible && y > 0.08 && p.y - y < 1.5
    if (!shade.visible) return
    shade.position.set(p.x, y + 0.025, p.z)
    shade.material.opacity =
      (1 - night.value * 0.75) * (1 - cloud.value * 0.84) * sat(1 - (p.y - y) * 0.62) * 0.42
    for (let i = 0; i < pos.count; i++) {
      let h = floor(p.x + pos.getX(i), p.z + pos.getZ(i)) - y
      pos.setY(i, Math.abs(h) > 1.2 ? -2 : h)
    }
    pos.needsUpdate = true
    camera.position.set(p.x, y + 8, p.z)
    camera.lookAt(p.x, y, p.z)
    const alpha = renderer.getClearAlpha()
    renderer.setClearAlpha(0)
    renderer.setRenderTarget(target)
    renderer.render(hero, camera)
    renderer.setRenderTarget(null)
    renderer.setClearAlpha(alpha)
  }
}

// Alternating boot impressions fade as new snow settles.
export function footprints(floor) {
  const shape = new T.PlaneGeometry(0.185, 0.318)
  const stamp = paint(56, 96, (c) => {
    c.fillStyle = '#fff'
    c.beginPath()
    c.ellipse(28, 31, 18, 26, 0, 0, 2 * Math.PI)
    c.fill()
    c.beginPath()
    c.roundRect(13, 59, 30, 27, 8)
    c.fill()
  })
  const pool = Array.from({ length: 22 }, () => {
    const mark = mesh(
      shape,
      new T.MeshBasicMaterial({
        map: stamp,
        color: 0x35446b,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    )
    mark.visible = false
    return mark
  })
  let next = 0,
    last = v(999, 999, 999)
  return (p, yaw, t, step, amount) => {
    if (step && amount > 0.35 && last.distanceTo(p) > 0.57) {
      const mark = pool[next % pool.length],
        dir = next % 2 ? -0.097 : 0.097
      const x = p.x + dir * Math.cos(yaw),
        z = p.z - dir * Math.sin(yaw)
      mark.position.set(x, floor(x, z) + 0.027, z)
      mark.quaternion.setFromUnitVectors(
        v(0, 0, 1),
        v(
          floor(x - 0.12, z) - floor(x + 0.12, z),
          0.24,
          floor(x, z - 0.12) - floor(x, z + 0.12),
        ).normalize(),
      )
      mark.rotateZ(yaw)
      mark.userData.time = t
      last.copy(p)
      next++
    }
    for (let m of pool) {
      m.visible = amount > 0.08 && t - m.userData.time < 16
      if (m.visible) m.material.opacity = amount * 0.44 * sat(1 - (t - m.userData.time) / 16)
    }
  }
}
