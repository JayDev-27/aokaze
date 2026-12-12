import { T, v, mesh, paint, sat } from './core.js'
import { snow, wet } from './climate.js'
import { pools, puddleAt } from './puddles.js'
import { region } from './range.js'
import { trail, soil, height } from './land.js'
import { onDeck } from './water.js'
import { footstep } from './audio.js'

export function surfaceAt(p, up, sheltered) {
  if (sheltered) return 'wood'
  if (snow.value > 0.35 || region(p.x, p.z) === 0) return 'snow'
  if (onDeck(p.x, p.z, p.y)) return 'wood'
  if (p.y > 0.02 && puddleAt(p.x, p.z, up) > 0.38) return 'puddle'
  return trail(p.x, p.z) > 0.55 ? 'grass' : 'dirt'
}

// Heel, arch and alternating tread blocks. The pale lip catches light on
// the high side of each depression in snow.
function sole(powder) {
  return paint(80, 144, (c) => {
    function boot() {
      c.beginPath()
      c.ellipse(40, 42, 29, 38, 0, 0, Math.PI * 2)
      c.roundRect(19, 87, 42, 46, 11)
      c.fill()
    }
    if (powder) {
      c.translate(0, 4)
      c.fillStyle = '#ffffff'
      boot()
      c.translate(0, -4)
    }
    c.fillStyle = powder ? '#7285ab' : '#42322c'
    boot()
    c.clip()
    c.lineWidth = 6
    c.strokeStyle = powder ? '#45567a' : '#251c16'
    for (let y = 8; y < 144; y += 15) {
      c.beginPath()
      c.moveTo(12, y)
      c.lineTo(40, y + 9)
      c.lineTo(68, y)
      c.stroke()
    }
  })
}

export function footprints(floor, kick) {
  function contactHeight(x, z) {
    const level = floor(x, z)
    // Where the walking surface is the terrain itself, follow the
    // rendered triangles, which can differ from the analytical slope.
    return level === height(x, z) ? soil(x, z) : level
  }
  const shape = new T.PlaneGeometry(0.197, 0.343)
  const stamps = [sole(false), sole(true)]
  const pool = Array.from({ length: 36 }, () => {
    const mark = mesh(
      shape,
      new T.MeshBasicMaterial({
        map: stamps[0],
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    )
    mark.name = 'Boot'
    mark.layers.set(1)
    mark.visible = false
    return mark
  })
  const boot = v(),
    normal = v(),
    up = v(0, 1, 0)
  let next = 0,
    soleWet = 0,
    previous
  return (hero, t, dt, grounded, speed, sheltered, swimming) => {
    if (!dt) return
    if (hero !== previous) soleWet = 0
    previous = hero
    soleWet = swimming ? 1 : Math.max(0, soleWet - dt * 0.26)
    const strike = hero.strike
    if (grounded && strike) {
      const landing = strike === 2
      const force = landing ? 1.25 : 0.61 + 0.5 * sat(speed / 8)
      for (const i of [-1, 1]) {
        if (!landing && strike !== i) continue
        const ankle = hero.contacts[i < 0 ? 3 : 4]
        ankle.updateWorldMatrix(true, false)
        boot.set(0, -0.063, -0.064).applyMatrix4(ankle.matrixWorld)
        const { x, z } = boot
        boot.y = contactHeight(x, z) + 0.012
        if (Math.abs(boot.y - hero.root.position.y) > 0.53) continue
        normal
          .set(
            contactHeight(x - 0.09, z) - contactHeight(x + 0.09, z),
            0.18,
            contactHeight(x, z - 0.09) - contactHeight(x, z + 0.09),
          )
          .normalize()
        const surface = surfaceAt(boot, normal.y, sheltered)
        if (!landing || i === -1) footstep(surface, force)
        kick(boot, surface, force)
        if (surface === 'puddle') {
          soleWet = 1
          continue
        }
        const powder = surface === 'snow'
        const damp = Math.max(soleWet, sheltered ? 0 : Math.max(wet.value * 0.59, pools.value * 0.36))
        if (!powder && damp < 0.1) continue
        const mark = pool[next++ % pool.length]
        mark.material.map = stamps[Number(powder)]
        mark.position.copy(boot)
        mark.quaternion.setFromUnitVectors(up, normal)
        mark.rotateY(hero.root.rotation.y - i * 0.064)
        mark.rotateX(-Math.PI / 2)
        mark.userData = {
          time: t,
          seasonal: powder && region(x, z) !== 0,
          life: powder ? 15 : 5,
          alpha: powder ? 0.77 : 0.64 * damp,
        }
        mark.visible = true
      }
    }
    for (const m of pool)
      if (m.visible) {
        const { time, life, alpha, seasonal } = m.userData
        const cover = seasonal ? sat(snow.value * 1.7) : 1
        m.material.opacity = alpha * cover * sat(1 - (t - time) / life)
        m.visible = m.material.opacity > 0.005
      }
  }
}
