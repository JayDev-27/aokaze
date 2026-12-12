import { T, scene, clock, geometry, paint, cos, sin, tau, col, group } from './core.js'
import { snow, wet } from './climate.js'

// Render a spray of pine needles once, then use it on curved, overlapping
// branches. The needles retain their silhouette at portrait distance.
function needles() {
  return paint(512, 768, (c) => {
    let seed = 10791
    const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
    function stroke(x, y, X, Y, w, color) {
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(X, Y)
      c.lineWidth = w
      c.strokeStyle = color
      c.stroke()
    }
    function frond(x, y, a, len, depth) {
      const X = x + sin(a) * len,
        Y = y - cos(a) * len
      stroke(x, y, X, Y, depth ? 7 : 3, depth ? '#766452' : '#819175')
      const n = depth ? 16 : 29
      for (let j = 0; j < n; j++) {
        const t = (j + 0.6) / n,
          u = x + t * (X - x),
          w = y + t * (Y - y)
        for (const s of [-1, 1]) {
          const angle = a + s * (0.51 + 0.82 * (1 - t) + 0.33 * (rnd() - 0.5))
          const r = (0.96 - 0.57 * t) * (0.74 + 0.42 * rnd())
          if (depth) frond(u, w, angle, len * r * 0.29, 0)
          else {
            for (let k = 0; k < 4; k++) {
              const m = angle + 0.69 * rnd() - 0.31,
                L = (18 + 25 * rnd()) * (1 - 0.37 * t)
              const lum = 39 + rnd() * 39 + 19 * t
              stroke(
                u,
                w,
                u + L * sin(m),
                w - L * cos(m),
                1.3 + rnd() * 2.8,
                'hsl(78 14% ' + lum + '%)',
              )
            }
          }
        }
      }
    }
    frond(256, 767, 0, 692, 1)
  })
}
let template, material
function create() {
  const p = [],
    indices = [],
    colors = [],
    normals = [],
    uv = []
  for (let tier = 0; tier < 13; tier++) {
    const t = tier / 13
    const count = 9 - Math.floor(t * 4)
    for (let i = 0; i < count; i++) {
      const a = (i * tau) / count + tier * 2.4
      const length = (0.225 - 0.183 * t) * (0.93 + 0.18 * sin(tier * 16 + i * 74))
      for (let side of [-1, 1]) {
        for (let k = 0; k < 4; k++) {
          const f = k / 3,
            b = p.length / 3
          const y =
            0.225 + 0.76 * t + 0.022 * sin(a * 8) + length * (0.47 * f * f - 0.63 * f + 0.55 * t * f)
          for (let j of [-1, 1]) {
            const w = j * length * (0.22 + 0.16 * f),
              d = length * f
            p.push(d * sin(a) + w * cos(a), y + w * side * 0.53, d * cos(a) - w * sin(a))
            uv.push(0.5 + j * 0.5, f)
            normals.push(sin(a) * 0.55, 0.77, cos(a) * 0.55)
            const shade = 0.44 + 0.38 * t + 0.42 * f + 0.094 * sin(i * 43 + tier * 25)
            colors.push(shade * 0.92, shade, shade)
          }
          if (k) indices.push(b - 2, b - 1, b, b, b - 1, b + 1)
        }
      }
    }
  }
  template = geometry(p, indices, colors, uv, normals)
  material = new T.MeshLambertMaterial({
    map: needles(),
    side: T.DoubleSide,
    vertexColors: true,
    alphaTest: 0.29,
  })
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { t: clock, snow, wet })
    s.vertexShader =
      'uniform float t; varying float frost;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    float a=dot(instanceMatrix[3].xz,vec2(.45,.73));
    transformed.x+=.003*uv.y*sin(a+t*1.75+position.y*6.)+.006*position.y*position.y*sin(t*.91+a);
    frost=uv.y+.09*sin(position.x*82.);
  `,
      )
    s.fragmentShader =
      'uniform float snow,wet;varying float frost;\n' +
      s.fragmentShader
        .replace(
          '#include <normal_fragment_begin>',
          T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''),
        )
        .replace(
          '#include <color_fragment>',
          `
    #include <color_fragment>
    diffuseColor.rgb*=1.44-.27*wet;
    float ice=max(snow,smoothstep(.23,.42,vColor.b)*.92);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.92,1.),smoothstep(.25,.81,ice*frost));
  `,
        )
  }
}
export function pineForest(trees, parent = scene) {
  if (!template) create()
  const grove = group(parent),
    tiles = new Map()
  for (const tree of trees) {
    const [x, y, z] = tree,
      id = Math.floor(x / 44) + ':' + Math.floor(z / 44)
    if (!tiles.has(id)) tiles.set(id, [])
    tiles.get(id).push(tree)
  }
  const o = new T.Object3D()
  for (const list of tiles.values()) {
    const m = new T.InstancedMesh(template, material, list.length)
    list.forEach(([x, y, z, h, icy], j) => {
      o.position.set(x, y, z)
      o.scale.setScalar(h)
      o.rotation.y = x * 4.11
      o.updateMatrix()
      m.setMatrixAt(j, o.matrix)
      m.setColorAt(j, col(icy ? 0x9accdd : [0x469b63, 0x588e43, 0x257863][j % 3]))
    })
    m.castShadow = m.receiveShadow = true
    grove.add(m)
  }
  return grove
}
