// Touch coordinates are relative to the landscape game, including on a rotated phone.
export function gamePoint(e, sideways, width) {
  return sideways ? [e.clientY, width - e.clientX] : [e.clientX, e.clientY]
}
export function stickVector(x, y, size) {
  const distance = Math.hypot(x, y)
  if (distance < size * 0.055) return [0, 0]
  const range = Math.max(distance, size * 0.32)
  return [x / range, y / range]
}

// Measure a pinch from the original span so tiny alternating pointer moves cannot accumulate.
export function pinchZoom(start, span, zoom, photo) {
  const delta = start - span
  const travel = Math.sign(delta) * Math.max(0, Math.abs(delta) - 16)
  return Math.min(photo ? 16 : 7.5, Math.max(photo ? 0.64 : 2.6, zoom + travel * 0.016))
}

// A control belongs to one pointer until release, cancellation or loss of capture.
export function holdControl(el, press, release, move) {
  let owner = null
  function reset(e) {
    if (owner === null || (e && owner !== e.pointerId)) return
    const id = owner
    owner = null
    if (el.hasPointerCapture(id)) el.releasePointerCapture(id)
    release()
  }
  el.onpointerdown = (e) => {
    if (owner !== null) return
    el.setPointerCapture(e.pointerId)
    owner = e.pointerId
    press(e)
  }
  if (move)
    el.onpointermove = (e) => {
      if (e.pointerId === owner) move(e)
    }
  el.onpointerup = el.onpointercancel = el.onlostpointercapture = reset
  return reset
}
