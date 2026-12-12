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
const deckStep = 0.135
export function onDeck(x, z, y) {
  return bridge(x, z) && y >= deck(z) - deckStep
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
  return deck(z) - 0.32 - stature
}
// Sweep along each axis so a blocked diagonal still slides along the bank.
// A rising bed must never squeeze the capsule up through the planks.
export function bridgeMove(p, x, z, stature, snow) {
  if (
    (Math.abs(p.x) > 3 && Math.abs(x) > 3 && p.x * x > 0) ||
    Math.max(p.z, z) < -7.4 ||
    Math.min(p.z, z) > 16.4
  )
    return [x, z]
  let X = p.x,
    Z = p.z
  const steps = Math.max(1, Math.ceil(Math.hypot(x - X, z - Z) / 0.09))
  const dx = (x - X) / steps,
    dz = (z - Z) / steps
  const level = frozen(p.x, p.z, snow) && p.y >= waterline - 0.05 ? 0 : waterline
  function fits(u, w) {
    if (w <= -7 || w >= 16 || Math.abs(u) > 2.51) return true
    const h = deck(w)
    if (p.y >= h - deckStep) {
      if (p.y > h + 1.11 || Math.abs(u) <= 1.93) return true
      // Slide out of the rail if we landed on it from a jump.
      return Math.abs(u) < Math.abs(X) && Math.abs(X) < 2.19
    }
    if (!bridge(u, w)) return true
    const top = h - 0.32 - stature
    const floor = Math.max(level, height(u, w))
    // Weather and character changes can reduce headroom in place.
    // Always permit travel back toward the open channel in that case.
    if (underpass(X, Z, p.y) && deck(Z) - 0.32 - stature < Math.max(p.y, level)) {
      return h >= deck(Z) && floor <= Math.max(p.y, level)
    }
    return Math.max(p.y, floor) <= top
  }
  for (let j = 0; j < steps; j++) {
    if (fits(X + dx, Z)) X += dx
    else if (dx && underpass(X, Z, p.y)) {
      // Follow the shoreline around the sloped abutment instead of pinning
      // a swimmer between the rising bank and the underside.
      const slide = Math.abs(dx) * 0.7071
      const next = Z + Math.sign(4.5 - Z) * slide
      const across = X + Math.sign(dx) * slide
      if (fits(across, next)) {
        X = across
        Z = next
      } else if (fits(X, next)) Z = next
    }
    if (fits(X, Z + dz)) Z += dz
    else if ((Z <= -7 || Z >= 16) && Math.abs(X) < 2.19 && p.y >= deck(Z + dz) - deckStep) {
      X = Math.sign(X) * 1.93
      Z += dz
    }
    if (
      Z > -7 &&
      Z < 16 &&
      p.y >= deck(Z) - deckStep &&
      p.y <= deck(Z) + 1.11 &&
      Math.abs(X) > 1.93 &&
      Math.abs(X) < 2.51
    )
      X = Math.sign(X) * (Math.abs(X) < 2.19 ? 1.93 : 2.51)
  }
  return [X, Z]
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
    if (Math.abs(beam - 0.31) < half + 0.29)
      bottom = Math.max(bottom, -11.12 - 0.28 * beam + 0.08 * keel)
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
