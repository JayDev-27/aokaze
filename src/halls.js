import { sites } from './lodges.js'
import { region, caldera } from './range.js'
import { vase, drawer, tea, altar, cushion, wallPanels } from './furnishings.js'
import { detailHall } from './housecraft.js'
import { tower } from './tower.js'
import {
  stairHeight,
  towerWalls,
  rise,
  entranceSteps,
  embed,
  porch,
  entranceEnd,
  entranceHalf,
} from './stairs.js'
import {
  T,
  scene,
  group,
  mesh,
  v,
  abs,
  max,
  min,
  pi,
  sin,
  cos,
  lerp,
  solids,
  Batch,
  paint,
} from './core.js'
import { canopyClip, night, dusk } from './climate.js'
export const halls = []
export const atlas = new T.TextureLoader().load('./atlas.jpg')
atlas.colorSpace = T.SRGBColorSpace
atlas.anisotropy = 4
const mural = new T.Texture()
mural.colorSpace = T.SRGBColorSpace
mural.offset.set(0.506, 0.006)
mural.repeat.set(0.488, 0.488)
atlas.onUpdate = () => {
  mural.image = atlas.image
  mural.needsUpdate = true
  atlas.onUpdate = null
}
const screen = new T.MeshLambertMaterial({
  map: mural,
  emissiveMap: mural,
  emissive: 0xffcb9f,
  emissiveIntensity: 0.58,
})
const wood = 0x692f23,
  black = 0x351c22,
  red = 0xad3222,
  brass = 0xf4b554,
  paper = 0xffcc81
const light = new T.PointLight(0xffb469, 0, 8, 1.65)
scene.add(light)
const templates = []
function room(kind) {
  const g = new T.Group()
  const b = new Batch()
  function box(...a) {
    b.box(...a)
  }
  for (let i = -2; i <= 2; i++)
    for (let j = -1; j <= 1; j++) {
      let x = i * 1.02,
        z = j * 1.67
      box(x, 0.369, z, 1.019, 0.038, 1.652, 0x53513c)
      box(x, 0.393, z, 0.966, 0.016, 1.63, (i + j) % 2 ? 0xdcb981 : 0xe7ce97)
    }
  wallPanels(b, kind)
  // A framed painting, low altar, lacquer drawers and rice paper lanterns.
  box(0, 1.85, -2.664, 2.02, 2.05, 0.12, black)
  box(0, 1.85, -2.59, 1.913, 1.94, 0.057, brass)
  mesh(new T.PlaneGeometry(1.83, 1.85), screen, g, 0, 1.85, -2.554)
  box(0, 0.606, -2.33, 2.62, 0.46, 0.69, wood)
  box(0, 0.86, -2.33, 2.74, 0.086, 0.74, black)
  for (let j = -2; j <= 2; j++) {
    box(j * 0.5, 0.628, -1.971, 0.466, 0.31, 0.058, red)
    drawer(b, j * 0.5, 0.628, -1.94, 0.466, 0.31)
  }
  for (let sign of [-1, 1]) {
    const x = sign * 1.87
    b.rod(x, 2.99, -1.87, x, 2.51, -1.87, 0.016, black)
    b.rod(x, 2.56, -1.87, x, 1.97, -1.87, 0.222, paper, 1, 16)
    for (let i = 0; i < 7; i++)
      b.rod(
        x,
        1.97 + i * 0.097,
        -1.87,
        x,
        1.99 + i * 0.097,
        -1.87,
        0.226,
        i === 0 || i === 6 ? black : brass,
        1,
        16,
      )
    b.rod(x, 1.97, -1.87, x, 1.74, -1.87, 0.025, red)
    vase(g, sign * 1.05, 0.904, -2.26, 0.74, kind, sign * 0.23)
    if (kind === 1) {
      for (let k = 0; k < 5; k++) {
        let y = 0.5 + k * 0.438
        box(sign * 2.42, y, 0, 0.53, 0.057, 3.6, wood)
        if (k < 4)
          for (let j = 0; j < 18; j++) {
            let z = (j - 8.5) * 0.183
            box(
              sign * 2.42,
              y + 0.21,
              z,
              0.315,
              0.36,
              0.156,
              [red, 0x415e68, 0xbe8842, 0x674749][(j + k) % 4],
            )
            box(sign * 2.257, y + 0.295, z, 0.03, 0.099, 0.099, 0xf0d6a2)
            for (const line of [0.076, 0.113, 0.216, 0.36])
              box(sign * 2.256, y + line, z, 0.019, 0.009, 0.15, brass)
            for (const off of [-0.025, 0, 0.025])
              box(sign * 2.239, y + 0.295, z + off, 0.007, 0.055, 0.009, black)
          }
      }
    } else vase(g, sign * 2.23, 0.402, 1.9, 1.14, kind + 1, sign * 0.86)
  }
  if (kind !== 2) altar(b, 0, 0.904, -2.29, kind)
  if (kind === 0) {
    box(0, 0.74, -0.38, 1.57, 0.103, 0.79, wood)
    box(0, 0.797, -0.38, 1.5, 0.018, 0.745, 0x893435)
    for (let i of [-1, 1]) {
      for (let j of [-1, 1]) box(0.65 * i, 0.566, -0.38 + 0.31 * j, 0.078, 0.33, 0.078, black)
      cushion(b, i * 1.14, -0.38)
      box(i * 0.72, 0.81, -0.38, 0.009, 0.01, 0.686, brass)
      box(0, 0.81, -0.38 + 0.334 * i, 1.44, 0.01, 0.009, brass)
    }
    tea(g, 0, 0.806, -0.38)
  } else if (kind === 2) {
    for (let j = -2; j <= 2; j++) {
      box(0, 0.412, j * 0.83, 1.36, 0.027, 0.83, 0x9a2632)
      for (let k of [-1, 1]) box(k * 0.622, 0.431, j * 0.83, 0.036, 0.009, 0.83, brass)
    }
    b.rock(0, 1.22, -2.231, 0.35, 0.35, 0.35, brass)
    b.rock(0, 1.22, -2.067, 0.24, 0.24, 0.24, 0x31c5b4)
  }
  const m = b.finish(g, new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x291408 }), false)
  m.material.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 roomPos;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nroomPos=position;')
    s.fragmentShader =
      'varying vec3 roomPos;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
   vec3 p=roomPos;
   if(p.y<.404){
     float thread=p.z*563.;
     float weave=sin(thread+sin(p.x*259.))*clamp(1.-fwidth(thread)*.25,0.,1.);
     float edge=max(abs(p.x),abs(p.z));
     float shade=1.-.33*smoothstep(1.62,2.66,edge);
     shade*=1.-.44*smoothstep(1.53,2.1,-p.z)*(1.-smoothstep(1.27,1.64,abs(p.x)));
     outgoingLight*=shade*(.94+.09*weave);
   }else{
     float grain=sin(p.x*19.+p.y*242.+sin(p.x*13.+p.z*42.));
     outgoingLight*=.98+.045*grain;
   }
   if(vColor.r>.96 && vColor.g>.5) outgoingLight+=vec3(1.15,.53,.16);
   #include <opaque_fragment>`,
      )
  }
  return g
}

export function groundFloor(b, x, y, z, s, sy, sky, n, style) {
  const kind = halls.length % 3
  const { name, wood, red, gold: brass } = style
  const roomGroup = n > 1 ? tower(n, screen, s) : (templates[kind] ??= room(kind)).clone()
  roomGroup.position.set(x, y, z)
  roomGroup.scale.set(s, sy, s)
  scene.add(roomGroup)
  const rec = { n, x, y, z, s, sy, name, kind, roomGroup, sky, top: y + ((n - 1) * rise + 3.06) * sy }
  halls.push(rec)
  solids.push([x, z, s * 3.37, rec.top, 'hall'])
  const block = (a, h, o, w, H, d, c) =>
    b.box(x + a * s, y + h * sy, z + o * s, w * s, H * sy, d * s, c)
  block(0, 0.116, 0, 6.84, 0.48, 6.84, wood)
  if (n === 1) block(0, 3.11, 0, 6.05, 0.14, 6.05, black)
  for (let side of [-1, 1]) {
    // Side walls use three rows of latticework and a dark timber sill.
    for (let i = -2; i <= 2; i++) {
      block(side * 2.85, 1.72, i * 1.11, 0.105, 2.74, 1.11, 0xf8c572)
      block(i * 1.11, 1.72, -2.85, 1.11, 2.74, 0.105, 0xf6dcad)
      block(side * 2.85, 1.73, i * 1.11, 0.141, 2.7, 0.055, wood)
      for (let k of [-1, 1]) block(side * 2.85, 1.73, i * 1.11 + 0.32 * k, 0.139, 2.7, 0.025, wood)
    }
    block(side * 1.965, 1.716, 2.85, 1.77, 2.74, 0.119, 0xf8c572)
    for (let k = 0; k < 7; k++) block(side * (1.18 + k * 0.26), 1.72, 2.85, 0.032, 2.72, 0.149, wood)
    for (let j of [0.65, 1.03, 1.43, 1.84, 2.25, 2.68]) {
      block(side * 2.85, j, 0, 0.16, 0.034, 5.68, wood)
      block(side * 1.96, j, 2.85, 1.77, 0.036, 0.158, wood)
    }
    for (let t of [-1, 1]) {
      block(side * 2.85, 1.72, 2.85 * t, 0.21, 2.8, 0.21, red)
      block(0, 2.9, side * 2.87, 6.08, 0.22, 0.36, red)
      block(side * 2.84, 2.92, 0, 0.36, 0.18, 6.04, red)
    }
    block(1.096 * side, 1.685, 2.86, 0.151, 2.72, 0.17, black)
    block(1.096 * side, 0.495, 2.86, 0.187, 0.245, 0.202, brass)
    block(1.096 * side, 2.65, 2.86, 0.19, 0.122, 0.21, brass)
    block(2.844 * side, 0.587, 0, 0.171, 0.45, 5.53, wood)
    block(side * 1.969, 0.587, 2.85, 1.71, 0.45, 0.18, wood)
    for (let j = -4; j <= 4; j++) {
      block(j * 0.69, 2.989, side * 3.64, 0.109, 0.126, 1.61, wood)
      block(side * 3.64, 2.989, j * 0.69, 1.61, 0.126, 0.109, wood)
    }
  }
  block(0, 2.829, 2.85, 2.06, 0.371, 0.161, wood)
  block(0, 2.861, 3.05, 1.17, 0.32, 0.1, brass)
  block(0, 2.861, 3.11, 1.09, 0.265, 0.05, black)
  for (let k = -1; k <= 1; k++)
    b.box(
      x + k * 0.27 * s,
      y + 2.86 * sy,
      z + 3.143 * s,
      0.12 * s,
      0.12 * sy,
      0.023,
      brass,
      0,
      0,
      pi / 4,
    )
  for (const { top, width, z: front } of entranceSteps) {
    block(0, (top - 0.066 - embed) / 2, front, width, top - 0.066 + embed, 0.336, 0x514957)
    block(0, top - 0.033, front, width + 0.04, 0.066, 0.348, 0x827988)
  }
  detailHall(rec, style, screen)
}
// Resolve the four real walls and furniture independently of the floor slab.
export function hallCollision(x, z, p) {
  for (let h of halls) {
    let { x: a, z: b, y, s, sy, kind } = h
    if (abs(x - a) > s * 3.6 || abs(z - b) > s * 3.6 || p.y > h.top) continue
    const wall = (ox, oz, w, d) => {
      const X = a + ox * s,
        Z = b + oz * s,
        rx = (w * s) / 2 + 0.205,
        rz = (d * s) / 2 + 0.205
      if (abs(x - X) >= rx || abs(z - Z) >= rz) return
      if (
        abs(p.x - X) >= rx - 0.002 ||
        (abs(p.z - Z) < rz - 0.002 && rx - abs(x - X) < rz - abs(z - Z))
      )
        x = X + Math.sign(p.x - X || 1) * rx
      else z = Z + Math.sign(p.z - Z || 1) * rz
    }
    if (p.y > y + 2.64 * sy && (h.n === 1 || !within(h, p))) {
      // The outer wall and roof contacts still apply when approaching from outside.
      continue
    }
    wall(0, -2.84, 5.89, 0.17)
    for (let k of [-1, 1]) {
      wall(k * 2.85, 0, 0.17, 5.7)
      wall(k * 1.96, 2.85, 1.85, 0.17)
      if (h.n > 1) continue
      if (kind === 1) wall(k * 2.42, 0, 0.49, 3.6)
      else wall(k * 2.23, 1.9, 0.34, 0.34)
    }
    if (h.n > 1) {
      towerWalls(h, p, wall)
      continue
    }
    wall(0, -2.35, 2.72, 0.79)
    if (kind === 0) wall(0, -0.38, 1.57, 0.79)
  }
  return [x, z]
}
export function hallLevel(x, z, base, player) {
  for (let h of halls) {
    let u = abs(x - h.x) / h.s,
      w = (z - h.z) / h.s
    if (h.n > 1 && u < 2.85 && abs(w) < 2.85 && player && within(h, player))
      return stairHeight(h, x, z, player.y)
    if (u < porch && abs(w) < porch) return h.y + (u < 2.85 && abs(w) < 2.85 ? 0.402 : 0.356) * h.sy
    if (u < entranceHalf && w >= porch && w < entranceEnd)
      return h.y + ((0.356 * (entranceEnd - w)) / (entranceEnd - porch)) * h.sy
  }
  return base
}
export function within(h, p) {
  return abs(p.x - h.x) < h.s * 2.85 && abs(p.z - h.z) < h.s * 2.85 && p.y < h.top
}
export function currentHall(p) {
  return halls.find((h) => within(h, p))
}
export function furnish(p, inside) {
  let nearest,
    dist = 13
  for (let h of halls) {
    const d = Math.hypot(p.x - h.x, p.z - h.z)
    h.roomGroup.visible = d < 25
    h.detail.visible = d < (h.sky ? 78 : 48)
    if (d < dist) {
      dist = d
      nearest = h
    }
  }
  // Share the existing warm light between the nearest hall, lodge and
  // volcanic ground, keeping the shader light count stable on mobile.
  light.intensity = 0
  light.color.setHex(0xffb469)
  const site = sites[region(p.x, p.z)]
  if (site) {
    const d = Math.hypot(p.x - site.x, p.z - site.z)
    if (d < 14) {
      const offset = Math.min(3.45, d * 0.46)
      light.position.set(site.x - site.s * offset, site.y + 2.56, site.z + site.c * offset)
      light.distance = 9
      light.intensity = 7.25 * Math.min(1, (14 - d) / 4)
    } else if (site.i === 7 && caldera(p.x, p.z) < 14) {
      light.position.set(p.x, p.y + 0.18, p.z + 0.45)
      light.distance = 4
      light.color.setHex(0xff631f)
      light.intensity = 2 * Math.min(1, (14 - caldera(p.x, p.z)) / 6)
    }
  }
  if (inside || nearest) {
    let h = inside || nearest
    canopyClip.value.set(h.x, h.z, h.s * 3.1, h.top)
    light.position.set(h.x, inside && h.n > 1 ? p.y + 2.06 * h.sy : h.y + 2.44 * h.sy, h.z + 0.64 * h.s)
    light.intensity = inside ? 6.4 * h.sy ** 2 : 3.8
    light.distance = 7 * h.sy
  }
}
