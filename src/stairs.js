// The terrain pad, masonry, decorative nosings and collision ramp share
// one footprint. The stone risers extend below the platform datum.
export const hallScale = (s, n) => Math.max(s, n > 1 ? 1 : 0.73)
export const porch = 3.42,
  entranceEnd = 4.4,
  entranceHalf = 1.31,
  embed = 0.32
export const entranceSteps = Array.from({ length: 3 }, (_, i) => ({
  z: 3.59 + i * 0.32,
  top: 0.3075 - i * 0.11,
  width: 2.29 + i * 0.13,
}))

// Dimensions in multiples of the hall's timber bay. Two opposite flights
// meet at the north landing. Each storey repeats the same plan.
export const rise = 4.14,
  sill = 0.402,
  run = 1.32,
  divide = 1.4,
  rail = 0.27
export const flightSteps = (scale) => Math.ceil(11 * scale)
export const level = (h, y) =>
  Math.max(0, Math.min(h.n - 1, Math.round(((y - h.y) / h.s - sill) / rise)))
export const storey = (h, k) => h.y + h.s * (sill + k * rise)

export function stairHeight(h, x, z, y) {
  const u = (x - h.x) / h.s,
    w = (z - h.z) / h.s
  const k = level(h, y)
  if (u < rail || w >= run) return storey(h, k)
  const t = Math.min(1, (run - w) / (2 * run))
  const progress = u < divide ? t * 0.5 : 1 - t * 0.5
  const flight = Math.round(((y - h.y) / h.s - sill) / rise - progress)
  if (flight < 0 || flight >= h.n - 1) return storey(h, k)
  // The collision ramp is continuous at both landings. Decorative nosings
  // must never feed their quantised height back into the follow camera.
  return storey(h, flight + progress)
}
export function towerWalls(h, p, wall) {
  const k = level(h, p.y)
  // The north landing is the only crossover between the two flights.
  wall(rail, -0.76, 0.083, 4.16)
  wall(divide, 0, 0.091, 2 * run)
  if (k === 0) wall(1.97, 1.27, 1.13, 0.1)
  if (k === h.n - 1) wall(0.81, 1.27, 1.12, 0.1)
  if (p.y > storey(h, 0) + 0.9 * h.s) wall(0, 2.85, 2.45, 0.18)
  wall(-1.23, -2.34, 2.31, 0.72)
  wall(-2.51, -0.21, 0.43, 2.7)
}
// A guided walk uses the same landings, railing clearances and height function
// as manual movement. Coordinates progress from the lower to upper floor.
export function stairPath(h, p, up) {
  const k = level(h, p.y),
    u = (p.x - h.x) / h.s,
    w = (p.z - h.z) / h.s
  if (k + (up ? 1 : -1) < 0 || k + (up ? 1 : -1) >= h.n || (w < 1.55 && u > rail)) return []
  const points = [
    [0.81, 1.99],
    [0.81, run],
    [0.81, -run],
    [0.81, -1.98],
    [1.98, -1.98],
    [1.98, -run],
    [1.98, run],
    [1.98, 1.99],
  ]
  if (!up) points.reverse()
  return [[u, 1.99], ...points, [-0.45, 1.99]].map(([a, b]) => [h.x + h.s * a, h.z + h.s * b])
}
