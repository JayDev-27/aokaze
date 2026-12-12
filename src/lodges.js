import { T, scene, Batch, group, grid, tau, pi, sin, cos, hypot } from './core.js'
import { locate, lodgeRadius, step, rangeHeight, region } from './range.js'

export const sites = Array.from({ length: 8 }, (_, i) => {
  const [x, z] = locate(i, lodgeRadius)
  return { i, x, z, y: rangeHeight(x, z), c: cos(i * step), s: sin(i * step) }
})
function local(site, x, z) {
  const dx = x - site.x,
    dz = z - site.z
  return [dx * site.c + dz * site.s, -dx * site.s + dz * site.c]
}
function nearby(x, z) {
  const site = sites[region(x, z)]
  return site && Math.abs(x - site.x) < 7 && Math.abs(z - site.z) < 7 ? site : null
}
function rooftop(i, u, w) {
  const r = hypot(u, w)
  const gable = 1 - Math.abs(u) / 4
  switch (i) {
    case 0:
      return u < -1.6 && u > -2.5 && Math.abs(w + 1.46) < 0.5 ? 7.55 : 3.8 + 3.43 * gable
    case 1:
      return r < 1 ? 9.67 : 4.86 + 2.65 * Math.sqrt(Math.max(0, 1 - (r / 3.41) ** 2))
    case 2:
      return Math.max(3.56, 10.27 - 1.47 * (Math.abs(u) + Math.abs(w)))
    case 3:
      return 10.9 - 0.58 * r
    case 4:
      return r > 2.82 ? 3.56 : 9.6 - 0.77 * r
    case 5:
      return Math.max(3.56, 7.28 - 0.84 * Math.max(Math.abs(u), Math.abs(w)))
    case 6:
      return Math.abs(u) > 2.38 && Math.abs(w) > 2 ? 6.7 : Math.max(3.56, 8.13 - 1.32 * r)
    default:
      return hypot(Math.abs(u) - 2.38, w) < 0.9 ? (u < 0 ? 7 : 8.5) : 3.8 + 1.65 * gable
  }
}
export function lodgeCamera(p, eye, dx, dy, dz, d) {
  const site = sites[region(p.x, p.z)]
  if (!site || hypot(p.x - site.x, p.z - site.z) > d + 6) return d
  for (let l = 0.14; l < d; l += 0.09) {
    const [u, w] = local(site, p.x + dx * l, p.z + dz * l)
    const a = Math.abs(u),
      h = eye + dy * l - site.y
    if (
      a < 3.59 &&
      Math.abs(w) < 3.19 &&
      h < rooftop(site.i, u, w) + 0.12 &&
      (a > 3.02 || w < -2.31 || (w > 2.61 && (a > 1.22 || h > 2.74)) || h > 3.2 || h < 0.27)
    )
      return Math.max(0.15, l - 0.13)
  }
  return d
}
export function lodgeFloor(x, z, y, floor) {
  const site = nearby(x, z)
  if (!site) return floor
  const [u, w] = local(site, x, z)
  if (Math.abs(u) > 3.62 || Math.abs(w) > 3.15) return floor
  return site.y + (y >= site.y + 3.13 ? rooftop(site.i, u, w) : 0.19)
}
export function lodgeMove(p, x, z) {
  const site = nearby(x, z)
  if (!site) return [x, z]
  const [u, w] = local(site, p.x, p.z),
    [X, Z] = local(site, x, z)
  const high = p.y >= site.y + 3.13
  const blocked = (a, b) => {
    if (high)
      return Math.abs(a) < 3.62 && Math.abs(b) < 3.15 && p.y < site.y + rooftop(site.i, a, b) - 0.44
    if (Math.abs(a) > 3.68 || Math.abs(b) > 3.24) return false
    if (p.y > site.y + 1.23 && (Math.abs(u) > 3.68 || Math.abs(w) > 3.24)) return true
    return (
      Math.abs(a) > 2.85 ||
      b < -2.23 ||
      (b > 2.55 && Math.abs(a) > 1.16) ||
      (b < -1.19 && Math.abs(a) < 1.45)
    )
  }
  // The roof is a tall landmark. Keep gliders outside its footprint.
  const a = blocked(X, w) ? u : X
  const b = blocked(a, Z) ? w : Z
  return [site.x + a * site.c - b * site.s, site.z + a * site.s + b * site.c]
}
export function lodgeCeiling(p, height) {
  const site = nearby(p.x, p.z)
  if (!site || p.y >= site.y + 3.13) return Infinity
  const [x, z] = local(site, p.x, p.z)
  return Math.abs(x) < 3.65 && Math.abs(z) < 3.2 ? site.y + 3.27 - height : Infinity
}

const wood = 0x613428,
  gold = 0xf2bc63,
  glow = 0xffdf86
const themes = [
  [0x72432d, 0x324361, 0xf2fcff],
  [0xe4d2b2, 0x275073, 0x94e8de],
  [0x8a3623, 0x1a444c, 0xf2bb6e],
  [0x854528, 0x27624d, 0xacc948],
  [0xffe3b8, 0xb6412d, 0xffc052],
  [0x783124, 0x373448, 0xef7350],
  [0xefbe76, 0x0d7387, 0xffdf8d],
  [0x514459, 0x262039, 0xfe6724],
]
const drum = new T.CylinderGeometry(1, 1, 1, 24)
const orb = new T.SphereGeometry(1, 24, 14)
const ring = new T.TorusGeometry(1, 0.064, 8, 44)
const glass = new T.MeshBasicMaterial({ vertexColors: true })
function cap(b, y, r, h, color, n = 24) {
  const g = new T.CylinderGeometry(0.08, r, h, n)
  b.put(g, 0, y + h * 0.5, 0, 1, 1, 1, color)
}
function gable(b, y, pitch, shade, edge) {
  const angle = Math.atan(pitch / 4),
    run = hypot(4, pitch)
  for (const s of [-1, 1]) {
    b.box(2 * s, y + pitch * 0.5, 0, run + 0.24, 0.22, 7.6, shade, 0, 0, -s * angle)
    for (let j = -9; j <= 9; j++)
      b.box(2 * s, y + pitch * 0.5 + 0.14, j * 0.39, run + 0.15, 0.13, 0.08, edge, 0, 0, -s * angle)
    for (const z of [-3.85, 3.85]) {
      b.box(2 * s, y + pitch * 0.5, z, run + 0.33, 0.23, 0.19, wood, 0, 0, -s * angle)
      b.rod(0, y, z, s * 2.38, y + pitch * 0.4, z, 0.082, gold)
    }
  }
  b.box(0, y + pitch + 0.14, 0, 0.29, 0.26, 8.1, edge)
  for (let j = -14; j <= 14; j++) {
    const h = pitch * (1 - Math.abs(j) / 15)
    for (const s of [-1, 1]) b.box(j * 0.25, y + h * 0.5, s * 2.74, 0.25, h, 0.18, wood)
    if (j % 3 === 0) b.box(j * 0.25, y + h * 0.5, 2.85, 0.046, h, 0.05, gold)
  }
  b.put(ring, 0, y + 0.41 * pitch, 2.96, 0.21 * pitch, 0.21 * pitch, 0.18, gold)
  b.put(orb, 0, y + 0.41 * pitch, 2.96, 0.18 * pitch, 0.18 * pitch, 0.06, glow)
}
function tower(b, y, r, h, color) {
  b.put(drum, 0, y + h * 0.5, 0, r, h, r, color)
  for (const t of [0, 0.94]) b.put(drum, 0, y + t * h, 0, r + 0.12, 0.2, r + 0.12, gold)
  for (let n = 0; n < 12; n++) {
    const a = (n * tau) / 12
    b.box(r * sin(a), y + h * 0.51, r * cos(a), 0.31, h * 0.47, 0.1, glow, a)
  }
}
function roof(b, i, slate, trim, lit, motion) {
  const y = 3.55
  if (i === 0) {
    gable(b, y, 3.43, trim, 0xc5e4fb)
    b.box(-2, 5.25, -1.46, 0.76, 4.35, 0.85, 0x66565a)
    b.box(-2, 7.44, -1.46, 0.92, 0.21, 1.02, trim)
    for (const s of [-1, 1])
      for (let j = 0; j < 16; j++) {
        const h = 0.15 + 0.48 * Math.abs(sin(j * 11))
        b.rod(4 * s, 3.64, j * 0.46 - 3.4, 4 * s, 3.64 - h, j * 0.46 - 3.4, 0.086, 0xa2e4ff, 0.035)
      }
  } else if (i === 1) {
    tower(b, y, 3.28, 1.37, slate)
    b.put(orb, 0, 4.86, 0, 3.41, 2.62, 3.41, trim)
    for (let k = 0; k < 8; k++) b.put(ring, 0, 4.84, 0, 3.37, 2.64, 0.42, gold, (k * pi) / 8)
    b.put(drum, 0, 7.5, 0, 0.64, 0.24, 0.64, gold)
    for (let k = 0; k < 3; k++)
      motion.put(ring, 0, 0, 0, 1.06, 1.06, 1.06, gold, (k * pi) / 3, 0.44 * k)
    motion.put(orb, 0, 0, 0, 0.41, 0.41, 0.41, 0x89e7ff)
  } else if (i === 2) {
    for (let k = 0; k < 3; k++) {
      const h = y + k * 1.62,
        r = 4.92 - k * 0.9
      tower(b, h, r * 0.46, 0.91, wood)
      cap(b, h + 0.74, r, 1.39, slate, 4)
      for (let j = 0; j < 4; j++) {
        const a = (j * pi) / 2
        b.rod(0, h + 2.1, 0, sin(a) * r, h + 0.76, cos(a) * r, 0.08, trim)
        b.rod(
          sin(a) * r,
          h + 0.76,
          cos(a) * r,
          sin(a) * (r + 0.21),
          h + 1.27,
          cos(a) * (r + 0.21),
          0.1,
          gold,
          0.11,
        )
      }
    }
    b.rod(0, 8.83, 0, 0, 10.27, 0, 0.21, gold, 0.04)
  } else if (i === 3) {
    b.rod(0, 3.4, -1.2, 0.39, 8.4, -1.2, 1.18, wood, 0.62, 11)
    for (let k = 0; k < 26; k++) {
      const a = k * 2.4,
        r = 1 + 3.32 * Math.abs(sin(k * 7))
      const x = r * sin(a),
        z = r * cos(a),
        h = 9.3 - r * 0.86 + 0.53 * sin(3 * k)
      b.rod(0.19, 4.07, -1.19, x, h, z, 0.24, wood, 0.27)
      b.put(orb, x, h + 0.45, z, 1.38, 0.91, 1.38, slate)
      if (k % 3 === 0) {
        b.rod(x, h, z, x, h - 1.58, z, 0.026, wood)
        lit.put(orb, x, h - 1.62, z, 0.15, 0.29, 0.15, glow)
      }
    }
    cap(b, 3.56, 4.6, 1.41, slate, 10)
  } else if (i === 4) {
    tower(b, y, 2.28, 3.89, 0xe4c89a)
    cap(b, 7.38, 2.82, 2.18, slate)
    motion.put(drum, 0, 0, 0, 0.43, 0.55, 0.43, gold, 0, pi / 2)
    for (let j = 0; j < 4; j++) {
      const a = (j * pi) / 2
      motion.box(2.32 * cos(a), 2.32 * sin(a), 0, 4.64, 0.136, 0.18, wood, 0, 0, a)
      for (let n = 0; n < 8; n++) {
        const r = 1.41 + n * 0.41
        motion.box(
          r * cos(a) - 0.43 * sin(a),
          r * sin(a) + 0.43 * cos(a),
          0,
          0.366,
          0.78,
          0.09,
          n === 6 ? slate : 0xfff0bc,
          0,
          0,
          a,
        )
      }
    }
  } else if (i === 5) {
    for (let j = 0; j < 2; j++) {
      const w = 4.32 - j * 1.47
      const g = grid(28, 8, (u, t) => {
        const a = tau * u,
          r = (w * (1 - 0.86 * t)) / Math.max(Math.abs(cos(a)), Math.abs(sin(a)))
        return [
          r * sin(a),
          t ** 1.6 * 1.94 + 0.41 * (1 - t) ** 3 * (1 - cos(4 * a)),
          r * cos(a),
          t < 0.12 ? gold : slate,
        ]
      })
      b.put(g, 0, y + j * 1.31, 0, 1, 1, 1, 0xffffff)
      b.box(0, y + j * 1.31, 0, w * 1.76, 0.16, w * 1.76, wood)
    }
    b.put(orb, 0, 6.96, 0, 0.31, 0.46, 0.31, gold)
  } else if (i === 6) {
    b.put(orb, 0, 3.62, 0, 3.27, 3.04, 3.27, slate)
    for (let n = 0; n < 4; n++) {
      const x = n % 2 ? 3 : -3,
        z = n < 2 ? 2.52 : -2.52
      b.put(drum, x, 4.12, z, 0.57, 2.42, 0.57, 0xebb670)
      b.put(orb, x, 5.31, z, 0.65, 0.93, 0.65, slate)
      b.rod(x, 5.86, z, x, 6.69, z, 0.073, gold, 0.17)
      for (let h of [3.96, 4.9, 5.39]) b.put(drum, x, h, z, 0.65, 0.12, 0.65, trim)
    }
    b.rod(0, 6.27, 0, 0, 7.52, 0, 0.084, gold)
    b.put(ring, 0, 7.7, 0, 0.41, 0.41, 0.41, gold)
  } else {
    gable(b, y, 1.65, slate, 0x96382a)
    for (const x of [-2.38, 2.38]) {
      const h = x < 0 ? 6.9 : 8.4
      b.rod(x, 3.6, 0, x, h, 0, 1, 0x433744, 0.66, 8)
      for (let k = 0; k < 5; k++) {
        b.put(drum, x, h - 0.3 * k, 0, 0.81, 0.14, 0.81, 0x292639)
        lit.put(drum, x, h - 0.3 * k - 0.1, 0, 0.75, 0.12, 0.75, trim)
      }
      for (let k = 0; k < 12; k++)
        motion.rock(
          x + 0.53 * sin(k * 31),
          h - 6 + k * 0.21,
          0.45 * cos(k * 31),
          0.054,
          0.13,
          0.054,
          0xffa52b,
        )
    }
  }
}

export function createLodge(site) {
  const { x, y, z, i } = site
  const parent = group(scene, x, y, z)
  parent.rotation.y = -i * step
  const [wall, slate, trim] = themes[i]
  const b = new Batch(),
    lit = new Batch(),
    motion = new Batch()
  const frame = i === 7 ? 0x32283b : i === 1 || i === 6 ? 0x996239 : wood
  b.box(0, -0.11, 0, 7.24, 0.5, 6.3, 0x54475a)
  for (let j = -7; j <= 7; j++) {
    b.box(j * 0.476, 0.154, 0, 0.471, 0.072, 6.25, j % 2 ? 0xb67048 : 0xa8633d)
  }
  // A short inlaid approach sits on the same flat shelf as the building.
  for (let j = 0; j < 5; j++)
    for (let k = -2; k <= 2; k++) {
      b.box(k * 0.562, -0.039, 3.36 + j * 0.445, 0.548, 0.114, 0.424, (k + j) % 2 ? 0x99867e : 0xb79d80)
    }
  b.box(0, 0.197, 1, 2.41, 0.014, 3.98, slate)
  b.box(0, 1.84, -2.78, 6.6, 3.31, 0.21, wall)
  b.box(0, 1.84, -2.64, 2.52, 2.91, 0.1, slate)
  b.box(0, 3.45, 0, 7.36, 0.23, 6.63, frame)
  for (const s of [-1, 1]) {
    b.box(1.11 * s, 0.21, 1, 0.037, 0.01, 3.98, gold)
    b.box(3.27 * s, 1.84, 0, 0.22, 3.31, 5.7, wall)
    b.box(2.37 * s, 1.84, 2.85, 1.92, 3.31, 0.21, wall)
    for (const w of [-2.8, 2.85]) {
      b.put(drum, 3.26 * s, 1.81, w, 0.21, 3.43, 0.21, frame)
      for (const h of [0.32, 3.17]) b.put(drum, 3.26 * s, h, w, 0.26, 0.21, 0.26, gold)
    }
    for (let n = 0; n < 3; n++) {
      const w = -1.76 + 1.76 * n
      b.box(s * 3.27, 1.86, w, 0.27, 1.92, 1.36, frame)
      lit.box(s * 3.27, 1.86, w, 0.28, 1.69, 1.14, glow)
      for (const d of [-0.36, 0, 0.36]) b.box(s * 3.27, 1.86, w + d, 0.31, 1.75, 0.04, frame)
      for (const h of [1.36, 2.32]) b.box(s * 3.27, h, w, 0.31, 0.053, 1.24, frame)
    }
    for (const h of [0.51, 0.77, 2.89, 3.18]) {
      b.box(s * 3.27, h, 0, 0.33, 0.11, 5.87, frame)
      b.box(s * 2.34, h, 2.85, 1.88, 0.11, 0.33, frame)
    }
    b.box(s * 1.44, 1.8, 2.89, 0.2, 3.37, 0.32, frame)
    b.box(s * 2.36, 1.88, 2.98, 1.14, 1.87, 0.09, slate)
    for (const h of [1.03, 2.72]) b.box(s * 2.36, h, 3.04, 1.23, 0.065, 0.085, gold)
    b.put(ring, s * 2.36, 1.91, 3.05, 0.43, 0.43, 0.39, gold)
    for (let j = 0; j < 3 + i; j++) {
      const a = (j * tau) / (3 + i)
      b.rock(2.36 * s + 0.22 * sin(a), 1.91 + 0.22 * cos(a), 3.053, 0.074, 0.17, 0.041, trim, 0, 0, -a)
    }
    b.rod(s * 1.57, 3.27, 3.27, s * 1.57, 2.69, 3.27, 0.022, gold)
    lit.put(orb, s * 1.57, 2.48, 3.27, 0.174, 0.28, 0.174, glow)
    for (const h of [2.23, 2.72]) b.put(drum, s * 1.57, h, 3.27, 0.146, 0.07, 0.146, frame)
    // Display the local craft on either side of the ledger.
    for (let n = 0; n < 5; n++) {
      b.box(s * 2.33, 0.5 + 0.55 * n, -2.49, 1.42, 0.07, 0.38, frame)
      if (i === 0 || i === 4) {
        for (let j = -1; j <= 1; j++) {
          const x = s * (2.33 + j * 0.434),
            y = 0.728 + 0.55 * n
          if (i === 0) {
            b.put(drum, x, y, -2.44, 0.188, 0.37, 0.188, wood, 0, pi / 2)
            b.put(drum, x, y, -2.252, 0.146, 0.014, 0.146, 0xf3bc7c, 0, pi / 2)
            b.put(ring, x, y, -2.236, 0.094, 0.094, 0.068, wood)
          } else {
            b.put(orb, x, y, -2.42, 0.202, 0.216, 0.179, 0xf9d395)
            b.put(drum, x, y + 0.149, -2.42, 0.102, 0.052, 0.105, wood)
            b.put(drum, x, y + 0.219, -2.42, 0.125, 0.083, 0.125, 0xeeb575)
          }
        }
      } else if (i === 1 || i === 6) {
        const x = s * 2.33,
          y = 0.804 + 0.55 * n
        b.put(ring, x, y, -2.47, 0.231, 0.231, 0.23, gold)
        lit.put(orb, x, y, -2.47, 0.109, 0.109, 0.109, n % 2 ? trim : glow)
        for (const side of [-1, 1])
          b.rock(x + side * 0.46, y - 0.058, -2.46, 0.127, 0.219, 0.131, slate)
      } else if (i === 5) {
        for (let j = -1; j <= 1; j++) {
          const x = s * 2.33 + j * 0.41,
            y = 0.68 + n * 0.55
          b.put(orb, x, y, -2.46, 0.17, 0.16, 0.17, 0xffe9c8)
          b.put(drum, x, y + 0.139, -2.46, 0.134, 0.046, 0.134, slate)
          b.put(orb, x, y + 0.194, -2.46, 0.046, 0.041, 0.046, gold)
          b.put(ring, x + 0.136, y, -2.46, 0.081, 0.071, 0.137, gold)
        }
      } else if (i === 7) {
        for (let j = 0; j < 5; j++) {
          b.box(
            s * (2.33 + ((j % 3) - 1) * 0.37 + (j > 2 ? 0.184 : 0)),
            0.6 + 0.55 * n + (j > 2 ? 0.148 : 0),
            -2.46,
            0.344,
            0.133,
            0.32,
            n % 2 ? 0x8b8293 : gold,
          )
        }
      } else
        for (let j = 0; j < 7; j++) {
          const h = 0.25 + 0.2 * Math.abs(sin(j + 4 * n + i))
          b.box(
            s * (1.76 + 0.19 * j),
            0.53 + 0.55 * n + h / 2,
            -2.48,
            0.164,
            h,
            0.26,
            [trim, slate, 0xb24528, 0x416457][(j + n) % 4],
          )
          b.box(s * (1.76 + 0.19 * j), 0.68 + 0.55 * n, -2.34, 0.164, 0.033, 0.023, gold)
        }
    }
  }
  b.box(0, 3.12, 2.86, 3.36, 0.42, 0.32, frame)
  b.box(0, 3.11, 3.04, 2.04, 0.34, 0.087, slate)
  for (let j = -2; j <= 2; j++) b.box(j * 0.31, 3.11, 3.1, 0.15, 0.15, 0.063, trim, 0, 0, pi / 4)
  b.box(0, 0.58, -1.91, 2.19, 0.79, 0.85, frame)
  b.box(0, 0.97, -1.91, 2.38, 0.12, 0.97, slate)
  b.box(0, 0.91, -1.91, 2.39, 0.04, 0.98, gold)
  for (const a of [-1, 1]) {
    b.put(drum, a * 0.92, 1.24, -1.97, 0.083, 0.44, 0.083, 0xffeedc)
    lit.put(orb, a * 0.92, 1.55, -1.97, 0.042, 0.102, 0.042, glow)
    b.box(a * 0.21, 1.086, -1.8, 0.43, 0.056, 0.51, 0xffe8bb, 0, 0, a * 0.16)
    for (let n = 0; n < 5; n++)
      b.box(a * 0.2, 1.116, -1.94 + n * 0.069, 0.28, 0.01, 0.014, wood, 0, 0, a * 0.16)
  }
  b.put(ring, 0, 2.24, -2.54, 0.78, 0.78, 0.68, gold)
  for (let n = 0; n < 12; n++)
    b.box(
      0.59 * sin((n * pi) / 6),
      2.24 + 0.59 * cos((n * pi) / 6),
      -2.54,
      0.066,
      0.22,
      0.08,
      trim,
      0,
      0,
      (-n * pi) / 6,
    )
  roof(b, i, slate, trim, lit, motion)
  b.finish(parent)
  lit.finish(parent, glass, false)
  const seal = new Batch()
  seal.put(orb, 0, 2.24, -2.52, 0.35, 0.35, 0.14, glow)
  const trophy = seal.finish(parent, glass, false)
  const moving = motion.p.length ? motion.finish(parent, i === 7 ? glass : undefined) : null
  if (i === 4) {
    moving.position.set(0, 6.25, 3.24)
    moving.scale.setScalar(0.73)
    const axle = new Batch()
    axle.rod(0, 6.25, 2, 0, 6.25, 3.23, 0.2, wood)
    axle.finish(parent)
  } else if (moving) moving.position.y = i === 1 ? 8.6 : 6
  return (p, t, complete) => {
    parent.visible = hypot(p.x - x, p.z - z) < 118
    trophy.visible = complete
    if (!moving || !parent.visible) return
    if (i === 4) moving.rotation.z = -t * 0.53
    else if (i === 1) moving.rotation.y = t * 0.46
    else moving.position.y = 6.1 + 0.26 * sin(t * 3)
  }
}
