import { T, Batch, group, tau, pi, sin, cos, grid, clock } from './core.js'

// The three keepsakes share the same joinery but have different lacquer and stones.
const finishes = [
  [0x7f171f, 0x431220, 0x43dfc9],
  [0x153953, 0x142039, 0xff628e],
  [0x176150, 0x102c33, 0xffc941],
]
const brass = 0xe69a3c,
  gold = 0xffcc64,
  light = 0xffedab,
  shadow = 0x673321,
  ink = 0x24182a
const enamel = new T.MeshPhongMaterial({
  vertexColors: true,
  side: T.DoubleSide,
  specular: 0xc7935d,
  shininess: 33,
})
enamel.onBeforeCompile = (s) => {
  s.vertexShader =
    'varying vec3 timber;\n' +
    s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n timber=position;')
  s.fragmentShader =
    'varying vec3 timber;\n' +
    s.fragmentShader.replace(
      '#include <color_fragment>',
      `
  #include <color_fragment>
  vec3 w=timber*vec3(15.,147.,84.);
  float n=w.y+w.z+sin(w.x+sin(w.z*.4))*2.+sin(w.x*.52+w.y*.3);
  diffuseColor.rgb*=.93+.073*sin(n)+.05*cos(2.4*n+w.x*.62);
 `,
    )
}
const metal = new T.MeshPhongMaterial({
  vertexColors: true,
  side: T.DoubleSide,
  specular: 0xffddb1,
  shininess: 21,
  emissive: 0x240c01,
})
const jewel = new T.OctahedronGeometry(1, 0),
  stud = new T.SphereGeometry(1, 8, 5)
const ring = new T.TorusGeometry(1, 0.077, 5, 22)
const disc = new T.CylinderGeometry(1, 1, 1, 24)
const rim = new T.TorusGeometry(0.935, 0.06, 4, 22).rotateX(pi / 2)
const petal = grid(4, 5, (u, t) => [(u - 0.5) * sin(pi * t) * 0.5, t, 0.18 * sin(pi * t) * sin(pi * u)])
const arc = (r, h) => grid(1, 30, (u, t) => [u - 0.5, h * sin(t * pi), 0.421 + r * cos(t * pi)])
const lidOuter = arc(0.422, 0.291),
  lidInner = arc(0.39, 0.251),
  strap = arc(0.434, 0.301)
const cap = grid(1, 24, (u, t) => [0, u * 0.291 * sin(t * pi), 0.421 + 0.422 * cos(t * pi)])
function studs(b, x, y, z, r) {
  b.put(stud, x, y, z, r, r, r, light)
}
function lock(b, gem) {
  b.box(0, 0.338, 0.463, 0.263, 0.263, 0.021, shadow, 0, 0, pi / 4)
  b.box(0, 0.338, 0.479, 0.24, 0.24, 0.019, gold, 0, 0, pi / 4)
  b.box(0, 0.338, 0.492, 0.194, 0.194, 0.011, ink, 0, 0, pi / 4)
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 4
    b.put(petal, 0, 0.338, 0.502, 0.113, i % 2 ? 0.097 : 0.128, 0.092, i % 2 ? brass : gold, 0, 0, a)
  }
  b.put(ring, 0, 0.338, 0.525, 0.067, 0.067, 0.117, light)
  b.put(jewel, 0, 0.338, 0.525, 0.061, 0.073, 0.049, gem)
  studs(b, -0.013, 0.365, 0.556, 0.009)
}
function makeLid(lid, base, dark) {
  const b = new Batch()
  b.put(lidOuter, 0, 0, 0, 1.3, 1, 1, base)
  b.put(lidInner, 0, 0, 0, 1.29, 1, 1, dark)
  for (const s of [-1, 1]) {
    b.put(cap, s * 0.648, 0, 0, 1, 1, 1, dark)
    b.box(0, 0, 0.421 + s * 0.411, 1.31, 0.034, 0.052, gold)
    b.box(s * 0.62, 0, 0.421, 0.062, 0.033, 0.835, brass)
    for (let x of [0.486, 0.624, 0.432, 0.539])
      b.put(
        strap,
        s * x,
        0,
        0,
        x === 0.486 ? 0.071 : x === 0.624 ? 0.058 : 0.012,
        1,
        1,
        x === 0.486 ? brass : gold,
      )
    for (let j = 0; j < 11; j++) {
      const a = ((j + 0.44) * pi) / 11
      studs(b, s * 0.486, 0.307 * sin(a), 0.421 + 0.437 * cos(a), 0.017)
      b.put(stud, s * 0.22, 0.247 * sin(a), 0.421 + 0.382 * cos(a), 0.013, 0.011, 0.013, brass)
    }
    // Riveted inner rails follow the hinge as the lid lifts.
    b.put(lidInner, s * 0.494, -0.003, 0, 0.036, 0.971, 1, brass)
  }
  // A gold blossom inlaid into the inner lining.
  for (let j = 0; j < 10; j++) {
    const a = (j * tau) / 10
    b.put(
      stud,
      0.092 * cos(a),
      0.222,
      0.421 + 0.074 * sin(a),
      0.078,
      0.012,
      0.024,
      j % 2 ? gold : brass,
      -a,
    )
  }
  b.put(stud, 0, 0.216, 0.421, 0.045, 0.02, 0.045, light)
  b.box(0, 0.065, 0.852, 0.118, 0.134, 0.023, brass)
  b.box(0, 0.064, 0.868, 0.082, 0.082, 0.014, gold, 0, 0, pi / 4)
  b.finish(lid, enamel, false)
}
// Pack the lining with stacked, beveled coins. The square mint and four
// raised marks are only needed on the uppermost coin of a stack.
function treasure(parent, gem) {
  const b = new Batch(),
    shine = []
  const r = 0.071,
    step = 0.024,
    surfaces = []
  for (let row = -2; row <= 2; row++) {
    for (let j = 0; j < 7; j++) {
      const k = j + 7 * (row + 2),
        x = (j - 3) * 0.152 + 0.022 * sin(row * 7),
        z = row * 0.133
      const height =
        2 + Math.floor(2.6 * (1 - Math.abs(j - 3) / 3) + 1.15 * (2 - Math.abs(row)) + 1.31 * sin(5 * k))
      const y = 0.487 + step * height
      surfaces.push(y)
      for (let l = 0; l < height; l++) {
        const a = 0.487 + step * (l + 0.5)
        b.put(disc, x + 0.003 * sin(l), a, z, r, 0.023, r, l % 2 ? 0xea942b : 0xffbf3b)
        b.put(disc, x, a + 0.007, z, r + 0.001, 0.005, r, gold)
      }
      const a = 1.73 * k
      b.put(disc, x, y, z, r, 0.006, r, k % 3 ? gold : 0xffb32e)
      b.put(rim, x, y + 0.004, z, r, r, r, light)
      b.box(x, y + 0.005, z, 0.043, 0.004, 0.043, light, a)
      b.box(x, y + 0.008, z, 0.026, 0.004, 0.026, shadow, a)
      for (let h = 0; h < 4; h++) {
        const t = a + (h * pi) / 2
        b.box(x + 0.045 * cos(t), y + 0.006, z + 0.045 * sin(t), 0.012, 0.006, 0.021, brass, -t)
      }
      if (k % 4 === 1) {
        b.put(jewel, x + 0.021, y + 0.03, z, 0.048, 0.036, 0.058, k % 3 ? gem : 0x8cbfff, a, 0.16, 0.42)
      }
      if (k % 3 === 1) shine.push(x, y + 0.044, z)
    }
  }
  // Slightly tilted loose pieces break up the rows.
  for (let j = 0; j < 12; j++) {
    const x = ((j % 6) - 2.5) * 0.142,
      z = j < 6 ? -0.075 : 0.075
    const index = 7 + (j % 6) + (j < 6 ? 0 : 7)
    const y =
      Math.max(surfaces[index], surfaces[index + 1], surfaces[index + 7], surfaces[index + 8]) + 0.014
    const a = sin(j * 8) * 0.46
    b.put(disc, x, y, z, 0.071, 0.019, 0.071, gold, 0, a, 0.19)
    b.put(rim, x, y + 0.012, z + 0.012 * sin(a), 0.068, 0.068, 0.068, light, 0, a, 0.19)
    b.box(x - 0.003, y + 0.013, z + 0.012 * sin(a), 0.026, 0.004, 0.026, shadow, 0, a, 0.19)
  }
  b.finish(parent, metal, false)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(shine, 3))
  const spark = new T.Points(g, glints)
  spark.renderOrder = 2
  parent.add(spark)
}
const glints = new T.ShaderMaterial({
  uniforms: { time: clock },
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
  vertexShader: `uniform float time; varying float pulse;
 void main(){vec4 p=modelViewMatrix*vec4(position,1.);
 pulse=pow(.5+.5*sin(position.x*39.+position.z*32.+time*4.),14.);
 gl_PointSize=max(1.,min(42.,99./max(1.,-p.z))*pulse);
 gl_Position=projectionMatrix*p;}`,
  fragmentShader: `varying float pulse;
 void main(){vec2 q=abs(gl_PointCoord-.5);
 float star=exp(-q.x*q.y*185.)*(1.-smoothstep(.04,.5,length(q)));
 gl_FragColor=vec4(1.,.88,.48,star*pulse);}`,
})
export function coffer(g, id) {
  const [base, dark, gem] = finishes[id]
  const b = new Batch()
  b.box(0, 0.053, 0, 1.317, 0.096, 0.88, ink)
  b.box(0, 0.108, 0, 1.315, 0.024, 0.883, brass)
  b.box(0, 0.449, 0, 1.18, 0.076, 0.756, dark)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      b.box(0, 0.169 + j * 0.105, s * 0.405, 1.29, 0.102, 0.049, j % 2 ? base : dark)
      b.box(s * 0.623, 0.169 + j * 0.105, 0, 0.053, 0.102, 0.82, j % 2 ? base : dark)
    }
    b.box(0, 0.54, s * 0.421, 1.323, 0.055, 0.058, brass)
    b.box(s * 0.624, 0.539, 0, 0.068, 0.056, 0.833, gold)
    b.box(0, 0.503, s * 0.432, 1.32, 0.011, 0.023, gold)
    for (const x of [0.49, 0.619]) {
      b.box(s * x, 0.316, 0, x === 0.49 ? 0.072 : 0.065, 0.469, 0.884, brass)
      for (let j = 0; j < 5; j++) studs(b, s * x, 0.147 + j * 0.088, 0.451, 0.014)
    }
    for (const h of [0.166, 0.47]) b.box(s * 0.317, h, 0.435, 0.248, 0.009, 0.008, gold)
    for (let j = 0; j < 9; j++) {
      b.box(
        s * (0.201 + j * 0.028),
        0.295 + 0.063 * sin((j * pi) / 4),
        0.435,
        0.026,
        0.026,
        0.012,
        gold,
        0,
        0,
        pi / 4,
      )
    }
    b.put(ring, 0.664 * s, 0.29, 0, 0.102, 0.085, 0.15, gold, pi / 2, 0, 0)
    b.box(0.656 * s, 0.366, 0, 0.039, 0.069, 0.145, shadow)
    b.box(0.643 * s, 0.129, 0, 0.033, 0.028, 0.857, gold)
  }
  lock(b, gem)
  b.finish(g, enamel, false)
  const lid = group(g, 0, 0.576, -0.421)
  makeLid(lid, base, dark)
  const contents = group(g)
  treasure(contents, gem)
  return { lid, contents }
}
