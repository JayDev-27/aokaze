import { T, scene, clock, grid, Batch, col, sin, cos, pi, tau, noise } from './core.js'
import { height, lotAt, pathDist } from './land.js'
import { snow, bloom } from './climate.js'

// Cuplike petals, folded leaves and a double Fibonacci spiral of seeds.
export function sunflowers() {
  const b = new Batch()
  b.rod(0, -0.11, 0, 0, 1.2, 0, 0.018, 0x5d8225, 0.63)
  const blade = grid(2, 5, (u, t) => [
    (u - 0.5) * 0.23 * sin(t * pi) ** 0.68,
    0.17 * t - 0.27 * t * t + 0.039 * sin(pi * u) * sin(pi * t),
    t * 0.28,
    col(0x50741d).lerp(col(0x99b946), t),
  ])
  for (let j = 0; j < 8; j++) b.put(blade, 0, 0.21 + 0.11 * j, 0, 1, 1, 1, 0xffffff, j * 2.4, -0.19)
  const petal = grid(2, 5, (u, t) => {
    const side = u * 2 - 1
    return [
      side * 0.037 * sin(pi * t) ** 0.83,
      0.06 + 0.149 * t,
      0.018 * t * t - 0.027 * sin(t * pi) + 0.009 * side * side,
      col(0xe6630c).lerp(col(0xffed48), t ** 0.49),
    ]
  })
  for (let i = 0; i < 33; i++)
    b.put(
      petal,
      0,
      1.22,
      0,
      0.87,
      1 + 0.16 * sin(i * 3.3),
      1,
      0xffffff,
      0,
      -0.22 + 0.23 * cos(7 * i),
      i * 2.39996,
    )
  b.put(new T.SphereGeometry(1, 16, 9), 0, 1.22, 0, 0.103, 0.103, 0.041, 0x59361b)
  const seed = new T.TetrahedronGeometry(1)
  for (let j = 0; j < 89; j++) {
    const r = 0.097 * Math.sqrt(j / 89),
      a = j * 2.399963
    b.put(
      seed,
      r * sin(a),
      1.22 + r * cos(a),
      0.041 - 0.033 * (j / 89) ** 2,
      0.008,
      0.008,
      0.007,
      j > 69 ? 0xbc6412 : 0x311a13,
    )
  }
  const g = b.finish(new T.Group()).geometry
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { t: clock, bloom })
    s.vertexShader =
      'uniform float t,bloom;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
     #include <begin_vertex>
     float f=sin(instanceMatrix[3].x*1.37+t*1.67+instanceMatrix[3].z*.42);
     transformed.x+=.051*position.y*position.y*f;
     transformed.z+=.021*position.y*sin(f+position.z);
     transformed.y*=.74+.26*bloom;`,
      )
  }
  const fields = [],
    o = new T.Object3D()
  for (const [cx, cz, r] of [
    [-4.6, 37, 3.3],
    [6.8, 34.2, 3.2],
    [3.65, 23, 2.4],
    [-5.4, 48, 3.1],
    [5.3, 61, 3.3],
    [-5.3, 86, 3.8],
    [-6.2, 203, 4.3],
    [6.8, 204, 4],
    [23, 211, 5],
  ]) {
    const patch = new T.InstancedMesh(g, material, 52)
    let count = 0
    for (let i = 0; i < 52; i++) {
      const a = i * 2.4,
        d = r * Math.sqrt(i / 52)
      const x = cx + d * sin(a),
        z = cz + d * cos(a),
        y = height(x, z)
      if (y < 0.32 || lotAt(x, z, 1) || pathDist(x, z) < 2.04) continue
      o.position.set(x, y, z)
      o.rotation.set(-0.24, 0.49 * noise(i, cz) + (cz > 160 ? pi : 0), 0.19 * sin(i * 24), 'YXZ')
      o.scale.setScalar(0.82 + 0.26 * noise(x, z) + 0.08 * cos(i * 5))
      o.updateMatrix()
      patch.setMatrixAt(count++, o.matrix)
    }
    patch.layers.set(1)
    patch.count = count
    patch.receiveShadow = true
    scene.add(patch)
    fields.push([cx, cz, patch])
  }
  return (p) => {
    for (const [x, z, m] of fields) m.visible = snow.value < 0.46 && Math.hypot(x - p.x, z - p.z) < 32
  }
}
