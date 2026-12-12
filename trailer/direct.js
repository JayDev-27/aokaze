const edits = (window.edits = [
  0, 2.5, 6, 8, 11.5, 14, 16, 18, 20, 22.5, 24.5, 26, 27.5, 29, 32, 34, 36, 39, 41, 43, 45, 48, 50.5,
  53, 56,
])
let sec,
  u,
  s,
  prev = -1
window.recordFrame = (i) => {
  sec = i / 30
  s = edits.findIndex((e) => e > sec) - 1
  u = (sec - edits[s]) / (edits[s + 1] - edits[s])
  elapsed = sec + 4 - 1 / 30
  last = ((i + 10) * 1000) / 30
  dirty = true
  draw(((i + 11) * 1000) / 30)
  prev = s
  return canvas.toDataURL('image/jpeg', 0.965).split(',')[1]
}
function direct() {
  const male = (s >= 8 && s <= 12) || s === 20 || s === 19
  if (yuna !== party[+male]) changePlayer()
  if (s !== prev) {
    $('#light').value = [0, 5, 6, 7, 12, 19, 20, 21].includes(s)
      ? '17.8'
      : [22, 23].includes(s)
        ? '23'
        : '12'
    $('#light').onchange()
    $('#weather').value = s === 10 ? 'snow' : [2, 16, 17, 18].includes(s) ? 'bloom' : 'sun'
    $('#weather').onchange()
    if (s === 2) yuna.emote(0)
    if (s === 19)
      for (let item of quest.items.slice(0, 5)) quest.update(elapsed, v(item.x, item.y, item.z))
  }
  function shot(x, y, z, a, b, c, f = 53) {
    camera.position.set(x, y, z)
    camera.lookAt(a, b, c)
    camera.fov = f
    camera.updateProjectionMatrix()
  }
  function at(x, z, a = 0, h = ground(x, z)) {
    p.set(x, h, z)
    yuna.root.rotation.y = a
  }
  onGround = true
  swimming = glide = false
  speed = 0
  climb = null
  yuna.root.visible = true
  if ([0, 21, 22].includes(s)) {
    const blue = s === 22,
      head = patrol(elapsed, 0, blue),
      out = v(head.x + 39, 0, head.z + 100).normalize(),
      direction = patrol(elapsed, -0.5, blue).sub(head).normalize(),
      progress = 0.05 + 0.77 * u
    at(-39, -86, 0, 26)
    yuna.root.visible = false
    const eye = head
      .clone()
      .addScaledVector(out, 4.8 + progress * 14)
      .addScaledVector(direction, 10.8 - 14 * progress)
    eye.y += 1.7 + 2.5 * progress
    head.addScaledVector(direction, 1 - progress * 4)
    shot(...eye.toArray(), ...head.toArray(), 54)
  } else if (s === 1 || s === 23) {
    at(-39, -86, 0, 26)
    yuna.root.visible = false
    if (s === 1) shot(-62 + 26 * u, 48 - 8 * u, -30 - 14 * u, -39, 41, -100, 51)
    else shot(-46 + 8 * u, 45 + 3 * u, -37 + 3 * u, -39, 55, -100, 55)
  } else if (s === 8) {
    // Rear tracking shot, looking across the bridge towards the floating islands.
    at(1.4 - 1.1 * u, 30 - 14 * u, 0.08, 12.4 - 3.1 * u)
    onGround = false
    glide = true
    speed = 6
    shot(p.x + 2.5 - 3.6 * u, p.y + 3.05, p.z + 6.65, p.x, p.y + 0.55, p.z - 1.5, 56)
  } else if (s === 2) {
    at(0, 42, pi)
    shot(-1.35 + 2.1 * u, p.y + 1.48, 44.91 - 0.45 * u, 0.07, p.y + 1.23, 42, 34)
  } else if (s === 3 || s === 4 || s === 19) {
    const z = s === 3 ? 41 - 14 * u : s === 4 ? 12 - 13 * u : -28.8 - 8.9 * u,
      x = s === 3 ? 3.8 * sin((42 - z) * 0.133) : s === 19 ? 2.45 * (1 - u) : 0
    at(x, z, s === 3 ? -0.5 * cos((42 - z) * 0.133) : s === 19 ? 2.45 * (1 - u) : 0)
    speed = s === 3 ? 4 : 5
    shot(
      x + (s === 19 ? 2.1 : 0.92 - u),
      p.y + (s === 19 ? 3.01 : 2.36),
      z + 5.47,
      x,
      p.y + 1.36,
      z - 0.95,
      58,
    )
  } else if (s === 5) {
    const a = 0.155 * elapsed - 12.5 * 0.37,
      x = -12.5 + 3.4 * cos(a),
      z = 17 + 4.1 * sin(a)
    at(x, z, 0, -4)
    yuna.root.visible = false
    shot(x - 3 + 2 * u, 1.14, z + 4.9, x, 0.4, z, 35)
  } else if (s === 6 || s === 7) {
    const h = halls.find((h) => h.x === 18 && h.z === 15),
      y = h.y
    at(17.8, 16, 0, y + 0.402 + (s === 7 ? 4.14 : 0))
    yuna.root.visible = false
    if (s === 6) shot(17.44 + u, y + 1.83 + 0.45 * u, 17.68 - 0.68 * u, 18.27, y + 2.37, 14.18, 72)
    else shot(16.26 + 1.1 * u, y + 5.94, 15.74 - 0.22 * u, 16.76, y + 5.59, 12.85, 37)
  } else if (s >= 9 && s <= 12) {
    let i = [3, 0, 6, 7][s - 9],
      [x, z] = locate(i),
      a = -i * step
    at(x, z, a)
    shot(
      x + sin(a - 0.35 + 0.57 * u) * 5.45,
      p.y + 2.14,
      z + cos(a - 0.35 + 0.57 * u) * 5.45,
      x,
      p.y + 1.33,
      z,
      60,
    )
  } else if (s === 13 || s === 14) {
    at(s === 13 ? -19 : -26, s === 13 ? 24 - 6 * u : 10 - 4 * u, 0, s === 13 ? -5.25 : -9.65)
    swimming = true
    onGround = false
    speed = 2
    shot(p.x - 1.5 + 2 * u, p.y + 1.95, p.z + 4.4, p.x, p.y + 1.03, p.z, 62)
    if (s === 14) {
      yuna.root.visible = false
      shot(-15.86 - 2.83 * u, -6.12 - 0.4 * u, 23.14 - 0.22 * u, -20, -9.19, 16.4, 58)
    }
  } else if (s === 15) {
    const f = cascades[0],
      H = 11 + 13 * u,
      d = 18.46 + 3.78 * Math.sqrt((26 - H) / 26)
    at(f.x + f.dx * d, f.z + f.dz * d, f.angle, H)
    onGround = false
    climb = f
    speed = 3
    shot(p.x + f.dx * 6 + 3 * u, H + 1.55, p.z + f.dz * 6, p.x, H + 2, p.z, 66)
  } else if (s === 16) {
    at(-113.9, -10.6, -0.095, 2.75)
    shot(-120 + 9 * u, 6.2 - 1.9 * u, 0.2 - 3 * u, -113, 7.7, -15, 64)
  } else if (s === 17) {
    at(-115.6, -17.7, 0, 2.75)
    yuna.root.visible = false
    shot(-115 + 6 * u, 4.79 - 0.86 * u, -12.72, -112, 4.05, -17.8, 43)
  } else if (s === 18) {
    at(-116.37, -14.57, 1, 2.75)
    yuna.root.visible = false
    if (u > 0.27) $('#chest').click()
    shot(-118.47 + u * 1.19, 4.11 + 0.69 * u, -12.97 - 0.38 * u, -117.72, 3.32 + 0.1 * u, -15.7, 35)
  } else if (s === 20) {
    at(-26 - 10 * u, -55 - 24 * u, 0.4, 34 - 3 * u)
    glide = true
    onGround = false
    speed = 7
    shot(p.x + 1.9 + u, p.y + 2.79, p.z + 6.83, p.x - 1, p.y + 1.47, p.z - 2, 60)
  }
  quest.update(elapsed, p)
}
