import { T, scene, Batch, grid, geometry, col, tau, cos, sin } from './core.js'
import { rangeHeight, locate, caldera, inCourtyard } from './range.js'
import { snow } from './climate.js'

// One reusable model per patch type. Ground the base of every instance
// directly on its triangle, including the slopes away from fast travel.
function specimen(zone, variant) {
  const b = new Batch()
  const stem = (x, y, z, X, Y, Z, w, c) => b.rod(x, y, z, X, Y, Z, w, c, 0.48, 5)
  const leaf = grid(2, 5, (u, t) => [
    (u - 0.5) * sin(t * Math.PI) ** 0.68,
    t * 0.66 - t * t * 0.49 + 0.07 * sin(u * Math.PI),
    t,
    col(0x5f7954).lerp(col(0xffffdd), t * 0.9 + u * 0.08),
  ])
  function rosette(color) {
    for (let j = 0; j < 13; j++) {
      const h = 0.35 + 0.14 * cos(3 * j)
      b.put(leaf, 0, 0.015, 0, 0.17, h, h, color, j * 2.4, -0.063 * j)
    }
  }
  if (zone === 0 || zone === 7) {
    // Fracture bands interrupt the coloured mineral faces below each cap.
    const icy = zone === 0
    for (let j = 0; j < 7; j++) {
      const a = j * 2.4,
        r = 0.057 * j,
        h = (1.27 - 0.155 * j) * (variant ? 0.55 : 1)
      const crystal = grid(6, 5, (u, t, i, k) => {
        const radius = [0.125, 0.128, 0.122, 0.135, 0.097, 0.001][k] * (1 - 0.079 * j)
        const shade = icy
          ? [0x4464a8, 0x509ccc, 0xe3fbff, 0x88cdf1, 0xb7f5ff, 0xffffff]
          : [0x171531, 0x3f2538, 0xfb6029, 0x35263a, 0x4a3646, 0xf99740]
        return [
          radius * cos(tau * u) + r * t * t,
          (t - 0.18) * h,
          radius * sin(tau * u),
          col(shade[k]).multiplyScalar(0.75 + 0.24 * cos(i * 2.094)),
        ]
      }).toNonIndexed()
      crystal.computeVertexNormals()
      b.put(crystal, r * cos(a), 0, r * sin(a), 1, 1, 1, 0xffffff, -a)
      b.rock(r * cos(a), 0.045, r * sin(a), 0.17, 0.11, 0.19, icy ? 0xd8f6ff : 0x362c41, a)
    }
  } else if (zone === 1 || zone === 2) {
    // Low cushion flowers and taller branching fireweed.
    const alpine = zone === 1
    rosette(alpine ? 0x969735 : 0x458854)
    const tint = alpine ? (variant ? 0xff8eaa : 0xf8da87) : variant ? 0xe359ae : 0x779af7
    for (let j = 0; j < 5; j++) {
      const x = 0.14 * cos(j * 2.4),
        z = 0.14 * sin(j * 2.4),
        h = (0.7 + 0.23 * sin(j * 17)) * (alpine ? 0.44 : 1)
      stem(0, -0.09, 0, x, h, z, 0.016, 0x779b47)
      for (let k = 0; k < (alpine ? 1 : 8); k++) {
        const Y = h * (1 - k * 0.063),
          a = k * 2.4
        const X = (x * Y) / h + 0.042 * sin(a),
          Z = (z * Y) / h + 0.042 * cos(a)
        if (alpine) {
          for (let n = 0; n < 5; n++)
            b.rock(
              X + 0.049 * cos((n * tau) / 5),
              Y,
              Z + 0.049 * sin((n * tau) / 5),
              0.051,
              0.029,
              0.041,
              tint,
              (n * tau) / 5,
            )
          b.rock(X, Y + 0.018, Z, 0.037, 0.033, 0.037, 0xffa829)
        } else b.rock(X, Y, Z, 0.053, 0.052, 0.054, col(tint).lerp(col(0xffddef), 0.71 - k * 0.095), a)
      }
    }
  } else if (zone === 3 && variant) {
    const cap = grid(12, 5, (u, t) => [
      cos(tau * u) * sin(t * 1.86),
      cos(t * 1.86) * 0.84,
      sin(tau * u) * sin(t * 1.86),
      t > 0.95 ? 0xffdfa6 : t > 0.69 ? 0xb23526 : 0xff6538,
    ])
    for (let j = 0; j < 4; j++) {
      const x = 0.23 * cos(j * 2.4),
        z = 0.23 * sin(j * 2.4),
        w = 0.138 - 0.021 * j,
        h = w * 1.56
      b.rod(x, -0.14, z, x, h, z, w * 0.42, 0xfbe0b1, 0.61, 7)
      b.put(cap, x, h, z, w, w, w, 0xffffff)
      for (let k = 0; k < 6; k++)
        b.rock(
          x + w * 0.63 * cos(k),
          h + 0.64 * w,
          z + w * 0.63 * sin(k),
          0.19 * w,
          0.08 * w,
          0.14 * w,
          0xfff1cd,
        )
    }
  } else if (zone === 3 || zone === 5) {
    // Paired pinnae follow each arched frond.
    for (let j = 0; j < 6; j++) {
      const a = j * 2.4,
        len = 0.5 + 0.14 * cos(j * 5)
      const color = zone === 3 ? (j % 2 ? 0x98c43f : 0x498746) : variant ? 0xcd4622 : 0xef9936
      let x = 0,
        y = -0.1,
        z = 0
      for (let k = 1; k <= 7; k++) {
        const t = k / 7,
          X = sin(a) * len * t,
          Z = cos(a) * len * t,
          Y = len * (1.59 * t - 1.28 * t * t)
        stem(x, y, z, X, Y, Z, 0.011, 0x738332)
        for (const s of [-1, 1])
          b.put(leaf, X, Y, Z, 0.072, 0.13, 0.21 * (1 - 0.74 * t), color, a + s * 0.88, -0.26)
        x = X
        y = Y
        z = Z
      }
    }
  } else if (zone === 4) {
    // A fan of awned grass seed heads.
    for (let j = 0; j < 9; j++) {
      const a = j * 2.4,
        h = 0.65 + 0.23 * cos(j * 3),
        x = 0.17 * sin(a),
        z = 0.17 * cos(a)
      stem(0, -0.09, 0, x, h, z, 0.012, 0x9fa944)
      b.put(leaf, x * 0.4, h * 0.38, z * 0.4, 0.058, 0.39, 0.36, 0xb1c34b, a, -0.32)
      for (let k = 0; k < 7; k++)
        b.rock(
          x * (1 + 0.07 * k),
          h + k * 0.029,
          z * (1 + 0.07 * k),
          0.026,
          0.052,
          0.024,
          variant ? 0xffe9a4 : 0xeeb553,
          a,
          0.45,
        )
    }
  } else {
    rosette(variant ? 0x56a381 : 0x899d53)
    // Prickly pear pads with areoles and small carmine fruit.
    const pad = new T.SphereGeometry(1, 9, 7)
    for (let k = 0; k < 4; k++) {
      const x = [0, -0.175, 0.145, 0.07][k],
        y = [0.18, 0.48, 0.54, 0.85][k],
        z = 0.07 * sin(3 * k)
      b.put(pad, x, y, z, 0.162, 0.244, 0.073, k % 2 ? 0x679d56 : 0x3f8664, 0, 0, k % 2 ? 0.47 : -0.36)
      for (let n = 0; n < 9; n++) {
        const a = n * 2.4,
          r = Math.sqrt(n / 10)
        b.rock(
          x + 0.138 * r * cos(a),
          y + 0.178 * r * sin(a),
          z + 0.073 * Math.sqrt(1 - r * r),
          0.013,
          0.016,
          0.016,
          0xffdb85,
        )
      }
      if (k) b.rock(x, y + 0.235, z, 0.069, 0.087, 0.064, 0xff435a)
    }
  }
  return geometry(b.p, b.idx, b.c, null, b.norm)
}

export function biomeDetails(zone) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  mat.onBeforeCompile = (s) => {
    s.uniforms.snow = snow
    s.vertexShader =
      'uniform float snow;\n' +
      s.vertexShader.replace(
        '#include <color_vertex>',
        `
     #include <color_vertex>
     vColor.rgb=mix(vColor.rgb,vec3(.79,.89,1.),snow*.84*max(0.,normal.y));
    `,
      )
  }
  let seed = 6829 + zone * 97
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const obj = new T.Object3D(),
    patches = []
  for (let k = 0; k < 2; k++) {
    const g = specimen(zone, k)
    const count = zone === 3 || zone === 5 ? 112 : 156
    const m = new T.InstancedMesh(g, mat, count)
    const placements = []
    for (let j = 0; j < count; j++) {
      const near = j < 38
      const [x, z] = near
        ? locate(zone, 194 + random() * 21, (j % 2 ? 1 : -1) * (2.8 + random() * 11))
        : locate(zone + (random() - 0.5) * 0.93, 183 + random() * 61)
      const y = rangeHeight(x, z)
      if (inCourtyard(x, z) || y < 0.45 || caldera(x, z) < 26) continue
      const slope = Math.hypot(
        rangeHeight(x + 0.36, z) - rangeHeight(x - 0.36, z),
        rangeHeight(x, z + 0.36) - rangeHeight(x, z - 0.36),
      )
      if (slope > 0.58) continue
      const scale = (0.55 + random() * 0.75) * (near ? 1 : 1.24)
      obj.position.set(x, y - 0.035, z)
      obj.rotation.y = random() * tau
      obj.scale.setScalar(scale)
      obj.updateMatrix()
      placements.push({
        x,
        z,
        matrix: obj.matrix.clone(),
        color: col(0xffffff).multiplyScalar(0.75 + 0.34 * random()),
      })
    }
    m.count = 0
    m.frustumCulled = false
    m.layers.set(1)
    m.receiveShadow = true
    scene.add(m)
    patches.push({ m, placements })
  }
  let lastX = Infinity,
    lastZ = Infinity
  return (p, d) => {
    if (Math.abs(lastX - p.x) + Math.abs(lastZ - p.z) < 3) return
    lastX = p.x
    lastZ = p.z
    for (const { m, placements } of patches) {
      let n = 0
      if (d < 132)
        for (const site of placements) {
          if ((site.x - p.x) ** 2 + (site.z - p.z) ** 2 > 39 ** 2) continue
          m.setMatrixAt(n, site.matrix)
          m.setColorAt(n++, site.color)
        }
      m.count = n
      m.visible = n > 0
      if (n) {
        m.instanceMatrix.needsUpdate = true
        m.instanceColor.needsUpdate = true
      }
    }
  }
}
