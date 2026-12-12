import { T, scene, geometry, clock, col, noise, sin, cos, tau, fb } from './core.js'
import { height, soil, trail, bridge, lotAt, grassColor } from './land.js'
import { zones, region, caldera, inCourtyard } from './range.js'
import { snow } from './climate.js'
// A moving set of tiles keeps bent, ridged blades close to the camera.
export function grassPatch() {
  const p = [],
    c = [],
    idx = [],
    uv = []
  for (let j = 0; j < 7; j++) {
    const a = j * 2.4,
      r = 0.083 + 0.057 * sin(j * 31),
      h = 0.75 + 0.24 * cos(58 * j)
    for (let k = 0; k <= 3; k++) {
      const t = k / 3,
        b = p.length / 3,
        w = (1 - t ** 1.65) * 0.028
      for (let s = -1; s <= 1; s++) {
        const d = r * (1 + t * t * 1.32) + 0.009 * (1 - Math.abs(s))
        p.push(sin(a) * d + cos(a) * w * s, h * t - 0.11, cos(a) * d - sin(a) * w * s)
        const f = (0.24 + 1.21 * t) * (1 - s * 0.18)
        c.push(f * (0.82 + 0.23 * t), f, f * 0.8)
        uv.push(s, t)
      }
      if (k) for (let l = b; l < b + 2; l++) idx.push(l - 3, l - 2, l, l, l - 2, l + 1)
    }
  }
  const blade = geometry(p, idx, c, uv)
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { time: clock, snow })
    s.vertexShader =
      'uniform float time;varying vec2 detail;\n' +
      s.vertexShader
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=vec3(.06,1.,.1);')
        .replace(
          '#include <project_vertex>',
          `
    vec2 root=instanceMatrix[3].xz;
    float d=distance(root,cameraPosition.xz);
    float breeze=sin(time*2.+dot(root,vec2(.62,.48)))+.39*sin(time*4.+root.y*3.);
    transformed.y-=smoothstep(11.,18.,d)*1.15;
    transformed.y-=.18*(1.-uv.y)*(1.-uv.y);
    transformed.x+=breeze*.116*uv.y*uv.y;
    detail=uv;
    #include <project_vertex>`,
        )
    s.fragmentShader =
      'varying vec2 detail;uniform float snow;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
   #include <color_fragment>
   diffuseColor.rgb+=vec3(.13,.16,.05)*(1.-smoothstep(.01,.16,abs(detail.x)))*detail.y;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.9,1.),snow*.94);`,
        )
        .replace(
          '#include <normal_fragment_begin>',
          T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''),
        )
  }
  const tiles = new Map(),
    obj = new T.Object3D(),
    size = 10
  const limit = matchMedia('(pointer:coarse)').matches ? 148 : 275
  function fill(tile, i, j) {
    let seed = (i * 5779 + j * 7523 + 82435) >>> 0
    const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
    let count = 0
    for (let k = 0; k < limit; k++) {
      const x = (i + rand()) * size,
        z = (j + rand()) * size,
        y = soil(x, z)
      if (y < 0.16 || inCourtyard(x, z)) continue
      const id = region(x, z)
      if (id < 0 && (lotAt(x, z, 0.25) || bridge(x, z) || trail(x, z) < 0.46)) continue
      if (id >= 0 && (caldera(x, z) < 49 || rand() > [0.1, 0.87, 0.94, 0.83, 1, 0.92, 0.08, 0.07][id]))
        continue
      const h = id < 0 ? 0.37 : [0.23, 0.31, 0.48, 0.49, 0.64, 0.53, 0.36, 0.32][id]
      const color =
        id < 0
          ? grassColor(x, z)
          : col(zones[id][1]).lerp(col(zones[id][2]), 0.54 + noise(x * 0.3, z * 0.3) * 0.42)
      // Keep the base of each tuft below its downhill edge.
      const dx = (soil(x + 0.17, z) - soil(x - 0.17, z)) / 0.34,
        dz = (soil(x, z + 0.17) - soil(x, z - 0.17)) / 0.34
      if (Math.hypot(dx, dz) > 1.35) continue
      obj.position.set(x, y - 0.008, z)
      obj.rotation.y = rand() * tau
      obj.scale.set(1, h * (0.54 + rand() * 0.73 + 0.33 * fb(x * 0.6, z * 0.6)), 1)
      obj.updateMatrix()
      const m = obj.matrix.elements
      m[1] = m[0] * dx + m[2] * dz
      m[9] = m[8] * dx + m[10] * dz
      tile.setMatrixAt(count, obj.matrix)
      tile.setColorAt(count++, color.multiplyScalar(0.62 + rand() * 0.45))
    }
    tile.count = count
    tile.visible = count > 0
    tile.instanceMatrix.needsUpdate = true
    if (count) tile.instanceColor.needsUpdate = true
    tile.boundingSphere = new T.Sphere(
      new T.Vector3((i + 0.5) * size, height((i + 0.5) * size, (j + 0.5) * size), (j + 0.5) * size),
      14,
    )
  }
  let X, Z
  const free = []
  return (point) => {
    const x = Math.floor(point.x / size),
      z = Math.floor(point.z / size)
    if (X === x && Z === z) return
    X = x
    Z = z
    for (const [key, tile] of tiles)
      if (Math.abs(tile.i - x) > 2 || Math.abs(tile.j - z) > 2) {
        tiles.delete(key)
        free.push(tile)
      }
    for (let i = x - 2; i <= x + 2; i++)
      for (let j = z - 2; j <= z + 2; j++) {
        const key = i + ',' + j
        if (tiles.has(key)) continue
        let tile = free.pop()
        if (!tile) {
          tile = new T.InstancedMesh(blade, m, limit)
          tile.layers.set(1)
          tile.receiveShadow = true
          scene.add(tile)
        }
        tile.i = i
        tile.j = j
        tiles.set(key, tile)
        fill(tile, i, j)
      }
  }
}
