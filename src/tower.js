import { vase, drawer, altar } from './furnishings.js'
import { T, Batch, mesh, pi, sin, cos } from './core.js'
import { rise, sill, flightSteps, run, divide, rail } from './stairs.js'

const ink = 0x311c24,
  oak = 0x783a2b,
  lacquer = 0xb12c21,
  gold = 0xeab05a,
  jade = 0x35988d,
  lamp = 0xffdc94
export const titles = [
  'Hall of Incense',
  'Cloud Library',
  'Moon Gallery',
  'Garden of Bells',
  'Celestial Observatory',
]
const trim = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: 0x180b08 })
trim.onBeforeCompile = (s) => {
  s.vertexShader =
    'varying vec3 timber;\n' +
    s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n timber=position;')
  s.fragmentShader =
    'varying vec3 timber;\n' +
    s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
 vec3 p=timber;
 if(vColor.r>.975 && vColor.g>.57)outgoingLight+=vec3(1.,.55,.21);
 else {
 float grain=sin(p.x*191.+p.y*37.+sin(p.z*8.+p.x*22.)+sin(p.y*16.));
 outgoingLight*=.98+.052*grain+.039*sin(grain*6.+p.z*83.);
 }
 #include <opaque_fragment>`,
    )
}
const carpet = [0x913043, 0x27536a, 0x39736a, 0x794265, 0x283966]
const templates = new Map()
function floorPlan(k, n, screen, steps) {
  const g = new T.Group(),
    b = new Batch(),
    box = (...a) => b.box(...a)
  const top = k === n - 1,
    dye = carpet[k]
  // Parquet flooring surrounds the open stairwell. The west rooms have
  // different furnishings and runner colors at each elevation.
  for (let j = 0; j < 24; j++) {
    const z = -2.84 + ((j + 0.5) * 5.68) / 24
    box(-1.31, -0.075, z, 3.06, 0.15, 0.234, j % 2 ? 0x975036 : 0x87442d)
  }
  box(1.52, -0.081, 2.095, 2.61, 0.16, 1.55, oak)
  for (let i = 0; i < 10; i++)
    box(1.52, -0.012, run + 0.078 + i * 0.155, 2.63, 0.025, 0.15, i % 2 ? 0x935032 : 0x84432f)
  box(-1.02, 0.012, 0.18, 1.64, 0.024, 3.86, dye)
  for (let i of [-1, 1]) {
    box(-1.02 + i * 0.741, 0.027, 0.18, 0.031, 0.007, 3.79, gold)
    box(-1.02, 0.027, 0.18 + i * 1.83, 1.5, 0.007, 0.03, gold)
  }
  for (let j = -2; j <= 2; j++) {
    for (let q of [0.25, 0.197])
      box(-1.02, 0.033, j * 0.64 + 0.18, q, 0.005, q, q > 0.2 ? gold : dye, pi / 4)
  }
  // Timber ceiling grid. The top room closes over the stair void as well.
  const H = top ? 2.61 : rise - 0.18
  box(top ? 0 : -1.32, H, 0, top ? 5.79 : 3.08, 0.12, 5.78, ink)
  for (let j = -3; j <= 3; j++) box(-1.32, H - 0.09, j * 0.81, 3.08, 0.14, 0.087, oak)
  for (let side of [-1, 1]) {
    if (!top) {
      box(side * 2.82, 3.18, 0, 0.19, 1.34, 5.84, oak)
      box(0, 3.18, side * 2.82, 5.84, 1.34, 0.19, oak)
      for (let j = 0; j < 3; j++) {
        box(side * 2.71, 2.74 + j * 0.47, 0, 0.064, 0.049, 5.54, gold)
        box(0, 2.74 + j * 0.47, side * 2.71, 5.54, 0.049, 0.064, gold)
      }
    }
  }
  // Lanterns with ribs, chains and tassels.
  for (let z of [-1.63, 1.38]) {
    const x = -2.14
    b.rod(x, H, z, x, 2.35, z, 0.015, gold)
    b.rod(x, 2.03, z, x, 2.43, z, 0.17, lamp, 1, 12)
    for (let j = 0; j <= 6; j++)
      b.rod(x, 2.03 + j * 0.065, z, x, 2.05 + j * 0.065, z, 0.175, j % 6 ? gold : ink, 1, 12)
    b.rod(x, 2.04, z, x, 1.84, z, 0.018, lacquer)
  }
  box(-1.23, 0.33, -2.32, 2.27, 0.65, 0.69, oak)
  box(-1.23, 0.671, -2.32, 2.4, 0.076, 0.78, ink)
  for (let j = -2; j <= 2; j++) {
    const x = -1.23 + j * 0.425
    box(x, 0.35, -1.963, 0.397, 0.49, 0.054, dye)
    drawer(b, x, 0.35, -1.934, 0.397, 0.49)
  }
  altar(b, -1.23, 0.71, -2.29, k)
  box(-1.25, 1.69, -2.725, 2.52, 2.33, 0.067, ink)
  for (let side of [-1, 1]) {
    for (let j = 0; j < 5; j++)
      box(-1.25 + side * (0.96 + j * 0.063), 1.69, -2.68, 0.026, 2.18, 0.027, oak)
    for (let j = -3; j <= 3; j++)
      box(
        -1.25 + side * 1.078,
        1.69 + j * 0.296,
        -2.643,
        0.106,
        0.106,
        0.026,
        j % 2 ? gold : dye,
        0,
        0,
        pi / 4,
      )
  }
  box(-1.25, 1.69, -2.67, 1.83, 1.85, 0.093, ink)
  box(-1.25, 1.69, -2.61, 1.72, 1.76, 0.042, gold)
  mesh(new T.PlaneGeometry(1.63, 1.67), screen, g, -1.25, 1.69, -2.58)
  for (let i of [-1, 1]) {
    const x = -1.22 + i * 0.89
    vase(g, x, 0.71, -2.28, 0.786, k, i * 0.46)
  }
  // A cabinet of books, scrolls, celadon, bells or an armillary sphere.
  const sx = -2.49
  for (let j = 0; j <= (k === 1 ? 5 : 2); j++) {
    const y = 0.09 + j * 0.38
    box(sx, y, -0.22, 0.44, 0.06, 2.58, oak)
    if (j < (k === 1 ? 5 : 2)) {
      for (let i = 0; i < 13; i++) {
        const z = -1.38 + i * 0.193
        if (k % 2) {
          const ex = sx + 0.198 + 0.025 * sin(i * 7 + j)
          b.rod(sx - 0.16, y + 0.134, z, ex, y + 0.134, z, 0.084, 0xefd4a6, 1, 16)
          b.rod(ex, y + 0.134, z, ex + 0.011, y + 0.134, z, 0.069, 0xb88d59, 1, 16)
          b.rod(ex + 0.011, y + 0.134, z, ex + 0.017, y + 0.134, z, 0.055, 0xffe7c6, 1, 16)
          b.rod(ex + 0.017, y + 0.134, z, ex + 0.04, y + 0.134, z, 0.022, ink, 1, 10)
          b.rod(
            sx + 0.09,
            y + 0.134,
            z,
            sx + 0.118,
            y + 0.134,
            z,
            0.088,
            (i + j) % 2 ? jade : lacquer,
            1,
            16,
          )
          continue
        }
        box(sx, y + 0.18, z, 0.32, 0.31, 0.16, [ink, lacquer, jade, gold][(i + j) % 4])
        box(sx + 0.165, y + 0.21, z, 0.014, 0.088, 0.1, 0xeac282)
        for (const h of [0.08, 0.11, 0.3]) box(sx + 0.162, y + h, z, 0.012, 0.009, 0.162, gold)
      }
    }
  }
  if (k === 4) {
    for (let j = 0; j < 5; j++)
      b.put(
        new T.TorusGeometry(0.43 - j * 0.047, 0.014, 7, 42),
        sx + 0.028,
        1.44,
        -0.1,
        1,
        1,
        1,
        gold,
        j * 0.89,
        0.85 * j,
      )
    b.put(new T.SphereGeometry(0.114), sx, 1.44, -0.1, 1, 1, 1, lamp)
  } else if (k === 3) {
    for (let j = -2; j <= 2; j++) {
      const y = 1.59 + cos(j) * 0.18,
        z = j * 0.43
      b.rod(sx, H, z, sx, y, z, 0.009, gold)
      b.rod(sx, y - 0.24, z, sx, y, z, 0.133, gold, 0.63, 14)
      b.rod(sx, y - 0.37, z, sx, y - 0.21, z, 0.019, lacquer)
    }
  } else if (k !== 1) {
    for (let j = -1; j <= 1; j++) {
      const z = 0.74 * j
      vase(g, sx, 0.882, z, 0.72, (k + 2 + j) % 5, pi * 0.5 + j * 0.31)
    }
  }
  // Full flights have independent treads, risers and brass nosings.
  if (!top) {
    for (let side = 0; side < 2; side++) {
      const x = side ? 1.98 : 0.81,
        dz = (run * 2) / steps,
        dy = rise / (2 * steps),
        dir = side ? 1 : -1
      // Sloped timber soffit connects every riser to the landing beams.
      box(
        x,
        ((side + 0.5) * rise) / 2 - 0.094,
        0,
        1.15,
        0.177,
        Math.hypot(run * 2, rise / 2) + 0.045,
        oak,
        0,
        -dir * Math.atan2(rise / 2, run * 2),
      )
      for (let j = 0; j < steps; j++) {
        const z = (j + 0.5) * dz * dir - run * dir,
          y = dy * (j + 1 + side * steps)
        box(x, y - dy * 0.5 - 0.027, z, 1.16, dy - 0.046, dz - 0.004, oak)
        box(x, y - 0.025, z, 1.17, 0.05, dz + 0.019, 0xb26339)
        box(x, y + 0.004, z - dir * dz * 0.42, 1.11, 0.006, 0.019, gold)
        if (j % 2 === 0)
          for (let dx of [-0.56, 0.56]) box(x + dx, y + 0.382, z, 0.041, 0.79, 0.043, lacquer)
      }
      for (let dx of [-0.56, 0.56]) {
        for (const dh of [0.56, 0.87])
          b.rod(
            x + dx,
            (side * rise) / 2 + dh,
            -run * dir,
            x + dx,
            ((side + 1) * rise) / 2 + dh,
            run * dir,
            0.041,
            dh > 0.8 ? gold : oak,
          )
        b.rod(
          x + dx,
          (side * rise) / 2 - 0.13,
          -run * dir,
          x + dx,
          ((side + 1) * rise) / 2 - 0.13,
          run * dir,
          0.086,
          ink,
        )
      }
    }
    box(1.4, rise / 2 - 0.09, -2.04, 2.34, 0.18, 1.44, oak)
  }
  for (const x of [rail, divide, 2.55]) {
    box(x, 0.47, run, 0.112, 0.94, 0.113, lacquer)
    b.rock(x, 0.997, run, 0.094, 0.12, 0.093, gold)
  }
  if (k === 0 || top) for (let y of [0.4, 0.83]) box(top ? 0.81 : 1.98, y, run, 1.16, 0.068, 0.074, oak)
  if (k === 0) box(1.98, 0.35, -0.019, 1.13, 0.69, 2.62, ink)
  if (top) {
    // Keep a cap over the west side of the stairwell, away from headroom on the return flight.
    box(0.81, -0.074, -0.02, 1.17, 0.142, 2.68, oak)
    for (let x of [rail, divide]) box(x, 0.85, 0, 0.069, 0.07, 2.66, gold)
  }
  b.finish(g, trim, false)
  return g
}
export function tower(n, screen, scale) {
  const root = new T.Group(),
    steps = flightSteps(scale)
  for (let i = 0; i < n; i++) {
    const key = n + '-' + i + '-' + steps
    if (!templates.has(key)) templates.set(key, floorPlan(i, n, screen, steps))
    const floor = templates.get(key).clone()
    floor.position.y = sill + i * rise
    root.add(floor)
  }
  return root
}
