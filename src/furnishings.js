// Small objects share one mesh per arrangement, including their painted details.
// All coordinates are in the room's local space, above the supporting surface.
import { T, Batch, grid, pi, tau, sin, cos, v, col } from './core.js'

const gilt = 0xeab052,
  honey = 0xffdb81,
  bronze = 0x84502b,
  ebony = 0x341926
const porcelain = new T.MeshPhongMaterial({
  vertexColors: true,
  side: T.DoubleSide,
  shininess: 46,
  specular: 0x796350,
  emissive: 0x100608,
})
const cabinet = new Map()
function piece(key, build) {
  if (!cabinet.has(key)) {
    const b = new Batch()
    build(b)
    const part = b.finish(new T.Group(), porcelain, false)
    cabinet.set(key, part.geometry)
  }
  return new T.Mesh(cabinet.get(key), porcelain)
}
function display(parent, key, build, x, y, z, size = 1, angle = 0) {
  const part = piece(key, build)
  part.position.set(x, y, z)
  part.rotation.y = angle
  part.scale.setScalar(size)
  parent.add(part)
}
const sphere = new T.SphereGeometry(1, 10, 7)
const hoop = new T.TorusGeometry(1, 0.055, 6, 32)
const horizontal = new T.TorusGeometry(1, 0.034, 6, 36).rotateX(pi / 2)
const turned = (path, n = 36) =>
  new T.LatheGeometry(
    path.map((pair) => new T.Vector2(...pair)),
    n,
  )
function lip(b, y, r, c = gilt, x = 0, z = 0) {
  b.put(horizontal, x, y, z, r, r, r, c)
}
const bud = grid(6, 6, (u, t) => {
  const edge = u * 2 - 1,
    width = Math.pow(sin(t * pi), 0.48)
  return [
    0.55 * edge * width * (0.57 + t),
    0.14 * sin(t * pi) + 0.32 * t * t + 0.143 * edge * edge * width + 0.055 * cos(13 * u) * t ** 3,
    t - 0.065 * Math.cos(2 * pi * u) * t ** 4,
    col(0x982443).lerp(col(0xfff6e8), Math.sqrt(t)),
  ]
})
const leaf = grid(4, 6, (u, t) => {
  const s = 2 * u - 1,
    f = Math.pow(sin(t * pi), 0.77)
  return [
    s * f * 0.235,
    0.24 * sin(t * pi) - 0.12 * t * t - 0.076 * Math.abs(s) * f,
    t,
    s === 0 ? 0xcae396 : t > 0.6 ? 0x79af63 : 0x32634c,
  ]
})
const styles = [
  [0x207a78, 0xff5c83, 0xffd4ae],
  [0x285084, 0xffefe2, 0xff8baf],
  [0x923b50, 0xffae54, 0xffe5cc],
  [0x57396c, 0xd2b0ff, 0xff8ba2],
  [0x214869, 0xf4eee3, 0x99cafa],
]
function peony(b, base, n, r, tint) {
  const axis = new T.Quaternion().setFromUnitVectors(v(0, 1, 0), n)
  function place(g, x, y, z, w, h, d, c, yaw = 0, pitch = 0) {
    const p = v(x, y, z).applyQuaternion(axis).add(base)
    const q = axis.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, 0, 'YXZ')))
    b.put(g, p.x, p.y, p.z, w, h, d, c, q)
  }
  for (let layer = 0; layer < 3; layer++) {
    const count = 8 - layer * 2
    for (let k = 0; k < count; k++) {
      const a = (k * tau) / count + layer * 0.51
      const size = r * (1 - 0.185 * layer) * (0.96 + 0.06 * sin(4 * k))
      place(
        bud,
        0,
        0.035 * r * layer,
        0,
        0.74 * size,
        size,
        size,
        tint,
        a,
        -0.25 * layer + 0.09 * sin(a * 4),
      )
    }
  }
  place(sphere, 0, 0.32 * r, 0, 0.19 * r, 0.19 * r, 0.19 * r, 0xffae28)
  for (let k = 0; k < 8; k++) {
    const a = (k * tau) / 8
    place(
      sphere,
      0.17 * r * cos(a),
      r * (0.5 + 0.07 * sin(3 * a)),
      0.17 * r * sin(a),
      0.054 * r,
      0.105 * r,
      0.054 * r,
      honey,
    )
  }
}
function arrangement(b, id, distant = false) {
  const [glaze, c1, c2] = styles[id]
  // The vessel narrows at the neck and returns inside to a recessed waterline.
  const body = turned([
    [0.098, 0.019],
    [0.126, 0.031],
    [0.133, 0.073],
    [0.177, 0.142],
    [0.196, 0.213],
    [0.199, 0.285],
    [0.193, 0.335],
    [0.172, 0.377],
    [0.125, 0.425],
    [0.092, 0.447],
    [0.08, 0.477],
    [0.079, 0.548],
    [0.1, 0.574],
    [0.1, 0.599],
    [0.083, 0.6],
    [0.073, 0.566],
    [0.063, 0.49],
  ])
  b.put(body, 0, 0, 0, 1, 1, 1, glaze)
  b.rod(0, 0, 0, 0, 0.024, 0, 0.124, ebony, 1, 32)
  b.rod(0, 0.526, 0, 0, 0.534, 0, 0.075, 0x102c35, 1, 24)
  if (!distant) {
    for (const [y, r] of [
      [0.03, 0.128],
      [0.143, 0.178],
      [0.155, 0.182],
      [0.342, 0.191],
      [0.356, 0.185],
      [0.47, 0.085],
      [0.539, 0.08],
      [0.583, 0.102],
      [0.603, 0.098],
    ])
      lip(b, y, r)
    for (let j = 0; j < 12; j++) {
      const a = (tau * j) / 12,
        x = sin(a),
        z = cos(a)
      b.put(sphere, 0.198 * x, 0.252, 0.198 * z, 0.038, 0.074, 0.006, j % 2 ? gilt : 0xf8dca1, a)
      b.put(sphere, 0.204 * x, 0.252, 0.204 * z, 0.028, 0.059, 0.004, glaze, a)
      b.put(sphere, 0.21 * x, 0.25, 0.21 * z, 0.01, 0.026, 0.004, honey, a)
      b.put(sphere, 0.158 * x, 0.389, 0.158 * z, 0.016, 0.024, 0.007, gilt, a, -0.8)
    }
  }
  for (let j = 0; j < 9; j++) {
    const a = j * 2.4 + id,
      dx = sin(a),
      dz = cos(a)
    const reach = j === 0 ? 0.032 : j < 4 ? 0.174 : 0.306
    const h = (j === 0 ? 1.32 : j < 4 ? 1.135 : 0.943) + 0.072 * sin(j * 7.35 + id)
    const stem = (t) =>
      v(
        dx * reach * (0.08 + 0.92 * t ** 1.56),
        0.54 + (h - 0.54) * t,
        dz * reach * (0.08 + 0.92 * t ** 1.56),
      )
    if (distant) {
      const p = stem(1)
      b.rod(0, 0.56, 0, p.x, p.y, p.z, 0.013, 0x497634, 1, 4)
      b.rock(p.x, p.y, p.z, 0.116, 0.091, 0.105, j % 3 ? c1 : c2)
      const q = stem(0.54)
      b.put(leaf, q.x, q.y, q.z, 0.21, 0.21, 0.21, 0x99b95e, a, -0.35)
      continue
    }
    for (let k = 0; k < 5; k++) {
      const p = stem(k / 5),
        q = stem((k + 1) / 5)
      b.rod(p.x, p.y, p.z, q.x, q.y, q.z, 0.009 - k * 0.001, 0x436341, 0.83, 5)
    }
    for (let k = 0; k < 3; k++) {
      const p = stem(0.29 + 0.21 * k),
        r = 0.23 - 0.035 * k
      b.put(leaf, p.x, p.y, p.z, r, r, r, k === 0 ? 0x73b297 : 0xc1d67f, a + (k - 1) * 0.86, -0.22 * k)
    }
    const p = stem(1)
    if (j === 8 || j === 3) {
      b.put(sphere, p.x, p.y, p.z, 0.044, 0.069, 0.044, c2, a, 0.48)
      for (let k = 0; k < 4; k++)
        b.put(leaf, p.x, p.y - 0.068, p.z, 0.08, 0.096, 0.076, 0x74a24c, (k * pi) / 2, -0.97)
    } else
      peony(
        b,
        p,
        v(dx * 0.68, j < 4 ? 0.93 : 0.53, dz * 0.72 + 0.37).normalize(),
        j === 0 ? 0.16 : 0.123 + 0.015 * cos(j),
        j % 3 ? c1 : c2,
      )
  }
}
export function vase(parent, x, y, z, size, palette, angle = 0) {
  const lod = new T.LOD()
  lod.position.set(x, y, z)
  lod.rotation.y = angle
  lod.scale.setScalar(size)
  lod.addLevel(
    piece('flowers' + palette, (b) => arrangement(b, palette)),
    0,
  )
  lod.addLevel(
    piece('distant' + palette, (b) => arrangement(b, palette, true)),
    10,
    0.12,
  )
  parent.add(lod)
}
export function drawer(b, x, y, z, w, h) {
  for (const sign of [-1, 1]) {
    b.box(x + sign * 0.418 * w, y, z, 0.009, h * 0.81, 0.006, bronze)
    b.box(x, y + sign * 0.395 * h, z, w * 0.85, 0.008, 0.006, bronze)
    for (const vert of [-1, 1])
      b.box(
        x + sign * 0.361 * w,
        y + vert * 0.32 * h,
        z + 0.006,
        0.033,
        0.033,
        0.009,
        gilt,
        0,
        0,
        pi / 4,
      )
  }
  b.box(x, y, z + 0.009, 0.084, 0.084, 0.019, bronze, 0, 0, pi / 4)
  b.put(sphere, x, y, z + 0.026, 0.032, 0.032, 0.022, honey)
  b.put(hoop, x, y - 0.042, z + 0.048, 0.052, 0.052, 0.096, gilt, 0, -0.22)
}
export function tea(parent, x, y, z) {
  display(
    parent,
    'tea',
    (b) => {
      const glaze = 0x55a39c
      b.box(0, 0.008, 0, 1.22, 0.018, 0.51, ebony)
      for (let s of [-1, 1]) {
        b.box(0, 0.019, 0.241 * s, 1.19, 0.012, 0.009, gilt)
        b.box(s * 0.59, 0.019, 0, 0.009, 0.012, 0.48, gilt)
        const a = s * 0.45
        b.rod(a, 0.016, 0, a, 0.039, 0, 0.133, glaze, 1.1, 32)
        lip(b, 0.04, 0.145, gilt, a)
        b.put(
          turned([
            [0.038, 0],
            [0.057, 0.012],
            [0.088, 0.087],
            [0.093, 0.117],
            [0.085, 0.12],
            [0.074, 0.09],
          ]),
          a,
          0.04,
          0,
          1,
          1,
          1,
          0xffebcb,
        )
        b.rod(a, 0.128, 0, a, 0.142, 0, 0.078, 0x8e4212, 1, 32)
        lip(b, 0.158, 0.09, gilt, a)
        lip(b, 0.116, 0.083, 0x366778, a)
      }
      b.put(
        turned([
          [0.11, 0.02],
          [0.146, 0.045],
          [0.191, 0.128],
          [0.188, 0.205],
          [0.138, 0.266],
          [0.099, 0.278],
        ]),
        0,
        0,
        0,
        1,
        1,
        1,
        glaze,
      )
      b.put(sphere, 0, 0.275, 0, 0.118, 0.032, 0.118, 0x236679)
      b.put(sphere, 0, 0.324, 0, 0.029, 0.025, 0.029, gilt)
      b.put(new T.TorusGeometry(0.102, 0.02, 8, 28), -0.18, 0.17, 0, 0.93, 1, 1, 0x235759)
      b.rod(0.11, 0.119, 0, 0.225, 0.171, 0, 0.063, glaze, 0.65, 20)
      b.rod(0.222, 0.17, 0, 0.29, 0.27, 0, 0.042, glaze, 0.69, 20)
      b.rod(0.284, 0.262, 0, 0.299, 0.281, 0, 0.032, gilt, 1.18, 20)
      for (const [y, r] of [
        [0.039, 0.144],
        [0.13, 0.191],
        [0.205, 0.189],
        [0.276, 0.121],
      ])
        lip(b, y, r)
      for (let j = 0; j < 16; j++)
        b.put(
          sphere,
          0.19 * cos((j * pi) / 8),
          0.166,
          0.19 * sin((j * pi) / 8),
          0.012,
          0.021,
          0.012,
          honey,
        )
    },
    x,
    y,
    z,
  )
}

// A cloth runner, a pair of votive lamps and hand-bound books on the altar.
export function altar(b, x, y, z, theme) {
  const silk = [0x98303b, 0x264e68, 0x29867b, 0x603449, 0x344485][theme]
  b.box(x, y + 0.005, z, 1.42, 0.009, 0.61, silk)
  for (const side of [-1, 1]) {
    b.box(x, y + 0.012, z + side * 0.277, 1.41, 0.005, 0.009, gilt)
    b.box(x + side * 0.66, y + 0.012, z, 0.009, 0.005, 0.56, gilt)
    const a = x + side * 0.541
    for (let j = 0; j < 6; j++) b.box(a, y + 0.019, z, 0.021, 0.009, 0.258, bronze, (pi * j) / 6)
    b.rod(a, y + 0.015, z, a, y + 0.044, z, 0.112, gilt, 0.7, 20)
    b.rod(a, y + 0.044, z, a, y + 0.136, z, 0.052, bronze, 0.69, 16)
    b.rod(a, y + 0.136, z, a, y + 0.177, z, 0.039, gilt, 2.6, 18)
    b.rod(a, y + 0.176, z, a, y + 0.196, z, 0.101, honey, 1, 20)
    b.rod(a, y + 0.196, z, a, y + 0.262, z, 0.046, 0xffe6a3, 1, 16)
    b.put(sphere, a, y + 0.31, z, 0.024, 0.061, 0.025, 0xfff4c5, 0, 0, -0.11)
  }
  for (let j = 0; j < 2; j++) {
    const Y = y + 0.017 + 0.058 * j,
      q = x - 0.025 * j,
      color = j ? 0x762435 : 0x174951
    b.box(q, Y + 0.029, z, 0.573, 0.046, 0.335, 0xe9cba1)
    for (let h of [0.003, 0.055]) b.box(q, Y + h, z, 0.59, 0.006, 0.359, color)
    b.box(q, Y + 0.029, z + 0.171, 0.587, 0.049, 0.014, color)
    for (let s of [-1, 1]) {
      b.box(q + 0.218 * s, Y + 0.03, z + 0.18, 0.011, 0.059, 0.008, gilt)
      b.box(q + 0.218 * s, Y + 0.059, z, 0.011, 0.004, 0.36, honey)
    }
    b.box(q, Y + 0.03, z + 0.181, 0.16, 0.021, 0.008, gilt)
  }
}

// A superellipsoid gives the cushions curved corners and a compressed seam.
const soft = (t, k) => Math.sign(t) * Math.abs(t) ** k
const pillow = grid(44, 20, (u, t) => {
  const a = u * tau,
    b = (t - 0.5) * pi,
    r = soft(cos(b), 0.43) * (1 - 0.052 * Math.exp(-b * b * 47))
  const x = r * soft(cos(a), 0.45),
    z = r * soft(sin(a), 0.45)
  const hem = Math.abs(t - 0.5)
  return [
    x,
    soft(sin(b), 0.72) - 0.17 * Math.exp(-12 * (x * x + z * z)) * t,
    z,
    hem < 0.01 ? 0xffca70 : hem < 0.1 ? 0x6b1731 : 0xae2941,
  ]
})
export function cushion(b, x, z) {
  b.put(pillow, x, 0.487, z, 0.315, 0.088, 0.335, 0xffffff)
  b.put(sphere, x, 0.561, z, 0.028, 0.009, 0.028, gilt)
  for (let k = 0; k < 8; k++) {
    const a = (tau * k) / 8
    b.put(sphere, x + 0.067 * sin(a), 0.565, z + 0.067 * cos(a), 0.012, 0.004, 0.031, 0xe7a058, a)
  }
}
export function wallPanels(b, theme) {
  const inlay = [0x30685e, 0x213c56, 0x952b37][theme]
  for (let side of [-1, 1]) {
    const x = side * 1.85
    b.box(x, 1.631, -2.725, 1.316, 2.352, 0.046, ebony)
    b.box(x, 1.708, -2.68, 1.167, 2.016, 0.054, inlay)
    for (let k = -5; k <= 5; k++) b.box(x + k * 0.107, 1.69, -2.64, 0.022, 1.969, 0.032, 0x69302a)
    for (let k of [-1, 1]) {
      b.box(x + 0.564 * k, 1.704, -2.617, 0.014, 2, 0.015, gilt)
      b.box(x, 1.704 + k * 0.99, -2.617, 1.144, 0.014, 0.015, gilt)
    }
    b.put(hoop, x, 1.411, -2.596, 0.385, 0.385, 0.235, gilt)
    for (let i = 0; i < 8; i++) {
      const a = (tau * i) / 8
      b.put(
        sphere,
        x + 0.181 * sin(a),
        1.411 + 0.181 * cos(a),
        -2.58,
        0.049,
        0.158,
        0.012,
        i % 2 ? 0xefa655 : 0xf7d098,
        0,
        0,
        -a,
      )
    }
    b.put(sphere, x, 1.411, -2.568, 0.061, 0.061, 0.028, honey)
    b.box(side * 2.61, 1.65, -2.68, 0.102, 2.54, 0.101, ebony)
  }
}
