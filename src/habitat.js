import { sin, cos, hypot, tau, lerp, sat, solids } from './core.js'
import { soil, lotAt, bridge } from './land.js'
import { locate, inCourtyard } from './range.js'

// Body radius, walking speed, escape speed, roaming radius, foraging activity.
const habits = [
  [0.58, 1.34, 3.8, 8, 'track'],
  [0.43, 1.28, 3.5, 6, 'nibble'],
  [0.88, 1.48, 4.1, 10, 'graze'],
  [0.69, 1.13, 3.6, 8, 'graze'],
  [0.43, 0.96, 3.2, 5, 'nibble'],
  [0.58, 1.52, 4.3, 9, 'track'],
  [0.54, 1.68, 4.6, 8, 'dig'],
  [0.61, 0.56, 1.65, 4, 'bask'],
]

export function homes() {
  const sites = []
  for (let i = 0; i < 8; i++)
    for (const [r, d] of [
      [201, 1.94],
      [204, -2.76],
      [219, 31],
      [193, -38],
      [231, -24],
    ])
      sites.push([i, ...locate(i, r, d)])
  return sites.concat([
    [4, 1.69, 38],
    [5, -2.5, 30],
    [3, 8, 81],
    [2, 86, -24],
    [4, 5, 19],
  ])
}

export function resident(species, x, z, id) {
  const [radius, walk, escape, range, activity] = habits[species]
  let seed = Math.imul(id + 19, 2654435761) >>> 0
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const a = {
    species,
    radius,
    walk,
    escape,
    range,
    activity,
    random,
    x,
    z,
    y: 0,
    heading: random() * tau,
    mode: 'roam',
    timer: 0,
    speed: 0,
    phase: random() * tau,
    watch: 0,
    focus: 0,
    rest: 0,
    clearance: species === 2 ? 2.25 : species === 3 ? 1.64 : species === 7 ? 0.5 : 1.04,
  }
  a.obstacles = solids.filter(([u, w, r]) => hypot(u - x, w - z) < range + 25 + r)
  // Ridge homes may coincide with a tree, cliff or basalt column.
  for (let j = 0; j < 1200; j++) {
    const d = 0.49 * Math.sqrt(j),
      u = x + d * sin(j * 2.4),
      w = z + d * cos(j * 2.4)
    const y = footing(a, u, w)
    if (!Number.isFinite(y)) continue
    // Prefer an open patch to isolated ledges with no walkable neighbours.
    if (
      j < 700 &&
      axes.filter(([dx, dz]) => Number.isFinite(footing(a, u + dx * 1.25, w + dz * 1.25))).length < 3
    )
      continue
    a.x = a.homeX = a.goalX = u
    a.z = a.homeZ = a.goalZ = w
    a.y = y
    return a
  }
  return null
}

function footing(a, x, z) {
  if (inCourtyard(x, z, -2) || bridge(x, z) || lotAt(x, z, a.radius)) return NaN
  const y = soil(x, z)
  if (y < 0.26) return NaN
  for (const [u, w, r, h] of a.obstacles) {
    if (h < y || Math.abs(u - x) > r + a.radius) continue
    if ((u - x) ** 2 + (w - z) ** 2 < (r + a.radius) ** 2) return NaN
  }
  const r = a.radius * 0.78
  for (const [dx, dz] of axes) {
    const edge = soil(x + dx * r, z + dz * r)
    if (edge < 0.12 || Math.abs(y - edge) > r * 0.72) return NaN
  }
  return y
}
const axes = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
]
const delta = (a, b) => Math.atan2(sin(a - b), cos(a - b))

function choose(a, player, flee) {
  const r = a.random
  const base = flee ? Math.atan2(a.x - player.x, a.z - player.z) : r() * tau
  for (let j = 0; j < 12; j++) {
    const angle = base + (flee ? (j % 2 ? -1 : 1) * j * 0.217 : j * 2.4)
    const d = j >= 8 ? 0.52 + r() * 0.75 : flee ? 2 + r() * 2.8 : 1.4 + r() * a.range * 0.68
    const x = a.x + d * sin(angle),
      z = a.z + d * cos(angle)
    if (hypot(x - a.homeX, z - a.homeZ) > a.range + (flee ? 5 : 0)) continue
    // A safe endpoint is not enough if the path crosses a drop or a trunk.
    let clear = true
    for (let k = 1; k <= 5; k++) {
      const u = lerp(a.x, x, k / 5),
        w = lerp(a.z, z, k / 5)
      if (!Number.isFinite(footing(a, u, w))) {
        clear = false
        break
      }
    }
    if (!clear) continue
    a.goalX = x
    a.goalZ = z
    a.mode = flee ? 'flee' : 'roam'
    a.timer = flee ? 1.6 : 1.4 + d / a.walk
    return
  }
  a.goalX = a.homeX
  a.goalZ = a.homeZ
  a.mode = 'return'
  a.timer = 0.9
}

// Step in seconds. An animal never inherits the player's displacement or elevation.
export function advance(a, player, dt, neighbours, greeting = false) {
  if (!dt) return
  const dx = player.x - a.x,
    dz = player.z - a.z
  const d = Math.abs(player.y - a.y) < a.clearance + 0.35 ? hypot(dx, dz) : Infinity
  const personal = a.radius + 0.33
  const alert = d < personal + 0.42
  a.timer -= dt
  a.watch -= dt
  if (greeting && !alert) {
    a.mode = 'greet'
    a.timer = 0.45
  } else if (alert && (a.mode !== 'flee' || a.timer < 0.2)) {
    choose(a, player, true)
    a.watch = 3
  } else if (d < 2.65 && a.watch <= 0 && a.mode !== 'flee') {
    a.mode = 'listen'
    a.timer = 0.58 + a.random() * 0.82
    a.watch = 6 + a.random() * 5
  } else if (a.timer <= 0) {
    if (
      (a.mode === 'roam' || a.mode === 'flee' || a.mode === 'return') &&
      (a.speed > 0.1 || a.mode === 'return')
    ) {
      a.mode = a.activity
      a.timer = 0.76 + a.random() * (a.species === 7 ? 3.9 : 2.18)
    } else choose(a, player, false)
  }
  const watching = a.mode === 'listen' || a.mode === 'greet'
  const eating = a.mode === a.activity
  const running = a.mode === 'flee'
  const x = a.goalX - a.x,
    z = a.goalZ - a.z
  const distance = hypot(x, z)
  const target = watching ? Math.atan2(dx, dz) : eating ? a.heading : Math.atan2(x, z)
  const turn = delta(target, a.heading)
  a.heading += Math.sign(turn) * Math.min(Math.abs(turn), dt * (running ? 10 : 4.5))
  const moving = !watching && !eating
  const desired = moving
    ? (running ? a.escape : a.walk) * sat(1.65 - 3 * Math.abs(turn)) * sat(distance * 3)
    : 0
  a.speed = lerp(a.speed, desired, 1 - Math.exp(-dt * (running ? 14 : 9)))
  a.rest = lerp(a.rest, +eating, 1 - Math.exp(-dt * 5))
  a.focus = lerp(a.focus, +watching, 1 - Math.exp(-dt * 6))
  const travel = Math.min(distance, dt * a.speed)
  if (moving && distance < 0.24) a.timer = 0
  if (travel < 0.0001) return
  const u = a.x + travel * sin(a.heading),
    w = a.z + travel * cos(a.heading)
  const y = footing(a, u, w)
  const blocked =
    !Number.isFinite(y) ||
    Math.abs(y - a.y) > travel * 0.95 + 0.009 ||
    (d < personal + travel && hypot(u - player.x, w - player.z) < Math.min(d, personal)) ||
    neighbours.some(
      (b) =>
        b !== a &&
        (u - b.x) ** 2 + (w - b.z) ** 2 < (a.radius + b.radius) ** 2 &&
        (u - b.x) ** 2 + (w - b.z) ** 2 < (a.x - b.x) ** 2 + (a.z - b.z) ** 2,
    )
  if (blocked) {
    a.speed = 0
    if (Math.abs(turn) < 0.25 || eating || watching) choose(a, player, alert)
    return
  }
  a.x = u
  a.z = w
  a.y = y
  a.phase += travel * (a.species === 2 ? 4.6 : a.species === 7 ? 10 : 6.7)
}

// Limit only the component directed into each animal. The remaining motion
// slides around it, even at sprint speed. No vertical correction or pushing.
export function avoidAnimals(p, x, z, contacts) {
  for (const {
    position: q,
    userData: { radius, clearance },
  } of contacts) {
    const u = p.x - q.x,
      w = p.z - q.z
    const d = hypot(u, w)
    if (d > radius + 1.2 || p.y > q.y + clearance || p.y < q.y - 1.56 || d < 0.0001) continue
    const nx = u / d,
      nz = w / d
    const inward = -((x - p.x) * nx + (z - p.z) * nz)
    const excess = inward - Math.max(0, d - radius - 0.32)
    if (excess <= 0) continue
    const side = (x - p.x) * nz - (z - p.z) * nx >= 0 ? 1 : -1
    x += excess * (nx + 0.53 * side * nz)
    z += excess * (nz - 0.53 * side * nx)
  }
  return [x, z]
}

// Refresh the neighbourhood when travelling beyond the home patch.
function refreshObstacles(a, x, z) {
  if (a.scanX != null && hypot(a.scanX - x, a.scanZ - z) < 8) return
  a.scanX = x
  a.scanZ = z
  a.obstacles = solids.filter(([u, w, r]) => hypot(u - x, w - z) < a.range + 25 + r)
}

export function accompany(a, p, dt, nearby, pet = false) {
  let d = hypot(p.x - a.x, p.z - a.z)
  // Wait at water, sheer drops and elevated buildings. Only regroup on land.
  const dry = soil(p.x, p.z) > 0.2 && Math.abs(soil(p.x, p.z) - p.y) < 0.54
  if (!pet && dry && (d > 16 || a.stalled > 2.6)) {
    refreshObstacles(a, p.x, p.z)
    for (let j = 0; j < 32; j++) {
      const angle = j * 2.4 + (p.heading || 0)
      const r = 2.3 + j * 0.069
      const x = p.x + sin(angle) * r,
        z = p.z + cos(angle) * r
      const y = footing(a, x, z)
      if (
        !Number.isFinite(y) ||
        Math.abs(y - p.y) > 1.45 ||
        nearby.some((b) => b !== a && hypot(b.x - x, b.z - z) < a.radius + b.radius)
      )
        continue
      Object.assign(a, { x, y, z, speed: 0, stalled: 0 })
      d = r
      break
    }
  }
  refreshObstacles(a, a.x, a.z)
  const angle = Math.atan2(p.x - a.x, p.z - a.z)
  const turn = delta(angle, a.heading)
  a.heading += Math.sign(turn) * Math.min(Math.abs(turn), dt * 8)
  a.mode = pet ? 'pet' : 'follow'
  a.focus = lerp(a.focus, 1, 1 - Math.exp(-8 * dt))
  a.rest *= Math.exp(-dt * 10)
  const spacing = pet ? a.radius + 0.43 : a.radius + 1.13
  const gap = d - spacing
  const target =
    (!dry && !pet) || gap < 0.05
      ? 0
      : Math.min(pet ? 3.6 : 10.6, gap * (pet ? 6 : 3.5)) * sat(2 - Math.abs(turn))
  a.speed = lerp(a.speed, target, 1 - Math.exp(-dt * 11))
  const stride = Math.min(Math.max(0, gap), a.speed * dt)
  if (stride < 0.0001) {
    a.speed = 0
    if (gap < 0.15) a.stalled = 0
    return
  }
  for (const s of [0, 0.52, -0.52, 1, -1, 1.44, -1.44]) {
    const bearing = angle + s
    const x = a.x + sin(bearing) * stride,
      z = a.z + cos(bearing) * stride
    const y = footing(a, x, z)
    if (!Number.isFinite(y) || Math.abs(a.y - y) > stride * 0.99 + 0.011) continue
    if (nearby.some((b) => b !== a && hypot(b.x - x, b.z - z) < a.radius + b.radius)) continue
    a.stalled = Math.abs(s) > 1 ? (a.stalled || 0) + dt : 0
    Object.assign(a, { x, y, z })
    a.phase += stride * (a.species === 2 ? 4.6 : 6.7)
    return
  }
  a.stalled = (a.stalled || 0) + dt
  a.speed = 0
}

export function release(a) {
  a.homeX = a.goalX = a.x
  a.homeZ = a.goalZ = a.z
  a.timer = a.speed = a.stalled = 0
  a.mode = 'roam'
}
