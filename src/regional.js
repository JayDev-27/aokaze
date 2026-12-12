import { T, Batch, scene, group, mesh, sin, cos, pi, hypot } from './core.js'
import { sites, createLodge } from './lodges.js'
import { trials, journal } from './trials.js'
import { locate, rangeHeight, step, region } from './range.js'
import { $, say } from './quest.js'
import { chime } from './audio.js'

const gold = 0xf3b958,
  wood = 0x703827,
  slate = 0x48415b
const hoop = new T.TorusGeometry(1, 0.056, 7, 32)
const ball = new T.SphereGeometry(1, 14, 9)
const fire = new T.MeshBasicMaterial({ color: 0xffaa31 })
const shine = new T.MeshBasicMaterial({ color: 0xffe68f })
function fixture(i, n) {
  const [x, z] = locate(
    i,
    ...[
      [202, -8],
      [191, -4],
      [202, 8],
    ][n],
  )
  const y = rangeHeight(x, z),
    g = group(scene, x, y, z)
  g.rotation.y = -i * step
  const b = new Batch()
  let flame, mirror
  if (i === 4) {
    b.put(hoop, 0, 1.26, 0, 1.63, 1.63, 1.63, gold)
    for (const s of [-1, 1]) {
      b.rod(1.55 * s, -0.62, 0, s * 1.55, 3, 0, 0.065, wood)
      for (let k = 0; k < 6; k++)
        b.box(
          s * (1.63 + 0.14 * k),
          2.77 + 0.1 * sin(k),
          0,
          0.15,
          0.48 - 0.055 * k,
          0.04,
          k === 0 ? gold : 0xe24127,
        )
    }
  } else if (i === 3 || (i === 5 && n !== 0)) {
    for (let k = 0; k < 12; k++) {
      const a = k * 2.4,
        r = 0.17 + 0.34 * Math.abs(sin(k * 9)),
        u = r * sin(a),
        w = r * cos(a),
        h = 0.34 + 0.29 * cos(k * 19) ** 2
      if (i === 3) {
        b.rod(u, -0.22, w, u, h, w, 0.074, 0xffe1bc, 0.69)
        b.put(ball, u, h, w, 0.21, 0.135, 0.21, 0xd33329)
        for (let j = 0; j < 4; j++)
          b.rock(
            u + 0.112 * sin(j * 1.57),
            h + 0.107,
            w + 0.112 * cos(j * 1.57),
            0.034,
            0.03,
            0.04,
            0xffecca,
          )
      } else {
        b.rod(0, -0.19, 0, u, h, w, 0.022, wood)
        for (let j = 0; j < 5; j++)
          b.rock(
            u + 0.11 * sin(j * 1.257),
            h,
            w + 0.11 * cos(j * 1.257),
            0.08,
            0.06,
            0.147,
            n === 1 ? 0x79af38 : 0xff93b8,
            j * 1.257,
            0.43,
          )
        b.rock(u, h + 0.04, w, 0.066, 0.044, 0.066, gold)
      }
    }
  } else if (i === 5 || (i === 7 && n === 1)) {
    b.rod(0, -0.44, 0, 0, 0.49, 0, 0.77, slate, 1, 16)
    b.rod(0, 0.48, 0, 0, 0.55, 0, 0.71, 0x5bcee5, 1, 16)
    b.put(hoop, 0, 0.55, 0, 0.77, 0.77, 0.77, gold, 0, pi / 2)
    for (const s of [-1, 1]) b.rod(0.72 * s, 0.16, 0, 0.72 * s, 1.8, 0, 0.057, wood)
    b.box(0, 1.8, 0, 1.84, 0.11, 0.13, wood)
    b.rod(0, 1.8, 0, 0, 1, 0, 0.022, gold)
    b.rod(0, 0.74, 0, 0, 1, 0, 0.15, wood, 1.35)
  } else if (i === 7 && n === 0) {
    for (let j = 0; j < 9; j++)
      b.rock(
        0.44 * sin(j * 2.4),
        0.12,
        0.44 * cos(j * 2.4),
        0.27,
        0.32 + 0.47 * sin(j) ** 2,
        0.27,
        j % 2 ? 0xdf6425 : slate,
        j,
        0.25,
      )
  } else if (i === 1) {
    for (const s of [-1, 1]) b.rod(s * 0.63, -0.39, 0, s * 0.63, 2.1, 0, 0.085, wood)
    b.box(0, 2.01, 0, 1.78, 0.16, 0.25, slate)
    b.rod(0, 2, 0, 0, 1.53, 0, 0.047, gold)
    b.rod(0, 0.86 + 0.18 * n, 0, 0, 1.63, 0, 0.44, gold, 0.47, 16)
    b.put(hoop, 0, 0.86 + 0.18 * n, 0, 0.45, 0.45, 0.45, wood, 0, pi / 2)
    b.put(ball, 0, 0.79 + 0.18 * n, 0, 0.11, 0.11, 0.11, slate)
  } else {
    b.rod(0, -0.36, 0, 0, 0.16, 0, 0.43, slate)
    b.rod(0, 0.16, 0, 0, 1.04, 0, 0.2, wood, 0.71)
    for (const h of [0.27, 0.85]) b.rod(0, h, 0, 0, h + 0.067, 0, 0.22, gold)
    if (i === 6) {
      mirror = group(g, 0, 1.48, 0)
      const frame = new Batch()
      frame.put(hoop, 0, 0, 0, 0.54, 0.54, 0.54, gold)
      frame.put(ball, 0, 0, 0, 0.518, 0.518, 0.074, 0x7ce0eb)
      frame.finish(mirror)
    } else {
      b.rod(0, 0.94, 0, 0, 1.21, 0, 0.19, slate, 2.65)
      b.put(hoop, 0, 1.21, 0, 0.51, 0.51, 0.51, gold, 0, pi / 2)
      flame = mesh(new T.OctahedronGeometry(0.28), fire, g, 0, 1.38, 0)
    }
  }
  b.finish(g)
  return {
    x,
    y,
    z,
    update(active, used, t, turn) {
      g.visible = active && !(used && (i === 3 || (i === 5 && n !== 0) || (i === 7 && n === 0)))
      if (flame) {
        flame.visible = used
        flame.scale.y = 1.38 + 0.39 * sin(13 * t)
      }
      if (mirror) mirror.rotation.y = used ? 0 : ((n + 1 - turn) * pi) / 4
    },
  }
}

export function regionalQuests(encounter) {
  let storage
  try {
    storage = window.localStorage
  } catch {}
  const book = journal(storage)
  const buildings = sites.map(createLodge)
  const props = sites.map(({ i }) => (i === 2 ? [] : [0, 1, 2].map((n) => fixture(i, n))))
  const hud = $('#regional'),
    prompt = $('#regionalAction'),
    use = $('#localUse')
  const marker = group(scene)
  mesh(new T.OctahedronGeometry(0.135), shine, marker).scale.y = 1.49
  mesh(hoop, shine, marker).scale.setScalar(0.24)
  let turn = 0,
    place = -1,
    now = 0
  const destinations = document.querySelectorAll('#destinations button')
  function badges() {
    trials.forEach(({ name }, i) => {
      destinations[i].title = name + (book.done(i) ? ' ✓' : '')
      destinations[i].querySelector('b').textContent = book.done(i) ? '✓' : i + 1
    })
  }
  badges()
  function advance() {
    const i = place
    book.advance(i, now)
    turn = 0
    prompt.hidden = true
    chime(book.done(i) ? 5 : i === 1 ? [0, 0, 7, 4, 7][book.steps[i] - 1] || 0 : 2)
    if (book.done(i)) {
      badges()
      say(
        book.count === 8
          ? 'Eight seals earned · Keeper of the Isles'
          : trials[i].house + ' seal earned · ' + book.count + ' / 8',
      )
    } else if (book.steps[i] === 1)
      say(
        [
          'Light three beacons to guide the foxes home.',
          'Play the mountain song · Low, high, middle, high.',
          'Earn the trust of a stag in the pines.',
          'Find three redcaps for the field guide.',
          'Cross all three rings in 14 seconds. Start at the first ring.',
          'Find blossom, spring water and tea for the evening pot.',
          'Turn each mirror until it faces the sun.',
          'Mine ore, stoke the forge and cool the steel.',
        ][i],
      )
  }
  encounter.onPet((species) => {
    if (species === 2 && place === 2 && book.steps[2] === 1) advance()
  })
  use.onclick = () => {
    if (prompt.hidden || place < 0) return
    const n = trials[place].route[book.steps[place] - 1]
    if (place === 6 && n != null && ++turn < n + 1) {
      chime(turn)
      return
    }
    advance()
  }
  return {
    hasProgress: () => book.steps.some(Boolean),
    reset() {
      book.reset()
      turn = 0
      badges()
    },
    update(p, yaw, t, enabled, photo) {
      const i = region(p.x, p.z)
      if (i !== place) turn = 0
      now = t
      if (book.expire(i, t) && i === 4) say('Time up · Return to the first ring')
      place = i
      for (let j = 0; j < 8; j++) {
        buildings[j](p, t, book.done(j))
        if (j !== i && props[j].length === 0) continue
        const route = trials[j].route,
          k = book.steps[j] - 1
        props[j].forEach((prop, n) =>
          prop.update(i === j, route.indexOf(n) < k, t, route[k] === n ? turn : 0),
        )
      }
      hud.hidden = i < 0
      $('#goal').hidden = $('#task').hidden = i >= 0
      prompt.hidden = true
      marker.visible = false
      if (i < 0) return
      const trial = trials[i],
        site = sites[i],
        k = book.steps[i] - 1
      const title = $('#localTitle'),
        task = $('#localTask'),
        distance = $('#localDistance')
      if (title.textContent !== trial.name) title.textContent = trial.name
      if (book.done(i)) {
        task.textContent =
          book.count === 8 ? 'Keeper of the Isles  ✦  8 / 8' : 'Seal earned  ✦  ' + book.count + ' / 8'
        distance.hidden = true
        return
      }
      const n = trial.route[k],
        desk = n == null,
        stag = n === -1
      const target = desk ? site : stag ? encounter.stag() : props[i][n]
      const [sx, sz] = locate(2, 201, 1.94)
      const { x, y, z } = target || { x: sx, y: rangeHeight(sx, sz), z: sz }
      const d = hypot(p.x - x, p.z - z)
      const label = desk ? (k < 0 ? 'Read ledger' : trial.finish) : trial.actions[stag ? 0 : n]
      const progress = desk || stag ? '' : '  ' + (k + 1) + ' / ' + trial.route.length
      const status =
        (desk && d <= 1.83
          ? label
          : desk
            ? k < 0
              ? 'Enter ' + trial.house
              : 'Return to ' + trial.house
            : label) +
        progress +
        (book.deadline ? ' · ' + Math.ceil(book.deadline - t) + 's' : '')
      if (task.textContent !== status) task.textContent = status
      distance.hidden = d < 1.7
      if (!distance.hidden) {
        distance.firstElementChild.style.transform =
          'rotate(' + (Math.atan2(x - p.x, p.z - z) + yaw) + 'rad)'
        distance.lastElementChild.textContent = Math.round(d) + ' m'
      }
      marker.visible = !photo
      marker.position.set(
        x + (desk ? 1.91 * site.s : 0),
        y + (desk ? 1.64 : stag ? 2.62 : i === 4 ? 3.34 : 2.31) + 0.1 * sin(t * 3),
        z - (desk ? 1.91 * site.c : 0),
      )
      marker.rotation.y = t * 1.86
      if (!enabled || stag || Math.abs(p.y - y) > 1.2 || d > (desk ? 1.83 : i === 4 ? 1.37 : 2.13))
        return
      if (i === 4 && !desk) {
        advance()
        return
      }
      prompt.hidden = false
      use.querySelector('span').textContent = label + (i === 6 && !desk ? ' · ' + (n + 1 - turn) : '')
    },
  }
}
