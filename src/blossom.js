import { fountain } from './fountain.js'
import {
  T,
  Batch,
  mesh,
  group,
  scene,
  v,
  col,
  solids,
  grid,
  clock,
  sin,
  cos,
  tau,
  pi,
  paint,
  noise,
  fb,
  smooth,
} from './core.js'
import { height, grove } from './land.js'
import { chime } from './audio.js'
import { night, seasons } from './climate.js'
import { say, $ } from './quest.js'
import { flower, sprig, gardenGeometry } from './dragonCourt.js'

const bronze = 0xf1b853,
  red = 0xa5362d,
  ink = 0x332239,
  stone = 0x647384,
  cream = 0xffe7bf
const silk = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
const orb = new T.SphereGeometry(1, 16, 12)
const glow = new T.MeshBasicMaterial({ color: 0xffde81 })

const [cx, cz] = grove
const ground = height(cx, cz)
const chestSites = [
  [-5.72, 9.3],
  [6.46, 3.83],
  [-2.42, -6.32],
]
function randomSource() {
  let seed = 829589
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

// Small sprays of individual five-petalled flowers with notched tips,
// stamens and veined leaves. Preserve open spaces between twigs.
function sprayTexture(r) {
  return paint(768, 768, (c) => {
    function branch(x, y, a, l, depth) {
      const X = x + l * cos(a),
        Y = y + l * sin(a)
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x + l * 0.41 * cos(a + 0.14), y + l * 0.41 * sin(a + 0.14), X, Y)
      c.lineWidth = depth * 1.4 + 0.65
      c.strokeStyle = '#603446'
      c.stroke()
      if (depth > 0) {
        for (let i = 0; i < 3; i++)
          branch(X, Y, a + (i - 1) * 0.82 + (r() - 0.5) * 0.66, l * (0.58 + r() * 0.23), depth - 1)
      } else {
        c.save()
        c.translate(X, Y)
        c.rotate(a)
        const hue = r() > 0.53 ? '#68833c' : '#b78e57'
        c.fillStyle = hue
        c.strokeStyle = '#e8c893'
        c.lineWidth = 1
        c.fill(new Path2D('M0 0 Q 17 -22 51 -5 Q 19 17 0 0'))
        c.beginPath()
        c.moveTo(0, 0)
        c.lineTo(49, -5)
        c.stroke()
        for (let j = 0; j < 5; j++) {
          c.beginPath()
          c.moveTo(j * 7, 0)
          c.lineTo(10 + j * 7, -9)
          c.stroke()
        }
        c.restore()
        for (let f = 0; f < 3; f++) {
          c.save()
          c.translate(X + 32 * r() - 16, Y + 36 * r() - 18)
          c.rotate(r() * tau)
          const sz = 0.72 + r() * 0.6
          c.scale(sz, sz * (0.7 + 0.4 * r()))
          const grad = c.createRadialGradient(0, 0, 0, 0, 0, 19)
          grad.addColorStop(0, '#b32d60')
          grad.addColorStop(0.42, '#ffadc6')
          grad.addColorStop(1, r() > 0.35 ? '#fff4f9' : '#ffcbdf')
          for (let j = 0; j < 5; j++) {
            c.rotate(tau / 5)
            c.fillStyle = grad
            c.fill(new Path2D('M0 0 C-15 -12 -5 -25 0 -18 C7 -25 14 -9 0 0'))
          }
          c.fillStyle = '#ffd382'
          for (let j = 0; j < 9; j++) {
            c.beginPath()
            c.arc(5 * cos(j * 2.4), 5 * sin(j * 2.4), 1, 0, tau)
            c.fill()
          }
          c.restore()
        }
      }
    }
    for (let k = 0; k < 10; k++) branch(384, 384, (k * tau) / 10, 103 + r() * 24, 3)
  })
}

function ancientCherry(parent, r) {
  const timber = new Batch(),
    sprays = []
  const bark = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  bark.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 stem;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nstem=position;')
    s.fragmentShader =
      'varying vec3 stem;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    float line=(stem.x+stem.z)*24.+sin(stem.y*3.+stem.z*6.)+sin(stem.x*13.);
    float cracks=pow(.5+.5*cos(line),5.);
    float rough=fract(52.982*fract(dot(floor(stem.xz*103.+stem.y*52.),vec2(.06711,.005837))));
    outgoingLight*=.8+.3*rough+.18*cos(line*3.)-.4*cracks;
    outgoingLight+=vec3(.046,.113,.021)*max(0.,.55+sin(stem.x*2.+stem.z*3.))*(1.-smoothstep(0.,3.,stem.y));
    #include <opaque_fragment>
   `,
      )
  }
  function branch(points, R, W) {
    const curve = new T.CatmullRomCurve3(points)
    const count = points.length * 3,
      frames = curve.computeFrenetFrames(count, false)
    const spine = Array.from({ length: count + 1 }, (_, i) => curve.getPointAt(i / count))
    const g = grid(R > 0.36 ? 18 : 7, count, (u, t, i, j) => {
      const a = u * tau,
        rad = (R + (W - R) * t) * (0.99 + 0.083 * sin(7 * a + t * 3) + 0.057 * cos(a * 5 - t * 2))
      const p = spine[j]
        .clone()
        .addScaledVector(frames.normals[j], cos(a) * rad)
        .addScaledVector(frames.binormals[j], sin(a) * rad)
      return [
        p.x,
        p.y,
        p.z,
        col(0x684142).multiplyScalar(0.68 + 0.27 * sin(a * 7 + t * 3) + 0.17 * cos(a * 4 + t * 9)),
      ]
    })
    timber.put(g, 0, 0, 0, 1, 1, 1, 0xffffff)
  }
  const trunk = [
    v(0, -0.51, 0),
    v(0.29, 1.23, -0.14),
    v(-0.63, 3.5, 0.07),
    v(-0.48, 5.4, 0.46),
    v(0.78, 8.17, -0.38),
    v(0.11, 10.83, 0.6),
    v(0.9, 14, 0),
    v(0.16, 17, 0),
  ]
  branch(trunk, 1.76, 0.14)
  for (let i = 0; i < 13; i++) {
    const a = (i * tau) / 13,
      d = 3.65 + r() * 2.8
    branch(
      [
        v(0.3, 1.9, 0),
        v(1.56 * cos(a), 0.57, 1.56 * sin(a)),
        v(2.71 * cos(a + 0.13), 0.31, 2.71 * sin(a + 0.13)),
        v(d * cos(a), -0.08, d * sin(a)),
      ],
      0.63,
      0.034,
    )
  }
  for (let j = 0; j < 23; j++) {
    const a = j * 2.4,
      level = j / 23,
      d = 12.43 - 8 * level ** 2 + r() * 2.56
    const point = (l, y, w = 0) => v(d * l * cos(a) + w * sin(a), y, d * l * sin(a) - w * cos(a))
    const base = trunk[3 + Math.floor(level * 4)],
      Y = 7.33 + level * 11 + r() * 1.55
    const elbow = point(0.54, Y - 1.32, r() * 2 - 1)
    branch(
      [base, point(0.26, Y - 3.05, r() * 1.77), elbow, point(0.78, Y - 1.39), point(1, Y)],
      0.72 - 0.39 * level,
      0.054,
    )
    for (let k = -2; k <= 2; k++) {
      const tip = point(0.84 + r() * 0.22, Y + r() * 2.2, k * 1.42)
      branch([elbow, point(0.71, Y - 1.17 + r(), k * 0.89), tip], 0.175, 0.026)
      for (let i = 0; i < 23; i++) {
        const phi = r() * tau,
          D = Math.sqrt(r()) * 2.49
        sprays.push([
          tip.x + D * cos(phi),
          tip.y + (r() - 0.52) * 2.47,
          tip.z + D * sin(phi),
          2.4 + r() * 1.87,
          r(),
        ])
      }
      if (k % 2 === 0 && level < 0.63) {
        const L = 1.63 + r() * 3.84
        const tail = tip.clone().add(v(0.42, -L, 0.38))
        branch([tip, tip.clone().add(v(0.48, -0.68, 0.31)), tail], 0.048, 0.008)
        for (let m = 0; m < 10; m++) {
          const t = m / 10
          sprays.push([
            tip.x + 0.44 + 0.14 * sin(m),
            tip.y - L * t,
            tip.z + 0.29 + 0.13 * cos(m),
            1.44 - 0.84 * t,
            r(),
          ])
        }
      }
    }
  }
  timber.finish(parent, bark, true)
  const material = new T.MeshLambertMaterial({
    map: sprayTexture(r),
    alphaTest: 0.42,
    side: T.DoubleSide,
    emissive: 0x28121b,
  })
  material.onBeforeCompile = (s) => {
    s.uniforms.wind = clock
    s.vertexShader =
      'uniform float wind;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      vec3 transformed=position;
      transformed.x+=.025*sin(wind*1.68+instanceMatrix[3].z+uv.y*1.98);
      transformed.y+=.034*cos(wind*1.36+instanceMatrix[3].x*.63+uv.x*1.71);
    `,
      )
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    if(length(vViewPosition)<1.2)discard;
    outgoingLight+=.34*diffuseColor.rgb;
    #include <opaque_fragment>
   `,
    )
  }
  const canopy = new T.InstancedMesh(new T.PlaneGeometry(1, 1), material, sprays.length)
  const o = new T.Object3D()
  sprays.forEach(([x, y, z, size, shade], i) => {
    o.position.set(x, y, z)
    o.rotation.set(r() * pi, r() * tau, r() * tau)
    o.scale.setScalar(size)
    o.updateMatrix()
    canopy.setMatrixAt(i, o.matrix)
    canopy.setColorAt(i, col(0xbe6398).lerp(col(0xfffafa), smooth(5, 17, y) * 0.65 + shade * 0.35))
  })
  parent.add(canopy)
  solids.push([cx, cz, 1.62, ground + 12])
}

function chests(parent) {
  const key = 'aokaze.blossom'
  let found = 0,
    near
  try {
    found = Number(localStorage.getItem(key)) & 7
  } catch {}
  const list = chestSites.map(([x, z], i) => {
    const g = group(parent, x, 0, z),
      b = new Batch()
    for (let j = 0; j < 4; j++)
      b.box(0, 0.101 + j * 0.132, 0, 1.27, 0.124, 0.83, j % 2 ? 0x892e28 : 0x682622)
    b.box(0, 0.058, 0, 1.31, 0.094, 0.87, ink)
    for (const s of [-1, 1]) {
      b.box(s * 0.5, 0.32, 0, 0.098, 0.52, 0.88, bronze)
      b.box(0, 0.49, s * 0.423, 1.32, 0.062, 0.068, bronze)
    }
    b.box(0, 0.371, 0.47, 0.21, 0.236, 0.063, bronze, 0, 0, 0.785)
    b.rock(0, 0.383, 0.504, 0.055, 0.068, 0.035, 0x458883)
    for (let j = 0; j < 42; j++)
      b.rock(
        0.49 * sin(j * 7),
        0.572 + 0.043 * cos(j),
        0.313 * sin(j * 17),
        0.109,
        0.067,
        0.094,
        bronze,
      )
    b.finish(g, silk, false)
    const lid = group(g, 0, 0.57, -0.421)
    for (let j = 0; j < 9; j++) {
      const a = j * 0.349 + 0.175
      b.box(
        0,
        0.256 * sin(a),
        0.421 + 0.411 * cos(a),
        1.32,
        0.102,
        0.174,
        j % 2 ? 0x912d28 : 0x7b2122,
        0,
        a - pi / 2,
      )
      for (let s of [-1, 1])
        b.box(
          s * 0.5,
          0.283 * sin(a),
          0.421 + 0.441 * cos(a),
          0.112,
          0.093,
          0.176,
          bronze,
          0,
          a - pi / 2,
        )
    }
    for (const s of [-1, 1]) b.put(orb, s * 0.622, 0.072, 0.422, 0.043, 0.189, 0.392, ink)
    b.finish(lid, silk, false)
    const star = mesh(new T.OctahedronGeometry(0.12), glow, g)
    star.scale.y = 1.52
    solids.push([cx + x, cz + z, 0.61, ground + 0.92])
    if (found & (1 << i)) lid.rotation.x = -1.88
    return { g, star, lid, i }
  })
  const button = $('#chest')
  button.onclick = () => {
    if (!near) return
    found |= 1 << near.i
    try {
      localStorage.setItem(key, String(found))
    } catch {}
    const count = list.filter((c) => found & (1 << c.i)).length
    chime(count === 3 ? 5 : count)
    say(
      count === 3
        ? 'Three blossom charms · The lanterns awaken'
        : ['Pearl', 'Rose', 'Gold'][near.i] + ' blossom charm · ' + count + ' / 3',
    )
    button.hidden = true
    near = null
  }
  const update = (p, t) => {
    near = null
    for (const c of list) {
      const open = found & (1 << c.i)
      if (
        !open &&
        Math.hypot(cx + c.g.position.x - p.x, ground - p.y, cz + c.g.position.z - p.z) < 2.28
      )
        near = c
      c.lid.rotation.x += ((open ? -1.88 : 0) - c.lid.rotation.x) * 0.155
      c.star.visible = !open
      c.star.position.y = 1.42 + 0.093 * sin(t * 2.6)
      c.star.rotation.y = t * 1.8
    }
    button.hidden = !near
    return found === 7
  }
  update.reset = () => {
    found = 0
    near = null
    for (const c of list) c.lid.rotation.x = 0
    try {
      localStorage.removeItem(key)
    } catch {}
  }
  update.hasProgress = () => found > 0
  return update
}

export function blossomGrove() {
  const root = group(scene, cx, ground, cz)
  const r = randomSource(),
    b = new Batch(),
    flowers = [],
    plants = []
  const shore = grid(120, 120, (u, t) => {
    const x = (u - 0.5) * 55,
      z = (t - 0.5) * 55,
      d = Math.hypot(x, z),
      h = height(cx + x, cz + z) - ground
    const c = col(0x467e49).lerp(col(0x9db443), 0.51 + 0.61 * fb(x * 0.74, z * 0.74))
    c.lerp(col(0xf1c897), smooth(-1, -3, h))
    c.multiplyScalar(
      0.46 + 0.27 * smooth(0, 12, d) + 0.27 * smooth(7, 18, d) + 0.19 * noise(x * 1.3, z),
    )
    return [x, h, z, c]
  })
  const soil = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
  soil.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    vec2 uv=weatherPos.xz;
    float leafShade=sin(3.23*uv.x+sin(7.16*uv.y))+sin(uv.y*5.12+sin(4.7*uv.x));
    float grit=fract(52.982*fract(dot(floor(uv*115.),vec2(.06711,.005837))));
    outgoingLight*=.71+.26*grit+.43*smoothstep(.13,1.52,leafShade);
    #include <opaque_fragment>
  `,
    )
  }
  mesh(shore, seasons(soil, 'earth'), root)
  ancientCherry(root, r)
  fountain(root, 0, 7.2)
  const treasure = chests(root)
  const lights = group(root)
  const lightsBatch = new Batch()
  for (let i = 0; i < 28; i++) {
    const a = (tau * i) / 28,
      d = 6.33 + r() * 4.8,
      x = sin(a) * d,
      z = cos(a) * d
    const y = 4.46 + r() * 2.44
    b.rod(x, y + 0.31, z, x, 9.3 + 2.4 * r(), z, 0.014, ink)
    b.put(orb, x, y, z, 0.236, 0.346, 0.236, red)
    lightsBatch.put(orb, x, y, z, 0.241, 0.348, 0.241, 0xff9950)
    for (let k of [-1, 1]) b.rod(x, y + k * 0.276, z, x, y + k * 0.334, z, 0.167, bronze)
    b.rod(x, y - 0.3, z, x, y - 0.64, z, 0.039, red, 1.4)
  }
  for (const side of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const x = side * (3.76 + 0.44 * sin(i)),
        z = 3.43 + i * 2.78
      b.box(x, 0.111, z, 0.63, 0.222, 0.63, stone)
      b.rod(x, 0.22, z, x, 0.98, z, 0.165, stone, 0.74, 8)
      b.box(x, 1.01, z, 0.61, 0.115, 0.61, ink)
      b.box(x, 1.28, z, 0.38, 0.44, 0.38, cream)
      for (let j of [-1, 1])
        for (let k of [-1, 1]) {
          b.box(x + j * 0.083, 1.28, z + k * 0.201, 0.015, 0.436, 0.015, bronze)
          b.box(x + k * 0.201, 1.28, z + j * 0.083, 0.015, 0.436, 0.015, bronze)
        }
      for (let j of [-1, 1]) b.box(x, 1.28 + j * 0.147, z, 0.412, 0.022, 0.412, ink)
      lightsBatch.box(x, 1.28, z, 0.39, 0.43, 0.39, 0xffde6a)
      for (let k of [-1, 1])
        for (let l of [-1, 1]) b.box(x + k * 0.21, 1.28, z + l * 0.21, 0.069, 0.53, 0.069, ink)
      b.rod(x, 1.52, z, x, 1.76, z, 0.57, ink, 0.13, 4)
      b.rock(x, 1.84, z, 0.108, 0.155, 0.108, bronze)
      solids.push([cx + x, cz + z, 0.28, ground + 1.82])
    }
  for (let j = 0; j < 15; j++)
    for (let s of [-1, 1]) {
      const z = 2.23 + j * 0.92,
        x = s * (2.77 + 1.08 * sin((z - 2.3) * 0.341))
      b.box(x, 0.011, z, 1.46, 0.06, 0.88, j % 2 ? 0xb6aea1 : 0xd1beac, 0.09 * sin(j))
    }
  for (let j = 0; j < 1850; j++) {
    const a = tau * r(),
      d = 2.86 + 16.6 * Math.sqrt(r()),
      x = d * sin(a),
      z = d * cos(a)
    if ((Math.abs(x) < 4.31 && z > 1.3) || (Math.hypot(x, z) < 6.5 && j % 6)) continue
    const y = height(cx + x, cz + z) - ground,
      size = 0.39 + 0.81 * r()
    plants.push([x, y, z, size, a, 0xffffff, 0])
    if (j % 2)
      flowers.push([
        x,
        y + 0.46 * size,
        z,
        size,
        a,
        [0xfdd6e9, 0xff5381, 0xf8c786, 0xce99ff][j % 8 >> 1],
        0.55 * r(),
      ])
  }
  for (let j = 0; j < 3100; j++) {
    const a = tau * r(),
      d = 16.1 * r(),
      x = sin(a) * d,
      z = cos(a) * d
    b.put(
      orbLow,
      x,
      0.053 + height(cx + x, cz + z) - ground,
      z,
      0.029,
      0.008,
      0.052,
      j % 3 ? 0xffc9d7 : 0xff709d,
      j,
    )
  }
  gardenGeometry(root, sprig(), plants)
  gardenGeometry(root, flower(), flowers, true)
  b.finish(root, silk, false)
  lightsBatch.finish(lights, new T.MeshBasicMaterial({ vertexColors: true }), false)
  const petals = new T.InstancedMesh(orbLow, new T.MeshBasicMaterial({ color: 0xffb6d8 }), 560)
  const o = new T.Object3D()
  root.add(petals)
  const lanterns = []
  for (let i = 0; i < 36; i++) {
    const a = (tau * i) / 36
    const m = mesh(orb, glow, root, 15 * sin(a), 0, 15 * cos(a))
    m.scale.set(0.154, 0.209, 0.154)
    lanterns.push(m)
  }
  const update = (p, t) => {
    const unlocked = treasure(p, t)
    lights.visible = unlocked || night.value > 0.16
    const close = Math.hypot(p.x - cx, p.z - cz) < 60
    for (const child of root.children)
      if (child.isInstancedMesh && child.layers.mask === 2) child.visible = close
    petals.visible = close
    for (let i = 0; i < lanterns.length; i++) {
      lanterns[i].visible = unlocked && close
      lanterns[i].position.y = 1.24 + ((t * 0.85 + i * 2.37) % 12)
    }
    if (!close) return
    for (let i = 0; i < petals.count; i++) {
      const y = 12 - ((t * (1 + 0.35 * cos(i)) + i * 97.15) % 12)
      o.position.set(sin(i * 51) * 13 + sin(y * 0.67 + i), y, cos(i * 23) * 12 + cos(y * 0.93 + i))
      o.scale.set(0.034, 0.012, 0.081)
      o.rotation.set(t * 2 + i, i + t * 0.79, i * 7 + t)
      o.updateMatrix()
      petals.setMatrixAt(i, o.matrix)
    }
    petals.instanceMatrix.needsUpdate = true
  }
  update.reset = treasure.reset
  update.hasProgress = treasure.hasProgress
  return update
}
const orbLow = new T.IcosahedronGeometry(1, 0)
