import { bridge, deck, height } from './land.js'
export const waterline = -1.25
export function inland(x, z) {
  return (x > -55 && x < 42 && z > -16 && z < 46) || (x + 8.6) ** 2 + (z - 75.5) ** 2 < 81
}
export function frozen(x, z, snow) {
  return snow >= 0.52 && inland(x, z)
}
// A deck is a slab above a channel. Only feet approaching from above
// or walking over a small rise can be supported by the top surface.
export function onDeck(x, z, y) {
  return bridge(x, z) && y >= deck(z) - 0.29
}
export function waterFloor(x, z, y, snow) {
  if (onDeck(x, z, y)) return deck(z)
  const bed = height(x, z)
  if (frozen(x, z, snow) && y >= waterline - 0.05) return Math.max(0, bed)
  return bed
}
export function underpass(x, z, y) {
  return bridge(x, z) && !onDeck(x, z, y)
}
export function bridgeClearance(x, z, y, stature) {
  if (!underpass(x, z, y)) return Infinity
  return deck(z) - 0.28 - stature
}
export function bridgeCamera(p, eye, dx, dy, dz, d) {
  for (let l = 0.1; l < d; l += 0.1) {
    const x = p.x + dx * l,
      z = p.z + dz * l
    if (Math.abs(x) > 2.51 || z > 16.2 || z < -7.2) continue
    const bottom = deck(z) - 0.32,
      h = eye + l * dy
    if (h > bottom && h < bottom + 0.46) return Math.max(0.13, l - 0.12)
  }
  return d
}

// Limits are measured at the swimmer's chest. Slide around the hull,
// including its tilt. The arch has an open passage between the feet.
export function diveLimits(x, z, y) {
  let bottom = height(x, z) + 0.04,
    top = waterline
  const dx = x + 20.4,
    dz = z - 17.4
  const beam = 0.905 * dx + 0.426 * dz,
    keel = -0.426 * dx + 0.905 * dz
  if (Math.abs(keel) < 4.97) {
    const half = 0.42 + 1.45 * Math.cos((Math.PI * keel) / 9.96) ** 0.56
    if (Math.abs(beam - 0.31) < half + 0.29) bottom = Math.max(bottom, -11.12 - 0.28 * beam + 0.08 * keel)
  }
  if (Math.abs(z - 7) < 1.88) {
    const span = Math.abs(x + 22)
    if (span < 6.03) {
      const crown = -12.8 + 6.13 * Math.sqrt(Math.max(0, 1 - (span / 4.75) ** 2))
      const pad = 1.65 * Math.sqrt(1 - ((z - 7) / 1.88) ** 2)
      if (span < 3.47 && y + 0.96 < crown) top = Math.min(top, crown - pad - 0.96)
      else bottom = Math.max(bottom, crown + pad - 0.96)
    }
  }
  return [bottom, top]
}
