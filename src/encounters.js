import { avoidAnimals } from './habitat.js'
import { T, paint, scene, sin, smooth } from './core.js'
import { $, say } from './quest.js'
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
  const actions = $('#petActions'),
    pet = $('#pet'),
    follow = $('#follow'),
    release = $('#companion')
  let companion = null,
    petting = false,
    petListener = () => {}
  function setCompanion(next) {
    if (companion) companion.userData.released = true
    companion = next
    release.hidden = !next
    if (next) {
      next.userData.released = false
      release.querySelector('span').textContent = next.userData.name
      say(
        'The ' +
          next.userData.name +
          (next.userData.bird ? ' will follow you in water' : ' is following you'),
      )
    }
  }
  release.onclick = () => {
    if (companion) say('Farewell, ' + companion.userData.name + '!')
    setCompanion(null)
  }
  follow.onclick = () => {
    if (!closest || actions.hidden) return
    if (closest === companion) release.click()
    else setCompanion(closest)
    actions.hidden = true
    chime()
  }
  let stag, stagDist
  let closest,
    distance,
    active,
    start = -Infinity,
    player,
    time
  button.onclick = () => interact(false)
  pet.onclick = () => interact(true)
  function interact(stroke) {
    if (actions.hidden || !closest) return
    petting = stroke
    stopMoving()
    active = closest
    start = time
    actions.hidden = true
    const { x, z } = player.root.position
    player.root.rotation.y = Math.atan2(x - active.position.x, z - active.position.z)
    if (stroke) {
      player.emote(6, active.userData.height)
      petListener(active.userData.species)
    } else player.emote(active.userData.bow ? 1 : 0)
    chime()
  }
  return {
    stag() {
      return stag
    },
    onPet(fn) {
      petListener = fn
    },
    reset() {
      setCompanion(null)
      active = null
    },
    follows(root) {
      return root === companion
    },
    petting(root) {
      return petting && root === active
    },
    move(p, x, z) {
      return avoidAnimals(p, x, z, contacts)
    },
    greeting(root) {
      return root === active
    },
    begin(hero, t, enabled) {
      contacts.length = 0
      if (
        active &&
        (t - start >= (petting ? 3.05 : 2.32) ||
          hero !== player ||
          hero.root.position.distanceTo(active.position) > 3.6)
      )
        active = null
      stag = null
      stagDist = Infinity
      closest = null
      distance = enabled && !active ? 2.95 : 0
      time = t
      player = hero
    },
    visit(root, species, h) {
      const data = root.userData
      const p = player.root.position
      const bird = typeof species === 'string'
      const d = root.position.distanceTo(p)
      if (species === 2 && d < stagDist) {
        stag = root.position
        stagDist = d
      }
      if (d < 4) contacts.push(root)
      const priority = d + (root === companion ? 0.6 : 0)
      if (priority < distance && Math.abs(root.position.y - p.y) < (bird ? 1.52 : 1.1)) {
        closest = root
        distance = priority
        data.species = species
        data.bird = bird
        data.name = bird ? species : names[species]
        data.bow = species === 2 || species === 3
        data.height = h
      }
      if (root !== active) return 0
      const age = time - start - (petting ? 0.67 : 0)
      const amount = smooth(0, 0.26, age) * smooth(2.32, 1.72, age)
      heart.position.copy(root.position)
      heart.position.y += data.height + 0.22 + age * 0.24
      heart.scale.setScalar(amount * (0.31 + 0.045 * sin(11 * age)))
      return amount
    },
    show(available, moving) {
      heart.visible = !!active && active.visible
      actions.hidden = !available || !closest || (closest === companion && moving)
      if (!actions.hidden)
        follow.lastChild.nodeValue = closest === companion ? 'Stay here' : 'Follow me'
      if (!actions.hidden && button.dataset.name !== closest.userData.name) {
        const { name, bow } = closest.userData
        button.dataset.name = name
        pet.querySelector('span').textContent = 'Pet ' + name
        button.querySelector('span').textContent = bow ? 'Bow' : 'Wave'
      }
    },
  }
}
