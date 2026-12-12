import { avoidAnimals } from './habitat.js'
import { T, paint, scene, sin, smooth } from './core.js'
import { chime } from './audio.js'

const names = ['arctic fox', 'hare', 'stag', 'fawn', 'rabbit', 'fox', 'fennec', 'salamander']
export function encounters(button, stopMoving) {
  const heart = new T.Sprite(
    new T.SpriteMaterial({
      map: paint(96, 96, (ctx) => {
        ctx.beginPath()
        ctx.moveTo(48, 84)
        ctx.bezierCurveTo(-44, 24, 24, -12, 48, 26)
        ctx.bezierCurveTo(72, -12, 140, 24, 48, 84)
        ctx.fillStyle = '#ff577d'
        ctx.strokeStyle = '#fff1cf'
        ctx.lineWidth = 6
        ctx.fill()
        ctx.stroke()
      }),
      transparent: true,
      depthWrite: false,
    }),
  )
  heart.visible = false
  scene.add(heart)
  const contacts = []
  let closest,
    distance,
    active,
    start = -Infinity,
    player,
    time
  button.onclick = () => {
    if (button.hidden || !closest) return
    stopMoving()
    active = closest
    start = time
    button.hidden = true
    const { x, z } = player.root.position
    player.root.rotation.y = Math.atan2(x - active.position.x, z - active.position.z)
    player.emote(active.userData.bow ? 1 : 0)
    chime()
  }
  return {
    move(p, x, z) {
      return avoidAnimals(p, x, z, contacts)
    },
    greeting(root) {
      return root === active
    },
    begin(hero, t, enabled) {
      contacts.length = 0
      if (active && t - start >= 2.32) active = null
      closest = null
      distance = enabled && t - start > 2.55 ? 2.95 : 0
      time = t
      player = hero
    },
    visit(root, species, h) {
      const data = root.userData
      const p = player.root.position
      const bird = typeof species === 'string'
      const d = root.position.distanceTo(p)
      if (d < 4) contacts.push(root)
      if (d < distance && Math.abs(root.position.y - p.y) < (bird ? 1.52 : 1.1)) {
        closest = root
        distance = d
        data.name = bird ? species : names[species]
        data.bow = species === 2 || species === 3
        data.height = h
      }
      if (root !== active) return 0
      const age = time - start
      const amount = smooth(0, 0.26, age) * smooth(2.32, 1.72, age)
      heart.position.copy(root.position)
      heart.position.y += data.height + 0.22 + age * 0.24
      heart.scale.setScalar(amount * (0.31 + 0.045 * sin(11 * age)))
      return amount
    },
    show(available) {
      heart.visible = !!active && active.visible && time - start < 2.32
      button.hidden = !available || !closest
      if (!button.hidden && button.dataset.name !== closest.userData.name) {
        const { name, bow } = closest.userData
        button.dataset.name = name
        button.querySelector('span').textContent = (bow ? 'Bow to ' : 'Wave to ') + name
      }
    },
  }
}
