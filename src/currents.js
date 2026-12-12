import { isles } from './land.js'
import { sin, cos, smooth, lerp } from './core.js'
import { waterline } from './water.js'

export const cascades = [
  [
    [-0.42, 4.7],
    [0.48, 3.3],
  ],
  [[0.43, 2.7]],
  [[-1.7, 1.5]],
  [[-0.88, 3.5]],
  [
    [-2.2, 3.4],
    [-1.57, 1.8],
  ],
  [[2.5, 4.1]],
  [[1.5, 2.2]],
].flatMap((streams, island) =>
  streams.map(([angle, width]) => {
    const [x, y, z, r] = isles[island]
    return { island, x, y, z, r, angle, width, dx: sin(angle), dz: cos(angle) }
  }),
)

export function streamRadius(r, t) {
  return r - 0.23 + 3.78 * t + 0.44 * Math.min(t * 9, 1)
}
function channel(f, y) {
  return Math.max(f.r + 0.34, streamRadius(f.r, Math.sqrt(Math.max(0, (f.y - y) / f.y))) + 0.45)
}
export function nearFall(p) {
  if (p.y < waterline - 0.06) return
  for (const f of cascades) {
    if (p.y > f.y - 0.05) continue
    const x = p.x - f.x,
      z = p.z - f.z
    const side = x * f.dz - z * f.dx
    const along = x * f.dx + z * f.dz
    if (
      Math.abs(side) < f.width * 0.63 + 0.95 &&
      along >= f.r &&
      Math.abs(along - channel(f, p.y)) < 2.15
    )
      return f
  }
}
// Follow the stream, then carry both feet clear of the lip in a short arc.
export function ascendFall(f, p, dt) {
  const remaining = f.y - p.y
  const dy = Math.min(remaining, dt * (4.2 + 2.4 * smooth(0, 4, remaining)))
  p.y += dy
  const reach = smooth(f.y - 1.05, f.y, p.y)
  const d = lerp(channel(f, p.y), f.r - 1.05, reach)
  const blend = 1 - Math.exp(-dt * (7 + 18 * reach))
  p.x = lerp(p.x, f.x + d * f.dx, blend)
  p.z = lerp(p.z, f.z + d * f.dz, blend)
  return p.y >= f.y
}
