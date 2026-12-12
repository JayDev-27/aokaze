import { T, pi, tau, sin, cos, noise, paint, Batch, group, scene, col } from './core.js'
import { rise } from './stairs.js'
import { seasons } from './climate.js'

// A residence keeps the same timber, tile glaze and crest on every storey.
const finishes = [
  [0x88352c, 0xca3325, 0xf3b956, 0x9c2025, 0xb8bbff],
  [0x472537, 0x852d49, 0xf4c477, 0xba4972, 0xffa8ef],
  [0x3b262a, 0x9b5c38, 0xe7a757, 0xdb6e32, 0xffd4b8],
  [0x402b32, 0x196863, 0xe8c073, 0x178889, 0x86ffe7],
  [0x5c2821, 0x962722, 0xf4b445, 0x24589b, 0x7ab8ff],
  [0x522d20, 0x923c26, 0xffcf7e, 0x762e59, 0xe1bbfe],
  [0x45222d, 0x304469, 0xffd08b, 0x425088, 0x8db4e2],
  [0x603421, 0xaa5228, 0xeeaf62, 0x687533, 0xacf4d4],
]
const names = [
  'Windbell',
  'Orchid',
  'Inkstone',
  'Heron',
  'Rain',
  'Juniper',
  'Silk',
  'Amber',
  'Mist',
  'Wisteria',
  'Firefly',
  'Peony',
  'Crimson',
  'Reed',
  'Egret',
  'Willow',
  'Plum',
  'Moonrise',
  'Jade',
  'Starling',
  'Sunflower',
  'Bamboo',
  'Kite',
  'Ember',
  'Summer',
  'Saffron',
  'Cedar',
  'Moss',
  'Lotus',
  'Cloud',
  'Kingfisher',
  'Autumn',
  'Dawn',
  'Hare',
  'Pine',
]
const skyNames = [
  'Sky Palace',
  'Vermilion Hall',
  'Azure Hall',
  'Moon Gate',
  'Star Garden',
  'Thunder Hall',
  'Dusk Pavilion',
  'Dawn Pavilion',
  'Snow Lantern',
]
export function houseStyle(id, n) {
  const [wood, red, gold, silk, glaze] = finishes[id === 35 ? 0 : id % 8]
  const name =
    skyNames[id - names.length] ??
    names[id] +
      ' ' +
      (n === 1 ? ['Tea House', 'Library', 'Shrine'][id % 3] : n === 2 ? 'Pavilion' : 'Pagoda')
  return {
    id,
    name,
    wood,
    red,
    gold,
    silk,
    glaze,
    flare: 0.48 + ((id * 13) % 17) * 0.052,
    design: id % 7,
    points: 4 + ((id * 3) % 7),
  }
}

const ink = 0x301f2a
const ring = new T.TorusGeometry(1, 0.072, 5, 28)
const beamMat = seasons(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), 'halls')
const disk = new T.CircleGeometry(1, 24)
function crest(b, x, y, z, r, style) {
  const { gold, silk, points } = style
  b.put(disk, x, y, z, r, r, 1, silk)
  b.put(ring, x, y, z + 0.004, r, r, r, gold)
  for (let j = 0; j < points; j++) {
    const a = (tau * j) / points
    b.rock(
      x + sin(a) * 0.45 * r,
      y + cos(a) * 0.45 * r,
      z + 0.021,
      0.16 * r,
      0.36 * r,
      0.054 * r,
      gold,
      0,
      0,
      -a,
    )
  }
  b.rock(x, y, z + 0.024, 0.21 * r, 0.21 * r, 0.09 * r, gold)
}

// The distant silhouette is baked with the building. Fine joinery and
// window screens use a separate culled mesh near each facade.
export function finial(b, x, y, z, s, style, fancy) {
  const { gold, red, design } = style
  const H = fancy ? 8.45 : 6.66
  if (design === 1 || design === 5 || style.id === 35) {
    const r = (fancy ? 0.49 : 0.33) * s
    for (const a of [0, pi / 2]) b.put(ring, x, y + H * s, z, r, r, r, gold, a)
    b.rock(x, y + H * s, z, r * 0.52, r * 0.58, r * 0.52, red)
  } else if (design === 4 || design === 2) {
    for (let side of [-1, 1])
      for (let j = 0; j < 5; j++) {
        const h = (j) => y + s * (6.1 + 0.034 * j * j)
        b.rod(
          x + side * 0.29 * s * j,
          h(j),
          z,
          x + side * 0.29 * s * (j + 1),
          h(j + 1),
          z,
          s * (0.17 - 0.023 * j),
          j < 4 ? red : gold,
          0.74,
        )
      }
  } else {
    for (let j = 0; j < 3; j++)
      b.rock(
        x,
        y + (H - 0.18 * j) * s,
        z,
        s * (0.13 + 0.07 * j),
        0.135 * s,
        s * (0.13 + 0.07 * j),
        gold,
      )
  }
}
export function detailHall(h, style, screen) {
  const { id, gold, red, wood, silk, design } = style
  const b = new Batch()
  const frame = group(scene, h.x, h.y, h.z)
  frame.scale.set(h.s, h.sy, h.s)
  h.detail = frame
  for (let storey = 0; storey < h.n; storey++) {
    const y = storey * rise
    for (const side of [-1, 1]) {
      // Interlocked bracket arms carry the underside of the eaves.
      for (const dir of [0, 1]) {
        for (let j = -1; j <= 1; j++) {
          const block = (u, v, w, H, d, c) =>
            b.box(
              dir ? side * v : j * 2.61,
              y + u,
              dir ? j * 2.61 : side * v,
              dir ? d : w,
              H,
              dir ? w : d,
              c,
            )
          block(2.53, 3.03, 0.31, 0.29, 0.22, red)
          block(2.68, 3.13, 0.58, 0.12, 0.46, gold)
          block(2.79, 3.31, 0.31, 0.14, 0.81, wood)
          block(2.88, 3.58, 0.74, 0.13, 0.26, red)
          block(2.97, 3.74, 0.17, 0.1, 0.97, wood)
        }
      }
      if (storey > 0) {
        b.box(side * 1.91, y + 2.53, 2.958, 1.09, 0.14, 0.082, silk)
        for (let j = 0; j < 3; j++)
          b.box(side * (1.52 + j * 0.38), y + 2.53, 3.02, 0.092, 0.092, 0.031, gold, 0, 0, pi / 4)
        if (h.sky || design % 2 === 0) {
          const l = 0.94 + 0.19 * ((storey + id) % 3)
          b.box(side * 2.69, y + 2.19, 3.16, 0.47, l, 0.072, silk)
          b.box(side * 2.69, y + 2.21 - l * 0.5, 3.17, 0.47, 0.048, 0.079, gold)
          crest(b, side * 2.69, y + 2.2, 3.21, 0.17, style)
        }
        continue
      }
      const x = side * 1.97
      // Moon windows, carved slats, woven diamond screens and shop canopies.
      if (design === 0 || design === 3) {
        b.put(ring, x, 1.66, 2.99, 0.62, 0.62, 0.62, wood)
        b.put(ring, x, 1.66, 3.034, 0.549, 0.549, 0.22, gold)
        for (let i = 0; i < 6; i++) b.box(x, 1.66, 3.01, 0.021, 1.13, 0.035, wood, 0, 0, (i * pi) / 6)
      } else if (design === 1 || design === 4) {
        for (let j = -2; j <= 2; j++)
          for (let k of [-1, 1])
            b.box(x + j * 0.27, 1.65, 2.968, 0.037, 1.47, 0.043, red, 0, 0, k * 0.285)
      } else {
        for (let j = 0; j < 10; j++) b.box(x, 2.46 - j * 0.081, 3.03, 1.34, 0.035, 0.13, wood, 0, -0.15)
        for (let j of [-1, 1]) b.box(x + 0.57 * j, 2.14, 3.089, 0.032, 0.86, 0.035, gold)
      }
      for (let j of [-1, 1]) {
        b.box(x, 1.64 + j * 0.79, 3.02, 1.46, 0.124, 0.143, red)
        b.box(x, 1.64 + j * 0.715, 3.051, 1.39, 0.025, 0.13, gold)
      }
      b.box(side * 2.84, 0.65, 2.86, 0.278, 0.57, 0.285, ink)
      for (let j of [0.4, 0.86, 2.31]) b.box(side * 2.84, j, 2.86, 0.291, 0.059, 0.293, gold)
      if ([1, 2, 5, 6].includes(design)) {
        const width = design === 5 ? 0.69 : 1.49
        for (let j = 0; j < 7; j++) {
          const a = x + ((j - 3) * width) / 7
          const tint = design === 2 && j % 2 ? 0xffeac0 : silk
          b.box(a, 2.61, 3.47, width / 7, 0.058, 0.85, tint, 0, 0.24)
          b.box(a, 2.45, 3.879, width / 7, 0.155 + 0.049 * sin((pi * j) / 6), 0.043, tint)
        }
        b.box(x, 2.35, 3.88, width, 0.042, 0.052, gold)
      }
      if (design === 3 || design === 6 || h.sky) {
        b.box(side * 2.56, 1.9, 3.52, 0.48, 1.68, 0.051, silk)
        for (let j of [-1, 1]) b.box(side * 2.56 + j * 0.197, 1.9, 3.56, 0.019, 1.61, 0.019, gold)
        for (let j of [1.1, 2.72]) b.box(side * 2.56, j, 3.52, 0.58, 0.066, 0.09, gold)
        crest(b, side * 2.56, 1.96, 3.56, 0.168, style)
      }
      // Individual carved panels along both side walls.
      for (let j = -2; j <= 2; j++) {
        b.box(side * 2.989, 0.65, j * 1.1, 0.07, 0.33, 0.95, red)
        b.box(side * 3.034, 0.65, j * 1.1, 0.043, 0.179, 0.179, gold, pi / 2, 0, pi / 4)
        for (let d of [-1, 1])
          b.box(side * 2.964, 1.68, j * 1.1, 0.06, 0.044, 1.18, wood, 0, d * (0.41 + 0.079 * design))
      }
    }
  }
  // The north screens also face the smaller island pools.
  for (let j = -3; j <= 3; j++) {
    b.box(j * 0.851, 1.62, -2.946, 0.072, 2.53, 0.086, wood)
    if (Math.abs(j) % 2 === 0) b.box(j * 0.851, 1.63, -2.988, 0.042, 1.59, 0.043, red, 0, 0, 0.38)
  }
  for (let h of [0.64, 0.81, 2.36, 2.61]) b.box(0, h, -2.952, 5.61, 0.068, 0.116, wood)
  b.put(ring, 0, 1.58, -3.04, 0.738, 0.738, 0.48, red)
  b.put(ring, 0, 1.58, -3.062, 0.669, 0.669, 0.38, gold)
  for (let j = 0; j < 3; j++) {
    const w = 2.3 + j * 0.131
    b.box(0, 0.296 - j * 0.11, 3.735 + j * 0.32, w, 0.035, 0.071, wood)
    for (const d of [-1, 1])
      b.box(d * (w * 0.5 - 0.089), 0.299 - j * 0.11, 3.59 + j * 0.32, 0.064, 0.033, 0.31, gold)
  }
  crest(b, 0, 2.858, 3.166, 0.204, style)
  b.finish(frame, beamMat, false)
  // Make a distinct ink landscape for each residence, including variations
  // on each floor of the tall towers. Keep the original mural in the palace.
  let level = 0
  h.roomGroup.traverse((o) => {
    if (o.material !== screen) return
    if (id === 35 && level === 0) {
      level++
      return
    }
    const art = silkScreen(style, id * 11 + level++)
    o.material = new T.MeshLambertMaterial({
      map: art,
      emissiveMap: art,
      emissive: 0xffe4bf,
      emissiveIntensity: 0.56,
    })
  })
}

function silkScreen(style, k) {
  const tint = '#' + col(style.silk).getHexString()
  return paint(192, 192, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 192)
    sky.addColorStop(0, tint)
    sky.addColorStop(0.38, '#ffe7bf')
    sky.addColorStop(0.66, '#ffefd6')
    sky.addColorStop(1, '#a6c5be')
    c.fillStyle = sky
    c.fillRect(0, 0, 192, 192)
    const circle = (x, y, r, color) => {
      c.fillStyle = color
      c.beginPath()
      c.arc(x, y, r, 0, tau)
      c.fill()
    }
    circle(96 + 47 * sin(k * 14), 48 + 11 * cos(k), 22, k % 2 ? '#b83e26' : '#fff4d4')
    for (let j = 0; j < 5; j++) {
      c.beginPath()
      c.moveTo(0, 192)
      for (let x = 0; x <= 192; x += 2)
        c.lineTo(
          x,
          80 +
            j * 21 +
            noise(x * 0.031, k + j) * 26 +
            noise(x * 0.114, j + 15) * 6 +
            noise(x * 0.013, k * 7 + j) * 37,
        )
      c.lineTo(192, 192)
      c.fillStyle = ['#c89a83', '#937d70', '#58646a', '#39465a', '#292a35'][j]
      c.fill()
    }
    for (let i = 0; i < 48; i++) {
      const a = sin(k) > 0.2 ? i * 2 : 192 - i * 2,
        b = 16 + i * 0.66 + 7 * sin(i * 0.19)
      circle(a, b, 4 - i * 0.07, '#341e25')
      for (let j = 0; j < 4; j++)
        circle(a + 11 * cos(17 * i + j), b + 13 * sin(i * 71 + j * 2), 1.95, j % 2 ? '#fff2cf' : tint)
    }
    c.strokeStyle = '#f9c87b'
    c.lineWidth = 3
    c.strokeRect(5, 5, 182, 182)
    c.fillStyle = '#c53623'
    c.fillRect(163, 144, 11, 23)
    for (let x = 0; x < 192; x += 3) {
      c.fillStyle = '#fae9ce14'
      c.fillRect(x, 0, 1, 192)
    }
  })
}
