import { T, group, scene, Batch, grid, clock, col, sin, cos, pi, tau, noise } from './core.js'
import { seasons } from './climate.js'

const jade = 0x2a726e,
  brass = 0xe5ae53,
  ink = 0x293849
const leaf = grid(2, 4, (u, t) => [
  (u - 0.5) * sin(t * pi) ** 0.69,
  0.25 * sin(t * pi) + 0.06 * sin(u * pi),
  t,
  t < 0.35 ? 0x779859 : 0xffffff,
])
const petal = grid(3, 4, (u, t) => [
  (u - 0.5) * 0.78 * sin(t * pi) ** 0.56,
  0.32 * t * t + 0.11 * (1 - sin(u * pi)),
  t,
  t < 0.26 ? 0xc5728b : 0xffffff,
])

export function flower() {
  const b = new Batch()
  for (let j = 0; j < 12; j++) {
    const a = 2.4 * j,
      r = 0.183 - j * 0.006
    b.put(petal, 0, 0, 0, r, r, r, 0xffffff, a, -0.042 * j)
  }
  b.rock(0, 0.058, 0, 0.047, 0.047, 0.047, 0xffd04c)
  return b.finish(new T.Group()).geometry
}
export function sprig() {
  const b = new Batch()
  b.rod(0, 0, 0, 0, 0.47, 0, 0.011, 0x456a27, 0.57, 4)
  for (let j = 0; j < 8; j++) {
    const h = 0.28 - 0.014 * j
    b.put(leaf, 0, j * 0.046, 0, h * 0.6, h, h, j % 2 ? 0x66a832 : 0x367342, 2.4 * j, -0.03 * j)
  }
  return b.finish(new T.Group()).geometry
}

export function gardenGeometry(parent, blade, items, flowers = false) {
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    emissive: flowers ? 0x2f1526 : 0x051408,
  })
  mat.customProgramCacheKey = () => (flowers ? 'courtFlowers' : 'courtLeaves')
  mat.onBeforeCompile = (s) => {
    s.uniforms.time = clock
    s.vertexShader =
      'uniform float time;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
   vec3 transformed=position;
   float wave=sin(instanceMatrix[3].x*1.65+instanceMatrix[3].z*.81+time*2.);
   transformed.x+=wave*.069*${flowers ? '.47' : 'position.y'};
  `,
      )
  }
  const m = new T.InstancedMesh(blade, mat, items.length)
  const node = new T.Object3D()
  items.forEach(([x, y, z, r, a, shade, tilt], i) => {
    node.position.set(x, y, z)
    node.rotation.set(tilt, a, 0.14 * sin(i * 37), 'YXZ')
    node.scale.setScalar(r)
    node.updateMatrix()
    m.setMatrixAt(i, node.matrix)
    m.setColorAt(i, col(shade))
  })
  m.layers.set(1)
  parent.add(m)
}

// A pair of long, curling guardians in relief flanks the stair. Their
// silhouettes are picked out in brass on red and blue enamel.
function guardianPanel(b, x, z, side) {
  const dye = side < 0 ? 0xa12733 : 0x1c6487
  const X = (x) => side * x
  b.box(x, 1.42, z, 1.21, 2.64, 0.15, ink)
  b.box(x, 1.42, z + 0.089, 1.06, 2.51, 0.045, dye)
  for (let i of [-1, 1]) {
    b.box(x + i * 0.541, 1.42, z + 0.14, 0.034, 2.58, 0.03, brass)
    for (let j of [0.23, 2.61])
      b.box(x + i * 0.423, j, z + 0.14, 0.114, 0.114, 0.043, brass, 0, 0, pi / 4)
  }
  for (let i of [0, 1, 2]) {
    b.box(x, 0.1 + i * 0.093, z, 1.56 - i * 0.14, 0.127, 0.76 - i * 0.13, i === 1 ? brass : ink)
    b.box(x, 2.71 + i * 0.091, z, 1.42 - i * 0.153, 0.093, 0.46 - i * 0.061, i === 1 ? brass : ink)
  }
  const point = (t) => [x + X(0.344 * sin(t * tau * 1.44 + 0.46)), 0.32 + 1.74 * t, z + 0.136]
  for (let j = 0; j < 36; j++) {
    const t = j / 36,
      [a, y, w] = point(t)
    const r = 0.014 + 0.069 * t
    b.rod(a, y, w, ...point(t + 1 / 36), r, brass, 1, 6)
    if (j % 2 === 1) b.rod(a, y, w, a + X(r * 1.7), y + r * 1.9, w, 0.041, 0xffdb80, 0.02, 4)
  }
  const [a, y, w] = point(1)
  b.rock(a, y, w, 0.181, 0.116, 0.097, brass)
  b.rock(a - X(0.15), y - 0.038, w, 0.141, 0.081, 0.069, brass)
  b.rock(a - X(0.058), y + 0.038, w + 0.079, 0.032, 0.032, 0.034, ink)
  for (const i of [0, 1])
    b.rod(a + X(i * 0.113), y, w, a + X(0.15 + i * 0.13), y + 0.24 + 0.08 * i, w, 0.046, brass, 0.06)
  b.rock(a - X(0.326), y - 0.169, w, 0.075, 0.075, 0.067, 0xffe6ab)
}

export function dragonCourt() {
  const court = group(scene, -39, 26, -100)
  const b = new Batch(),
    flowers = [],
    leaves = []
  // Preserve the route through the courtyard and to both waterfall landings.
  for (let j = 0; j < 13; j++) {
    const z = 6.43 + j * 0.869
    for (let i = -2; i <= 2; i++) {
      b.box(i * 0.955, 0.003, z, 0.943, 0.034, 0.855, [0xd9c7a9, 0xf1dbb9, 0xe6d3b1][(i + j + 3) % 3])
    }
    for (let sign of [-1, 1]) {
      b.box(sign * 2.17, 0.022, z, 0.344, 0.033, 0.867, jade)
      b.box(sign * 2.17, 0.046, z, 0.182, 0.014, 0.182, brass, pi / 4)
      for (const d of [-1, 1]) b.box(sign * 2.17 + d * 0.17, 0.043, z, 0.032, 0.013, 0.867, brass)
    }
  }
  for (const s of [-1, 1]) {
    guardianPanel(b, s * 3.66, 7.14, s)
    for (let j = 0; j < 14; j++) {
      const z = 7.2 + 0.58 * j
      b.box(s * 2.98, 0.098, z, 0.21, 0.196, 0.565, j % 2 ? ink : jade)
      b.box(s * 2.98, 0.21, z, 0.25, 0.038, 0.565, brass)
    }
    for (let j = 0; j < 11; j++)
      for (let k = -1; k <= 1; k++) {
        b.box(
          s * (2.83 + j * 0.804),
          0.002,
          8.42 + k * 0.69,
          0.789,
          0.044,
          0.675,
          j % 2 ? 0xb2b8a6 : 0xa8aa98,
        )
      }
    for (let j = 0; j < 22; j++) {
      const a = j * 0.276
      b.box(s * 11 + 0.086 * sin(a), 0.003, 6.24 + 0.115 * j, 2.5, 0.038, 0.107, 0xbaa588)
    }
  }
  const disc = new T.CircleGeometry(1, 60)
  for (let k = 0; k < 3; k++) {
    const r = 1.81 - 0.078 * k
    b.put(disc, 0, 0.034 + 0.004 * k, 11.64, r, r, r, [ink, brass, jade][k], 0, -pi / 2)
  }
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16
    b.put(
      leaf,
      0.22 * sin(a),
      0.056,
      11.64 + 0.22 * cos(a),
      0.391,
      0.043,
      i % 2 ? 1.36 : 1.02,
      i % 2 ? brass : 0xffecba,
      a,
    )
  }
  b.put(disc, 0, 0.058, 11.64, 0.257, 0.257, 0.257, brass, 0, -pi / 2)
  const colors = [0xff6888, 0xff93c3, 0xffedd8, 0xffb645, 0xd497ff, 0xff4e69]
  let seed = 7459
  const r = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function plant(x, y, z, scale, tint, tilt = 0) {
    const a = tau * r()
    leaves.push([x, y, z, scale, a, 0xffffff, tilt])
    flowers.push([
      x + 0.47 * scale * sin(tilt) * sin(a),
      y + 0.46 * scale * cos(tilt),
      z + 0.47 * scale * sin(tilt) * cos(a),
      scale,
      a,
      tint,
      tilt + 0.52 * r(),
    ])
  }
  for (let i = 0; i < 3800; i++) {
    const x = 35 * r() - 17.5,
      z = 35 * r() - 17.5,
      d = Math.hypot(x, z),
      u = Math.abs(x)
    if (
      d > 17.7 ||
      u < 3 ||
      (z < 6.39 && u < 6.38) ||
      (Math.abs(u - 11) < 4.55 && z < 6.59 && z > -2.52)
    )
      continue
    if ((z > 7.11 && z < 9.56 && u < 12.59) || (Math.abs(u - 11) < 1.54 && z < 8.12 && z > 6)) continue
    if (z > 13 && u > 5 && u < 10) continue
    if (z < 5 && d < 15.2) continue
    const scale = 0.43 + r() * 0.97
    const k = Math.floor(Math.abs(noise(x * 0.47, z * 0.4) + 1) * 2.9) % colors.length
    if (i % 3) plant(x, 0.008, z, scale, colors[k])
    else leaves.push([x, 0, z, scale * 1.31, r() * tau, 0xb4ec80, 0])
  }
  // Cascades of wisteria on the outer balconies and creeping vines
  // around the lip of the island.
  for (const s of [-1, 1]) {
    for (let level = 1; level <= 4; level++) {
      const y = (level * 4.14 + 0.58) * 1.79
      b.box(s * 3.94, y, 5.88, 3.37, 0.45, 0.53, ink)
      b.box(s * 3.94, y + 0.21, 5.88, 3.43, 0.086, 0.58, brass)
      for (let j = 0; j < 26; j++) {
        const x = s * (2.37 + j * 0.123)
        plant(x, y + 0.18, 5.9, 0.61 + 0.49 * r(), colors[(level + j) % 6], 0.22)
        const n = 1 + Math.floor(8 * r())
        for (let k = 0; k < n; k++) {
          const scale = 0.21 * (1 - (0.74 * k) / n)
          b.rock(
            x + 0.05 * sin(k * 2),
            y + 0.17 - k * 0.15,
            6.19,
            scale,
            0.19,
            scale,
            k < 2 ? 0x548a34 : k % 3 ? 0xc483ec : 0xf7baff,
          )
        }
      }
    }
  }
  for (let i = 0; i < 120; i++) {
    const a = (tau * i) / 120
    if (cos(a) > 0.69) continue
    for (let j = 0; j < 12; j++) {
      const A = a + 0.008 * sin(j)
      b.put(
        leaf,
        18.11 * sin(A),
        -0.195 * j,
        18.11 * cos(A),
        0.52,
        0.42,
        0.59,
        j % 3 ? 0x4e954f : 0x91bc46,
        A + 0.64 * sin(j * 2.36),
        0.56,
      )
      if (j % 4 === 1)
        flowers.push([18.33 * sin(A), -0.195 * j, 18.33 * cos(A), 1.17, A, colors[i % 6], 1.39])
    }
  }
  b.finish(
    court,
    seasons(new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }), 'halls'),
    false,
  )
  gardenGeometry(court, flower(), flowers, true)
  gardenGeometry(court, sprig(), leaves)
  return court
}
