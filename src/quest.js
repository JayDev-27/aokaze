import { chart, drawChart } from './atlas.js'
import { zones, locate, edge, transition, rangeHeight, caldera } from './range.js'
import {
  T,
  mesh,
  group,
  v,
  col,
  scene,
  clock,
  pi,
  tau,
  cos,
  sin,
  abs,
  hypot,
  paint,
  mapTrees,
  solids,
  rand,
  sat,
  smooth,
  lerp,
} from './core.js'
import { ground, bridge, trail, isles, grove } from './land.js'
import { chime } from './audio.js'
export const $ = (q) => document.querySelector(q)
const list = [
  [3.5, 29.5],
  [0, 1],
  [21, -20],
  [-27, -22],
  [31, 37],
  [0, -37],
  ...isles.slice(1).map(([x, y, z, r]) => [x, z + r * 0.78, y]),
]
export const castle = v(-39, 26, -87)
let timer
export function say(msg, delay = 2800) {
  clearTimeout(timer)
  $('#message').textContent = msg
  $('#message').classList.add('show')
  timer = setTimeout(() => $('#message').classList.remove('show'), delay)
}
function halo() {
  return paint(128, 128, (c) => {
    let g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.26, '#ffffff86')
    g.addColorStop(1, '#ffffff00')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  })
}
const saved = () => {
  try {
    return JSON.parse(localStorage.getItem('aokaze.progress')) || []
  } catch {
    return []
  }
}
const progress = [
  ...new Set([saved()].flat().filter((i) => Number.isInteger(i) && i >= 0 && i < list.length)),
]
export function save() {
  try {
    localStorage.setItem('aokaze.progress', JSON.stringify(progress))
  } catch {}
}
export function makeQuest() {
  const gold = new T.MeshBasicMaterial({ color: 0xffd444 }),
    bright = new T.MeshBasicMaterial({ color: 0xfffee3 })
  let glow = new T.SpriteMaterial({
    map: halo(),
    color: 0xffc43b,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
  let items = list.map(([x, z, y = ground(x, z)], i) => {
    let g = group(scene, x, y + 1.42, z)
    const center = mesh(new T.OctahedronGeometry(0.271), bright, g)
    center.scale.set(0.63, 1.42, 0.63)
    const frame = mesh(new T.TorusGeometry(0.382, 0.024, 6, 4), gold, g)
    frame.scale.y = 1.39
    const ring = mesh(new T.TorusGeometry(0.484, 0.009, 5, 40), bright, g)
    let spot = new T.Sprite(glow)
    spot.scale.setScalar(2.7)
    g.add(spot)
    let sparks = group(g)
    for (let n = 0; n < 10; n++)
      mesh(
        new T.OctahedronGeometry(rand(0.015, 0.048)),
        bright,
        sparks,
        0.63 * cos(n * 2.4),
        rand(-0.8, 0.8),
        0.63 * sin(n * 2.4),
      )
    return { x, z, y, g, frame, ring, sparks, size: i === 5 ? 1.55 : 1 }
  })
  let result = { count: 0, won: false, items, update, finish, reset, clearView }
  // A sigil between the camera and the traveller can fill the whole screen.
  // Shrink only its artwork. Visibility also tracks collection on the map.
  function clearView(eye) {
    for (const { g, size } of items)
      if (g.visible) {
        const distance = g.position.distanceTo(eye)
        g.scale.setScalar(size * smooth(0.91, 2.72, distance))
      }
  }
  function refresh() {
    result.count = progress.filter((x) => x < 5).length
    result.won = progress.includes(5)
    items.forEach(
      ({ g }, i) =>
        (g.visible =
          !progress.includes(i) && (i < 5 || (i === 5 && result.count === 5) || (i > 5 && result.won))),
    )
    let found = progress.filter((i) => i > 5).length
    $('#goal').textContent = result.won
      ? found === 6
        ? 'The Wind Isles'
        : 'Beyond the Clouds'
      : result.count === 5
        ? 'To the Sky Palace'
        : 'Echoes of the Wind'
    $('#task').innerHTML = result.won
      ? found === 6
        ? 'All islands discovered'
        : 'Sky sigils  <span id="counter">' + found + ' / 6</span>'
      : result.count === 5
        ? 'Enter the north gate'
        : 'Gather wind sigils <span id="counter">' + result.count + ' / 5</span>'
    $('#story').textContent = result.won
      ? 'Jump twice to fly. Hold jump to climb or sprint to descend. Find six sky sigils on the floating islands.'
      : result.count === 5
        ? 'Follow the gold marker to the north gate to fly to the Sky Palace.'
        : 'Gather the five wind sigils to open the way to the Sky Palace.'
    $('#legend').textContent = 'Drag to pan · Tap to pin · Select a numbered marker to travel'
  }
  refresh()
  function finish() {
    progress.push(5)
    refresh()
    save()
    say('Sky Palace  ✦  Free flight unlocked', 5000)
    chime(5)
  }
  function reset() {
    progress.length = 0
    refresh()
    save()
  }
  function update(t, p) {
    for (let [i, { x, z, y, g, frame, ring, sparks }] of items.entries()) {
      if (!g.visible) continue
      g.position.y = y + 1.32 + 0.15 * sin(t * 2 + i)
      frame.rotation.y = t * 1.42
      ring.rotation.y = -t * 0.85
      sparks.rotation.y = t * 1.25
      if (hypot(x - p.x, z - p.z) < 1.85 && abs(p.y + 1 - g.position.y) < 3.15) {
        if (i === 5) return true
        if (i > 5) {
          progress.push(i)
          refresh()
          save()
          chime(5)
          const n = progress.filter((j) => j > 5).length
          say(n === 6 ? 'All seven sky islands discovered!' : 'Sky sigil  ✦  ' + n + ' / 6')
          continue
        }
        progress.push(i)
        refresh()
        save()
        chime(result.count)
        say(result.count === 5 ? 'The north gate is open' : 'Wind sigil   ✦   ' + result.count + ' / 5')
      }
    }
  }
  return result
}
export function maps(quest) {
  let base = document.createElement('canvas')
  base.width = base.height = 1920
  const c = base.getContext('2d'),
    s = 3
  c.fillStyle = '#4db2ca'
  c.fillRect(0, 0, 1920, 1920)
  c.translate(960, 960)
  c.scale(s, s)
  for (let i = -282; i < 318; i++)
    for (let j = -175; j < 318; j++) {
      let x = i / 2,
        z = j / 2,
        y = ground(x, z)
      c.fillStyle =
        y < -0.9
          ? '#4db2ca'
          : y < 0
            ? '#70dcd3'
            : bridge(x, z)
              ? '#b87648'
              : trail(x, z) < 0.5
                ? '#ffe4af'
                : y < 0.65
                  ? '#e6cf93'
                  : y > 10
                    ? '#6a995e'
                    : y > 5
                      ? '#a9c969'
                      : '#8ec369'
      c.fillRect(x, z, 0.52, 0.52)
    }
  const coast = document.createElement('canvas')
  coast.width = coast.height = 560
  const pen = coast.getContext('2d'),
    pixels = pen.createImageData(560, 560)
  const colors = zones.map((row) => [col(row[1]), col(row[2])])
  for (let z = -edge; z <= edge; z++)
    for (let x = -edge; x <= edge; x++) {
      const r = hypot(x, z)
      if (r < 158 || r > edge) continue
      const h = rangeHeight(x, z)
      if (h < 0) continue
      const [i, j, w] = transition(x, z)
      const color = (k) => colors[k][0].clone().lerp(colors[k][1], sat(0.16 + h * 0.014))
      const c = color(i)
        .lerp(color(j), w)
        .multiplyScalar(Math.max(0.38, 0.96 + 0.27 * (rangeHeight(x - 1, z - 1) - h)))
      if (h < 1) c.setHex(0xffe6b0)
      if (caldera(x, z) < 10) c.setHex(0xff7435)
      c.convertLinearToSRGB()
      pixels.data.set([255 * c.r, 255 * c.g, 255 * c.b, 255], 4 * ((z + 280) * 560 + x + 280))
    }
  pen.putImageData(pixels, 0, 0)
  c.drawImage(coast, -280, -280)
  for (let [x, z, h, pink] of mapTrees) {
    c.fillStyle = pink ? '#ffb6bc' : '#569b60'
    c.beginPath()
    c.arc(x, z, h * 0.22, 0, tau)
    c.fill()
  }
  for (let [x, z, r] of solids)
    if (r > 2 && x > -84) {
      c.fillStyle = '#76554c'
      c.fillRect(x - r, z - r, r * 2, r * 2)
      c.fillStyle = '#d77a58'
      c.fillRect(x - r + 0.44, z - r + 0.44, r * 2 - 0.88, r * 2 - 1)
    }
  c.fillStyle = '#ffc1d4'
  c.beginPath()
  c.arc(grove[0], grove[1], 9.6, 0, tau)
  c.fill()
  for (let [x, y, z, r] of isles) {
    c.fillStyle = '#438caa'
    c.beginPath()
    c.arc(x + 1.2, z + 2, r, 0, tau)
    c.fill()
    c.fillStyle = '#99c479'
    c.strokeStyle = '#ffedad'
    c.lineWidth = 0.6
    c.beginPath()
    c.arc(x, z, r, 0, tau)
    c.fill()
    c.stroke()
    c.fillStyle = '#b25846'
    c.fillRect(x - r * 0.42, z - r * 0.42, r * 0.84, r * 0.84)
  }
  return function map(p, yaw, large = false) {
    let cv = large ? $('#map canvas') : $('#compass'),
      w = cv.width,
      ctx = cv.getContext('2d'),
      k = large ? (w / 586) * chart.scale : w / 61
    let cx = large ? chart.x : p.x,
      cz = large ? chart.z : p.z
    ctx.save()
    ctx.fillStyle = '#4db2ca'
    ctx.fillRect(0, 0, w, w)
    ctx.translate(w * 0.5, w * 0.5)
    ctx.drawImage(base, (-320 - cx) * k, (-320 - cz) * k, 640 * k, 640 * k)
    if (large) {
      ctx.textAlign = 'center'
      ctx.font = 'bold 21px Georgia'
      ctx.textAlign = 'center'
      ctx.fillStyle = '#fff'
      ctx.shadowColor = '#112c45'
      ctx.shadowBlur = 6
      for (let [title, x, z] of [
        ['Cherry Grove', -112, -50],
        ['Sky Palace', -39, -124],
        ['Cedar Pass', 101, -42],
        ['Lotus Vale', 1, 90],
        ['Shrine Town', -12, -36],
      ])
        ctx.fillText(title, (x - cx) * k, (z - cz) * k)
    }
    for (let { x, z, g } of quest.items) {
      if (!g.visible) continue
      let a = (x - cx) * k,
        b = (z - cz) * k,
        d = large ? 1 : Math.max(1, hypot(a, b) / (w * 0.445))
      ctx.save()
      ctx.translate(a / d, b / d)
      ctx.rotate(0.7854)
      ctx.shadowBlur = 5
      ctx.shadowColor = '#5d3415'
      ctx.fillStyle = '#ffb600'
      ctx.strokeStyle = '#fffbea'
      ctx.lineWidth = 3.3
      ctx.fillRect(-9, -9, 18, 18)
      ctx.strokeRect(-9, -9, 18, 18)
      ctx.restore()
    }
    drawChart(ctx, p, w, k, cx, cz, large)
    ctx.translate((p.x - cx) * k, (p.z - cz) * k)
    ctx.rotate(-yaw)
    ctx.shadowColor = '#0c2846'
    ctx.shadowBlur = 5
    ctx.strokeStyle = '#194365'
    ctx.lineWidth = 3
    ctx.fillStyle = 'white'
    ctx.beginPath()
    ctx.moveTo(0, -21)
    ctx.lineTo(15, 16)
    ctx.lineTo(0, 10)
    ctx.lineTo(-15, 16)
    ctx.closePath()
    ctx.stroke()
    ctx.fill()
    ctx.restore()
  }
}
