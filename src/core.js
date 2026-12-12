import * as T from 'three'
export { T }
export const v = (...xyz) => new T.Vector3(...xyz),
  pi = Math.PI,
  tau = 2 * pi,
  { sin, cos, hypot, abs, max, min } = Math
export const sat = (x) => max(0, min(1, x)),
  lerp = (a, b, t) => a + (b - a) * t,
  smooth = (a, b, t) => {
    t = sat((t - a) / (b - a))
    return t * t * (3 - 2 * t)
  }
let seed = 98567
export const rand = (a = 0, b = 1) =>
  lerp(a, b, ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296)
export const pick = (a) => a[Math.floor(rand() * a.length)]
const lut = Float32Array.from({ length: 65536 }, () => rand(-1, 1)),
  n = (x, z) => lut[(x & 255) + (z & 255) * 256]
export function noise(x, z) {
  const i = Math.floor(x),
    j = Math.floor(z),
    u = smooth(0, 1, x - i),
    w = smooth(0, 1, z - j)
  return lerp(lerp(n(i, j), n(i + 1, j), u), lerp(n(i, j + 1), n(i + 1, j + 1), u), w)
}
export const fb = (x, z) =>
  noise(x, z) * 0.57 +
  noise(2.1 * x, 2.1 * z) * 0.26 +
  noise(4.3 * x, 4.3 * z) * 0.12 +
  noise(9 * x, 9 * z) * 0.05
export const scene = new T.Scene(),
  clock = { value: 0 },
  solids = [],
  mapTrees = []
export const col = (c) => new T.Color(c)
export function mesh(geometry, material, parent = scene, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geometry, material)
  m.position.set(x, y, z)
  parent.add(m)
  return m
}
export function group(parent, x = 0, y = 0, z = 0) {
  let g = new T.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}
export function geometry(p, idx, colors, uv, norms) {
  const g = new T.BufferGeometry()
  for (let [name, a, k] of [
    ['position', p, 3],
    ['color', colors, 3],
    ['normal', norms, 3],
    ['uv', uv, 2],
  ])
    if (a) g.setAttribute(name, new T.Float32BufferAttribute(a, k))
  if (idx) g.setIndex(idx)
  if (!norms) g.computeVertexNormals()
  return g
}
export function grid(u, w, fn) {
  const builder = gridBuilder(u, w, fn)
  for (let j = 0; j <= w; j++) builder.row(j)
  return builder.finish()
}
// Large terrain meshes can be generated a few rows at a time during startup.
export function gridBuilder(u, w, fn) {
  let p = [],
    idx = [],
    colors = [],
    uv = []
  function row(j) {
    for (let i = 0; i <= u; i++) {
      let a = p.length / 3,
        b = a + u + 1,
        [x, y, z, c] = fn(i / u, j / w, i, j)
      p.push(x, y, z)
      uv.push(i / u, j / w)
      if (c !== undefined) {
        let l = col(c)
        colors.push(l.r, l.g, l.b)
      }
      if (i < u && j < w) idx.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  return { row, finish: () => geometry(p, idx, colors.length ? colors : null, uv) }
}
export function paint(w, h, fn) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  fn(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
const box = new T.BoxGeometry(),
  stone = new T.IcosahedronGeometry(1, 0),
  cyl = {},
  yAxis = v(0, 1, 0)
const m4 = new T.Matrix4(),
  q = new T.Quaternion(),
  e = new T.Euler(),
  pos = v(),
  scale = v(),
  tmp = v(),
  cc = col(),
  nm = new T.Matrix3()
export const matte = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
// Bake repeated primitives into spatial batches. Each tile can be culled independently.
export class Batch {
  constructor() {
    this.p = []
    this.c = []
    this.norm = []
    this.idx = []
  }
  put(g, x, y, z, w, h, d, c, ry = 0, rx = 0, rz = 0) {
    if (typeof ry === 'number') q.setFromEuler(e.set(rx, ry, rz, 'YXZ'))
    else q.copy(ry)
    m4.compose(pos.set(x, y, z), q, scale.set(w, h, d))
    nm.getNormalMatrix(m4)
    let b = this.p.length / 3,
      { position, normal, color } = g.attributes
    cc.set(c)
    for (let i = 0; i < position.count; i++) {
      tmp.fromBufferAttribute(position, i).applyMatrix4(m4)
      this.p.push(tmp.x, tmp.y, tmp.z)
      tmp.fromBufferAttribute(normal, i).applyNormalMatrix(nm)
      this.norm.push(tmp.x, tmp.y, tmp.z)
      if (color) this.c.push(cc.r * color.getX(i), cc.g * color.getY(i), cc.b * color.getZ(i))
      else this.c.push(cc.r, cc.g, cc.b)
    }
    if (g.index) for (let i of g.index.array) this.idx.push(b + i)
    else for (let i = 0; i < position.count; i++) this.idx.push(b + i)
  }
  box(...a) {
    this.put(box, ...a)
  }
  rock(...a) {
    this.put(stone, ...a)
  }
  rod(x, y, z, X, Y, Z, r, c, ratio = 1, k = 7) {
    let dir = v(X - x, Y - y, Z - z),
      len = dir.length(),
      key = k + '_' + ratio
    const geo = (cyl[key] ??= new T.CylinderGeometry(ratio, 1, 1, k))
    this.put(
      geo,
      (X + x) / 2,
      (y + Y) / 2,
      (Z + z) / 2,
      r,
      len,
      r,
      c,
      new T.Quaternion().setFromUnitVectors(yAxis, dir.normalize()),
    )
  }
  finish(parent = scene, material = matte, shadow = true) {
    let m = mesh(geometry(this.p, this.idx, this.c, null, this.norm), material, parent)
    m.castShadow = m.receiveShadow = shadow
    this.p = []
    this.c = []
    this.norm = []
    this.idx = []
    return m
  }
}
