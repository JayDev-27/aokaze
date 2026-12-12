import { seasons, bloom } from './climate.js'
import {
  T,
  scene,
  v,
  mesh,
  geometry,
  Batch,
  col,
  rand,
  pick,
  noise,
  fb,
  smooth,
  sat,
  paint,
  clock,
  cos,
  sin,
  abs,
  hypot,
  pi,
  tau,
  solids,
  mapTrees,
} from './core.js'
import { lotAt, soil, trail, grassColor, road, pathDist, bridge } from './land.js'

function wind(mat, leaves) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.t = clock
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''),
    )
    s.vertexShader =
      'uniform float t;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
  float gust=sin(position.x*1.4+position.z*.65+t*2.3)+.5*sin(position.z*2.3+t*3.2);
  transformed.x+=${leaves ? '0.065' : 'uv.y*.09'}*gust;
  transformed.z+=${leaves ? '0.032' : 'uv.y*.046'}*sin(position.z*2.4+t*1.7);`,
      )
  }
  mat.customProgramCacheKey = () => (leaves ? 'bough' : 'turf')
  return seasons(mat, leaves ? 'canopy' : 'garden')
}
export function leafTexture() {
  return paint(256, 256, (ctx) => {
    for (let i = 0; i < 550; i++) {
      let a = rand(0, tau),
        r = 119 * Math.sqrt(rand()),
        x = 128 + cos(a) * r,
        y = 128 + sin(a) * r
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(rand(-1, 1) + cos(a) * 0.6)
      ctx.fillStyle = 'hsl(0 0% ' + rand(77, 100) + '%)'
      ctx.beginPath()
      ctx.ellipse(0, 0, rand(4, 10), rand(2, 6), 0, 0, tau)
      ctx.fill()
      ctx.restore()
    }
  })
}
let leaves = { p: [], c: [], n: [], uv: [], idx: [] }
function canopy(x, y, z, r, pink, tone, shrub = false) {
  const l = leaves
  for (let i = 0; i < 9; i++) {
    let a = (tau * i) / 9,
      d = i === 0 ? 0 : r * 0.49
    let X = x + d * sin(a),
      Z = z + d * cos(a),
      Y = (shrub ? soil(X, Z) + 0.18 * r : y) + rand(-0.16, 0.16) * r
    let k = rand(0.59, 0.92) * r,
      h = rand(0.36, 0.59) * r,
      rot = i === 0 ? rand(0, tau) : a
    let c = col(pink ? 0xffdfec : 0xb6dc54).lerp(col(pink ? 0xff70a9 : 0x399459), tone)
    let b = l.p.length / 3
    for (let [u, w] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      let dx = u * k * cos(rot) - sin(rot) * w * k * 0.63,
        dz = -u * k * sin(rot) - cos(rot) * w * k * 0.63
      l.p.push(X + dx, Y + w * h, Z + dz)
      l.uv.push((u + 1) / 2, (w + 1) / 2)
      let m = w === 1 ? 1.1 : 0.52
      l.c.push(c.r * m, c.g * m, c.b * m)
      let normal = v(dx / r + sin(a) * 0.4, 1 + w * 0.38, dz / r + cos(a) * 0.4).normalize()
      l.n.push(...normal.toArray())
    }
    l.idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3)
  }
}
const wood = new Batch()
export function tree(x, y, z, h, pink = false, collide = true) {
  if (collide) {
    solids.push([x, z, 0.046 * h + 0.12, y + h * 0.63])
    mapTrees.push([x, z, h, pink])
  }
  let trunk = pick([0x644042, 0x553944, 0x553a36]),
    X = x + rand(-0.13, 0.13) * h,
    Z = z + rand(-0.096, 0.096) * h
  wood.rod(x, y - 0.32, z, X, y + h * 0.42, Z, h * 0.056, trunk, 0.64, 8)
  for (let i = 0; i < 5; i++) {
    let a = i * 1.256
    wood.rod(
      x,
      y + h * 0.15,
      z,
      x + h * 0.13 * sin(a),
      collide ? soil(x + h * 0.13 * sin(a), z + h * 0.13 * cos(a)) - 0.12 : y - 0.13,
      z + h * 0.13 * cos(a),
      h * 0.04,
      trunk,
      0.25,
      5,
    )
  }
  let off = rand(0, tau)
  for (let i = 0; i < 8; i++) {
    let a = i * 2.4 + off,
      r = h * rand(0.22, 0.46) * (1 - i * 0.091),
      dx = sin(a) * r,
      dz = cos(a) * r
    let Y = y + h * (0.5 + i * 0.054 + rand(-0.05, 0.05)),
      tx = X + dx,
      tz = Z + dz
    let mx = X + dx * 0.6,
      mz = Z + dz * 0.6,
      my = Y - h * rand(0.11, 0.19)
    wood.rod(X, y + h * 0.41, Z, mx, my, mz, h * 0.026, trunk, 0.57, 6)
    wood.rod(mx, my, mz, tx, Y, tz, h * 0.016, trunk, 0.25, 5)
    for (let j = -1; j <= 1; j++) {
      let xx = tx + cos(a) * j * h * 0.14,
        zz = tz - sin(a) * j * h * 0.14
      if (j) wood.rod(mx, my, mz, xx, Y, zz, h * 0.009, trunk, 0.32, 4)
      canopy(
        xx,
        Y + rand(-0.035, 0.035) * h,
        zz,
        rand(0.135, 0.213) * h,
        pink,
        sat(0.8 - i * 0.087 + rand(-0.24, 0.23)),
      )
    }
  }
}
function dryRoots(x, z, h) {
  for (let k = 0; k < 8; k++) {
    const a = (k * pi) / 4
    if (soil(x + sin(a) * h * 0.135, z + cos(a) * h * 0.135) < 0.15) return false
  }
  return soil(x, z) > 0.36
}
export function forest() {
  for (let [x, z, h, p] of [
    [-11.5, 40, 10, 1],
    [7.8, 37, 8.4, 1],
    [11, 27, 6.8, 0],
    [-8, 25, 5, 0],
    [-5.4, 20, 5, 1],
    [6.7, 16, 7, 0],
    [4, -8, 7.6, 1],
    [-9, -11, 10, 1],
    [-15, 51, 11, 1],
    [6, 52, 8, 0],
    [-37, -24, 12, 1],
    [-40, 17, 9, 1],
    [36, 29, 12, 1],
    [22, 43, 9, 0],
  ])
    if (dryRoots(x, z, h)) tree(x, soil(x, z), z, h, p)
  for (let i = 0; i < 430; i++) {
    let x = i < 260 ? rand(-68, 68) : i % 2 ? rand(58, 141) : rand(-47, 47),
      z = i < 260 ? rand(-69, 69) : i % 2 ? rand(-55, 44) : rand(63, 142),
      y = soil(x, z)
    if (
      y < 0.45 ||
      lotAt(x, z, 2.7) ||
      pathDist(x, z) < 3 ||
      hypot(x, z - 35) < 19 ||
      solids.some(([a, b, r]) => hypot(x - a, z - b) < r + 3)
    )
      continue
    const h = rand(4, 10)
    if (dryRoots(x, z, h)) tree(x, y, z, h, rand() < 0.23)
  }
  for (let i = 0; i < 700; i++) {
    let x = rand(-66, 132),
      z = rand(-67, 136),
      y = soil(x, z)
    if (lotAt(x, z, 1.8) || y < -0.6 || pathDist(x, z) < 2.35 || bridge(x, z)) continue
    let r = rand(0.27, 1.45)
    if (rand() < 0.65)
      for (let j = 0; j < 3; j++) {
        const u = x + rand(-r, r),
          w = z + rand(-r, r),
          base = soil(u, w)
        if (base < 0.26 || pathDist(u, w) < 2.1 + r || lotAt(u, w, r) || !dryRoots(u, w, 5 * r))
          continue
        canopy(u, base, w, r * 0.78, false, rand(0.36, 1), true)
        wood.rod(u, base - 0.19, w, u, base + r * 0.25, w, 0.045 * r, 0x543836, 0.65, 5)
      }
    else {
      wood.rock(
        x,
        y - 0.15,
        z,
        r,
        r * 0.8,
        r * 0.91,
        pick([0x858b8d, 0x79848b, 0x61687a]),
        rand(0, tau),
        rand(-0.4, 0.4),
      )
      if (r > 0.6) solids.push([x, z, r * 0.76, y + r * 0.7])
    }
  }
  wood.finish()
  let l = leaves
  const m = mesh(
    geometry(l.p, l.idx, l.c, l.uv, l.n),
    wind(
      new T.MeshLambertMaterial({
        map: leafTexture(),
        alphaTest: 0.44,
        side: T.DoubleSide,
        vertexColors: true,
      }),
      true,
    ),
  )
  m.castShadow = true
  m.receiveShadow = true
  leaves = null
}
export function flowerAtlas() {
  return paint(512, 512, (ctx) => {
    for (let i = 0; i < 4; i++) {
      ctx.save()
      ctx.translate((i % 2) * 256 + 128, Math.floor(i / 2) * 256 + 255)
      ctx.fillStyle = '#539421'
      ctx.fillRect(-3, -188, 6, 196)
      for (let j = 0; j < 7; j++) {
        ctx.save()
        ctx.translate(0, -j * 18)
        ctx.rotate(j % 2 ? 0.65 : -0.8)
        ctx.fillStyle = j % 2 ? '#90cd23' : '#70b627'
        ctx.beginPath()
        ctx.ellipse(0, -31, 11, 38, 0, 0, tau)
        ctx.fill()
        ctx.restore()
      }
      for (let k = 0; k < (i === 3 ? 10 : 1); k++) {
        ctx.save()
        ctx.translate(i === 3 ? sin(k * 3) * 16 : 0, i === 3 ? -109 - k * 14 : -189)
        if (i === 3) ctx.scale(0.44, 0.44)
        let count = i === 0 ? 11 : 6
        for (let j = 0; j < count; j++) {
          ctx.rotate(tau / count)
          ctx.beginPath()
          ctx.ellipse(0, -35, rand(10, 24), rand(22, 33), 0, 0, tau)
          ctx.fillStyle = ['#fffefa', '#ffd224', '#ff6372', '#bdacff'][i]
          ctx.fill()
        }
        ctx.fillStyle = ['#ffbb16', '#a96225', '#fff276', '#7354ef'][i]
        ctx.beginPath()
        ctx.arc(0, 0, 15, 0, tau)
        ctx.fill()
        ctx.restore()
      }
      ctx.restore()
    }
  })
}
export function fields() {
  const bladeMat = wind(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), false)
  const bloomMat = wind(
    new T.MeshLambertMaterial({ map: flowerAtlas(), alphaTest: 0.46, side: T.DoubleSide }),
    false,
  )
  const flowerShader = bloomMat.onBeforeCompile
  bloomMat.customProgramCacheKey = () => 'bloom'
  bloomMat.onBeforeCompile = (s) => {
    flowerShader(s)
    s.vertexShader =
      'uniform float bloom;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
    float openness=clamp(bloom+.095*sin(position.x+position.z+t),0.,1.);
    transformed.y-=.19*(1.-openness)*step(.49,uv.y);
    #include <project_vertex>`,
      )
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      `
   vec2 q=fract(vMapUv*2.0);
   float growth=clamp(bloom+.1*sin(weatherPos.x*2.+weatherPos.z),0.,1.);
   q.x=(q.x-.5)/mix(.22+.78*growth,1.,1.-smoothstep(.43,.71,q.y))+.5;
   if(q.x<0.||q.x>1.)discard;
   diffuseColor*=texture2D(map,(floor(vMapUv*2.)+q)*.5);
   `,
    )
  }
  let patches = []
  for (let ix = -6; ix < 13; ix++)
    for (let iz = -6; iz < 13; iz++) {
      let X = ix * 12,
        Z = iz * 12
      if (hypot(X + 6, Z + 6) > 77 && hypot(X - 85, Z + 11) > 68 && hypot(X + 6, Z - 92) > 62) continue
      let p = [],
        idx = [],
        c = [],
        uv = [],
        n = [],
        fp = [],
        fi = [],
        fu = [],
        fn = []
      for (let j = 0; j < (X > 60 || Z > 60 ? 340 : 745); j++) {
        let x = X + rand(0, 12),
          z = Z + rand(0, 12),
          y = soil(x, z)
        if (y < 0.12 || lotAt(x, z, 0.2) || bridge(x, z)) continue
        let t = trail(x, z)
        if (t < 0.16) continue
        let h = (0.39 + noise(x * 0.56, z * 0.56) * 0.135) * t * rand(0.66, 1.32)
        let color = grassColor(x, z).multiplyScalar(rand(0.69, 1.12))
        for (let k = 0; k < 4; k++) {
          let b = p.length / 3,
            r = rand(0, tau),
            dx = cos(r) * 0.039,
            dz = sin(r) * 0.039,
            H = h * rand(0.56, 1.24),
            xx = x + rand(-0.13, 0.13),
            zz = z + rand(-0.13, 0.13),
            base = soil(xx, zz)
          if (base < 0.1 || bridge(xx, zz)) continue
          p.push(
            xx - dx,
            soil(xx - dx, zz - dz) - 0.045,
            zz - dz,
            xx + dx,
            soil(xx + dx, zz + dz) - 0.045,
            zz + dz,
            xx + H * rand(-0.4, 0.7),
            base + H,
            zz + H * rand(-0.5, 0.5),
          )
          idx.push(b, b + 1, b + 2)
          uv.push(0, 0, 1, 0, 0.5, H * 3)
          n.push(0, 1, 0, 0, 1, 0, 0.1, 0.97, 0.15)
          for (let f of [0.46, 0.46, 1.49]) c.push(color.r * f, color.g * f, color.b * f)
        }
        let field = noise(x * 0.24, z * 0.24)
        if (rand() < (field > 0.24 ? 0.42 : 0.045) && t > 0.62) {
          let kind =
              rand() < 0.33 ? 0 : noise(12 + x * 0.14, z * 0.14) > 0.17 ? 3 : field > 0.51 ? 2 : 1,
            H = rand(0.22, 0.54) * t * (kind === 3 ? 1.46 : 1)
          let r = rand(0, tau)
          for (let i = 0; i < 2; i++) {
            let dx = cos(r) * H * 0.47,
              dz = sin(r) * H * 0.47,
              b = fp.length / 3
            for (let [u, w] of [
              [0, 0],
              [1, 0],
              [0, 1],
              [1, 1],
            ]) {
              fp.push(x + (u * 2 - 1) * dx, y - 0.04 + w * H, z + (u * 2 - 1) * dz)
              fu.push(
                ((kind % 2) + 0.002 + u * 0.996) * 0.5,
                (1 - Math.floor(kind / 2) + 0.002 + w * 0.996) * 0.5,
              )
              fn.push(0, 1, 0)
            }
            fi.push(b, b + 1, b + 2, b + 2, b + 1, b + 3)
            r += pi / 2
          }
        }
      }
      for (let [a, b, d, f, g, mat, limit] of [
        [p, idx, c, uv, n, bladeMat, 24],
        [fp, fi, null, fu, fn, bloomMat, 39],
      ])
        if (a.length) {
          let m = mesh(geometry(a, b, d, f, g), mat)
          m.layers.set(1)
          m.receiveShadow = true
          patches.push([m, X + 6, Z + 6, limit])
        }
    }
  return (x, z) => {
    for (let [m, a, b, r] of patches) m.visible = (x - a) ** 2 + (z - b) ** 2 < r * r
  }
}
