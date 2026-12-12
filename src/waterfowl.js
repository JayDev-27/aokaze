import { T, scene, group, mesh, Batch, clock, v, cos, sin, pi, hypot, lerp, sat } from './core.js'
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
      flocks.push({ root, body, head, ring, x, z, rx, rz, i, young, type, offset: v() })
    }
  }
  return (p, t, encounter) => {
    for (const { root, body, head, ring, x, z, rx, rz, i, young, type, offset } of flocks) {
      root.visible = hypot(p.x - x, p.z - z) < 77
      if (!root.visible) continue
      const a = t * 0.155 + x * 0.37 - i * 0.34
      const r = 1 + 0.18 * sin(4 * i + t * 0.3)
      let X = x + rx * r * cos(a),
        Z = z + rz * r * sin(a)
      let d = Math.max(0.15, hypot(X - p.x, Z - p.z))
      const avoid = Math.abs(p.y) < 2 ? sat((2.6 - d) / 1.9) : 0
      offset.x = lerp(offset.x, ((1.18 * (X - p.x)) / d) * avoid, 0.047)
      offset.z = lerp(offset.z, ((1.18 * (Z - p.z)) / d) * avoid, 0.047)
      if (height(X + offset.x, Z + offset.z) < -0.13) {
        X += offset.x
        Z += offset.z
      }
      const fly = sat((snow.value - 0.29) * 3.9)
      root.position.set(X, Math.max(0, height(X, Z)) + 0.01 + fly * 0.081, Z)
      const joy = encounter.visit(root, type ? 'duck' : 'swan', root.scale.y * 1.06)
      ring.visible = fly < 0.67
      root.rotation.y = Math.atan2(-rx * sin(a), rz * cos(a))
      body.rotation.z = joy * 0.14 * sin(t * 12) + 0.042 * sin(2.4 * t + i)
      body.position.y = 0.018 * sin(2.2 * t + i)
      head.position.y = 0.25 + body.position.y
      const turn = Math.atan2(p.x - X, p.z - Z) - root.rotation.y
      head.rotation.y =
        joy * Math.atan2(sin(turn), cos(turn)) * 0.46 + 0.47 * sin(t * 1.12 + i * 5) + 0.22 * cos(3 * t)
      head.rotation.x =
        joy * 0.45 * sin(t * 11) +
        0.17 * sin(t * 2 + i) +
        1.52 * Math.max(0, sin(t * 0.74 + i * 2)) ** 12
    }
  }
}
