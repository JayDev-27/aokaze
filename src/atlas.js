import { grove } from './land.js'
import { zones, locate, edge } from './range.js'
import { tau, hypot } from './core.js'
export const chart = { x: 0, z: 0, scale: 1, marker: null, icons: [] }
const $ = (q) => document.querySelector(q)
const distance = (p, m) => Math.round(hypot(p.x - m.x, p.z - m.z))
export function navigation(halls, redraw, travel) {
  const c = $('#map canvas')
  const pointers = new Map()
  let moved = false
  const fit = () => {
    const limit = 293 * (1 - 1 / chart.scale)
    for (const q of ['x', 'z']) chart[q] = Math.max(-limit, Math.min(limit, chart[q]))
    redraw()
  }
  const zoom = (factor, x = 0, z = 0) => {
    const old = chart.scale
    chart.scale = Math.min(8, Math.max(1, old * factor))
    chart.x += x * (1 / old - 1 / chart.scale)
    chart.z += z * (1 / old - 1 / chart.scale)
    fit()
  }
  const coords = (e) => {
    const r = c.getBoundingClientRect(),
      x = (e.clientX - r.left) / r.width - 0.5,
      z = (e.clientY - r.top) / r.height - 0.5
    return document.body.classList.contains('sideways') ? [586 * z, -586 * x] : [586 * x, 586 * z]
  }
  c.onwheel = (e) => {
    e.preventDefault()
    zoom(Math.exp(-e.deltaY * 0.0028), ...coords(e))
  }
  c.onpointerdown = (e) => {
    c.setPointerCapture(e.pointerId)
    if (!pointers.size) moved = false
    else moved = true
    pointers.set(e.pointerId, coords(e))
  }
  c.onpointermove = (e) => {
    if (!pointers.has(e.pointerId)) return
    const [x, z] = coords(e),
      [a, b] = pointers.get(e.pointerId)
    if (!moved && hypot(x - a, z - b) < 4) return
    moved = true
    if (pointers.size === 2) {
      const [u, v] = [...pointers.entries()].find(([id]) => id !== e.pointerId)[1]
      zoom(hypot(u - x, v - z) / Math.max(0.1, hypot(u - a, v - b)), (x + u) * 0.5, (v + z) * 0.5)
    } else {
      chart.x += (a - x) / chart.scale
      chart.z += (b - z) / chart.scale
      fit()
    }
    pointers.set(e.pointerId, [x, z])
  }
  c.onpointercancel = (e) => pointers.delete(e.pointerId)
  c.onpointerup = (e) => {
    pointers.delete(e.pointerId)
    if (moved) return
    const [a, b] = coords(e),
      x = chart.x + a / chart.scale,
      z = chart.z + b / chart.scale
    let best = 21 / chart.scale,
      match
    for (const m of chart.icons) {
      const d = hypot(x - m.x, z - m.z)
      if (d < best) {
        best = d
        match = m
      }
    }
    if (!match && hypot(x, z) > edge) return
    chart.marker = match ?? { x, z, title: 'Waypoint' }
    redraw()
  }
  $('#nearby').onclick = () => {
    chart.scale = 3.3
    chart.x = 0
    chart.z = 0
    fit()
  }
  $('#larger').onclick = () => zoom(1.52)
  $('#smaller').onclick = () => zoom(1 / 1.52)
  $('#resetView').onclick = () => zoom(1 / chart.scale)
  $('#unpin').onclick = () => {
    chart.marker = null
    redraw()
  }
  $('#warp').onclick = () => {
    if (chart.marker) travel(chart.marker)
  }
  chart.halls = halls
}
export function drawChart(ctx, p, w, k, cx, cz, large) {
  const { marker, scale } = chart
  if (large) {
    chart.icons = []
    const icon = (m, code, bg, sz) => {
      const x = (m.x - cx) * k,
        z = (m.z - cz) * k
      if (Math.max(Math.abs(x), Math.abs(z)) > w * 0.5 + sz) return
      chart.icons.push(m)
      ctx.save()
      ctx.translate(x, z)
      ctx.shadowBlur = 6
      ctx.shadowColor = '#173450'
      ctx.fillStyle = bg
      ctx.strokeStyle = '#ffefcc'
      ctx.lineWidth = 2.6
      ctx.beginPath()
      ctx.arc(0, 0, sz, 0, tau)
      ctx.fill()
      ctx.stroke()
      ctx.shadowBlur = 0
      ctx.fillStyle = '#fff8de'
      ctx.font = 'bold ' + (sz + 3) + 'px system-ui'
      ctx.textAlign = 'center'
      ctx.fillText(code, 0, sz * 0.42)
      ctx.restore()
    }
    zones.forEach(([title], i) => {
      const [x, z] = locate(i, 222)
      icon({ x, z, title, zone: i }, i + 1, '#142638', 23)
    })
    icon({ x: grove[0], z: grove[1], title: 'Cherry Grove', grove: true }, '✿', '#a53668', 21)
    for (const h of chart.halls ?? []) {
      if ((scale < 4 && h.n === 1) || (scale < 2.45 && h.n < 4)) continue
      icon(
        { x: h.x, z: h.z, title: h.n === 1 ? h.name : h.name + ' · ' + h.n + ' floors', hall: h },
        h.n + 'F',
        '#922f28',
        19,
      )
    }
    if (scale >= 2) {
      icon({ x: -19, z: 24, title: 'Sunken Garden', lake: true }, '≈', '#116487', 18)
      for (const [x, z, title] of [
        [1.51, 19.3, 'Mio'],
        [6.68, -19, 'Sora'],
      ])
        icon({ x, z, title }, '…', '#227253', 14)
    }
    $('#pinInfo').hidden = !marker
    $('#warp').hidden = !(marker?.grove || marker?.hall || marker?.lake || marker?.zone != null)
    if (marker) $('#pinInfo strong').textContent = marker.title + ' · ' + distance(p, marker) + ' m'
  }
  if (!marker) return
  let x = (marker.x - cx) * k,
    z = (marker.z - cz) * k
  if (!large) {
    const f = Math.max(1, hypot(x, z) / (w * 0.427))
    x /= f
    z /= f
  }
  ctx.save()
  ctx.beginPath()
  ctx.moveTo((p.x - cx) * k, (p.z - cz) * k)
  ctx.lineTo(x, z)
  ctx.strokeStyle = '#fffbeb'
  ctx.lineWidth = 3
  ctx.setLineDash([6, 7])
  ctx.stroke()
  ctx.setLineDash([])
  ctx.translate(x, z)
  ctx.fillStyle = '#eb487e'
  ctx.strokeStyle = '#fff9e4'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.bezierCurveTo(-5, -8, -16, -17, -16, -27)
  ctx.arc(0, -27, 16, Math.PI, 0)
  ctx.bezierCurveTo(16, -17, 5, -8, 0, 0)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = 'white'
  ctx.beginPath()
  ctx.arc(0, -27, 6, 0, tau)
  ctx.fill()
  ctx.restore()
}
