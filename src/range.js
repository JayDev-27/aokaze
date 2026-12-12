// Clockwise from north. Each zone owns a coastal shelf, a pass and a ridge.
import { tau, sin, cos, fb, noise, smooth, lerp, sat, hypot } from './core.js'
export const zones = [
  ['Snow', 0xdff4ff, 0x839ecc, 'Arctic fox'],
  ['Alpine Tundra', 0xa79155, 0x916c85, 'Mountain hare'],
  ['Subalpine', 0x7dbc70, 0x246962, 'Stag'],
  ['Forest', 0x6ca840, 0x165747, 'Spotted fawn'],
  ['Grassland', 0xdadb5c, 0x61b946, 'Meadow rabbit'],
  ['Foothills', 0xe4bd4b, 0x948037, 'Red fox'],
  ['Desert', 0xffda89, 0xc76a3b, 'Fennec'],
  ['Volcano', 0x665667, 0x2e2739, 'Fire salamander'],
]
export const step = tau / 8,
  edge = 272,
  start = 156,
  camp = 198
export function locate(i, r = camp, side = 0) {
  const a = i * step
  return [sin(a) * r + cos(a) * side, -cos(a) * r + sin(a) * side]
}
export function sector(x, z) {
  return (Math.atan2(x, -z) / step + 8) % 8
}
export function region(x, z) {
  return hypot(x, z) < 167 ? -1 : Math.round(sector(x, z)) % 8
}
export function transition(x, z) {
  const f = sector(x, z) + noise(x * 0.044, z * 0.044) * 0.036
  const i = Math.floor(f)
  return [(i + 8) % 8, (i + 9) % 8, smooth(0.39, 0.61, f - i)]
}
export function caldera(x, z) {
  return hypot(x + 175, z + 175)
}
export const lodgeRadius = 211
export function inCourtyard(x, z, pad = 0) {
  const r = hypot(x, z)
  if (Math.abs(r - lodgeRadius) > 6 + pad) return false
  const sectorId = sector(x, z)
  return Math.abs(sectorId - Math.round(sectorId)) * step * r < 6 + pad
}
function altitude(x, z, r) {
  const [i, j, mix] = transition(x, z)
  const a = fb(x * 0.039, z * 0.039),
    b = noise(x * 0.017, z * 0.017),
    f = fb(x * 0.128, z * 0.128)
  const shore = smooth(158, 186, r + 4 * b + 2 * a)
  const slopes = smooth(207, 269, r + 5 * b)
  const ridge = Math.pow(1 - Math.abs(fb(x * 0.023 + 3, z * 0.024)), 2.4)
  function zone(k) {
    const base = [15, 14, 12, 7, 6, 9, 7, 8][k]
    if (k === 7) {
      const d = caldera(x, z),
        cone = sat((53 - d) / 44)
      const mountainside =
        8 +
        a * 5 +
        f * 1.4 +
        slopes * (12 + 10 * ridge) * (1 - cone) +
        cone ** 1.35 * (49 + 3 * f + 3 * b) -
        8 * smooth(11, 7, d)
      return lerp(49 + 0.12 * f, mountainside, smooth(6.6, 9.7, d))
    }
    const h = [58, 42, 49, 31, 25, 30, 23][k]
    const dunes =
      k === 6
        ? 2.6 * sin(x * 0.25 + 1.9 * sin(z * 0.19) + 0.24 * f) + 1.2 * sin(z * 0.31 + x * 0.18)
        : 0
    return (
      base + 6 * a + 3 * b + f * 0.78 + dunes + slopes * h * (0.26 + 0.98 * ridge + 0.18 * f + 0.19 * b)
    )
  }
  const h = lerp(zone(i), zone(j), mix)
  const distance = hypot(r - camp, (sector(x, z) - Math.round(sector(x, z))) * step * r)
  const terrace = [12, 13, 10, 8, 6, 9, 10, 8][Math.round(sector(x, z)) % 8]
  const land = lerp(terrace + 0.58 * a, lerp(-5, Math.max(1.75, h), shore), smooth(3, 14, distance))
  const across = Math.abs(sector(x, z) - Math.round(sector(x, z))) * step * r
  return lerp(terrace, land, smooth(6, 13, Math.max(Math.abs(r - lodgeRadius), across)))
}
// Use the actual triangles for contacts on steep slopes, not a second
// approximation of the continuous height field.
export const slices = 160,
  rings = 132
const columns = slices * 8
const heights = new Float32Array(columns * (rings + 1))
for (let i = 0; i < columns; i++) {
  const a = (i / slices - 0.5) * step
  for (let j = 0; j <= rings; j++) {
    const r = start + j
    heights[j * columns + i] = altitude(sin(a) * r, -cos(a) * r, r)
  }
}
export function rangeHeight(x, z) {
  const u = ((sector(x, z) + 0.5) * slices) % columns,
    r = Math.min(rings - 0.00001, Math.max(0, hypot(x, z) - start))
  const i = Math.floor(u),
    j = Math.floor(r),
    a = u - i,
    b = r - j
  const ll = j * columns + i,
    lr = j * columns + ((i + 1) % columns)
  return a > b
    ? heights[ll] * (1 - a) + heights[lr] * (a - b) + heights[lr + columns] * b
    : heights[ll] * (1 - b) + heights[ll + columns] * (b - a) + heights[lr + columns] * a
}
