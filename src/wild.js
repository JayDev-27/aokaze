import { pineForest } from './conifers.js'
import {
  T,
  scene,
  mesh,
  pi,
  tau,
  grid,
  v,
  col,
  noise,
  sin,
  cos,
  paint,
  clock,
  solids,
  Batch,
  mapTrees,
} from './core.js'
import { bloom, dusk, night, seasons, wet } from './climate.js'
import { height, pathDist, lotAt } from './land.js'
// Keep the small details deterministic without perturbing the larger landscape.
let seed = 741
const unit = () => (seed = Math.imul(seed, 48271) >>> 0) / 4294967296
function cedars() {
  const trunks = new Batch(),
    pines = []
  for (let j = 0; j < 380; j++) {
    let x = 54 + unit() * 88,
      z = unit() * 92 - 51,
      y = height(x, z)
    if (
      y < 1 ||
      lotAt(x, z, 2) ||
      pathDist(x, z) < 3 ||
      solids.some(([a, b, r]) => (a - x) ** 2 + (b - z) ** 2 < (r + 1.6) ** 2)
    )
      continue
    let h = 5 + unit() * 12
    trunks.rod(x, y - 0.29, z, x, y + h, z, h * 0.025, 0x58383a, 0.18, 7)
    pines.push([x, y, z, h, false])
    for (let k = 0; k < 12; k++) {
      const a = k * 2.4,
        Y = y + h * (0.23 + k * 0.036)
      trunks.rod(
        x,
        Y,
        z,
        x + sin(a) * h * 0.124,
        Y - h * 0.033,
        z + cos(a) * h * 0.124,
        0.051,
        0x604637,
        0.16,
        4,
      )
    }
    solids.push([x, z, h * 0.027, y + h])
    mapTrees.push([x, z, h * 0.67, false])
  }
  trunks.finish()
  pineForest(pines)
}
function lotuses() {
  const pad = grid(16, 4, (u, t, i) => {
    let a = u * 6.01
    return [
      t * cos(a),
      0.032 * t * t + 0.013 * sin(a * 4),
      t * sin(a),
      col(0x22634e).lerp(col(0x8bb548), t * 0.88),
    ]
  })
  const petal = grid(6, 6, (u, t) => {
    let a = (u - 0.5) * 0.85 * Math.pow(sin(t * pi), 0.68)
    return [
      a,
      t * (0.93 - 0.36 * t) + a * a * 0.97,
      t * t * 0.92,
      col(0xffefd9).lerp(col(0xf45d92), t * t),
    ]
  })
  let leaf = new Batch(),
    stems = new Batch(),
    flowers = new Batch(),
    origin = []
  for (let i = 0; i < 500; i++) {
    let x, z
    if (i < 300) {
      x = -15 + unit() * 22
      z = 70 + unit() * 17
    } else {
      x = -10 - unit() * 28
      z = 7 + unit() * 32
    }
    let y = height(x, z)
    if (y > -0.14 || y < -2.7) continue
    let r = 0.19 + unit() * 0.31
    leaf.put(pad, x, 0.04, z, r, 1, r, 0xffffff, unit() * tau)
    if (i % 3) continue
    x += 0.25
    let Y = 0.19 + unit() * 0.18
    stems.rod(x, -0.1, z, x, Y, z, 0.013, 0x488834)
    stems.rock(x, Y + 0.07, z, 0.072, 0.061, 0.072, 0xffc232)
    for (let j = 0; j < 12; j++) {
      const size = 0.24 + unit() * 0.056
      let start = flowers.p.length
      flowers.put(petal, x, Y, z, size, size, size, 0xffffff, 2.4 * j, -j * 0.086)
      for (let a = start; a < flowers.p.length; a += 3) origin.push(x, Y, z)
    }
  }
  leaf.finish(scene, undefined, false)
  stems.finish(scene, undefined, false)
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  mat.onBeforeCompile = (s) => {
    s.uniforms.bloom = bloom
    s.uniforms.time = clock
    s.vertexShader =
      'attribute vec3 center; uniform float bloom,time;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
    float amount=clamp(bloom+.12*sin(time*.92+center.z*24.),.04,1.);
    vec3 d=position-center;
    vec3 transformed=center+vec3(d.x*(.14+.86*amount),d.y+length(d.xz)*.61*(1.-amount),d.z*(.14+.86*amount));
   `,
      )
  }
  if (origin.length)
    flowers
      .finish(scene, mat, false)
      .geometry.setAttribute('center', new T.Float32BufferAttribute(origin, 3))
}
export const lanterns = []
function ambience() {
  const texture = paint(96, 96, (c) => {
    let g = c.createRadialGradient(48, 48, 0, 48, 48, 48)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.17, '#ffffff80')
    g.addColorStop(1, '#ffffff00')
    c.fillStyle = g
    c.fillRect(0, 0, 96, 96)
  })
  const mat = new T.SpriteMaterial({
    map: texture,
    blending: T.AdditiveBlending,
    depthWrite: false,
    color: 0xff9843,
    transparent: true,
  })
  const sparks = lanterns.map(([x, y, z, r]) => {
    let a = new T.Sprite(mat)
    a.position.set(x, y, z)
    a.scale.setScalar(r * 9)
    scene.add(a)
    return a
  })
  const lamp = new T.PointLight(0xff9248, 0, 6, 1.7)
  scene.add(lamp)
  return (player, inside) => {
    let nearest = Infinity,
      glow = 0.095 + night.value * 0.7 + dusk.value * 0.45
    mat.opacity = glow
    for (let obj of sparks) {
      let d = obj.position.distanceToSquared(player)
      obj.visible = d < 1700 && !inside
      if (d < nearest) {
        nearest = d
        lamp.position.copy(obj.position)
      }
    }
    lamp.intensity = inside ? 0 : glow * 5
  }
}
export function wildlife() {
  cedars()
  lotuses()
  return ambience()
}
