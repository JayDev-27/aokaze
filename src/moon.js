import { T, fb, noise, smooth } from './core.js'

// Tangent-plane relief map. Broad basalt plains underneath impact bowls,
// raised rims and the bright ejecta around the youngest craters.
export function moonMap() {
  const size = 384,
    grey = new Float32Array(size * size)
  let seed = 38447
  const pick = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const seas = [
    [-0.41, 0.35, 0.31],
    [-0.3, 0.1, 0.21],
    [-0.56, -0.04, 0.28],
    [0.1, 0.25, 0.18],
    [0.33, 0.054, 0.22],
    [0.56, -0.112, 0.15],
    [0.61, 0.32, 0.119],
    [-0.27, -0.39, 0.14],
    [-0.65, 0.4, 0.14],
  ]
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const u = (2 * i) / size - 1,
        v = (2 * j) / size - 1,
        k = j * size + i
      const f = fb(u * 9, v * 9),
        g = fb(u * 43, v * 43)
      let sea = 0
      for (const [x, y, r] of seas)
        sea = Math.max(
          sea,
          smooth(r + 0.06, r - 0.028, Math.hypot(u - x, v - y) + 0.086 * f + 0.054 * g),
        )
      grey[k] = 0.924 - 0.39 * sea + 0.15 * f + 0.13 * g + 0.08 * noise(i * 0.91, j * 0.91)
    }
  for (let m = 0; m < 2550; m++) {
    const x = m === 0 ? 151 : m === 1 ? 113 : pick() * size,
      y = m === 0 ? 76 : m === 1 ? 211 : pick() * size,
      r = m < 2 ? 9 : 1 + pick() ** 7 * 10
    const d = m < 2 ? 133 : Math.ceil(1.6 * r)
    for (let j = Math.max(0, Math.ceil(y - d)); j <= Math.min(size - 1, y + d); j++)
      for (let i = Math.max(0, Math.ceil(x - d)); i <= Math.min(size - 1, x + d); i++) {
        const a = (i - x) / r,
          b = (j - y) / r,
          l = Math.hypot(a, b),
          k = j * size + i
        const rim = Math.exp(-((l - 1) ** 2) * 24)
        grey[k] += 0.2 * rim - (1 - smooth(0.5, 1, l)) * (0.08 + 0.28 * a - 0.22 * b)
        if (m < 2)
          grey[k] +=
            0.42 *
            Math.exp(-0.21 * l) *
            Math.max(0, Math.cos(19 * Math.atan2(b, a) + 0.3 * Math.sin(l))) ** 22
      }
  }
  const map = new T.DataTexture(
    Uint8Array.from(grey, (f) => Math.max(0, Math.min(255, 255 * f))),
    size,
    size,
    T.RedFormat,
  )
  map.minFilter = T.LinearMipMapLinearFilter
  map.magFilter = T.LinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}
