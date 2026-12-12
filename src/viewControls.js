export function viewControls(canvas, rotate, blocked, say) {
  const full = document.querySelector('#fullscreen'),
    mode = document.querySelector('#mouseMode')
  const body = document.body
  let free = false,
    alt = false,
    resume = false
  const locked = () => document.pointerLockElement === canvas
  const release = () => {
    if (locked()) document.exitPointerLock()
    body.classList.remove('dragging')
  }
  const capture = async () => {
    if (blocked() || alt || locked()) return
    try {
      if (!canvas.requestPointerLock) throw Error()
      await canvas.requestPointerLock()
    } catch {
      say('Click the scene to resume free look · Right drag always works')
    }
  }
  const refresh = () => {
    const active = !!document.fullscreenElement
    full.setAttribute('aria-pressed', String(active))
    full.title = active ? 'Exit fullscreen (V)' : 'Fullscreen (V)'
    full.setAttribute('aria-label', full.title)
    full
      .querySelector('path')
      .setAttribute(
        'd',
        active ? 'M8 4v5H3m18 0h-5V4M3 15h5v5m8 0v-5h5' : 'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5',
      )
    body.classList.toggle('showCursor', alt)
  }
  if (!document.fullscreenEnabled) full.hidden = true
  full.onclick = async () => {
    try {
      if (document.fullscreenElement) {
        release()
        await document.exitFullscreen()
      } else {
        await document.documentElement.requestFullscreen()
        if (free) capture()
        if (matchMedia('(pointer:fine)').matches) say('Hold Alt / Option for cursor · V to exit')
      }
    } catch {
      say('Fullscreen unavailable in this browser')
    }
  }
  mode.onclick = () => {
    free = !free
    mode.textContent = free ? 'Camera · Free look' : 'Camera · Hold right mouse'
    if (!free) release()
    else say('Click the scene for free look · Alt / Option for cursor', 4500)
  }
  document.addEventListener('fullscreenchange', refresh)
  document.addEventListener('mousemove', (e) => {
    if (locked() && !alt) rotate(e.movementX, e.movementY)
  })
  document.addEventListener('pointerlockchange', () => {
    if (locked() && (blocked() || alt)) release()
  })
  canvas.oncontextmenu = (e) => e.preventDefault()
  addEventListener('keydown', (e) => {
    if (e.key !== 'Alt' || alt) return
    e.preventDefault()
    alt = true
    resume = locked()
    release()
    refresh()
  })
  addEventListener('keyup', (e) => {
    if (e.key !== 'Alt') return
    alt = false
    refresh()
    if (resume && free) capture()
    resume = false
  })
  addEventListener('blur', () => {
    resume = alt = false
    release()
    refresh()
  })
  refresh()
  return {
    release,
    endDrag: () => body.classList.remove('dragging'),
    press(e) {
      if (locked()) return true
      if (alt) return true
      if (free && e.button === 0 && !blocked()) {
        capture()
        return true
      }
      if (e.button === 2) body.classList.add('dragging')
      return false
    },
  }
}
