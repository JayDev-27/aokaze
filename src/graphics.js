export const presets = ['Adaptive', 'Ultra', 'Battery saver']
export function initialPreset() {
  try {
    const saved = presets.indexOf(localStorage.getItem('aokaze.graphics'))
    if (saved >= 0) return saved
  } catch {}
  return 1
}

export function renderScale(preset, width, height, dpr, touch, scale = 1) {
  const pixels = width * height
  const budget = touch ? [2200000, 3200000, 850000] : [4800000, 8294400, 1100000]
  const limit = Math.sqrt(budget[preset] / pixels)
  // Ultra tracks the physical display. A small amount of supersampling
  // smooths foliage and embroidery on standard-density desktop screens.
  if (preset === 1) return Math.min(Math.max(dpr, touch ? 1 : 1.25), limit, 3)
  if (preset === 2) return Math.min(dpr, 1.25, limit)
  const native = Math.max(1, Math.min(2, dpr, limit))
  return Math.max(Math.min(1, Math.sqrt(8294400 / pixels)), Math.min(limit, native * scale))
}

// Measure windows instead of reacting to loading, a tab switch or one long frame.
// Require sustained headroom before increasing quality to avoid oscillation.
export function adaptiveScale() {
  let seconds = 0,
    frames = 0,
    headroom = 0,
    scale = 1
  return {
    get value() {
      return scale
    },
    observe(delta) {
      if (delta <= 0 || delta > 0.25) return false
      seconds += delta
      frames++
      if (seconds < 1.7) return false
      const fps = frames / seconds
      seconds = frames = 0
      const previous = scale
      headroom = fps > 51 ? headroom + 1 : 0
      if (fps < 35) scale = Math.max(0.62, scale - 0.12)
      if (headroom >= 2) {
        scale = Math.min(1, scale + 0.08)
        headroom = 0
      }
      return scale !== previous
    },
  }
}
