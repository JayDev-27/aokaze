import { wakeTrail } from './wakes.js'
import { T, v, scene, grid, col, pi, tau, sin, cos, sat } from './core.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// The skeleton follows a closed aerial path. Bind distances run from the
// skull at zero to the last tail plume, with one independent frame per ring.
const length = 36,
  count = 54
export function patrol(t, z, blue, out = v()) {
  const side = blue ? -1 : 1,
    phase = blue ? 1.63 : 0
  const a = side * (t * 0.253 - z / 25) + phase
  const wave = z * 0.258 - t * 1.78 + phase
  const radius = (blue ? 26 : 23.5) + 1.7 * sin(wave * 0.81) + 1.45 * sin(3 * a)
  return out.set(
    -39 + radius * sin(a),
    (blue ? 56 : 43) + 3.1 * cos(2 * a + 0.4) + 2.07 * sin(wave),
    -100 + radius * cos(a),
  )
}
const scales = new T.MeshPhongMaterial({
  side: T.DoubleSide,
  vertexColors: true,
  shininess: 32,
  specular: 0x604e37,
})
scales.onBeforeCompile = (s) => {
  s.vertexShader =
    'varying vec2 scalesUV;\n' +
    s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n scalesUV=uv;')
  s.fragmentShader =
    'varying vec2 scalesUV;\n' +
    s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
 if(scalesUV.x>=0.){
  vec2 q=scalesUV*vec2(29.,112.);
  float x=fract(q.x)-.5;
  float arc=fract(q.y+floor(q.x)*.5+2.45*x*x);
  float fade=1.-smoothstep(18.,75.,length(vViewPosition));
  float rim=smoothstep(.86,.99,arc);
  outgoingLight*=.91+fade*(.24-arc*.57-.18*abs(x)+.25*sin(arc*3.14159));
  outgoingLight+=vec3(.33,.23,.13)*rim*fade;
 }else if(scalesUV.x > -3.){
   vec2 uv=scalesUV+vec2(2.,0.);
   vec2 q=uv*vec2(29.,14.);
   float row=fract(q.y);
   float u=fract(q.x+.5*floor(q.y))-.5;
   float a=fract(row+u*u*1.9);
   float fade=1.-smoothstep(.012,.044,fwidth(uv.x));
   outgoingLight*=.73+fade*(.22*sin(a*4.)+.12*cos(u*5.)-.13*a);
   outgoingLight+=vec3(.17,.09,.042)*smoothstep(.87,1.,a)*fade;
 }else{
   float striation=sin(scalesUV.x*132.+sin(scalesUV.y*6.))*sin(scalesUV.x*69.);
   outgoingLight*=.63+.28*scalesUV.y+.125*striation;
   outgoingLight+=vec3(.14,.075,.031)*pow(abs(sin(scalesUV.x*19.)),7.);
 
 }
 outgoingLight+=diffuseColor.rgb*.117+vec3(.18,.16,.13)*pow(1.-abs(dot(normal,normalize(vViewPosition))),4.);
 #include <opaque_fragment>`,
    )
}
function dragon(blue) {
  const gs = [],
    deep = blue ? 0x091856 : 0x650921,
    fire = blue ? 0x116dd9 : 0xe31d1a,
    light = blue ? 0x39cbf9 : 0xf87c27,
    trim = blue ? 0xe6fcff : 0xffcd65,
    bone = 0xffebbf,
    ink = 0x250f23,
    iris = blue ? 0x7effff : 0xffcc19
  function add(g, c) {
    const n = g.attributes.position.count
    if (!g.attributes.color) {
      const colors = new Float32Array(n * 3),
        shade = col(c)
      for (let k = 0; k < n; k++) shade.toArray(colors, 3 * k)
      g.setAttribute('color', new T.BufferAttribute(colors, 3))
    }
    const uv = g.attributes.uv
    for (let j = 0; j < n; j++)
      uv.setX(j, uv.getX(j) - (c === ink || c === iris || c === 0xffffff || c === bone ? 6 : c ? 2 : 4))
    gs.push(g)
  }
  function form(c, x, y, z, w, h, d, tilt = 0, angle = 0, seg = 16) {
    add(
      new T.SphereGeometry(1, seg, Math.ceil(seg * 0.7))
        .scale(w, h, d)
        .rotateX(tilt)
        .rotateZ(angle)
        .translate(x, y, z),
      c,
    )
  }
  function sweep(c, path, r, end = 0.003, n = 9, m = 7) {
    const curve = new T.CatmullRomCurve3(path.map((p) => v(...p)))
    const { normals, binormals } = curve.computeFrenetFrames(n, false)
    const points = curve.getSpacedPoints(n)
    add(
      grid(m, n, (u, t, k, j) => {
        const p = points[j].clone(),
          radius = end + (r - end) * (1 - t) ** 0.68
        p.addScaledVector(normals[j], radius * cos(u * tau)).addScaledVector(
          binormals[j],
          radius * sin(u * tau),
        )
        return [p.x, p.y, p.z, col(c).multiplyScalar(0.87 + 0.23 * t + 0.13 * cos(tau * u * 2))]
      }),
    )
  }
  const radius = (z) => (1 - 0.94 * (z / length) ** 2) * (0.99 + 0.136 * sin(0.32 * z - 0.6))
  const trunk = grid(44, 125, (u, t) => {
    const a = tau * u,
      z = t * length,
      r = radius(z),
      h = cos(a)
    const c =
      h < -0.62
        ? col(trim).lerp(col(bone), 0.45)
        : col(deep).lerp(col(fire), 0.52 + 0.36 * h + 0.12 * sin(a * 6))
    return [r * sin(a), r * h, z, c]
  })
  gs.push(trunk)
  for (let j = 0; j < 61; j++) {
    const z = j * 0.558,
      r = radius(z)
    sweep(
      j % 2 ? trim : light,
      [
        [0, 0.86 * r, z],
        [0.08 * sin(j), 1.28 * r, z + 0.28],
        [0.11 * cos(j), 1.51 * r, z + 0.97 * r],
      ],
      0.198 * r,
      0.005,
      5,
      5,
    )
    for (let i of [-1, 1]) {
      sweep(
        j % 2 ? fire : light,
        [
          [i * r * 0.23, 0.88 * r, z],
          [i * r * 0.35, 1.1 * r, z + 0.22],
          [i * 0.48 * r, 1.33 * r, z + 1.05 * r],
        ],
        0.113 * r,
        0.002,
        4,
        5,
      )
      if (j % 2 === 0) form(fire, i * 0.78 * r, 0.43 * r, z, 0.23 * r, 0.29 * r, 0.54 * r, 0.12, 0, 7)
    }
  }
  // Brow ridges, upper and lower jaw, palate, flared nostrils.
  form(fire, 0, 0.1, -0.21, 1.29, 1.18, 1.52)
  form(deep, 0, -0.49, -1.65, 0.88, 0.27, 1.54, 0.09)
  form(ink, 0, -0.455, -1.91, 0.837, 0.22, 1.33, 0.08)
  form(light, 0, -0.72, -1.82, 0.85, 0.22, 1.33, -0.035)
  form(fire, 0, 0.088, -1.61, 0.887, 0.587, 1.61, 0.18)
  form(deep, 0, 0.04, -2.785, 0.876, 0.48, 0.617)
  form(fire, 0, 0.353, -2.635, 0.87, 0.393, 0.611)
  for (let j = 0; j < 8; j++)
    form(
      j % 2 ? fire : deep,
      0,
      0.582 + j * 0.078,
      -1.98 + j * 0.209,
      0.25 + 0.023 * j,
      0.168,
      0.39,
      0.421,
    )
  for (let i of [-1, 1]) {
    form(fire, i * 0.456, 0.407, -3.032, 0.269, 0.227, 0.198, -0.6)
    form(ink, i * 0.45, 0.459, -3.156, 0.169, 0.127, 0.09, -0.6)
    form(ink, i * 0.912, 0.43, -1.234, 0.445, 0.366, 0.379, 0, i * 0.44)
    form(iris, i * 0.981, 0.424, -1.366, 0.346, 0.269, 0.325, 0, i * 0.31)
    form(ink, i * 1.081, 0.433, -1.597, 0.067, 0.219, 0.107, 0, -i * 0.14)
    form(0xffffff, i * 1.112, 0.54, -1.667, 0.048, 0.053, 0.054)
    sweep(
      deep,
      [
        [i * 0.48, 0.414, -1.836],
        [i * 0.894, 0.659, -1.602],
        [i * 1.316, 0.785, -1.106],
        [i * 1.62, 1.01, -0.592],
      ],
      0.164,
    )
    sweep(
      fire,
      [
        [i * 0.499, 0.212, -1.798],
        [i * 0.931, 0.086, -1.531],
        [i * 1.288, 0.241, -1.304],
        [i * 1.49, 0.413, -0.65],
      ],
      0.103,
    )
    sweep(
      light,
      [
        [i * 0.758, -0.213, -2.983],
        [i * 0.874, -0.221, -2.401],
        [i * 0.79, -0.241, -1.52],
        [i * 1.21, -0.311, -0.691],
      ],
      0.062,
    )
    for (let k = 0; k < 7; k++) {
      const t = k / 6
      form(
        fire,
        i * (0.48 + 0.3 * t),
        0.6 + 0.492 * t,
        -1.569 + 0.98 * t,
        0.179,
        0.159,
        0.261,
        0.451,
        i * 0.27,
      )
      form(
        trim,
        i * (0.48 + 0.3 * t),
        0.686 + 0.492 * t,
        -1.614 + 0.98 * t,
        0.109,
        0.104,
        0.196,
        0.451,
        i * 0.27,
      )
    }
    sweep(
      fire,
      [
        [i * 0.42, 0.474, -1.73],
        [i * 1, 0.782, -1.362],
        [i * 1.355, 1, -0.73],
        [i * 1.63, 1.29, 0.173],
      ],
      0.281,
    )
    sweep(
      trim,
      [
        [i * 0.464, 0.559, -1.911],
        [i * 0.916, 0.895, -1.598],
        [i * 1.354, 1.135, -0.863],
        [i * 1.811, 1.468, -0.02],
      ],
      0.108,
    )
    sweep(
      trim,
      [
        [i * 0.62, 0.83, -0.21],
        [i * 0.88, 1.53, 0.376],
        [i * 1.36, 2.123, 1.41],
        [i * 1.46, 2.863, 2.02],
      ],
      0.256,
    )
    sweep(
      trim,
      [
        [i * 0.946, 1.63, 0.56],
        [i * 1.58, 1.88, 0.779],
        [i * 1.929, 2.52, 0.836],
      ],
      0.158,
    )
    sweep(
      trim,
      [
        [i * 1.191, 1.99, 1.18],
        [i * 1.05, 2.44, 1.23],
        [i * 0.91, 2.61, 1.03],
      ],
      0.12,
    )
    sweep(
      light,
      [
        [i * 1, 0.24, -0.296],
        [i * 1.67, 0.68, 0.33],
        [i * 2.1, 1.16, 0.989],
      ],
      0.35,
    )
    for (let j = 0; j < 8; j++) {
      const z = -2.971 + j * 0.214,
        d = j === 1 || j === 6 ? 0.49 : 0.24
      sweep(
        bone,
        [
          [i * 0.676, -0.262, z],
          [i * 0.705, -0.41, z],
          [i * 0.655, -0.26 - d, z + 0.082],
        ],
        j === 1 ? 0.136 : 0.094,
        0.003,
        4,
      )
    }
    for (let j = 0; j < 36; j++) {
      const q = j / 35,
        y = 1.13 - q * 2.38,
        w = 1.45 + 0.61 * sin(q * pi) + 0.17 * sin(j * 7),
        offset = 0.204 * cos(j * 4)
      sweep(
        [trim, light, deep, fire][j % 4],
        [
          [i * 0.62, y * 0.62, -0.72],
          [i * 1.32, y, -0.245],
          [i * w, y * 1.34 + offset, 0.764],
          [i * (w - 0.14), y * 2 + 0.33 * cos(j), 1.96 + 0.77 * sin(j * 4)],
        ],
        0.168,
        0.004,
        9,
      )
      sweep(
        j % 3 ? light : trim,
        [
          [i * 0.612, y * 0.61, -0.862],
          [i * 1.35, y, -0.33],
          [i * w, y * 1.34 + offset, 0.608],
          [i * (w + 0.32), y * 1.92 + offset, 1.816 + 0.48 * cos(j)],
        ],
        0.039,
      )
    }
    sweep(
      trim,
      [
        [i * 0.632, 0.068, -2.774],
        [i * 1.523, 0.173, -2.523],
        [i * 2.96, -0.397, -1.5],
        [i * 3.74, -1.183, 0.838],
        [i * 3.463, -0.724, 3.06],
        [i * 2.853, 0.642, 5.3],
      ],
      0.082,
      0.008,
      28,
    )
    for (let j = 0; j < 18; j++) {
      const q = j / 17
      sweep(
        j % 2 ? light : trim,
        [
          [i * q * 0.55, -0.754, -2.22],
          [i * q * 0.62, -1.11, -1.8],
          [i * (0.127 + q * 0.78), -1.571, -1.371],
          [i * q * 1.44, -2.34 + 0.45 * q + 0.32 * sin(j * 3), -0.264 + sin(j)],
        ],
        0.102,
      )
    }
    for (let z of [5, 21]) {
      const bend = z < 10 ? -1 : 1
      form(fire, i * 0.805, -0.46, z, 0.41, 0.55, 0.573)
      for (let j = 0; j < 6; j++)
        form(
          fire,
          i * (1.39 + 0.18 * sin(j * 0.96)),
          -0.875 - 0.21 * j,
          z + 0.64 * bend - ((0.64 * bend + 0.791) * j) / 5,
          0.256,
          0.274,
          0.319,
          0.51,
          0,
          9,
        )
      sweep(
        deep,
        [
          [i * 0.674, -0.258, z],
          [i * 1.549, -0.89, z + 0.71 * bend],
          [i * 1.431, -1.634, z - 0.32],
          [i * 1.614, -2.16, z - 0.83],
        ],
        0.378,
        0.206,
      )
      form(fire, i * 1.602, -2.143, z - 0.93, 0.371, 0.245, 0.438)
      for (let j = -1; j <= 1; j++) {
        const x = i * 1.612 + 0.306 * j
        sweep(
          fire,
          [
            [i * 1.612, -2.143, z - 0.86],
            [x, -2.255, z - 1.32],
            [x, -2.5, z - 1.46],
          ],
          0.155,
          0.091,
          5,
        )
        sweep(
          bone,
          [
            [x, -2.46, z - 1.43],
            [x, -2.598, z - 1.52],
            [x, -2.81, z - 1.452],
          ],
          0.108,
          0.002,
          5,
        )
      }
    }
  }
  for (let j = 0; j < 19; j++) {
    const a = j * 2.4
    sweep(
      [fire, light, trim][j % 3],
      [
        [0, 0, 31.9],
        [cos(a) * 0.63, sin(a) * 0.63, 33.55],
        [cos(a) * 0.89, sin(a) * 0.95, 34.3],
        [cos(a) * 1.09, sin(a) * 1.09, 35.2 + 0.7 * sin(j * 4)],
      ],
      0.29,
    )
  }
  const geometry = mergeGeometries(gs)
  const pos = geometry.attributes.position,
    indices = [],
    weights = []
  for (let j = 0; j < pos.count; j++) {
    let u = sat((pos.getZ(j) - 1.2) / (length - 1.2)) * count,
      a = Math.floor(u),
      t = u - a
    indices.push(a, Math.min(count, a + 1), 0, 0)
    weights.push(1 - t, t, 0, 0)
  }
  geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(indices, 4))
  geometry.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  const model = new T.SkinnedMesh(geometry, scales)
  const bones = Array.from({ length: count + 1 }, () => new T.Bone())
  model.add(...bones)
  model.bind(new T.Skeleton(bones))
  model.frustumCulled = false
  scene.add(model)
  const posA = v(),
    posB = v(),
    forward = v(),
    up = v(0, 1, 0),
    matrix = new T.Matrix4()
  return (t) => {
    for (let j = 0; j <= count; j++) {
      const z = j === 0 ? 0 : 1.2 + (j / count) * (length - 1.2)
      const bone = bones[j]
      patrol(t, z, blue, bone.position)
      patrol(t, z - 0.38, blue, posA)
      patrol(t, z + 0.38, blue, posB)
      matrix.lookAt(posB, posA, up)
      bone.quaternion.setFromRotationMatrix(matrix)
      bone.rotateZ(0.184 * sin(t * 1.6 - z * 0.21))
      forward.set(0, 0, -z).applyQuaternion(bone.quaternion)
      bone.position.add(forward)
    }
  }
}
export function guardians() {
  const sparks = wakeTrail(false, patrol),
    frost = wakeTrail(true, patrol)
  const red = dragon(false),
    blue = dragon(true)
  return (t) => {
    red(t)
    blue(t)
    sparks(t)
    frost(t)
  }
}
