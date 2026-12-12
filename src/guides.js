import { T, scene, cos, sin, pi, solids, hypot, paint, mesh } from './core.js'
import { ground } from './land.js'
import { makeYuna } from './yuna.js'
import { $, say } from './quest.js'
import { chime } from './audio.js'
export function guides(quest, shadow) {
  const button = $('#talk')
  const sign = paint(128, 128, (c) => {
    c.fillStyle = '#fffbe9'
    c.beginPath()
    c.roundRect(8, 16, 112, 78, 34)
    c.fill()
    c.beginPath()
    c.moveTo(46, 91)
    c.lineTo(35, 114)
    c.lineTo(84, 87)
    c.fill()
    c.fillStyle = '#18435a'
    for (let x of [36, 64, 92]) {
      c.beginPath()
      c.arc(x, 55, 7, 0, 7)
      c.fill()
    }
  })
  let cast = [
    [
      1,
      1.51,
      19.3,
      'Mio',
      [
        'A paper bird rests above the stairs east of the bridge.',
        'Look for the gold diamonds on your map.',
        'Jump twice to open your wings. Try it on the hill!',
        'The north gate is just beyond the bridge.',
      ],
    ],
    [
      2,
      6.68,
      -19,
      'Sora',
      [
        'I saw a sigil on the eastern ridge above the lake.',
        'A sigil is tucked between the western shrines.',
        'All five sigils open the north gate.',
      ],
    ],
  ].map(([style, x, z, name, lines]) => {
    let character = makeYuna(style),
      g = character.root,
      h = ground(x, z)
    g.position.set(x, h, z)
    g.rotation.y = pi
    g.scale.setScalar(style === 1 ? 0.938 : 1.035)
    let icon = new T.Sprite(new T.SpriteMaterial({ map: sign, depthWrite: false }))
    icon.position.set(x, h + 2.39, z)
    icon.scale.setScalar(0.35)
    scene.add(icon)
    let s = shadow.clone()
    s.position.set(x, h + 0.04, z)
    scene.add(s)
    s.material = s.material.clone()
    s.material.opacity = 0.69
    s.rotation.x = -pi / 2 + Math.atan((ground(x, z - 0.16) - ground(x, z + 0.16)) / 0.32)
    solids.push([x, z, 0.235, h + 1.7])
    return { g, character, icon, lines, name, idx: 0 }
  })
  let near
  button.onclick = () => {
    if (!near) return
    near.character.emote(near.name === 'Mio' ? 0 : 1)
    const line = quest.won
      ? 'Hold jump in flight to climb above the clouds.'
      : quest.count === 5
        ? 'The north gate is shining. Your ride is here!'
        : near.lines[near.idx++ % near.lines.length]
    say(near.name + '  ·  ' + line, 4100)
    chime()
  }
  return (p, t, dt) => {
    near = null
    for (let [i, n] of cast.entries()) {
      let d = n.g.position.distanceTo(p)
      n.g.visible = d < 36
      n.icon.visible = d < 14
      if (d >= 36) continue
      if (d < 2.9) near = n
      let a = d < 6 ? Math.atan2(n.g.position.x - p.x, n.g.position.z - p.z) : pi
      let delta = a - n.g.rotation.y
      n.g.rotation.y += Math.atan2(sin(delta), cos(delta)) * dt * 4
      n.icon.position.y = n.g.position.y + 2.37 + 0.045 * sin(t * 2)
      n.character.update(t + i * 2, dt, 0, false, false)
    }
    button.hidden = !near
    if (near && button.dataset.name !== near.name) {
      button.innerHTML = '<kbd>E</kbd> Talk to ' + near.name
      button.dataset.name = near.name
    }
  }
}
