import { T, grid, mesh, sat } from './core.js'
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
