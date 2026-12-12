import { T, group, mesh, geometry, sin, sat } from './core.js'
import { level, sill, rise, rail, run, stairPath } from './stairs.js'
import { titles } from './tower.js'
import { chime } from './audio.js'
import { $, say } from './quest.js'

// Each clue is tied to a physical object. One crane lives in a single-storey shrine.
const secrets = [
  [18, 15, 1, 'The first rider left a feather inside this book.'],
  [27, -23, 3, 'Two dragons still remember the sound of this bell.'],
  [9, 101, 2, 'Every lotus on the pond began as a wish.'],
  [-39, -100, 4, 'The stars turn once for every journey home.'],
  [14, 36, 0, 'At dawn, the first crane calls to the swans.'],
]
export function treasures(halls) {
  const key = 'aokaze.cranes'
  let found = new Set()
  try {
    const data = JSON.parse(localStorage.getItem(key))
    if (Array.isArray(data)) found = new Set(data.filter((i) => Number.isInteger(i) && secrets[i]))
  } catch {}
  const persist = () => {
    try {
      localStorage.setItem(key, JSON.stringify([...found]))
    } catch {}
  }
  const gold = new T.MeshLambertMaterial({ color: 0xffcf58, emissive: 0xac500d, side: T.DoubleSide })
  const cranes = secrets.map(([x, z, k, text], id) => {
    const h = halls.find((h) => h.x === x && h.z === z)
    const g = group(h.roomGroup, h.n === 1 ? 0.57 : -1.19, sill + rise * k + 0.99, -2.15)
    const face = (points, idx, parent = g) => mesh(geometry(points, idx), gold, parent)
    face(
      [-0.19, 0, 0, 0, 0.08, 0, 0.21, 0, 0, 0, -0.085, 0, 0.24, 0.28, 0, 0.31, 0.19, 0, -0.35, 0.16, 0],
      [0, 1, 3, 1, 2, 3, 1, 2, 4, 2, 4, 5, 6, 0, 1],
    )
    const wings = [-1, 1].map((s) =>
      face(
        [-0.14, 0, 0, 0.11, 0, 0, -0.17, 0.18, 0.32 * s, -0.02, 0.12, 0.15 * s],
        [0, 1, 3, 0, 3, 2, 3, 1, 2],
      ),
    )
    return { g, wings, h, k, id, text, taken: -Infinity }
  })
  let next,
    route = null,
    room
  const up = $('#ascend'),
    down = $('#descend'),
    find = $('#inspect'),
    label = $('#storey strong')
  function walk(upward) {
    if (!room || route) return
    const points = stairPath(room.h, room.p, upward)
    if (points.length) route = { points, h: room.h }
  }
  up.onclick = () => walk(true)
  down.onclick = () => walk(false)
  find.onclick = () => {
    if (!next || found.has(next.id)) return
    found.add(next.id)
    persist()
    next.taken = room.time
    chime(found.size)
    say(
      found.size === secrets.length
        ? 'All five cranes found  ·  Sky dance unlocked'
        : next.text + '  ✦  ' + found.size + ' / 5',
      4400,
    )
    find.hidden = true
  }
  return {
    get count() {
      return found.size
    },
    get unlocked() {
      return found.size === secrets.length
    },
    reset() {
      found.clear()
      persist()
      for (const c of cranes) c.taken = -Infinity
    },
    cancel() {
      route = null
    },
    guide(h, p) {
      if (!route) return
      if (h !== route.h) {
        route = null
        return
      }
      const pts = route.points
      while (pts.length && Math.hypot(pts[0][0] - p.x, pts[0][1] - p.z) < 0.052 * h.s) pts.shift()
      if (!pts.length) {
        route = null
        return
      }
      const [x, z] = pts[0]
      return Math.atan2(p.x - x, p.z - z)
    },
    update(p, h, time) {
      room = { p, h, time }
      const tower = h?.n > 1
      document.body.classList.toggle('indoors', !!h)
      $('#storey').hidden = !tower
      next = null
      if (tower) {
        const k = level(h, p.y)
        const inStair = (p.x - h.x) / h.s > rail && (p.z - h.z) / h.s < run + 0.24
        const text = k + 1 + 'F / ' + h.n + 'F  ·  ' + titles[k]
        if (label.textContent !== text) label.textContent = text
        up.hidden = k === h.n - 1 || inStair || !!route
        down.hidden = k === 0 || inStair || !!route
      }
      for (const c of cranes) {
        const age = time - c.taken,
          taken = found.has(c.id)
        c.g.visible = h === c.h && (!taken || age < 1.44)
        if (!c.g.visible) continue
        c.g.position.y = sill + c.k * rise + 0.98 + 0.043 * sin(2.7 * time) + (taken ? age : 0)
        c.g.rotation.y = time * 0.83
        c.g.scale.setScalar(taken ? 1 - sat(age / 1.44) ** 3 : 1)
        for (const [j, w] of c.wings.entries())
          w.rotation.x = (j ? 1 : -1) * 0.34 * sin(time * (taken ? 13 : 3.2))
        if (
          !taken &&
          level(h, p.y) === c.k &&
          Math.hypot((p.x - h.x) / h.s - c.g.position.x, (p.z - h.z) / h.s + 2.15) < 1.86
        )
          next = c
      }
      find.hidden = !next
    },
  }
}
