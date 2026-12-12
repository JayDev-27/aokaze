import { splashes } from './splashes.js'
import { pauseMenu, setToggle } from './pause.js'
import { gamePoint, holdControl, pinchZoom, stickVector } from './touch.js'
import { presets, initialPreset, renderScale, adaptiveScale } from './graphics.js'
import { stage, prepareScene, reveal, failLoading, paintFrame } from './loading.js'
import { blossomGrove } from './blossom.js'
import { viewControls } from './viewControls.js'
import { springs } from './springs.js'
import { dragonCourt } from './dragonCourt.js'
import { nearFall, ascendFall, cascades } from './currents.js'
import { immersion } from './immersion.js'
import { sunflowers } from './sunflowers.js'
import { lodgeFloor, lodgeMove, lodgeCeiling, lodgeCamera } from './lodges.js'
import { regionalQuests } from './regional.js'
import { encounters } from './encounters.js'
import { waterfowl } from './waterfowl.js'
import { navigation, chart } from './atlas.js'
import { emotes } from './emotes.js'
import { treasures } from './exploration.js'
import { rise } from './stairs.js'
import { highlands } from './highlands.js'
import { edge, zones, locate, step, region } from './range.js'
import {
  waterline,
  frozen,
  bridgeMove,
  underpass,
  bridgeClearance,
  bridgeCamera,
  waterFloor,
  diveLimits,
} from './water.js'
import { deck, grove } from './land.js'
import { abyss } from './abyss.js'
import { guardians, patrol } from './guardians.js'
import { roofSupport, roofCeiling, sweepRoofs, roofCamera } from './roofs.js'
import { characterShadow } from './shadow.js'
import { footprints } from './footsteps.js'
import { wildlife } from './wild.js'
import { halls, hallCollision, hallLevel, currentHall, furnish } from './halls.js'
import { weather, snow, wet } from './climate.js'
import { guides } from './guides.js'
import './style.css'
import {
  T,
  scene,
  clock,
  v,
  paint,
  mesh,
  pi,
  cos,
  sin,
  abs,
  sat,
  hypot,
  lerp,
  smooth,
  solids,
} from './core.js'
import { wake, sky, ocean, reflect, birds, lighting, reflectionQuality } from './air.js'
import { terrain, ground, height, isles } from './land.js'
import { town } from './shrines.js'
import { forest, fields } from './garden.js'
import { makeYuna } from './yuna.js'
import { makeQuest, maps, $, say, castle } from './quest.js'
import { sound, waterAudio, rainAudio } from './audio.js'

const canvas = $('#world')
// Start the last texture request before yielding to the browser.
sky()
await stage('Gathering the clouds', 8)
let renderer
try {
  renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
} catch (e) {
  failLoading('WebGL 2 is required. Enable hardware acceleration and reload.')
  throw e
}
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
renderer.shadowMap.autoUpdate = false
const camera = new T.PerspectiveCamera(60, 1, 0.046, 680)
// Layer 1 contains small foreground detail that is subpixel in the water reflection.
camera.layers.enable(1)
let quality = initialPreset(),
  adaptive = adaptiveScale()
let touchInput = navigator.maxTouchPoints > 0 || matchMedia('(any-pointer: coarse)').matches
const showSettings = pauseMenu()
function applyQuality() {
  reflectionQuality(quality)
  $('#quality').value = String(quality)
}
applyQuality()
let sideways = false,
  dirty = true
function resize() {
  sideways = touchInput && innerWidth < innerHeight
  document.body.classList.toggle('sideways', sideways)
  document.body.classList.toggle('touchInput', touchInput)
  const width = sideways ? innerHeight : innerWidth,
    height = sideways ? innerWidth : innerHeight
  const ratio = width / height
  camera.aspect = ratio
  camera.fov = 64 + Math.max(0, 1.18 - ratio) * 23
  camera.updateProjectionMatrix()
  const scale = renderScale(quality, width, height, devicePixelRatio, touchInput, adaptive.value)
  renderer.setDrawingBufferSize(width, height, scale)
}
addEventListener('resize', () => {
  resize()
  dirty = true
})
resize()
await stage('Raising the mountains', 12)
await terrain(paintFrame)
await stage('Filling the lake', 17)
ocean()
await stage('Building the shrines', 21)
await town(paintFrame)
await stage('Raising the Sky Palace', 30)
const court = dragonCourt(),
  waterGardens = springs()
await stage('Growing the cherry trees', 38)
forest()
await stage('Opening the meadows', 46)
const plants = fields(),
  air = birds()
await stage('Waking the dragons', 55)
const lights = wildlife(),
  patrolUpdate = guardians()
await stage('Scattering petals', 62)
const updateGrove = blossomGrove()
await stage('Gathering the travellers', 69)
const contacts = splashes()
const party = [makeYuna(), makeYuna(3)]
let yuna = party[0],
  p = yuna.root.position
party[1].root.visible = false
function changePlayer() {
  const next = party[+(yuna === party[0])]
  next.root.position.copy(p)
  next.root.rotation.copy(yuna.root.rotation)
  yuna.root.visible = false
  yuna = next
  p = next.root.position
  yuna.root.visible = true
  const ren = yuna === party[1]
  $('#portrait').classList.toggle('ren', ren)
  $('#energy strong').textContent = ren ? 'Ren' : 'Yuna'
  $('#switch').textContent = ren ? 'Play as Yuna' : 'Play as Ren'
  dirty = true
}
$('#switch').onclick = changePlayer
$('#portrait').onclick = changePlayer
await stage('Charting the highlands', 76)
const quest = makeQuest(),
  map = maps(quest)
const indoors = treasures(halls)
const roadside = sunflowers()
const waterbirds = waterfowl()
const encounter = encounters($('#animal'), () => {
  clearInput()
  speed = 0
})
const mountainUpdate = await highlands(paintFrame)
for (let i = 0; i <= zones.length; i++) {
  const button = document.createElement('button')
  button.innerHTML =
    i === 8
      ? 'Return to shrine trail'
      : '<b style="--tint:#' +
        zones[i][1].toString(16).padStart(6, '0') +
        '">' +
        (i + 1) +
        '</b>' +
        zones[i][0]
  button.onclick = () => {
    if (flight || tour) return
    if (i === 8) home()
    else {
      const [x, z] = locate(i)
      setVisit(false)
      stopAt(v(x, height(x, z), z), -i * step, i === 7 ? -0.23 : 0.038, 5.55)
      energy = 1
      exhausted = false
    }
    open()
  }
  $('#destinations').append(button)
}
const regional = regionalQuests(encounter)
const blossomButton = document.createElement('button')
blossomButton.id = 'grove'
blossomButton.innerHTML = '<b style="--tint:#ffb3d5">✿</b>Cherry Grove'
blossomButton.onclick = () => {
  if (tour || flight) return
  const [x, z] = grove
  setVisit(false)
  stopAt(v(x - 1.9, height(x - 1.9, z + 14.4), z + 14.4), -0.095, -0.109, 10.8)
  open()
  say(updateGrove.hasProgress() ? 'Cherry Grove' : 'Cherry Grove · Find three blossom charms')
}
$('#destinations').insertBefore(blossomButton, $('#destinations').lastElementChild)
navigation(
  halls,
  () => map(p, yaw, true),
  (m) => {
    if (flight || tour) return
    chart.marker = null
    if (m.zone != null) $('#destinations').children[m.zone + 1].click()
    else if (m.grove) blossomButton.click()
    else if (m.lake) $('#reef').click()
    else if (m.hall) {
      const h = m.hall
      setVisit(false)
      stopAt(v(h.x, h.y + 0.356 * h.sy, h.z + 3.31 * h.s), 0, 0.082, 4.16)
      open()
    }
  },
)
let previousRegion = -1
const gestures = $('#emotes')
function showGestures(visible) {
  gestures.hidden = !visible
  $('#gesture').setAttribute('aria-expanded', String(visible))
  if (visible) {
    view.release()
    const dance = gestures.lastElementChild
    dance.disabled = !indoors.unlocked
    dance.textContent = indoors.unlocked ? '6 · Sky dance' : 'Cranes ' + indoors.count + ' / 5'
  }
}
emotes.forEach((name, id) => {
  const button = document.createElement('button')
  button.textContent = id + 1 + ' · ' + name
  button.onclick = () => {
    showGestures(false)
    if (!onGround || swimming || flight || tour) return say('Find a place to stand first')
    if (id === 5 && !indoors.unlocked) return say('Find the five paper cranes')
    clearInput()
    speed = 0
    yuna.root.rotation.y = yaw + Math.PI
    yuna.emote(id)
  }
  gestures.append(button)
})
$('#gesture').onclick = () => showGestures(gestures.hidden)
const shadow = mesh(
  new T.PlaneGeometry(1.6, 1.1),
  new T.MeshBasicMaterial({
    map: paint(96, 96, (c) => {
      let grad = c.createRadialGradient(48, 48, 0, 48, 48, 48)
      grad.addColorStop(0, '#20162bea')
      grad.addColorStop(0.45, '#30224489')
      grad.addColorStop(1, '#19233300')
      c.fillStyle = grad
      c.fillRect(0, 0, 96, 96)
    }),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
  }),
)
shadow.rotation.order = 'YXZ'
const cast = characterShadow(floor),
  tracks = footprints(floor, contacts.kick)
const guideUpdate = guides(quest, shadow)
const pressed = new Set(),
  stick = { x: 0, y: 0 },
  fingers = new Map()
let pinch = null,
  stickHeld = false
const resetControls = []
let modal = '',
  photo = false,
  music = false,
  sprint = false,
  energy = 1,
  exhausted = false
let yaw = 0,
  pitch = 0.108,
  zoom = 5.55,
  camY = 0,
  distance = 5.55,
  speed = 0,
  vy = 0,
  onGround = true,
  glide = false,
  flight = null,
  swimming = false,
  diveTarget = waterline,
  climb = null,
  holdJump = false,
  diveSpeed = 0,
  deeper = false
let frame = 0,
  last = 0,
  heroY = 0,
  elapsed = 0
function floor(x, z) {
  const base = baseFloor(x, z)
  return currentHall(p)?.n > 1 ? base : Math.max(base, roofSupport(x, z, p.y))
}
function baseFloor(x, z) {
  for (const [a, y, b, r] of isles)
    if ((x - a) ** 2 + (z - b) ** 2 < r * r) return hallLevel(x, z, y, p)
  return lodgeFloor(x, z, p.y, hallLevel(x, z, waterFloor(x, z, p.y, snow.value), p))
}
let returnPoint = null,
  tour = null
function setVisit(active) {
  $('#dragons').innerHTML = active
    ? 'Return from palace <span>›</span>'
    : 'Visit the dragons <span>›</span>'
  if (!active) returnPoint = null
}
function touring(active) {
  $('#tour').hidden = !active
  $('#hud').hidden = active || photo
  if (!active) tour = null
}
function stopAt(target, heading, tilt, d) {
  clearInput()
  p.copy(target)
  heroY = camY = p.y
  yaw = yuna.root.rotation.y = heading
  pitch = tilt
  zoom = distance = touchInput ? Math.min(d, 7.5) : d
  climb = null
  diveSpeed = 0
  diveTarget = waterline
  glide = swimming = false
  speed = vy = 0
  onGround = true
}
function land() {
  touring(false)
  stopAt(castle, 0, -0.32, 4.6)
  say('Sky Palace  ✦  Guardians of the Wind')
}
function visit() {
  if (modal || photo || flight) return
  view.release()
  if (tour) {
    land()
    return
  }
  if (returnPoint) {
    const { origin, heading, tilt, d, facing } = returnPoint
    stopAt(origin, heading, tilt, d)
    if (returnPoint.swimming) {
      swimming = true
      onGround = false
      diveTarget = returnPoint.diveTarget
    }
    yuna.root.rotation.y = facing
    setVisit(false)
    say('Returned from the Sky Palace')
    return
  }
  returnPoint = {
    origin: p.clone(),
    heading: yaw,
    tilt: pitch,
    d: zoom,
    facing: yuna.root.rotation.y,
    swimming,
    diveTarget,
  }
  setVisit(true)
  stopAt(castle, 0, -0.32, 4.6)
  tour = { start: elapsed }
  touring(true)
}
$('#dragons').onclick = visit
$('#land').onclick = land
function guardianView(t) {
  const age = t - tour.start
  if (age >= 13) {
    land()
    cameraFollow(0)
    return
  }
  const blue = age >= 5.5
  yuna.root.visible = false
  let title =
    age >= 11 ? 'The Sky Palace' : blue ? 'Azure  ·  Keeper of Ice' : 'Vermilion  ·  Keeper of Fire'
  if ($('#tour strong').textContent !== title) $('#tour strong').textContent = title
  if (age >= 11) {
    camera.position.set(-39 + (age - 12) * 7, 43 - (age - 11) * 4, -48)
    camera.lookAt(-39, 42, -100)
    return
  }
  const progress = (age % 5.5) / 5.5
  const head = patrol(t, 0, blue),
    out = v(head.x + 39, 0, head.z + 100).normalize()
  const direction = patrol(t, -0.5, blue).sub(head).normalize()
  camera.position
    .copy(head)
    .addScaledVector(out, 4.8 + progress * 14)
    .addScaledVector(direction, 10.8 - 14 * progress)
  camera.position.y += 1.7 + 2.5 * progress
  camera.lookAt(head.addScaledVector(direction, 1 - progress * 4))
}
function home() {
  touring(false)
  setVisit(false)
  p.set(0, ground(0, 42), 42)
  camY = p.y
  heroY = p.y
  yuna.root.rotation.y = yaw = 0
  pitch = 0.108
  distance = zoom = 5.55
  speed = vy = 0
  climb = null
  diveSpeed = 0
  diveTarget = waterline
  glide = swimming = exhausted = false
  energy = 1
  flight = null
  onGround = true
}
home()
function clearInput() {
  indoors.cancel()
  pressed.clear()
  holdJump = false
  climb = null
  fingers.clear()
  pinch = null
  for (const reset of resetControls) reset()
  view.endDrag()
}
function open(name = '') {
  showGestures(false)
  clearInput()
  modal = name
  if (name) view.release()
  $('#modal').hidden = !modal
  $('#map').hidden = modal !== 'map'
  $('#menu').hidden = modal !== 'menu'
  if (modal === 'menu') showSettings()
  $('#hud').inert = !!modal
  $('#modal section').setAttribute('aria-label', modal === 'map' ? 'World map' : 'Pause menu')
  if (modal) $('#back').focus({ preventScroll: true })
  if (modal === 'map') {
    map(p, yaw, true)
    $('#warp').disabled = !!flight || !!tour
  }
  for (const button of document.querySelectorAll('#destinations button'))
    button.disabled = !!flight || !!tour
  $('#falls').disabled = $('#reef').disabled = !!flight || !!tour
  $('#restart').hidden =
    !quest.count && !indoors.count && !updateGrove.hasProgress() && !regional.hasProgress()
}
let normalView, gameplayZoom
function closeup() {
  if (normalView) {
    ;[yaw, pitch, zoom] = normalView
    normalView = null
  } else {
    normalView = [yaw, pitch, zoom]
    yaw = yuna.root.rotation.y + pi
    pitch = 0.005
    zoom = 1.02
  }
  $('#face').textContent = normalView ? 'Wide view' : 'Portrait'
}
$('#face').onclick = closeup
function togglePhoto() {
  showGestures(false)
  if (photo && normalView) closeup()
  if (!photo) gameplayZoom = zoom
  else if (touchInput) zoom = gameplayZoom
  clearInput()
  photo = !photo
  if (photo) view.release()
  $('#hud').hidden = photo
  $('#photos').hidden = !photo
  $('#message').classList.remove('show')
}
function audio() {
  music = !music
  sound(music)
  setToggle($('#menuSound'), music)
  $('#sound').setAttribute('aria-pressed', String(music))
  $('#sound use').setAttribute('href', music ? '#audio' : '#mute')
}
const underwater = () => swimming && p.y < waterline - 0.32
function dive() {
  if (!swimming || frozen(p.x, p.z, snow.value) || modal || tour || flight) return
  diveTarget = Math.max(height(p.x, p.z) + 0.19, Math.min(waterline - 2.45, p.y - 1.35))
}
function jump() {
  const room = currentHall(p) || Number.isFinite(lodgeCeiling(p, 0))
  if (room && !onGround) return
  if (flight || modal) return
  if (swimming && (p.y < waterline - 0.1 || diveTarget < waterline)) {
    diveTarget = waterline
    return
  }
  if (climb || nearFall(p)) return
  if (onGround || swimming) {
    if (room) indoors.cancel()
    vy = room ? 4.55 : swimming ? 6.6 : 8.4
    onGround = swimming = false
  } else if (energy > 0.08 || quest.won) {
    if (quest.won && glide) {
      vy = 5
      return
    }
    glide = !glide
    if (glide) vy = quest.won ? 5 : Math.max(vy, 1.8)
  }
}
const forecast = weather()
$('#time').onclick = () => open('menu')
for (let element of [$('#light'), $('#weather')])
  element.addEventListener('change', () => {
    dirty = true
  })
$('#openMap').onclick = $('#mini').onclick = () => open('map')
$('#pauseGame').onclick = () => open('menu')
$('#sound').onclick = $('#menuSound').onclick = audio
$('#photo').onclick = $('#leave').onclick = togglePhoto
$('#resume').onclick = $('#back').onclick = () => open()
$('#modal').onclick = (e) => {
  if (e.target === $('#modal')) open()
}
$('#falls').onclick = () => {
  if (flight || tour) return
  const f = cascades[0]
  stopAt(v(f.x + (f.r + 5.35) * f.dx, waterline, f.z + (f.r + 5.35) * f.dz), f.angle, -0.23, 5.1)
  swimming = true
  onGround = false
  open()
  say('Sky Palace Falls')
}
$('#reef').onclick = () => {
  if (flight || tour) return
  // Accepting this option during snow takes you to the frozen lake.
  stopAt(v(-19, frozen(-19, 24, snow.value) ? 0 : waterline, 24), 0, 0.065, 4.4)
  if (p.y < 0) {
    onGround = false
    swimming = true
    diveTarget = -5.25
  }
  open()
  say(swimming ? 'The Sunken Garden' : 'The lake is frozen · Change weather to dive')
}
$('#home').onclick = () => {
  home()
  open()
}
$('#restart').onclick = () => {
  const button = $('#restart')
  if (button.textContent === 'Restart adventure') {
    button.textContent = 'Erase progress and restart?'
    return
  }
  chart.marker = null
  quest.reset()
  encounter.reset()
  regional.reset()
  indoors.reset()
  updateGrove.reset()
  home()
  open()
  say('A new adventure begins')
}
$('#quality').onchange = (e) => {
  quality = Number(e.target.value)
  adaptive = adaptiveScale()
  applyQuality()
  try {
    localStorage.setItem('aokaze.graphics', presets[quality])
  } catch {}
  resize()
  dirty = true
}
$('#save').onclick = () => {
  if (underwater() && garden) garden(renderer, camera, yuna.root, elapsed)
  else renderer.render(scene, camera)
  canvas.toBlob((blob) => {
    const a = document.createElement('a')
    a.download = 'Aokaze.png'
    a.href = URL.createObjectURL(blob)
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  })
}
addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return
  let k = e.code
  if (k === 'Space' && modal) return
  if (!gestures.hidden && k === 'Escape') {
    showGestures(false)
    return
  }
  if (k === 'Escape') {
    if (photo) togglePhoto()
    else open(modal ? '' : 'menu')
    return
  }
  if (k === 'KeyM' && !photo && !tour) {
    open(modal === 'map' ? '' : 'map')
    return
  }
  if (k === 'KeyV') {
    $('#fullscreen').click()
    return
  }
  if (modal) return
  if (k === 'KeyG') {
    showGestures(false)
    visit()
  }
  if (tour) return
  if (k === 'KeyH' && !photo) showGestures(gestures.hidden)
  if (/^Digit[1-6]$/.test(k)) gestures.children[+k.at(-1) - 1].click()
  if (k === 'KeyQ') dive()
  if (k === 'KeyC') changePlayer()
  if (k === 'KeyP') togglePhoto()
  if (k === 'KeyB') audio()
  if (k === 'KeyE' && !$('#chest').hidden) $('#chest').click()
  else if (k === 'KeyE' && !$('#inspect').hidden) $('#inspect').click()
  else if (k === 'KeyE' && !$('#talk').hidden) $('#talk').click()
  else if (k === 'KeyE' && !$('#regionalAction').hidden) $('#localUse').click()
  else if (!$('#petActions').hidden) {
    if (k === 'KeyE') $('#pet').click()
    if (k === 'KeyF') $('#follow').click()
    if (k === 'KeyR') $('#animal').click()
  }
  if (k === 'KeyX' && !$('#companion').hidden) $('#companion').click()
  if (k === 'KeyR' && !$('#storey').hidden && !$('#ascend').hidden) $('#ascend').click()
  if (k === 'KeyF' && !$('#storey').hidden && !$('#descend').hidden) $('#descend').click()
  if (k === 'Space') {
    e.preventDefault()
    jump()
  }
  pressed.add(k)
})
addEventListener('keyup', (e) => pressed.delete(e.code))
addEventListener('blur', clearInput)
document.addEventListener('visibilitychange', () => {
  clearInput()
  last = 0
  dirty = true
  if (music) sound(!document.hidden)
})
const clamp = (x, l, h) => Math.min(h, Math.max(l, x))
const point = (e) => gamePoint(e, sideways, innerWidth)
const rotateView = (x, y) => {
  if (flight || tour || modal) return
  yaw -= x * 0.0056
  pitch = clamp(pitch + y * 0.004, -0.36, 1.07)
}
const view = viewControls(canvas, rotateView, () => !!(modal || tour || photo || !gestures.hidden), say)
$('#resetCamera').onclick = () => {
  zoom = 5.55
  pitch = 0.108
  yaw = yuna.root.rotation.y
  open()
}
// Keep touch controls available if a phone switches to a trackpad or changes display mode.
addEventListener(
  'pointerdown',
  (e) => {
    if (e.pointerType !== 'touch' || touchInput) return
    touchInput = true
    resize()
    dirty = true
  },
  true,
)
addEventListener('resize', clearInput)
document.addEventListener('fullscreenchange', clearInput)
document.addEventListener('webkitfullscreenchange', clearInput)
canvas.onpointerdown = (e) => {
  if (e.pointerType === 'mouse' && view.press(e)) return
  if (modal || flight || tour || fingers.size >= 2) return
  showGestures(false)
  const [x, y] = point(e)
  if (fingers.size) {
    const first = fingers.values().next().value
    if (stickHeld || !first.touch || e.pointerType !== 'touch') return
    // Reserve the left movement area. A missed joystick press must never zoom the camera.
    if (!photo && Math.min(first.x, x) < 0.35 * (sideways ? innerHeight : innerWidth)) return
    pinch = { span: hypot(x - first.x, y - first.y), zoom }
  }
  canvas.setPointerCapture(e.pointerId)
  fingers.set(e.pointerId, { x, y, touch: e.pointerType === 'touch' })
}
canvas.onpointermove = (e) => {
  if (document.pointerLockElement === canvas) return
  const old = fingers.get(e.pointerId)
  if (!old || flight) return
  const [x, y] = point(e)
  if (fingers.size === 2) {
    if (pinch && !stickHeld) {
      const other = [...fingers.values()].find((f) => f !== old)
      zoom = pinchZoom(pinch.span, hypot(other.x - x, other.y - y), pinch.zoom, photo)
    }
  } else rotateView(x - old.x, y - old.y)
  old.x = x
  old.y = y
}
canvas.onpointerup =
  canvas.onpointercancel =
  canvas.onlostpointercapture =
    (e) => {
      if (!fingers.delete(e.pointerId)) return
      pinch = null
      view.endDrag()
    }
canvas.onwheel = (e) => {
  e.preventDefault()
  if (modal || stickHeld || fingers.size) return
  const next = zoom + e.deltaY * 0.007
  zoom = touchInput && !photo ? clamp(next, 2.6, 7.5) : clamp(next, 0.64, 16)
}
function moveStick(e) {
  const b = $('#stick').getBoundingClientRect()
  const x = e.clientX - b.left - b.width / 2,
    y = e.clientY - b.top - b.height / 2
  ;[stick.x, stick.y] = stickVector(sideways ? y : x, sideways ? -x : y, b.width)
  const radius = b.width * 0.26
  $('#stick div').style.transform = 'translate(' + stick.x * radius + 'px,' + stick.y * radius + 'px)'
}
resetControls.push(
  holdControl(
    $('#stick'),
    (e) => {
      stickHeld = true
      pinch = null
      moveStick(e)
    },
    () => {
      stickHeld = false
      stick.x = stick.y = 0
      $('#stick div').style.transform = ''
    },
    moveStick,
  ),
  holdControl(
    $('#dash'),
    () => (sprint = true),
    () => (sprint = false),
  ),
  holdControl(
    $('#leap'),
    () => {
      holdJump = true
      jump()
    },
    () => (holdJump = false),
  ),
  holdControl(
    $('#dive'),
    () => {
      deeper = true
      dive()
    },
    () => (deeper = false),
  ),
)
const key = (k) => Number(pressed.has(k))
const diff = (a) => Math.atan2(sin(a), cos(a))
function fly(dt) {
  flight.time += dt
  let t = sat(flight.time / 8),
    a = smooth(0.105, 1, t)
  p.lerpVectors(flight.start, castle, a)
  // Cross the gate below its lintel before climbing past the first roof.
  p.z += (-39.1 - flight.start.z) * smooth(0, 0.057, t) * (1 - a)
  p.y += sin(pi * t) * 19 * smooth(0.036, 0.143, t)
  p.x -= 6 * sin(pi * t) ** 2
  yaw += diff(0.55 * (1 - smooth(0.56, 1, t)) - yaw) * sat(dt * 3)
  pitch = lerp(pitch, 0.01 + 0.12 * sin(t * pi) - 0.29 * smooth(0.75, 1, t), dt * 2)
  yuna.root.rotation.y = yaw
  glide = true
  onGround = false
  speed = 7
  if (t >= 1) {
    quest.finish()
    flight = null
    glide = false
    onGround = true
    speed = vy = 0
  }
}
function movement(dt) {
  if (flight) {
    fly(dt)
    return
  }
  const held = key('Space') || holdJump
  if (!held) climb = null
  if (held && !climb && !currentHall(p) && diveTarget === waterline) climb = nearFall(p)
  if (climb) {
    const f = climb
    vy = speed = diveSpeed = 0
    swimming = glide = onGround = false
    yaw += diff(f.angle - yaw) * (1 - Math.exp(-dt * 5))
    yuna.root.rotation.y += diff(f.angle - yuna.root.rotation.y) * (1 - Math.exp(-dt * 13))
    pitch = lerp(pitch, lerp(0.045, -0.235, smooth(0, 6, f.y - p.y)), 1 - Math.exp(-dt * 4))
    if (ascendFall(f, p, dt)) {
      onGround = true
      climb = null
      say(f.island === 0 ? 'Sky Palace · Dragon Court' : 'Sky Sanctuary')
    }
    return
  }
  yaw += dt * 1.95 * (key('ArrowLeft') - key('ArrowRight'))
  pitch = clamp(pitch + dt * (key('ArrowDown') - key('ArrowUp')), -0.36, 1.07)
  let right = key('KeyD') - key('KeyA') + stick.x,
    forward = key('KeyW') - key('KeyS') - stick.y
  const tower = currentHall(p)
  const indoor = tower?.n > 1
  let moving = sat(hypot(forward, right))
  if (moving > 0.04) indoors.cancel()
  const auto = indoors.guide(tower, p)
  if (auto != null) {
    moving = 1
    yaw += diff(auto - yaw) * sat(dt * 5.1)
    pitch = lerp(pitch, 0.115, sat(dt * 6))
  }
  const fast = (sprint || key('ShiftLeft') || key('ShiftRight')) && !exhausted && moving > 0
  if (moving > 0.04 && speed < 0.38 && !auto && !indoor)
    yuna.root.rotation.y = yaw + Math.atan2(-right, forward)
  if (moving > 0.04) {
    const angle = auto ?? yaw + Math.atan2(-right, forward)
    yuna.root.rotation.y += diff(angle - yuna.root.rotation.y) * (1 - Math.exp(-dt * 19))
  }
  const walking = key('KeyZ') && !fast && !swimming && !glide && auto == null
  const vel = walking
    ? 1.72
    : indoor
      ? fast
        ? 3.7
        : 2.39
      : swimming
        ? fast
          ? 6.3
          : 3.65
        : glide
          ? quest.won
            ? 12
            : 8.7
          : fast
            ? 9.2
            : 5.15
  speed = lerp(speed, moving * vel, 1 - Math.exp(-dt * (onGround ? 16 : 8)))
  const travel = indoor ? Math.min(dt * speed, 0.082 * tower.s) : dt * speed,
    heading =
      auto ?? (indoor && moving > 0.04 ? yaw + Math.atan2(-right, forward) : yuna.root.rotation.y)
  let x = p.x - sin(heading) * travel,
    z = p.z - cos(heading) * travel
  const radius = hypot(x, z)
  if (radius > edge) {
    x *= edge / radius
    z *= edge / radius
  }
  ;[x, z] = encounter.move(p, x, z)
  for (let [a, b, r, h, square] of solids) {
    let dx = x - a,
      dz = z - b,
      R = r + 0.23
    if (square === 'hall' || p.y > h || abs(dx) > R || abs(dz) > R) continue
    if (square) {
      if (abs(dx) > abs(dz)) x = a + Math.sign(dx) * R
      else z = b + (Math.sign(dz) || 1) * R
      continue
    }
    let d = hypot(dx, dz) || 0.001
    if (d < R) {
      x = a + (R * dx) / d
      z = b + (R * dz) / d
    }
  }
  for (let [a, y, b, r] of isles)
    if ((x - a) ** 2 + (z - b) ** 2 < r * r && p.y < y - 0.7) {
      x = p.x
      z = p.z
    }
  ;[x, z] = hallCollision(x, z, p)
  ;[x, z] = lodgeMove(p, x, z)
  const stature = yuna === party[1] ? 1.96 : 1.8
  ;[x, z] = bridgeMove(p, x, z, stature, snow.value)
  if (underwater()) {
    const fits = (X, Z) => {
      const [low, high] = diveLimits(X, Z, p.y)
      return low <= p.y + 0.29 && high >= p.y - 0.27
    }
    if (!fits(x, p.z)) x = p.x
    if (!fits(x, z)) z = p.z
  }
  if (indoor) {
    p.x = x
    p.z = z
  } else sweepRoofs(p, x, z, stature, onGround)
  x = p.x
  z = p.z
  const h = floor(x, z),
    ice = frozen(x, z, snow.value),
    surface = Math.max(waterline, h)
  const room = currentHall(p)
  if (room) {
    glide = false
    const ceiling = room.n > 1 ? room.top - stature : room.y + room.sy * 3 - 1.98
    if (p.y > ceiling) {
      vy = Math.min(0, vy)
      p.y = ceiling
    }
  }
  if (glide && quest.won) {
    let ascend = key('Space') || holdJump
    vy = lerp(
      vy,
      p.y > (radius > 165 ? 99 : 58)
        ? -1
        : ascend
          ? 8
          : sprint || key('ShiftLeft') || key('ShiftRight')
            ? -7
            : -0.68,
      dt * 5,
    )
  } else if (glide) vy = Math.max(-1.6, vy - 9 * dt)
  else vy -= 21 * dt
  const cap =
    room?.n > 1
      ? room.top - stature
      : Math.min(
          lodgeCeiling(p, stature),
          bridgeClearance(x, z, p.y, stature),
          roofCeiling(x, z, p.y, stature),
        )
  if (swimming && h < waterline && p.y <= waterline + 0.03) {
    if (ice) diveTarget = waterline
    else if (!held && (deeper || key('KeyQ'))) diveTarget = Math.min(diveTarget, p.y - 1.15)
    const [low, high] = diveLimits(x, z, p.y)
    // A rising swimmer under the arch glides out of its shadow first.
    if (diveTarget === waterline && high < waterline && p.y >= high - 0.11) {
      p.z += (p.z < 7 ? -1 : 1) * dt * 2.6
    }
    diveTarget = clamp(diveTarget, low, waterline)
    const delta = diveTarget - p.y
    diveSpeed = lerp(diveSpeed, clamp(delta * 4.6, -3.65, 4.55), 1 - Math.exp(-dt * 8))
    p.y = clamp(
      p.y + Math.sign(diveSpeed) * Math.min(Math.abs(delta), Math.abs(diveSpeed) * dt),
      low,
      high,
    )
    if (Math.abs(diveTarget - p.y) < 0.012) {
      p.y = diveTarget
      diveSpeed = 0
    }
    if (p.y < waterline - 0.001) {
      vy = 0
      onGround = glide = false
      energy = sat(energy + dt * 0.18)
      return
    }
  }
  p.y += vy * dt
  if (p.y > cap) {
    p.y = cap
    vy = Math.min(vy, 0)
    glide = false
  }
  if (p.y <= surface || (onGround && (room?.n > 1 || surface > p.y - 0.45))) {
    p.y = surface
    vy = 0
    onGround = true
    glide = false
  } else onGround = false
  swimming = p.y <= -0.73 && h < -0.73 && onGround
  if (!swimming) {
    diveTarget = waterline
    diveSpeed = 0
  }
  if (swimming) onGround = false
  energy = sat(energy + dt * (glide && !quest.won ? -0.098 : fast && !glide ? -0.13 : 0.19))
  if (energy === 0) {
    exhausted = true
    if (!quest.won) glide = false
  }
  if (energy > 0.27) exhausted = false
  if (quest.update(clock.value, p)) {
    setVisit(false)
    flight = { start: p.clone(), time: 0 }
    say('The path to the Sky Palace')
  }
}
function cameraFloor(x, z) {
  const h = baseFloor(x, z)
  // A floating courtyard above the player is not the terrain under the camera.
  return h > p.y + 3 ? height(x, z) : h
}
function cameraFollow(dt) {
  const dx = sin(yaw) * cos(pitch),
    dz = cos(yaw) * cos(pitch),
    dy = sin(pitch)
  camY = lerp(camY, p.y, 1 - Math.exp(-dt * 16))
  let eye = Math.max(
    0.92,
    camY + 1.21 + (yuna === party[1] ? 0.49 : 0.36) * (1 - smooth(0.68, 2.7, distance)),
  )
  // Lift the long view above the rim of the western grove.
  eye += 2.71 * smooth(6, 10.6, distance) * smooth(26, 14, hypot(p.x - grove[0], p.z - grove[1]))
  if (swimming && p.y < waterline) {
    const mix = smooth(0, 0.95, waterline - p.y)
    const y = lerp(eye, camY + 1.03, mix)
    let reach = lerp(zoom, Math.min(zoom, 4.65), mix)
    reach = bridgeCamera(p, y, dx, dy + 0.18 * mix, dz, reach)
    for (let l = 0.13; l < reach; l += 0.11) {
      const bed = height(p.x + dx * l, p.z + dz * l)
      if (bed + 0.36 > Math.min(-0.23, y + (dy + 0.18) * l)) {
        reach = Math.max(0.1, l - 0.14)
        break
      }
    }
    distance = reach < distance ? reach : lerp(distance, reach, sat(dt * 6))
    camera.position.set(
      p.x + dx * distance,
      lerp(Math.max(0.31, eye + dy * distance), Math.min(-0.21, y + (dy + 0.18) * distance), mix),
      p.z + dz * distance,
    )
    camera.lookAt(p.x, y, p.z)
    yuna.root.visible = distance > 0.61
    return
  }
  let d = zoom
  for (let [a, b, r, h, kind] of solids) {
    if (kind === 'hall' || r < 0.21) continue
    let rx = a - p.x,
      rz = b - p.z,
      u = (rx * dx + rz * dz) / (dx * dx + dz * dz)
    if (u <= 0 || u - r > d || eye + u * dy > h) continue
    let w = (r + 0.12) ** 2 - (rx - u * dx) ** 2 - (rz - u * dz) ** 2
    if (w > 0) d = Math.min(d, Math.max(1.22, u - Math.sqrt(w)))
  }
  const inside = currentHall(p)
  if (inside?.n > 1) {
    const h = inside
    // Keep the interior probe independent of last frame's camera distance.
    eye = camY + 1.44
    d = Math.min(d, 2.58)
    for (let l = 0.1; l <= d; l += 0.06) {
      const x = p.x + dx * l,
        z = p.z + dz * l
      const X = (x - h.x) / h.s,
        Z = (z - h.z) / h.s
      const f = floor(x, z)
      if (
        Math.abs(X) > 2.61 ||
        Math.abs(Z) > 2.61 ||
        eye + dy * l < f + 0.2 ||
        eye + dy * l > Math.min(h.top - 0.22, f + rise * h.s - 0.38)
      ) {
        d = Math.max(0.08, l - 0.1)
        break
      }
    }
    distance = d < distance ? d : lerp(distance, d, 1 - Math.exp(-7 * dt))
    const target = camY + 1.22 + 0.32 * (1 - smooth(0.48, 1.55, distance))
    camera.position.set(p.x + dx * distance, target + dy * distance, p.z + dz * distance)
    camera.lookAt(p.x, target, p.z)
    yuna.root.visible = distance > 1.11
    return
  }
  if (inside) d = Math.min(d, 2.64)
  for (const h of halls) {
    if (eye > h.y + 3 * h.sy || Math.abs(p.x - h.x) > d + 6 || Math.abs(p.z - h.z) > d + 6) continue
    const startX = (p.x - h.x) / h.s,
      startZ = (p.z - h.z) / h.s
    for (let l = 0.15; l < d; l += 0.09) {
      let a = startX + (dx * l) / h.s,
        b = startZ + (dz * l) / h.s,
        H = (eye + dy * l - h.y) / h.sy
      if (H * h.sy > h.top - h.y) continue
      if (Math.abs(a) < 3 && Math.abs(b) < 3) {
        if (
          H > 2.88 ||
          H < 0.41 ||
          Math.abs(a) > 2.6 ||
          b < -2.62 ||
          (b > 2.62 && (Math.abs(a) > 0.91 || H > 2.55))
        ) {
          d = Math.max(0.18, l - 0.12)
          break
        }
      }
    }
  }
  const mountain = region(p.x, p.z) >= 0
  if (mountain) {
    // Shorten the boom against a steep uphill face before lifting the eye.
    for (let l = 1.65; l < d; l += 0.15) {
      if (height(p.x + dx * l, p.z + dz * l) > eye + l * (dy + 0.48)) {
        d = l
        break
      }
    }
  }
  d = bridgeCamera(p, eye, dx, dy, dz, d)
  d = roofCamera(p, eye, dx, dy, dz, d)
  if (mountain) d = lodgeCamera(p, eye, dx, dy, dz, d)
  distance = d < distance ? d : lerp(distance, d, sat(dt * 7))
  let X = p.x + dx * distance,
    Z = p.z + dz * distance
  let Y = Math.max(0.31, eye + dy * distance, cameraFloor(X, Z) + 0.32)
  yuna.root.visible = distance > 0.57
  if (!inside) {
    for (let a = 0.18; a <= 1; a += 0.092) {
      let h = cameraFloor(lerp(p.x, X, a), lerp(p.z, Z, a))
      const target = mountain ? p.y + 0.38 : eye
      Y = Math.max(Y, target + (h + 0.54 - target) / a)
    }
  }
  if (underpass(X, Z, p.y) && eye < deck(Z) - 0.24) Y = Math.min(Y, deck(Z) - 0.36)
  camera.position.set(X, Y, Z)
  camera.lookAt(p.x, eye, p.z)
}
let lastRoom, garden
const blendWater = immersion()
function prepareGarden() {
  garden ??= abyss(renderer, camera)
}
const diveButton = $('#dive')
function draw(ms) {
  if (document.hidden || (modal && !dirty)) {
    last = 0
    return requestAnimationFrame(draw)
  }
  let delta = last ? (ms - last) * 0.001 : 1 / 60,
    dt = Math.min(0.06, delta)
  last = ms
  if (modal) dt = 0
  elapsed += dt
  clock.value = elapsed
  patrolUpdate(elapsed)
  const prevX = p.x,
    prevY = p.y,
    prevZ = p.z,
    prevYaw = yuna.root.rotation.y
  if (!modal && !tour) movement(dt)
  if (tour) guardianView(elapsed)
  else cameraFollow(dt)
  quest.clearView(camera.position)
  const foot = floor(p.x, p.z)
  heroY = onGround ? lerp(heroY, p.y, sat(dt * 32)) : p.y
  const inside = currentHall(p)
  const sheltered =
    !!inside || Number.isFinite(lodgeCeiling(p, 0)) || Number.isFinite(roofCeiling(p.x, p.z, p.y, 0))
  const festival = forecast(dt, sheltered)
  const submerged = underwater()
  const ice = frozen(p.x, p.z, snow.value)
  wake.value.set(p.x, p.z, Number(swimming && !submerged && !ice), sat(speed / 3))
  for (const other of party) if (other !== yuna) other.damp.step(dt, false, 0, false, 0)
  document.body.classList.toggle('submerged', submerged)
  waterAudio(submerged)
  // Mix into a planted wade when the boots can touch the lake bed.
  // Retain swim controls and bridge limits throughout the transition.
  const afloat = swimming ? smooth(0, 0.42, waterline - foot) : 0
  yuna.update(
    elapsed,
    dt,
    onGround && dt ? Math.min(speed, hypot(p.x - prevX, p.z - prevZ) / dt) : speed,
    swimming ? afloat > 0.5 : !onGround,
    glide,
    swimming,
    swimming ? smooth(0, 1.25, waterline - p.y) : 0,
    !!climb,
    dt && speed > 0.7 ? clamp(diff(yuna.root.rotation.y - prevYaw) / (dt * 7), -1, 1) : 0,
    vy,
    dt && (swimming || climb) ? clamp((p.y - prevY) / dt, -3.65, 6.6) : 0,
    climb ? climb.y - p.y : Infinity,
    afloat,
    !sheltered && !tour,
  )
  const body = yuna.root.children[0]
  body.position.y += heroY - p.y
  rainAudio(wet.value * (sheltered ? 0.23 : 1))
  tracks(yuna, elapsed, dt, onGround && !swimming && !tour && !flight, speed, sheltered, swimming)
  contacts.step(dt, yuna, swimming, climb, speed, ice)
  shadow.position.set(p.x, foot + 0.042, p.z)
  let sx = floor(p.x - 0.16, p.z) - floor(p.x + 0.16, p.z),
    sz = floor(p.x, p.z - 0.16) - floor(p.x, p.z + 0.16)
  shadow.quaternion.setFromUnitVectors(v(0, 0, 1), v(sx, 0.32, sz).normalize())
  shadow.material.opacity = 0.88 * sat(1 - (p.y - foot) / 3)
  shadow.visible = foot >= 0 && !swimming
  waterGardens(p, tour)
  court.visible = !!tour || p.distanceToSquared(court.position) < 82 ** 2
  furnish(p, inside)
  indoors.update(p, inside, elapsed)
  if (inside !== lastRoom) {
    if (inside && inside.n === 1) say(inside.name, 1700)
    lastRoom = inside
  }
  lighting()
  lights(p, inside)
  air(elapsed, p, inside, festival)
  plants(p.x, p.z)
  encounter.begin(
    yuna,
    elapsed,
    !inside && !photo && !tour && !flight && !modal && !submerged && (onGround || swimming),
  )
  waterbirds(p, elapsed, encounter)
  roadside(p)
  if (!submerged) mountainUpdate(p, elapsed, encounter)
  const id = region(p.x, p.z)
  if (id !== previousRegion) {
    if (id >= 0) say(zones[id][0] + '  ·  ' + zones[id][3], 2300)
    previousRegion = id
  }
  guideUpdate(p, elapsed, dt)
  updateGrove(p, elapsed)
  const available = $('#talk').hidden && $('#inspect').hidden && $('#chest').hidden && gestures.hidden
  regional.update(
    p,
    yaw,
    elapsed,
    available && onGround && !modal && !flight && !tour && !photo,
    photo || tour,
  )
  encounter.show(available && $('#regionalAction').hidden, speed > 0.5)
  if (frame % 4 === 0 || dirty) {
    $('#dragons').disabled = !!flight
    $('#flightHint').hidden = !quest.won || !glide
    diveButton.hidden = !swimming || frozen(p.x, p.z, snow.value) || height(p.x, p.z) > waterline - 0.58
    $('#depth').hidden = !submerged
    $('#depth').textContent = (waterline - p.y).toFixed(1) + ' m  ·  Jump to surface'
    const fallsHint = $('#climb')
    fallsHint.hidden = !(climb || nearFall(p))
    if (!fallsHint.hidden)
      fallsHint.querySelector('b').textContent = climb
        ? Math.ceil(climb.y - p.y) + ' m to the top'
        : 'Climb waterfall'
    $('#controls').hidden = swimming || !fallsHint.hidden
    map(p, yaw)
    $('#bar div').style.width = energy * 100 + '%'
  }
  const depth = swimming ? smooth(0.03, 0.91, waterline - p.y) : 0
  if (depth > 0) prepareGarden()
  if (depth === 1) garden(renderer, camera, yuna.root, elapsed)
  else {
    if (frame > 0) cast(renderer, yuna.root, inside, quality === 2)
    if (!inside && (frame % [3, 2, 6][quality] === 0 || dirty)) reflect(renderer, camera)
    renderer.render(scene, camera)
    if (depth > 0) blendWater(renderer, depth, () => garden(renderer, camera, yuna.root, elapsed))
  }
  if (!frame) {
    // Keep the first rendered frame behind the opaque loader until the fade begins.
    reveal().then(() => {
      last = 0
      requestAnimationFrame(draw)
      setTimeout(
        () =>
          window.requestIdleCallback
            ? requestIdleCallback(prepareGarden, { timeout: 2000 })
            : prepareGarden(),
        1200,
      )
    })
  } else requestAnimationFrame(draw)
  if (quality === 0 && frame > 60 && !modal && adaptive.observe(delta)) resize()
  frame++
  dirty = false
}
await prepareScene()
renderer.shadowMap.needsUpdate = true
requestAnimationFrame(draw)
