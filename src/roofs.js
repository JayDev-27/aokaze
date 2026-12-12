// The mesh and collision solver share the same curved hip roof profile.
export const eave = 4.77
export function roofPoint(u, t, top, flare = 0.85) {
  const w = eave * (1 - t) + (top ? 0.07 : 2.6) * t
  return [u * w, 3.1 + (top ? 2.93 : 1.29) * t ** 1.53 + flare * u ** 4 * (1 - t) ** 2, w]
}
export const roofs = []
export function roofHeight(r, x, z, pad = 0) {
  const a = Math.abs(x - r.x),
    b = Math.abs(z - r.z),
    d = Math.max(a, b)
  if (d > eave * r.s + pad) return -Infinity
  const t = Math.min(1, Math.max(0, (eave - d / r.s) / (eave - (r.top ? 0.07 : 2.6))))
  return r.y + r.s * roofPoint(d ? Math.min(a, b) / d : 0, t, r.top, r.flare)[1]
}
function underside(r, h) {
  return r.entry ? Math.min(h - 0.18 * r.s, r.y + 2.88 * r.s) : h - 0.19 * r.s
}
export function roofSupport(x, z, y) {
  let level = -Infinity
  for (const r of roofs) {
    const h = roofHeight(r, x, z, 0.06)
    if (h === -Infinity) continue
    if (y >= h - 0.24) level = Math.max(level, h + 0.052 * r.s)
    if (r.top && Math.hypot(x - r.x, z - r.z) < r.s * 0.39) {
      const peak = r.y + (r.fancy ? 8.8 : 6.8) * r.s
      if (y >= peak - 0.2) level = Math.max(level, peak)
    }
  }
  return level
}
export function roofCeiling(x, z, y, height) {
  let limit = Infinity
  for (const r of roofs) {
    const h = roofHeight(r, x, z, 0.16)
    if (y < h - 0.24) limit = Math.min(limit, underside(r, h) - height)
  }
  return limit
}
function blocked(x, z, y, height) {
  for (const r of roofs) {
    const d = Math.max(Math.abs(x - r.x), Math.abs(z - r.z))
    if (d > eave * r.s + 0.16) continue
    if (!r.entry && d < 3.04 * r.s + 0.18 && y + height > r.y - 0.14 * r.s && y < r.y + 3.1 * r.s)
      return true
    if (
      r.top &&
      d < 0.46 * r.s + 0.16 &&
      y + height > r.y + 5.86 * r.s &&
      y < r.y + (r.fancy ? 8.8 : 6.8) * r.s
    )
      return true
    const h = roofHeight(r, x, z, 0.16)
    if (y < h - 0.24 && y + height > underside(r, h) + 0.002) return true
  }
  return false
}
export function sweepRoofs(p, x, z, height, walking) {
  // Short horizontal steps avoid skipping a ridge while sprinting.
  let X = p.x,
    Z = p.z,
    Y = p.y
  const n = Math.max(1, Math.ceil(Math.hypot(x - X, z - Z) / 0.105)),
    dx = (x - X) / n,
    dz = (z - Z) / n
  for (let j = 0; j < n; j++) {
    if (!blocked(X + dx, Z, Y, height)) X += dx
    if (!blocked(X, Z + dz, Y, height)) Z += dz
    if (walking) {
      const h = roofSupport(X, Z, Y)
      if (Math.abs(h - Y) < 0.35) Y = h
    }
  }
  p.set(X, Y, Z)
}
export function roofCamera(p, eye, dx, dy, dz, d) {
  for (const r of roofs) {
    if (Math.max(Math.abs(p.x - r.x), Math.abs(p.z - r.z)) > d + eave * r.s + 0.15) continue
    for (let l = 0.1; l < d; l += 0.1) {
      const x = p.x + l * dx,
        z = p.z + l * dz,
        y = eye + l * dy,
        h = roofHeight(r, x, z, 0.12)
      if (h === -Infinity) continue
      const w = Math.max(Math.abs(x - r.x), Math.abs(z - r.z)) / r.s
      if (
        (y > underside(r, h) - 0.09 && y < h + 0.18) ||
        (!r.entry && w < 3.25 && y > r.y - 0.22 * r.s && y < h) ||
        (r.top && w < 0.6 && y > h && y < r.y + (r.fancy ? 8.8 : 6.8) * r.s)
      ) {
        d = Math.max(0.1, l - 0.14)
        break
      }
    }
  }
  return d
}
