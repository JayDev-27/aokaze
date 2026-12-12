import { lerp, sat, sin, cos, smooth, pi } from './core.js'
export const emotes = ['Wave', 'Bow', 'Cheer', 'Salute', 'Dance', 'Sky dance']
export function gestureRig(body, chest, head, arms) {
  let action = -1,
    time = 0,
    weight = 0,
    spin = 0,
    petHeight = 1
  return {
    get action() {
      return action
    },
    get spin() {
      return spin
    },
    get time() {
      return time
    },
    get weight() {
      return weight
    },
    play(id, h = 1) {
      petHeight = h
      action = id
      time = 0
    },
    step(dt, moving, swimming = false) {
      if (moving && !(swimming && (action === 0 || action === 6))) action = -1
      time += dt
      const t = time,
        a = action,
        life = a === 4 || a === 5 ? 5.5 : 3.1
      if (t > life) action = -1
      const mix = action < 0 ? 0 : smooth(0, 0.37, t) * smooth(life, life - 0.43, t)
      weight = mix
      const beat = sin(6 * t)
      spin = 0
      const reach = smooth(0.39, 1.15, t) * smooth(3.05, 2.52, t) * Number(action === 6)
      const low = 1 - smooth(0.48, 1.96, petHeight)
      if (a === 6) {
        chest.rotation.x -= (0.28 + low * 0.59) * reach
        head.rotation.x -= 0.17 * reach
        const crouch = low * 0.29 * reach
        body.position.y -= crouch
        body.position.z += 0.037 * reach
      }
      if (a === 1) {
        chest.rotation.x -= 0.81 * mix
        head.rotation.x -= 0.14 * mix
        body.position.y -= 0.038 * mix
        body.position.z += 0.021 * mix
      }
      if (a === 0 || a === 3) head.rotation.z += mix * (a === 0 ? 0.11 : -0.08)
      if (a === 2) body.position.y -= mix * 0.052 * cos(5 * t) ** 2
      if (a === 4 || a === 5) {
        chest.rotation.z += mix * 0.16 * beat
        head.rotation.z -= mix * 0.15 * beat
        chest.rotation.y += mix * 0.32 * cos(6 * t)
        body.position.y -= mix * 0.047 * (1 - beat ** 2)
        body.position.x -= mix * 0.063 * beat
        spin = 2 * pi * (a === 5 ? 2 : 1) * smooth(0.68, life - 0.75, t)
        body.rotation.y += spin
      }
      for (const [arm, elbow, i, hand, fingers] of arms) {
        let spread = 0.32,
          lift = 0.056,
          bend = 0.22,
          turn = 0,
          wrist = 0,
          twist = 0.31,
          open = 0.14
        if (a === 6 && i === 1) {
          spread = 0.155
          lift = 1.95 - 0.54 * low + 0.093 * sin(t * 9)
          bend = 0.28 + 0.19 * cos(t * 9)
          twist = 1.55
          wrist = -0.32 + 0.18 * sin(t * 9)
          open = 0.85
        } else if (a === 0 && i === 1) {
          spread = 1.25
          turn = 1.37 + 0.39 * beat
          lift = 0.32
          wrist = 0.3 * sin(t * 9)
          twist = 1.32
          open = 1
        } else if (a === 1) {
          spread = 0.34
          lift = 0.83
          bend = 0.09
          turn = 0.025
        } else if (a === 2) {
          spread = 2.46 + 0.24 * beat
          lift = 0.13
          turn = 0.3
          wrist = 0.16 * beat
          open = 0.83
        } else if (a === 3 && i === 1) {
          spread = 1.45
          lift = 0.1
          turn = 1.98
          bend = 0.39
          twist = 1.51
          wrist = 0.48
        } else if (a === 4 || a === 5) {
          spread = 1.33 + i * 0.76 * beat
          lift = 0.36 * cos(6 * t)
          turn = 0.47 + 0.45 * cos(6 * t)
          twist = 1.48
          wrist = 0.4 * sin(6 * t + i)
          open = 0.95
        }
        arm.rotation.z = lerp(arm.rotation.z, i * spread, mix)
        arm.rotation.x = lerp(arm.rotation.x, lift, mix)
        elbow.rotation.x = lerp(elbow.rotation.x, bend, mix)
        elbow.rotation.z = i * turn * mix
        hand.rotation.y = lerp(hand.rotation.y, i * twist, mix)
        hand.rotation.x = lerp(hand.rotation.x, wrist, mix)
        for (let j = 0; j < fingers.length; j++) {
          fingers[j].rotation.x = (1.5 - j) * 0.12 * open * mix
          fingers[j].rotation.z = -i * (0.15 + 0.065 * sin(t * 2 + j)) * (1 - open * mix)
        }
      }
    },
  }
}
