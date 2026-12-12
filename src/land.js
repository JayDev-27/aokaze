import { hallScale, porch, entranceHalf, entranceEnd } from './stairs.js'
import { rangeHeight, start } from './range.js'
import { seasons } from './climate.js'
import {
  T,
  mesh,
  col,
  gridBuilder,
  noise,
  fb,
  rand,
  paint,
  scene,
  smooth,
  abs,
  min,
  max,
  sin,
  cos,
  hypot,
  sat,
  lerp,
  Batch,
  pick,
} from './core.js'
export const grove = [-112, -25]
export const isles = [
  [-39, 26, -100, 17.8],
  [-60, 29, -70, 6.53],
  [-15, 24, -76, 7.16],
  [55, 33, -68, 9],
  [77, 33, 60, 12.38],
  [-71, 28, 62, 14.63],
  [-88, 43, 29, 6.75],
]
export const plots = [
  [-1, -48, 1.49, 3],
  [14, -38, 1.38, 2],
  [-16, -41, 1.3, 1],
  [27, -23, 1.56, 4],
  [-32, -29, 1.16, 1],
  [43, 8, 1.84, 3],
  [-44, 12, 1.33, 2],
  [32, 50, 1.4, 2],
  [-28, 45, 1.32, 2],
  [12, -14, 1, 2],
  [-10, -27, 0.96, 1],
  [-22, -14, 0.96, 1],
  [23, -9, 0.99, 1],
  [33, -6, 0.8, 1],
  [24, 5, 0.85, 1],
  [18, 15, 0.96, 2],
  [31, 21, 1, 1],
  [41, 29, 0.8, 1],
  [-41, -7, 0.88, 1],
  [-43, 31, 0.96, 1],

  [14, 36, 1.12, 1],
  [64, -30, 1.23, 1],
  [78, -9, 1.04, 2],
  [90, -32, 1.06, 1],
  [106, -13, 1.32, 3],
  [117, 1, 1.07, 1],
  [124, 11, 1.28, 2],
  [105, 23, 1.32, 1],
  [10, 72, 1.01, 1],
  [-15, 84, 1.3, 2],
  [9, 101, 1.34, 3],
  [-11, 111, 1.06, 1],
  [-1, 132, 1.69, 3],
  [-34, 96, 1, 1],
  [32, 100, 1.08, 2],
]
export const road = (z) =>
  z > 16
    ? z > 85
      ? 3.8 * sin((z - 85) * 0.17) * smooth(85, 95, z) * smooth(121, 112, z)
      : 3.8 * sin((42 - z) * 0.133) * smooth(16, 32, z) * smooth(46, 36, z)
    : z > -7
      ? 0
      : 6 * sin((-7 - z) * 0.107)
export const pathDist = (x, z) =>
  min(
    abs(x - road(z)),
    hypot(max(0, abs(z) - 21), x - 117 - 7 * smooth(0, 17, z)),
    hypot(max(0, abs(x) - 36), z - 95 + sin(x * 0.17) * 3),
    hypot(max(0, abs(x - 38) - 79), z + 21 + sin(x * 0.18) * 2),
    hypot(max(0, abs(x - 24) - 19), z - 37 + sin(x * 0.16) * 3),
  )
export const deck = (z) => 1.32 + 1.35 * sin(((z + 7) * Math.PI) / 23)
export const bridge = (x, z) => abs(x) < 2.35 && z < 16 && z > -7
function natural(x, z) {
  let a = fb(x * 0.06, z * 0.06),
    b = noise(0.023 * x + 7, 0.023 * z)
  let h =
    1.32 +
    smooth(16, 46, z) * (5.8 + 2 * a) +
    smooth(-24, -66, z) * (10 + 7 * b) +
    smooth(12, 60, x) * (6 + 7 * a) +
    smooth(22, 54, -x) * (8 + b * 7)
  h += (1.3 * a + 0.56 * b + noise(0.7 * x, z * 0.7) * 0.08) * smooth(0, 7, abs(x))
  let inlet = smooth(12, 4, abs(z - 4.5 + 4 * sin(x * 0.15) + 2 * a)) * smooth(42, 0, x)
  let lake =
    smooth(-4, -14, x + 4 * a) * smooth(-60, -38, x + 2 * b) * smooth(46, 33, z) * smooth(-17, -2, z)
  h = lerp(h, -3, max(inlet, lake))
  h = max(
    h,
    2.55 - 0.38 * max(0, hypot(x + 44, z - 12) - 5),
    1.5 - 0.47 * max(0, hypot(x + 41, z + 7) - 3.6),
    1.8 - 0.52 * max(0, hypot(x + 43, z - 31) - 4),
    1.15 - 0.36 * max(0, hypot(x - 24, z - 5) - 4),
  )
  h = lerp(
    h,
    1.32,
    (1 - smooth(2, 5, abs(x))) * max(1 - smooth(0, 3, abs(z - 16)), 1 - smooth(0, 3, abs(z + 7))),
  )
  h += smooth(3, 14, abs(x - road(z))) * (0.7 * noise(x * 0.2, z * 0.2) + 0.22 * fb(x, z))
  const main = lerp(h, -5, smooth(59, 76, hypot(x, z * 0.92) + 7 * a + 5 * b))
  // A high pass leads east and the main road descends through the southern glade.
  const east = lerp(
    7 + 4 * a + smooth(74, 133, x) * (10 + 6 * b) + smooth(-18, -55, z) * 13,
    -5,
    smooth(40, 55, hypot((x - 91) * 0.79, z + 6) + 5 * a),
  )
  const south = lerp(
    3 + 3 * a + smooth(83, 137, z) * (10 + 6 * b) + smooth(17, 42, abs(x)) * (9 + 8 * a),
    -5,
    smooth(41, 54, hypot(x, (z - 97) * 0.88) + 6 * a),
  )
  const pond = 1 - smooth(4.4, 7.85, Math.hypot((x + 8.6) * 1.12, z - 75.5) + 0.65 * a)
  const bed = lerp(max(main, east, south), -1.69, pond)
  // Preserve the shoreline and bridge approaches. The deep basin connects
  // to the shallower channel below the deck.
  const basin = smooth(20, 9, hypot(x + 21, (z - 13) * 0.61))
  const channel = smooth(10, 2, Math.abs(z - 4.5)) * smooth(22, 8, Math.abs(x))
  return (
    bed - smooth(-0.52, -2.75, bed) * max(basin * (10.6 + 1.3 * fb(x * 0.17, z * 0.17)), channel * 4.6)
  )
}
const pads = plots.map(([x, z, s, n]) => [x, z, porch * hallScale(s, n), Math.max(0.85, natural(x, z))])
export function lotAt(x, z, pad = 0) {
  for (let [X, Z, r] of pads)
    if (abs(x - X) < r + pad && z > Z - r - pad && z < Z + r + pad + 1.85) return true
  return false
}
export function height(x, z) {
  if (x * x + z * z >= start * start) return rangeHeight(x, z)
  if (x < -84) {
    const X = x - grove[0],
      Z = z - grove[1],
      d = hypot(X, Z)
    return lerp(2.75, -5, smooth(15.7, 25, d + smooth(15, 19, d) * 1.84 * noise(X * 0.19, Z * 0.19)))
  }
  let h = natural(x, z)
  for (let i = 0; i < pads.length; i++) {
    const pad = pads[i],
      dx = abs(x - pad[0])
    if (dx > 10) continue
    // Extend the terrace beneath the projecting stairs, with one terrain
    // cell of margin to support the outer corners between mesh vertices.
    const scale = pad[2] / porch,
      dz = z - pad[1]
    const d = min(
      max(dx, abs(dz)) - pad[2],
      max(dx - entranceHalf * scale, dz - entranceEnd * scale, -dz),
    )
    if (d <= 0.66) return pad[3]
    if (d < 3.25) h = lerp(pad[3], h, smooth(0.66, 3.25, d))
  }
  return h
}
// Use the same triangle diagonal and vertex heights as the rendered terrain.
// Plant roots on a slope can be several centimetres away from the analytic height.
const terrainSize = 448
let terrainVertices
export function soil(x, z) {
  if (!terrainVertices || x * x + z * z >= start * start) return height(x, z)
  const u = ((x + 84) * terrainSize) / 244,
    w = ((z + 84) * terrainSize) / 244
  if (u < 0 || w < 0 || u >= terrainSize || w >= terrainSize) return height(x, z)
  const i = Math.floor(u),
    j = Math.floor(w),
    a = u - i,
    b = w - j,
    stride = terrainSize + 1
  const k = (i + j * stride) * 3 + 1,
    next = k + stride * 3,
    p = terrainVertices
  return a + b <= 1
    ? (1 - a - b) * p[k] + a * p[k + 3] + b * p[next]
    : (a + b - 1) * p[next + 3] + (1 - b) * p[k + 3] + (1 - a) * p[next]
}
export function ground(x, z) {
  return bridge(x, z) ? deck(z) : height(x, z)
}
export function trail(x, z) {
  if (x < -84 && z > grove[1] + 1.6 && z < grove[1] + 15.9) {
    const path = 2.77 + 1.08 * sin((z - grove[1] - 2.3) * 0.341)
    return smooth(0.74, 1.09, abs(abs(x - grove[0]) - path))
  }
  return smooth(1.22, 2.12, pathDist(x, z) + 0.52 * fb(x * 1.5, z * 1.5) + 0.18 * noise(x * 6, z * 6))
}
const green = col(0x95c948),
  dark = col(0x39885a),
  light = col(0xd5dc54),
  sand = col(0xf2cc93),
  earth = col(0xc49163)
export function grassColor(x, z) {
  let f =
    0.49 +
    0.58 * fb(x * 0.18, z * 0.18) +
    0.24 * noise(x * 0.6, z * 0.6) +
    0.23 * noise(x * 0.037, z * 0.037)
  return f < 0.5 ? dark.clone().lerp(green, sat(2 * f)) : green.clone().lerp(light, sat(2 * f - 1))
}
export async function terrain(paintFrame) {
  let detail = paint(512, 512, (ctx, w, h) => {
    let px = ctx.createImageData(w, h)
    for (let i = 0; i < w * h; i++) {
      let x = i % w,
        z = i >> 9,
        val = min(255, 230 + noise(x / 16, z / 16) * 13 + noise(x / 4, z / 4) * 14 + rand(-20, 20))
      px.data.set([val, val, val, 255], i * 4)
    }
    ctx.putImageData(px, 0, 0)
  })
  detail.wrapS = detail.wrapT = T.RepeatWrapping
  detail.repeat.set(44, 44)
  const size = terrainSize
  const surface = gridBuilder(size, size, (u, w) => {
    let x = u * 244 - 84,
      z = w * 244 - 84,
      h = x * x + z * z >= start * start ? -5 : height(x, z),
      t = trail(x, z) * smooth(-0.1, 1, h)
    let c = earth
      .clone()
      .lerp(sand, 0.62 + 0.4 * fb(x * 1.4, z * 1.4) + rand(-0.2, 0.2))
      .lerp(grassColor(x, z), t)
    c.multiplyScalar(0.96 + 0.14 * noise(0.28 * x, 0.28 * z) + 0.16 * noise(x * 0.1, z * 0.1))
    return [x, h, z, c]
  })
  let batchStart = performance.now()
  for (let row = 0; row <= size; row++) {
    surface.row(row)
    if (performance.now() - batchStart > 16) {
      await paintFrame()
      batchStart = performance.now()
    }
  }
  const g = surface.finish()
  terrainVertices = g.attributes.position.array
  const earthMat = new T.MeshLambertMaterial({ vertexColors: true, map: detail })
  const tracks = []
  for (let i = 0; i < g.attributes.position.count; i++) {
    const p = g.attributes.position
    tracks.push(p.getX(i) - road(p.getZ(i)))
  }
  g.setAttribute('trackOffset', new T.Float32BufferAttribute(tracks, 1))
  earthMat.onBeforeCompile = (s) => {
    s.vertexShader =
      'attribute float trackOffset;varying float trailU;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntrailU=trackOffset;')
    s.fragmentShader =
      'varying float trailU;\n' +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
      float flecks=texture2D(map,vMapUv*2.83).r;
      float grooves=abs(abs(trailU+.047*sin(weatherPos.z*2.)+.084*(flecks-.61))-.67);
      float wear=1.-smoothstep(.02,.194,grooves);
      float dust=texture2D(map,vMapUv*.34).r;
      diffuseColor.rgb*=.77+.31*dust+.119*flecks;
      diffuseColor.rgb*=1.-wear*.156*(1.-snow);
      diffuseColor.rgb+=vec3(.036,.024,.009)*smoothstep(.13,.24,grooves)*(1.-smoothstep(.24,.37,grooves));
    `,
      )
  }
  let m = mesh(g, seasons(earthMat, 'earth'))
  m.receiveShadow = true
  const b = new Batch()
  for (let i = 0; i < 2800; i++) {
    let z = rand(-60, 135),
      x = road(z) + rand(-2.4, 2.4),
      y = soil(x, z)
    if (y < 0 || bridge(x, z) || lotAt(x, z)) continue
    let r = rand(0.016, 0.088) * (abs(x - road(z)) < 1 ? 0.55 : 1)
    b.rock(x, y, z, r, r * 0.34, r * 0.6, pick([0xb78a60, 0xd4aa7b, 0xf6d99e, 0x9b785a]), rand(0, 6))
  }
  b.finish(scene, undefined, false).receiveShadow = true
}
