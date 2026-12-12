import { T, scene, group, mesh, Batch, clock, v, cos, sin, pi, hypot, sat } from './core.js'
import { height } from './land.js'
import { snow, night } from './climate.js'

const ellipsoid = new T.SphereGeometry(1, 16, 10)
const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
function model(swan, young) {
  const b = new Batch(),
    oval = (...args) => b.put(ellipsoid, ...args)
  const cream = young ? (swan ? 0xc2b9af : 0xffdf81) : swan ? 0xfff9ee : 0x97816c
  const wing = young ? cream : swan ? 0xfff8eb : 0x675246
  const face = swan || young ? cream : 0x066652
  oval(0, 0.13, -0.03, 0.293, 0.235, 0.51, cream)
  oval(0, 0.199, 0.214, 0.243, 0.207, 0.27, young || swan ? cream : 0x8d432f)
  oval(0, 0.221, -0.373, 0.157, 0.094, 0.262, cream, 0, 0.36)
  for (const i of [-1, 1]) {
    oval(0.173 * i, 0.237, -0.086, 0.133, 0.161, 0.378, wing, 0, 0.27)
    for (let j = 0; j < 8; j++) {
      const a = j / 7
      oval(
        i * (0.16 + 0.114 * a),
        0.331 - a * 0.14,
        -0.217 + 0.14 * a,
        0.048,
        0.066,
        0.357 - 0.057 * a,
        swan ? (j % 2 ? 0xf1eade : 0xfffcf4) : young ? 0xf3bf67 : j === 5 ? 0x365b9d : 0x6b5143,
        0,
        0.36 - 0.18 * a,
        i * 0.17,
      )
    }
  }
  const base = b.finish(new T.Group(), material, false).geometry
  const long = swan && !young
  if (long) {
    const curve = new T.CatmullRomCurve3([
      v(0, 0, 0),
      v(0, 0.18, 0.112),
      v(0, 0.44, 0.035),
      v(0, 0.632, 0.099),
      v(0, 0.68, 0.213),
    ])
    b.put(new T.TubeGeometry(curve, 26, 0.083, 10, false), 0, 0, 0, 1, 1, 1, cream)
  } else {
    oval(0, 0.11, 0.049, 0.132, 0.154, 0.144, face)
    if (!young) oval(0, 0.054, 0.032, 0.133, 0.036, 0.146, 0xfff4eb)
  }
  const y = long ? 0.664 : 0.206,
    z = long ? 0.206 : 0.098
  oval(0, y, z, 0.125, 0.129, 0.154, face)
  oval(
    0,
    y - 0.044,
    z + 0.172,
    0.083,
    0.043,
    0.123,
    young ? 0xe49139 : swan ? 0xff6128 : 0xffb333,
    0,
    0.11,
  )
  if (long) oval(0, y - 0.006, z + 0.126, 0.097, 0.069, 0.054, 0x1c1923)
  for (let i of [-1, 1]) {
    oval(0.108 * i, y + 0.016, z + 0.053, 0.022, 0.024, 0.024, 0x150e1d)
    oval(0.124 * i, y + 0.024, z + 0.062, 0.006, 0.006, 0.006, 0xfffcfc)
  }
  return [base, b.finish(new T.Group(), material, false).geometry]
}
export function waterfowl() {
  const wake = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { now: clock, night },
    vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 st;uniform float now,night;
    void main(){vec2 p=st-.5;p.y+=.18;
    float d=length(p*vec2(1.58,1.));
    float f=sin(78.*d-now*5.+.7*sin(st.x*52.+now*2.));
    float ring=smoothstep(.59,.98,f)*(1.-smoothstep(.13,.61,d))*smoothstep(-.32,-.06,p.y);
    float core=1.-smoothstep(.06,.195,d);
    gl_FragColor=vec4(mix(vec3(.87,1.,.99)*(1.-night*.73),vec3(.01,.12,.16),core),ring*.37+core*.24);}`,
  })
  const ripple = new T.PlaneGeometry(2.3, 3.1)
  const models = [model(true, false), model(true, true), model(false, false), model(false, true)]
  const flocks = []
  for (const [x, z, rx, rz, count, type] of [
    [-12.5, 17, 3.4, 4.1, 6, 0],
    [-20, 30, 4.2, 2.6, 7, 2],
    [-25, 5, 3.7, 3, 6, 0],
    [-6.6, 4.3, 1.58, 2.6, 7, 2],
    [-8.6, 75.5, 2.45, 2.33, 5, 2],
  ]) {
    for (let i = 0; i < count; i++) {
      const young = i >= 2,
        id = type + Number(young)
      const root = group(scene)
      const body = mesh(models[id][0], material, root)
      const head = mesh(models[id][1], material, root, 0, 0.251, 0.237)
      const ring = mesh(ripple, wake, root, 0, 0.031, -0.56)
      ring.layers.set(1)
      ring.rotation.x = -pi * 0.5
      root.scale.setScalar((type ? 0.71 : 1.08) * (young ? 0.54 : 1))
      const radius = 0.54 * root.scale.y
      Object.assign(root.userData, { radius, clearance: root.scale.y * (type ? 0.64 : 1.07) })
      const angle = x * 0.37 - i * 0.49
      root.position.set(x + rx * cos(angle), 0.01, z + rz * sin(angle))
      if (height(root.position.x, root.position.z) > -0.14) root.position.set(x, 0.01, z)
      root.rotation.y = Math.atan2(-rx * sin(angle), rz * cos(angle))
      flocks.push({ root, body, head, ring, x, z, rx, rz, i, type, angle, radius })
    }
  }
  let last
  return (p, t, encounter) => {
    const dt = Math.max(0, Math.min(0.06, t - (last ?? t)))
    last = t
    for (const bird of flocks) {
      const { root, body, head, ring, x, z, rx, rz, i, type, radius } = bird
      root.visible = hypot(p.x - x, p.z - z) < 77
      if (!root.visible) continue
      const q = root.position
      const d = hypot(q.x - p.x, q.z - p.z)
      const pet = encounter.petting(root)
      const follow = encounter.follows(root)
      const alert = !pet && Math.abs(p.y) < 1.56 && d < (follow ? 0.49 : 1.33) + radius
      const forage = Math.max(0, sin(t * 0.74 + i * 2)) ** 12
      const pace = encounter.greeting(root) && !alert ? 0 : (type ? 0.235 : 0.16) * (1 - 0.87 * forage)
      bird.angle += dt * pace
      const a = bird.angle
      let dx = x + rx * cos(a) - q.x,
        dz = z + rz * sin(a) - q.z
      if (follow || pet) {
        const gap = Math.max(0, d - radius - (pet ? 0.34 : 1.24))
        dx = ((p.x - q.x) * gap) / Math.max(0.01, d)
        dz = ((p.z - q.z) * gap) / Math.max(0.01, d)
      }
      if (alert) {
        const side = i % 2 ? 1 : -1
        dx = q.x - p.x + 0.48 * side * (q.z - p.z)
        dz = q.z - p.z - 0.48 * side * (q.x - p.x)
      }
      for (const other of flocks) {
        if (other === bird || other.x !== x) continue
        const ox = q.x - other.root.position.x,
          oz = q.z - other.root.position.z
        const gap = hypot(ox, oz)
        const push = sat((radius + other.radius + 0.28 - gap) * 3)
        dx += push * ox
        dz += push * oz
      }
      const step = Math.min(
        1,
        (dt * (alert ? 2.38 : pet ? 3.4 : follow ? 5.45 : pace * 5.8)) / Math.max(0.001, hypot(dx, dz)),
      )
      const moveX = dx * step,
        moveZ = dz * step
      const safe = (u, w) =>
        height(u, w) < -0.14 &&
        (Math.abs(p.y) >= 1.56 || hypot(u - p.x, w - p.z) >= Math.min(d, radius + 0.32))
      if (safe(q.x + moveX, q.z)) q.x += moveX
      if (safe(q.x, q.z + moveZ)) q.z += moveZ
      const X = q.x,
        Z = q.z
      const fly = sat((snow.value - 0.29) * 3.9)
      q.y = 0.01 + fly * 0.1
      const angle = (pet ? Math.atan2(p.x - q.x, p.z - q.z) : Math.atan2(dx, dz)) - root.rotation.y
      if (pet || hypot(dx, dz) > 0.025)
        root.rotation.y += Math.atan2(sin(angle), cos(angle)) * (1 - Math.exp(-dt * (alert ? 9 : 4)))
      const joy = encounter.visit(root, type ? 'duck' : 'swan', root.scale.y * 1.06)
      ring.visible = fly < 0.67
      body.rotation.z = joy * 0.14 * sin(t * 12) + 0.042 * sin(2.4 * t + i)
      body.position.y = 0.018 * sin(2.2 * t + i)
      head.position.y = 0.25 + body.position.y
      const turn = Math.atan2(p.x - X, p.z - Z) - root.rotation.y
      head.rotation.y =
        joy * Math.atan2(sin(turn), cos(turn)) * 0.46 + 0.47 * sin(t * 1.12 + i * 5) + 0.22 * cos(3 * t)
      head.rotation.x = joy * 0.45 * sin(t * 11) + 0.17 * sin(t * 2 + i) + 1.52 * forage * (1 - joy)
    }
  }
}
