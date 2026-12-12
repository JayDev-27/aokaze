import {
  T,
  group,
  mesh,
  scene,
  col,
  grid,
  clock,
  sin,
  cos,
  pi,
  tau,
  Batch,
  noise,
  geometry,
} from './core.js'
import { night, dusk, cloud, seasons } from './climate.js'
import { textureCode } from './highlands.js'
import { cascades } from './currents.js'
import { isles } from './land.js'

const water = new T.ShaderMaterial({
  uniforms: { t: clock, night, dusk, cloud, feet: { value: new T.Vector3() } },
  side: T.DoubleSide,
  vertexShader: `varying vec2 st;varying vec3 p;
 void main(){st=uv;p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader: `varying vec2 st; varying vec3 p;uniform float t,night,dusk,cloud;uniform vec3 feet;
 ${textureCode}
 void main(){
   vec3 eye=normalize(cameraPosition-p);
   vec2 uv=p.xz*vec2(2.1,4.9);
   float a=valueNoise(uv+t*.72),b=valueNoise(uv*2.3-t*1.31);
   vec3 normal=normalize(vec3(.25*(a-.5),1.,.22*(b-.5)));
   float n=pow(1.-max(0.,dot(eye,normal)),3.);
   float edge=min(min(st.x,1.-st.x),st.y);
   float foam=1.-smoothstep(.005,.061,edge+.035*(b-.5));
   float line=pow(.5+.5*sin(14.*uv.y+5.*a+t*1.5+sin(4.*uv.x+b)*2.),6.);
   vec3 c=mix(vec3(.008,.19,.245),vec3(.094,.64,.48),a*.42+line*.21+.42*(1.-smoothstep(.0,.28,edge)));
   vec3 sky=mix(vec3(.37,.73,1.),vec3(1.,.58,.49),dusk);
   c=mix(c,sky,.12+n*.76);
   c+=vec3(.64,.98,1.)*foam*(.33+.44*b);
   c+=smoothstep(.99,1.31,a+b*.43)*vec3(.53,.87,.98);
   c=mix(c,vec3(.61,.92,.96),smoothstep(.87,.995,st.y+.041*(b-.5))*(.28+.48*a));
   c+=pow(max(0.,dot(normal,normalize(eye+normalize(vec3(-.64,1.,.34))))),144.)*vec3(1.4,1.1,.82);
   float radius=length(p.xz-feet.xz);
   float wading=1.-smoothstep(.13,.31,abs(p.y-feet.y));
   float wave=pow(.5+.5*sin(27.*radius-t*6.+.88*b),7.);
   c*=1.-wading*.46*(1.-smoothstep(.03,.45,radius));
   c+=wading*(1.-smoothstep(.18,1.17,radius))*wave*vec3(.22,.54,.51);
   c*=1.-.7*night-.17*cloud;
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
 }`,
})
const leaf = grid(4, 6, (u, t, i, j) => {
  const w = sin(pi * t) ** 0.69 * (1.17 - 0.57 * t)
  return [
    (u - 0.5) * w,
    0.14 * sin(t * pi) + 0.146 * Math.abs(u - 0.5) - 0.35 * t * t,
    t,
    i === 2 ? 0xc7e088 : j % 2 ? 0x639538 : 0x74ac48,
  ]
})
const leafMat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
leafMat.onBeforeCompile = (s) => {
  s.uniforms.now = clock
  s.vertexShader =
    'uniform float now;\n' +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      `
    vec3 transformed=position;
    transformed.x+=position.z*.16*sin(now*1.9+instanceMatrix[3].y*1.54+instanceMatrix[3].x);
    transformed.y+=position.z*.064*cos(now*2.8+instanceMatrix[3].z);
  `,
    )
}
const bankMaterial = seasons(
  new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
  'halls',
)
const pebble = new T.IcosahedronGeometry(1, 1)
const pad = grid(24, 3, (u, t) => [cos(6.01 * u) * t, 0.071 * t * t, sin(6.01 * u) * t])
const petal = grid(3, 4, (u, t) => [
  (u - 0.5) * sin(pi * t) ** 0.59,
  0.54 * t * t,
  t,
  t > 0.65 ? 0xffdee4 : 0xe65789,
])

function pool(parent, f, scatter) {
  const b = new Batch(),
    { width, r, angle } = f
  const g = group(parent)
  g.rotation.y = angle
  const length = Math.min(4.94, r * 0.42, r - 4.18)
  const w = Math.min(width * 0.71, length * 0.76)
  function bank(t, s) {
    return s * (w * (0.45 + 0.55 * sin(pi * t) ** 0.57) + 0.083 * sin(13 * t + angle + s) + 0.12 * t)
  }
  const z = (t) => r - length + (length + 0.23) * t
  mesh(
    grid(38, 21, (u, t) => {
      const x = bank(t, -1) * (1 - u) + bank(t, 1) * u
      return [x, 0.093 + 0.008 * sin(11 * x + 7 * t), Math.min(z(t), Math.sqrt(r * r - x * x) + 0.21)]
    }),
    water,
    g,
  )
  for (const s of [-1, 1]) {
    for (let j = 0; j <= 20; j++) {
      const t = j / 21,
        x = bank(t, s),
        Z = z(t),
        R = 0.1 + scatter() * 0.29
      const shade = col(0x58677b).lerp(col(0xaaa689), scatter())
      b.put(pebble, x, 0.011, Z, R * 1.44, R * 0.83, R, shade, j, 0.17)
      if (j % 2 === 0) b.put(pebble, x, 0.31 * R, Z, R * 1.28, R * 0.67, R * 0.93, 0x72863c, j)
      if (j % 4 === 1)
        for (let k = 0; k < 11; k++) {
          const h = 0.26 + 0.38 * scatter()
          b.put(leaf, x + 0.22 * s, 0.02, Z, 0.096, h, h, 0xcadc74, k * 2.4, -0.89 - scatter() * 0.56)
        }
    }
    for (let j = 0; j < 7; j++) {
      const x = (0.17 + 0.21 * scatter()) * s * w,
        Z = z(0.12 + 0.47 * scatter())
      const size = 0.105 + 0.08 * scatter()
      b.put(pad, x, 0.116 + j * 0.001, Z, size, 0.17, size, j % 2 ? 0x519842 : 0x177759, j)
      if (j % 3 === 1) {
        for (let k = 0; k < 12; k++)
          b.put(petal, x, 0.13, Z, 0.141, 0.155, 0.158, 0xffffff, k * 2.4, -0.075 * k)
        b.rock(x, 0.237, Z, 0.051, 0.044, 0.051, 0xffcd52)
      }
    }
  }
  for (let j = -4; j <= 4; j++) {
    const x = 0.116 * j * w
    b.put(pebble, x, 0.071, z(0), 0.26, 0.162 + 0.175 * scatter(), 0.27, 0x657271, j)
  }
  b.finish(g, bankMaterial, false)
}

// Foliage follows the actual circumference, leaving open notches for each stream.
function oasis(i) {
  const [x, y, z, r] = isles[i],
    g = group(scene, x, y, z)
  const streams = cascades.filter((f) => f.island === i)
  let seed = 7937 + i
  const scatter = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const vines = new Batch(),
    positions = []
  const terrain = grid(144, 36, (u, t) => {
    const a = u * tau,
      d = r * t,
      xx = d * sin(a),
      zz = d * cos(a)
    const c = col(0x307456).lerp(
      col(0xbac749),
      0.47 + 0.32 * noise(xx, zz) + 0.25 * noise(xx * 4, zz * 4),
    )
    c.multiplyScalar(
      0.56 +
        0.45 *
          Math.min(
            1,
            Math.max(
              0,
              Math.max(Math.abs(xx), Math.abs(zz)) - (i === 0 ? 6 : Math.max(3.4, 0.48 * r)),
            ) / 2.3,
          ),
    )
    return [xx, 0.013 + 0.008 * sin(xx * 4 + zz * 2), zz, c.multiplyScalar(1 - 0.27 * t ** 12)]
  })
  mesh(terrain, bankMaterial, g)
  for (const f of streams) pool(g, f, scatter)
  for (let j = 0; j < r * 11; j++) {
    const a = ((j + 0.28 * scatter()) * tau) / Math.ceil(r * 11)
    if (
      streams.some(
        (f) => Math.cos(a - f.angle) > 0 && Math.abs(Math.sin(a - f.angle)) * r < f.width * 0.49 + 0.17,
      )
    )
      continue
    const h = 0.45 + scatter() ** 2 * 3.68
    const point = (t) => {
      const A = a + (0.14 * sin(t * 5 + j)) / r,
        d = r + 0.048 + 0.12 * sin(0.9 * t * pi) + 0.068 * cos(8 * a)
      return [d * sin(A), 0.075 - h * t, d * cos(A)]
    }
    const n = Math.ceil(h * 5)
    for (let k = 0; k < n; k++) {
      const [X, Y, Z] = point(k / n)
      vines.rod(X, Y, Z, ...point((k + 1) / n), 0.018, 0x3d6133, 0.96, 4)
      for (let d of [-1, 1]) {
        const size = (0.18 + 0.18 * scatter()) * (1 - (0.42 * k) / n)
        positions.push([
          X,
          Y,
          Z,
          a + d * (0.55 + 0.99 * scatter()),
          0.16 + scatter() * 0.66,
          size,
          scatter(),
        ])
      }
      if (j % 6 === 3 && k % 2 === 1) {
        for (let m = 0; m < 5; m++)
          vines.put(petal, X, Y, Z, 0.154, 0.117, 0.142, 0xffffff, (m * tau) / 5, 0.37)
      }
    }
    const X = r * sin(a),
      Z = r * cos(a)
    vines.put(pebble, X, -0.091, Z, 0.29, 0.17, 0.3, 0x617c44, a)
    for (let k = 0; k < 8; k++)
      positions.push([X, 0.013, Z, a + 2.4 * k, -0.62 * scatter(), 0.28 + scatter() * 0.28, scatter()])
  }
  // Tussocks and blossoms on the sky terraces leave a clear approach to each door.
  const blades = [],
    colors = [],
    indices = []
  for (let j = 0; j < r * r * 36; j++) {
    const a = tau * scatter(),
      d = r * Math.sqrt(scatter()),
      X = d * sin(a),
      Z = d * cos(a)
    if (
      i === 0
        ? Math.abs(X) < 2.93 ||
          (Math.abs(X) < 6.2 && Z < 6.4) ||
          (Math.abs(Math.abs(X) - 11) < 4.7 && Z < 6.5 && Z > -2.8) ||
          (Z > 7 && Z < 9.5 && Math.abs(X) < 12.3)
        : Math.max(Math.abs(X), Math.abs(Z)) < Math.max(3.49, 0.49 * r) || (Z > 0 && Math.abs(X) < 1.59)
    )
      continue
    if (
      streams.some(
        (f) =>
          Math.abs(X * f.dz - Z * f.dx) < f.width * 0.69 + 0.18 &&
          d > r - Math.min(4.96, r * 0.42, r - 4.18) - 0.26 &&
          X * f.dx + Z * f.dz > 0,
      )
    )
      continue
    const h = 0.11 + 0.17 * scatter() + 0.088 * noise(X, Z)
    for (let k = 0; k < 4; k++) {
      const m = blades.length / 3,
        dx = sin(k * 2.4 + j),
        dz = cos(k * 2.4 + j)
      blades.push(
        X - dz * 0.021,
        0,
        Z + dx * 0.021,
        X + dz * 0.021,
        0,
        Z - dx * 0.021,
        X + dx * h * 0.62,
        h * (1 - 0.13 * k),
        Z + dz * h * 0.62,
      )
      indices.push(m, m + 1, m + 2)
      colors.push(0.05, 0.16, 0.027, 0.036, 0.23, 0.035, 0.38, 0.57 + scatter() * 0.31, 0.074)
    }
    if (i !== 0 && j % 15 === 0) {
      const H = h + 0.12
      vines.rod(X, 0, Z, X, H, Z, 0.009, 0x548521, 0.67, 3)
      vines.rock(X, H, Z, 0.051, 0.067, 0.051, 0xffb421)
      for (let k = 0; k < 5; k++)
        vines.put(
          petal,
          X,
          H,
          Z,
          0.144,
          0.123,
          0.126,
          [0xffffff, 0xcf8aff, 0xff6988][i % 3],
          k * 1.257,
          -0.19,
        )
    }
  }
  const grass = mesh(geometry(blades, indices, colors), bankMaterial, g)
  grass.layers.set(1)
  const foliage = new T.InstancedMesh(leaf, leafMat, positions.length),
    o = new T.Object3D()
  positions.forEach(([x, y, z, a, tilt, size, c], i) => {
    o.position.set(x, y, z)
    o.rotation.set(tilt, a, 0.29 * sin(i), 'YXZ')
    o.scale.set(size * 0.56, size, size)
    o.updateMatrix()
    foliage.setMatrixAt(i, o.matrix)
    foliage.setColorAt(i, col(0x50a488).lerp(col(0xffef98), c))
  })
  foliage.layers.set(1)
  g.add(foliage)
  vines.finish(g, bankMaterial, false)
  return g
}
export function springs() {
  const islands = isles.map((_, i) => oasis(i))
  return (p, tour) => {
    water.uniforms.feet.value.copy(p)
    for (const g of islands) g.visible = !!tour || g.position.distanceToSquared(p) < 94 ** 2
  }
}
