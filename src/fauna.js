import {
  T,
  scene,
  paint,
  clock,
  group,
  mesh,
  geometry,
  grid,
  Batch,
  col,
  v,
  cos,
  sin,
  pi,
  tau,
  hypot,
} from './core.js'
import { height, soil, grove } from './land.js'
import { homes, resident, advance, accompany, release } from './habitat.js'
import { locate } from './range.js'
import { night, snow } from './climate.js'
const sphere = new T.SphereGeometry(1, 13, 10)
const fur = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
fur.onBeforeCompile = (s) => {
  s.vertexShader =
    'varying vec3 coatPoint;\n' +
    s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ncoatPoint=position;')
  s.fragmentShader =
    `varying vec3 coatPoint;
    float fibre(vec2 xy){
      vec2 cell=floor(xy);
      return fract(52.982*fract(dot(cell,vec2(.06711,.005837))));
    }
  ` +
    s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    vec2 uv=vec2(coatPoint.x+.71*coatPoint.z,coatPoint.y+.29*coatPoint.z);
    uv.x+=.006*sin(uv.y*51.+uv.x*38.)+.021*sin(uv.y*9.);
    float fine=fibre(uv*vec2(527.,129.));
    float fuzz=fibre(uv*vec2(226.,52.));
    float rim=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);
    outgoingLight*=1.+((fine-.5)*.32+(fuzz-.5)*.21)*(1.-smoothstep(2.5,8.,length(vViewPosition)));
    outgoingLight+=rim*(.32*diffuseColor.rgb+vec3(.061,.042,.024))*(.63+.74*fine);
    #include <opaque_fragment>
  `,
    )
}
const glossy = new T.MeshPhongMaterial({ vertexColors: true, specular: 0xdad5cb, shininess: 65 })
const contact = new T.MeshBasicMaterial({
  map: paint(64, 64, (c) => {
    const grad = c.createRadialGradient(32, 32, 0, 32, 32, 32)
    grad.addColorStop(0, '#101028bb')
    grad.addColorStop(0.57, '#16122867')
    grad.addColorStop(1, '#10102800')
    c.fillStyle = grad
    c.fillRect(0, 0, 64, 64)
  }),
  transparent: true,
  depthWrite: false,
})
const templates = []
function animal(i) {
  // Share mesh buffers without sharing animated joints.
  const root = (templates[i] ??= model(i)).clone()
  scene.add(root)
  const [body] = root.children
  const [head, tail, ...legs] = body.children.filter((child) => child.isGroup)
  const neck = body.getObjectByName('neck')
  const [eyes, ...ears] = head.children.filter((child) => child.isGroup)
  const fox = [0, 5, 6].includes(i),
    bunny = i === 1 || i === 4
  return {
    root,
    animate(t, a, joy) {
      const { phase: stride, rest, focus } = a
      const speed = Math.min(1, a.speed / a.walk)
      const deer = i === 2 || i === 3
      const sniff = rest * (0.5 + 0.5 * cos(t * (bunny ? 9 : 4)))
      const dig = i === 6 ? rest : 0
      const bask = i === 7 ? rest : 0
      const pet = a.mode === 'pet' ? joy : 0
      const hop = Math.max(0, sin(stride))
      const breath = sin(t * (deer ? 2.65 : fox ? 3.76 : 4.22))
      body.scale.y = body.scale.x * (1 + 0.012 * breath * (1 - speed))
      const curious = 1 - speed
      head.rotation.y = 0.18 * sin(t * 1.83) + joy * 0.2 * sin(t * 7)
      head.rotation.z = joy * 0.24 + 0.092 * curious * sin(t * 1.63)
      head.rotation.x =
        0.064 * sin(t * 2.35) + 0.22 * curious * Math.max(0, sin(t * 0.93)) - 0.11 * curious
      head.rotation.x += joy * (i === 2 || i === 3 ? 0.34 * (1 - cos(t * 6)) : -0.22)
      head.rotation.x +=
        rest * (deer ? 0.83 : bunny ? 0.32 : fox ? 0.42 : 0.13) + 0.13 * sniff - 0.16 * focus
      head.rotation.y += (focus + 0.25 * rest) * 0.26 * sin(t * 2.2)
      if (neck) {
        // Rotate the head about the neck base when grazing so the silhouette stays continuous.
        const bend = rest * (1.56 + 0.095 * sniff) + 0.65 * pet
        neck.rotation.x = bend
        head.position.set(
          0,
          0.77 + 0.61 * cos(bend) - 0.208 * sin(bend),
          0.2 + 0.61 * sin(bend) + 0.208 * cos(bend),
        )
      } else head.position.y = (i === 7 ? 0.182 : 0.634) - rest * (fox ? 0.14 : bunny ? 0.075 : 0)
      eyes.scale.y = (1 - bask * 0.72) * (1 - 0.975 * Math.max(0, cos(1.7 * t + 0.53 * sin(t))) ** 156)
      eyes.scale.y *= 1 - 0.85 * pet
      head.rotation.z += 0.12 * pet * cos(t * 8)
      head.rotation.x += 0.08 * pet * cos(t * 9)
      for (const [j, ear] of ears.entries()) {
        ear.rotation.x =
          -0.06 + 0.18 * speed * sin(stride + 0.8 * j) + 0.29 * Math.max(0, cos(t * 2.06 + 4 * j)) ** 17
        ear.rotation.x -= 0.51 * pet + 0.38 * focus + 0.27 * rest * sin(t * 1.6 + j)
        ear.rotation.y = (2 * j - 1) * (0.23 + 0.25 * sin(t * 2.8 + j))
      }
      tail.rotation.y = joy * 0.76 * sin(17 * t) + 0.53 * sin(t * (fox ? 3.65 : 2.6))
      tail.rotation.x = 0.14 * rest + 0.14 * cos(t * 3.91) + (fox ? 0.19 : 0)
      if (i === 7) tail.rotation.y = 0.38 * sin(stride * 1.4) + 0.17 * cos(t * 1.8)
      body.position.y =
        (joy - pet) * (bunny ? 0.28 : 0.055) * Math.max(0, sin(9 * t)) +
        0.006 * sin(t * 3.8) +
        speed * (bunny ? 0.21 * hop : 0.031 * Math.abs(sin(stride)))
      body.rotation.x = bunny ? -0.18 * speed * hop * cos(stride) : 0.023 * speed * sin(stride)
      body.rotation.x += rest * 0.035 * sniff
      body.rotation.y = i === 7 ? 0.088 * sin(stride) : 0
      for (const [j, leg] of legs.entries()) {
        const dir = (j % 2 ? 1 : -1) * (bunny || j < 2 ? 1 : -1)
        leg.rotation.x = dir * speed * 0.52 * sin(stride)
        if (j % 2) leg.rotation.x += dig * 0.68 * sin(t * 14 + j)
        leg.children[0].rotation.x =
          -leg.rotation.x * 0.71 + 0.42 * speed * Math.max(0, dir * cos(stride))
      }
    },
  }
}
function model(i) {
  const deer = i === 2 || i === 3,
    bunny = i === 1 || i === 4,
    newt = i === 7,
    fox = !deer && !bunny && !newt
  const coat = [0xe5f4ff, 0xf9f7ed, 0x955136, 0xe59454, 0xe8b07c, 0xe75727, 0xf2bc73, 0x302538][i]
  const bib = newt ? 0xff9c21 : 0xffefcf,
    dark = 0x301d29
  const root = new T.Group(),
    body = group(root),
    b = new Batch()
  const ball = (...a) => b.put(sphere, ...a)
  const y = deer ? 0.77 : newt ? 0.14 : 0.39
  ball(0, y, -0.06, 0.245, newt ? 0.14 : 0.267, bunny ? 0.32 : 0.46, coat)
  ball(0, y - 0.081, 0.031, 0.219, newt ? 0.085 : 0.195, 0.34, bib)
  if (deer || newt)
    for (let k = 0; k < 25; k++) {
      const a = k * 2.4,
        z = 0.318 * sin(36 * k),
        r = Math.sqrt(1 - (z * z) / 0.46 ** 2)
      ball(
        cos(a) * 0.237 * r,
        y + Math.abs(sin(a)) * r * (newt ? 0.136 : 0.259),
        z - 0.06,
        0.017,
        0.015,
        0.027,
        newt ? 0xff7324 : bib,
      )
    }
  if (!newt) {
    for (const side of [-1, 1]) {
      ball(side * 0.103, y - 0.01, -0.214, bunny ? 0.17 : 0.14, bunny ? 0.251 : 0.234, 0.225, coat)
      if (fox)
        for (let j = 0; j < 6; j++) {
          const dx = side * (0.029 + 0.019 * j)
          b.rod(
            dx,
            y + 0.064,
            0.283,
            dx * 1.24,
            y - 0.117 + 0.008 * j,
            0.392 - 0.003 * j * j,
            0.039,
            bib,
            0.06,
            6,
          )
        }
    }
  }
  // Tapered guard hairs follow the ellipsoid, with a lighter chest and darker spine.
  if (!newt) {
    const length = bunny ? 0.32 : 0.46
    const blade = grid(2, 2, (u, t) => [
      (u - 0.5) * (1 - t),
      0.26 * t * (1 - t) + t * 0.25,
      -t,
      col(0xa89887).lerp(col(0xfff9e9), t),
    ])
    for (let j = 0; j < 760; j++) {
      const a = j * 2.39996,
        f = (j + 0.5) / 380 - 1
      const band = Math.sqrt(1 - f * f)
      const nx = cos(a) * band,
        ny = sin(a) * band
      if (ny < -0.72) continue
      const shade = col(coat).lerp(col(bib), Math.max(0, f - 0.45) * 1.6)
      shade.multiplyScalar(0.77 + 0.19 * sin(j * 77) + 0.16 * ny)
      const l = (0.057 + 0.021 * sin(j * 281)) * (deer ? 0.68 : 1)
      b.put(
        blade,
        0.242 * nx,
        y + (bunny ? 0.263 : 0.265) * ny,
        -0.06 + length * f,
        0.015,
        l,
        l,
        shade,
        0,
        -0.54 * f,
        a - Math.PI * 0.5,
      )
    }
  }
  b.finish(body, fur, false)
  if (deer) {
    ball(0, 0.25, 0.09, 0.136, 0.42, 0.168, coat, 0, 0.33)
    ball(0, 0.197, 0.16, 0.106, 0.315, 0.126, bib, 0, 0.33)
    const neck = b.finish(body, fur, false)
    neck.name = 'neck'
    neck.position.set(0, y, 0.2)
  }
  const head = group(
    body,
    0,
    y + (deer ? 0.61 : newt ? 0.042 : 0.244),
    deer ? 0.408 : bunny ? 0.24 : 0.362,
  )
  const eyes = group(head, 0, 0.019, -0.016)
  ball(0, 0, 0, 0.255, newt ? 0.143 : 0.226, 0.233, coat)
  ball(0, -0.082, 0.089, 0.23, newt ? 0.072 : 0.138, 0.153, bib)
  if (!bunny && !newt) {
    ball(0, -0.059, 0.2, 0.121, 0.089, 0.148, bib)
    ball(0, -0.016, 0.204, 0.089, 0.069, 0.125, coat)
  }
  if (!newt) {
    for (const side of [-1, 1]) {
      // Raised eyelids, cheek markings and a pale lower muzzle.
      const rim = fox ? 0x683727 : deer ? 0x553128 : 0x9b6756
      for (let k = 0; k < 6; k++) {
        const a = k * 0.47 + 0.27
        ball(
          side * (0.14 + 0.05 * cos(a)),
          0.022 + 0.057 * sin(a),
          0.184 - 0.029 * cos(a),
          0.016,
          0.012,
          0.013,
          rim,
        )
      }
      for (let k = 0; k < 9; k++) {
        const r = k / 9
        b.rod(
          side * (0.136 + 0.034 * r),
          -0.026 - 0.081 * r,
          0.156,
          side * (0.237 + 0.024 * sin(k * 7)),
          -0.049 - 0.099 * r,
          0.087,
          0.031,
          k % 3 ? bib : coat,
          0.025,
          5,
        )
      }
    }
    const nose = bunny ? 0.249 : 0.342
    ball(0, -0.036, nose, 0.038, 0.024, 0.022, bunny ? 0xb86059 : dark)
    ball(-0.01, -0.026, nose + 0.018, 0.013, 0.005, 0.006, 0xffe4dc)
    b.rod(0, -0.055, nose, 0, -0.089, nose - 0.003, 0.004, dark)
    for (let s of [-1, 1]) {
      ball(s * 0.046, -0.094, nose - 0.032, 0.073, 0.052, 0.039, bib)
      for (let j = 0; j < 5; j++) {
        b.rod(
          s * 0.076,
          -0.084 - 0.007 * j,
          nose - 0.009,
          s * (0.266 + 0.038 * sin(j * 7)),
          -0.098 + 0.035 * (j - 2),
          nose + 0.034 * cos(j),
          0.0028,
          0xf7dcc2,
          0.11,
          3,
        )
        ball(
          s * (0.067 + 0.021 * sin(j * 4)),
          -0.073 - 0.008 * j,
          nose + 0.004,
          0.004,
          0.004,
          0.004,
          0x955845,
        )
      }
      if (fox)
        for (let j = 0; j < 6; j++)
          b.rod(
            s * 0.177,
            0.047 - j * 0.034,
            0.087,
            s * (0.316 - 0.006 * j),
            0.02 - j * 0.04,
            0.049,
            0.072,
            j < 2 ? coat : bib,
            0.02,
            6,
          )
    }
  }
  b.finish(head, fur, false)
  for (const s of [-1, 1]) {
    if (!newt) {
      const w = i === 6 ? 0.137 : deer ? 0.093 : 0.084,
        h = bunny ? 0.434 : i === 6 ? 0.367 : deer ? 0.245 : 0.265
      const ear = group(head, s * 0.114, 0.127, -0.027)
      const leaflet = grid(18, 16, (u, t, m, j) => {
        const a = u * tau,
          bulge = bunny || deer ? sin(pi * t) ** 0.57 : (1 - t) ** 0.71
        const x = w * cos(a) * bulge
        return [
          x + s * (deer ? 0.226 : fox ? 0.097 : 0.079) * t,
          h * t,
          0.055 * sin(a) * bulge - 0.06 * t * t,
          fox && t > 0.81 && i !== 0
            ? dark
            : sin(a) > 0.55 && t > 0.13 && t < 0.875
              ? i === 0
                ? 0xba9aa8
                : j < 8
                  ? 0xd86e6c
                  : 0xffb79f
              : coat,
        ]
      })
      b.put(leaflet, 0, 0, 0, 1, 1, 1, 0xffffff)
      b.finish(ear, fur, false)
    }
    if (i === 2) {
      b.rod(0.098 * s, 0.14, 0, 0.23 * s, 0.54, -0.106, 0.034, 0xe4c9a3, 0.23)
      b.rod(0.16 * s, 0.335, -0.05, 0.389 * s, 0.48, -0.085, 0.026, 0xe4c9a3, 0.15)
      b.rod(0.267 * s, 0.404, -0.067, 0.293 * s, 0.59, -0.15, 0.019, 0xf7dfb4, 0.12)
    }
    if (fox || deer) ball(s * 0.136, 0.114, 0.141, 0.045, 0.015, 0.019, bib, 0, 0, s * 0.29)
  }
  head.scale.setScalar(deer ? 0.84 : bunny ? 1.02 : 0.98)
  if (b.p.length) b.finish(head, fur, false)
  for (const s of [-1, 1]) {
    const x = s * 0.137
    ball(x, 0, 0.186, 0.047, 0.058, 0.041, 0x321c20)
    ball(x + s * 0.006, -0.006, 0.209, 0.037, 0.044, 0.023, fox ? 0xa75c24 : 0x663821)
    ball(x + s * 0.01, 0.004, 0.221, 0.03, 0.041, 0.017, 0x0e1021)
    ball(x + s * 0.012 - 0.011, 0.023, 0.237, 0.012, 0.014, 0.008, 0xffffff)
    ball(x + s * 0.012 + 0.013, -0.015, 0.235, 0.006, 0.006, 0.004, 0xc3eeff)
  }
  b.finish(eyes, glossy, false)
  const tail = group(body, 0, y, -0.32)
  if (fox) {
    const brush = grid(24, 25, (u, t, m, j) => {
      const a = u * tau,
        w = 0.19 * sin(t * pi) ** 0.64 + 0.048 * (1 - t)
      return [
        w * cos(a),
        0.35 * t * t + 0.049 * sin(t * tau) + w * sin(a),
        -0.88 * t,
        t > 0.69 + 0.034 * sin(8 * a) ? bib : coat,
      ]
    })
    b.put(brush, 0, 0, 0, 1, 1, 1, 0xffffff)
  } else if (newt) {
    for (let j = 0; j < 10; j++) {
      const w = 0.15 - 0.014 * j
      ball(0.19 * sin(j * 0.42), 0, -j * 0.083, w, w * 0.68, 0.125, j % 3 ? coat : bib)
    }
  } else ball(0, 0.066, -0.107, 0.103, 0.12, 0.11, bib)
  b.finish(tail, fur, false)
  for (const s of [-1, 1])
    for (const f of [-1, 1]) {
      const l = y - 0.038
      const leg = group(body, s * (newt ? 0.23 : 0.143), l, f * (bunny ? 0.142 : 0.237) - 0.045)
      const shin = group(leg, 0, -l * 0.53, -f * l * 0.086)
      const w = bunny ? 0.093 : deer ? 0.069 : 0.078
      ball(0, -l * 0.22, 0, w, l * 0.38, w * 1.26, coat)
      b.rod(0, -l * 0.22, 0, 0, -l * 0.53, -f * l * 0.086, w, coat, 0.63)
      b.finish(leg, fur, false)
      b.rod(0, 0, 0, 0, -l * 0.41, f * l * 0.083, w * 0.68, fox ? 0x582e26 : coat, 0.67)
      ball(0, -l * 0.47 + 0.049, 0.03, w, 0.051, bunny ? 0.12 : 0.081, deer || fox ? dark : bib)
      if (!deer)
        for (let j = -1; j <= 1; j++)
          ball(
            j * w * 0.61,
            -l * 0.47 + 0.033,
            bunny ? 0.125 : 0.087,
            w * 0.38,
            0.033,
            0.039,
            fox ? 0x482728 : bib,
          )
      b.finish(shin, fur, false)
    }
  body.scale.setScalar(bunny ? 0.86 : newt ? 1.27 : i === 2 ? 1.26 : 1)
  const shade = mesh(new T.PlaneGeometry(1.14, 1.62), contact, root)
  shade.rotation.x = -pi / 2
  shade.position.y = 0.049
  return root
}
function butterflies() {
  const pattern = paint(256, 256, (c) => {
    c.fillStyle = '#191338'
    const wing = new Path2D(
      'M 0 128 Q 180 -56 242 25 Q 268 105 142 130 Q 208 212 119 241 Q 36 247 0 128',
    )
    c.fill(wing)
    c.save()
    c.clip(wing)
    for (let i = 0; i < 13; i++) {
      const a = i * 0.169 - 0.854
      c.save()
      c.translate(8, 128)
      c.rotate(a)
      c.fillStyle = i % 2 ? '#ffecca' : '#ffffff'
      c.beginPath()
      c.ellipse(105, 0, 131, 14, 0, 0, tau)
      c.fill()
      c.restore()
    }
    c.lineWidth = 38
    c.strokeStyle = '#191630'
    c.stroke(wing)
    for (let i = 0; i < 12; i++) {
      c.beginPath()
      c.fillStyle = 'white'
      c.arc(226 - i * i * 0.53, 22 + i * 9, 3.6, 0, tau)
      c.fill()
    }
    c.restore()
  })
  const g = geometry(
    [-0.17, 0, -0.104, 0, 0, -0.104, 0.17, 0, -0.104, -0.17, 0, 0.104, 0, 0, 0.104, 0.17, 0, 0.104],
    [0, 1, 3, 3, 1, 4, 1, 2, 4, 4, 2, 5],
    null,
    [1, 0, 0, 0, 1, 0, 1, 1, 0, 1, 1, 1],
  )
  const m = new T.MeshBasicMaterial({ map: pattern, side: T.DoubleSide, alphaTest: 0.41 })
  m.onBeforeCompile = (s) => {
    s.uniforms.time = clock
    s.vertexShader =
      'uniform float time;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
    float a=.49+.9*sin(time*24.+float(gl_InstanceID)*31.);
    vec3 transformed=vec3(position.x*cos(a),abs(position.x)*sin(a),position.z);`,
      )
  }
  const swarm = new T.InstancedMesh(g, m, 90),
    o = new T.Object3D()
  swarm.frustumCulled = false
  scene.add(swarm)
  const sites = [
    [grove[0] - 6, grove[1] + 8],
    [grove[0] + 6, grove[1] + 6],
    [2, 38],
    [-3, 31],
    [5, 18],
    [-6, -9],
    [15, 90],
    [90, -25],
  ]
  for (let i = 1; i <= 5; i++) for (let j = -2; j <= 2; j++) sites.push(locate(i, 202, 25 * j))
  for (let j = 0; j < 90; j++) swarm.setColorAt(j, col([0xff8c19, 0xff9dda, 0x5dfbff, 0xffec54][j % 4]))
  return (p, t) => {
    swarm.visible = night.value < 0.57 && snow.value < 0.42
    let n = 0
    for (const [x, z] of sites) {
      if (hypot(x - p.x, z - p.z) > 28) continue
      for (let k = 0; k < 14 && n < 90; k++) {
        const a = t * (0.76 + 0.22 * cos(k * 34)) + k * 37
        const X = x + cos(a) * 2.8 + sin(11 * k),
          Z = z + sin(2 * a) * 1.63
        o.position.set(X, height(X, Z) + 0.99 + 0.44 * sin(3 * a) + 0.16 * sin(6 * a), Z)
        // Lift the flight path gently above an opening treasure chest.
        if (x < grove[0] + 10 && z > grove[1]) {
          const d = Math.min(
            hypot(X - grove[0] + 5.72, Z - grove[1] - 9.3),
            hypot(X - grove[0] - 6.46, Z - grove[1] - 3.83),
          )
          o.position.y += 1.18 * Math.max(0, Math.min(1, 2.35 - d))
        }
        o.rotation.set(0.38 * cos(3 * a), a, 0.31 * sin(2 * a))
        o.updateMatrix()
        swarm.setMatrixAt(n++, o.matrix)
      }
    }
    swarm.count = n
    swarm.instanceMatrix.needsUpdate = true
  }
}
// Fit a plane through the four paw positions, including the cross slope.
// Rotation order keeps pitch and roll relative to the animal's heading.
function settle(root, a) {
  const s = sin(a.heading),
    c = cos(a.heading)
  const r = a.radius * 0.46
  function sample(x, z) {
    return soil(a.x + x * c + z * s, a.z + z * c - x * s)
  }
  const fl = sample(-r, r),
    fr = sample(r, r),
    bl = sample(-r, -r),
    br = sample(r, -r)
  const forward = (fl + fr - bl - br) / (4 * r),
    side = (fr + br - fl - bl) / (4 * r)
  const center = (fl + fr + bl + br) * 0.25
  const lift = Math.abs(fl + br - fr - bl) * 0.25
  root.position.set(a.x, Math.max(a.y, center + lift) + 0.014, a.z)
  root.rotation.set(-Math.atan(forward), a.heading, Math.atan(side / Math.hypot(1, forward)), 'YXZ')
}

export function critters() {
  const swarm = butterflies()
  const residents = homes()
    .map((site, id) => resident(...site, id))
    .filter(Boolean)
  for (const a of residents) {
    a.model = animal(a.species)
    const data = a.model.root.userData
    data.radius = a.radius
    data.clearance = a.clearance
  }
  let last
  return (p, t, encounter) => {
    const dt = Math.max(0, Math.min(0.06, t - (last ?? t)))
    last = t
    swarm(p, t)
    for (const a of residents) {
      const { root, animate } = a.model
      const pet = encounter.petting(root)
      const data = root.userData
      if (data.released) {
        release(a)
        data.released = false
      }
      const d = hypot(a.x - p.x, a.z - p.z)
      root.visible = d < 48
      if (pet || encounter.follows(root)) {
        accompany(a, p, dt, residents, pet)
        root.visible = hypot(a.x - p.x, a.z - p.z) < 48
      } else if (d <= 64) advance(a, p, dt, residents, encounter.greeting(root))
      if (!root.visible) continue
      settle(root, a)
      const joy = encounter.visit(root, a.species, a.clearance)
      animate(t + a.homeX, a, joy)
    }
  }
}
