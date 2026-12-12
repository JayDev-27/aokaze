import { setToggle } from './pause.js'
export function viewControls(canvas, rotate, blocked, say) {
  const full = document.querySelector('#fullscreen'),
    mode = document.querySelector('#mouseMode')
  const body = document.body
  const menuFull = document.querySelector('#menuFull')
  const hint = document.querySelector('#displayHint')
  const root = document.documentElement
  const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement)
  const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches
  let hintTimer
  function unavailable() {
    const message = standalone
      ? 'Already running as a standalone app.'
      : /iPhone|iPad|iPod/.test(navigator.userAgent)
        ? 'For fullscreen, choose Share → Add to Home Screen in Safari, then launch Aokaze from there.'
        : 'Fullscreen is unavailable here. Open the game directly in a supported browser.'
    if (document.querySelector('#menu').hidden) return say(message, 5000)
    hint.textContent = message
    hint.hidden = false
    clearTimeout(hintTimer)
    hintTimer = setTimeout(() => (hint.hidden = true), 5000)
  }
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
    const active = isFull() || standalone
    setToggle(menuFull, active)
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
  full.onclick = menuFull.onclick = async () => {
    hint.hidden = true
    try {
      if (isFull()) {
        release()
        await (document.exitFullscreen || document.webkitExitFullscreen).call(document)
      } else {
        const request = root.requestFullscreen || root.webkitRequestFullscreen
        if (!request || standalone) return unavailable()
        await request.call(root)
        if (free) capture()
        if (matchMedia('(pointer:fine)').matches && !blocked())
          say('Hold Alt / Option for cursor · V to exit')
      }
    } catch {
      unavailable()
    }
    refresh()
  }
  mode.onclick = () => {
    free = !free
    mode.textContent = free ? 'Camera · Free look' : 'Camera · Right drag'
    if (!free) release()
    else say('Click the scene for free look · Alt / Option for cursor', 4500)
  }
  document.addEventListener('fullscreenchange', refresh)
  document.addEventListener('webkitfullscreenchange', refresh)
  document.addEventListener('webkitfullscreenerror', unavailable)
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
