import { sin, cos, lerp, smooth, tau } from './core.js'

// Shoulder pitch and opening, elbow flexion and wrist pitch in radians.
// One loop runs from fingertip entry through catch, push and recovery.
// Opening the shoulder past 90 degrees brings the arm above the head.
const crawl = [
  [-0.14, 2.88, 0.15, 0.13],
  [-0.64, 2.48, 0.45, 0.22],
  [0.29, 1.52, 1.04, 0.13],
  [0.62, 0.78, 0.65, -0.08],
  [0.04, 0.43, 0.16, -0.15],
  [-0.91, 0.98, 1.06, -0.21],
  [-0.53, 1.89, 1.26, -0.12],
  [0.18, 2.59, 0.56, 0.05],
]
// Underwater, stay long through the kick, then sweep out and fold the
// forearms under the shoulders before extending into the next glide.
const sweep = [
  [-0.14, 2.92, 0.12, 0.05],
  [-0.13, 2.91, 0.12, 0.04],
  [-0.35, 2.63, 0.28, 0.19],
  [-0.18, 1.93, 0.67, 0.24],
  [0.37, 1.03, 0.74, 0.12],
  [0.52, 0.58, 0.49, -0.08],
  [0.99, 0.81, 1.38, -0.23],
  [0.36, 2.34, 0.95, -0.08],
]
function sample(track, phase, axis) {
  const f = phase * track.length
  const k = Math.floor(f),
    u = f - k
  const n = track.length
  const a = track[(k + n - 1) % n][axis],
    b = track[k % n][axis]
  const c = track[(k + 1) % n][axis],
    d = track[(k + 2) % n][axis]
  return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)))
}

export function aquatics(male, body, chest, head, arms, legs) {
  let wet = 0,
    wall = 0,
    depth = 0,
    drive = 0,
    slope = 0,
    crest = 0
  let cycle = 0,
    pull = 0
  const stature = body.parent.scale.y
  function step(dt, speed, swim, submerged, climbing, bank, velocity, remaining, afloat) {
    if (!swim && !climbing && wet < 0.0001) return 0
    const ease = 1 - Math.exp(-dt * 12)
    wet = lerp(wet, swim ? afloat : Number(climbing), ease)
    if (swim || climbing) {
      wall = lerp(wall, Number(climbing), ease)
      depth = lerp(depth, submerged, ease)
      drive = lerp(drive, smooth(0.04, 3.5, Math.hypot(speed, velocity)), ease)
      slope = lerp(slope, swim ? Math.atan2(velocity, 1.65 + speed) : 0, ease)
      crest = climbing ? smooth(2.1, 0.25, remaining) : 0
    }
    const rate = 0.43 + 0.31 * drive + 0.05 * Math.min(6.3, speed) - 0.21 * depth * drive
    cycle = (cycle + dt * rate * (male ? 0.94 : 1)) % 1
    // The falls carry the player upwards. Match the pull cadence to actual
    // distance gained, including the slower final approach to the lip.
    if (climbing) pull = (pull + (dt * velocity) / (4.85 * stature)) % 1
    const a = cycle * tau,
      b = pull * tau
    const roll = sin(a - 0.55) * drive * (1 - depth)
    const surge = sin(a * 2 - 0.9)
    const tuck = sin(a - 1.02)
    const mix = (rest, surface, deep, climb) =>
      lerp(lerp(rest, lerp(surface, deep, depth), drive), climb, wall)
    const pose = (bone, x, y, z) => {
      const r = bone.rotation
      r.set(lerp(r.x, x, wet), lerp(r.y, y, wet), lerp(r.z, z, wet))
    }
    const lean = mix(
      -0.26 - 0.33 * depth + 0.042 * sin(a),
      -1.05 + 0.044 * surge,
      -1.43 + 0.089 * tuck + 0.87 * slope,
      -0.064 - 0.19 * crest,
    )
    const arch = mix(
      0.04,
      0.125 + 0.028 * surge,
      0.046 + 0.084 * sin(a + 0.42),
      -0.087 - 0.038 * cos(2 * b) - 0.16 * crest,
    )
    const rock = 0.17 * roll + 0.043 * sin(a) + 0.18 * bank
    pose(body, lean, lerp(rock, 0.095 * sin(b), wall), lerp(0.095 * bank, 0.055 * cos(b), wall))
    pose(
      chest,
      arch,
      lerp(0.21 * roll + 0.038 * sin(a + 0.47), -0.205 * sin(b + 0.36), wall),
      lerp(0.053 * bank, 0.1 * cos(b), wall),
    )
    pose(
      head,
      mix(0.24 + 0.12 * depth, 0.785, 0.54 - 0.14 * slope, 0.57 - 0.21 * crest) + 0.023 * cos(a),
      lerp(-0.23 * roll + 0.23 * bank, 0.081 * cos(b + 0.53), wall),
      lerp(-0.098 * roll, -0.06 * cos(b), wall),
    )
    // Keep the mouth above the waves during the surface catch, accounting
    // for both characters' scales. Move the pivot back to the hips at depth.
    const surfaceY = (1.404 + 0.027 * surge) / stature - 0.65 * cos(lean + arch)
    const floatY = lerp(surfaceY, 0.96 + 0.04 * sin(a), depth)
    body.position.y = lerp(
      body.position.y,
      lerp(floatY, 0.94 - 0.032 * cos(2 * b) + 0.1 * crest, wall),
      wet,
    )
    body.position.x = lerp(body.position.x, lerp(0.023 * roll, 0.052 * cos(b - 0.51), wall), wet)
    for (const [arm, elbow, i, hand] of arms) {
      const phase = cycle + (i > 0 ? 0 : 0.5)
      const scull = sin(a + i * 0.39)
      const stroke = (axis, rest, climb) =>
        mix(rest, sample(crawl, phase, axis), sample(sweep, cycle, axis), climb)
      // Two-link reach. Keep a planted wrist close to the stream while
      // bringing the recovering hand in towards the rib cage.
      const lift = i * cos(b),
        recover = Math.max(0, -i * sin(b))
      const up = lerp(0.102 + 0.266 * lift, -0.154, crest)
      const reach = 0.332 - 0.096 * recover + 0.038 * crest
      const bend = Math.acos((up * up + reach * reach - 0.264 ** 2 - 0.25 ** 2) / (2 * 0.264 * 0.25))
      const raise = Math.atan2(reach, -up) - Math.atan2(0.25 * sin(bend), 0.264 + 0.25 * cos(bend))
      pose(
        arm,
        stroke(0, 0.56 + 0.39 * scull, raise),
        0,
        i * stroke(1, 1.09 + 0.34 * cos(a), 0.22 + 0.36 * recover),
      )
      pose(elbow, stroke(2, 0.54 - 0.21 * scull, bend), 0, 0)
      pose(
        hand,
        stroke(3, -0.24 * cos(a), -0.39 + 0.17 * lift),
        i * mix(0.95, 1.23 + 0.24 * i * sin(a), 1.28, 1.51),
        0,
      )
    }
    for (const [leg, knee, i, ankle] of legs) {
      const beat = i * sin(2 * a),
        fold = 0.5 + 0.5 * i * cos(2 * a)
      const plant = 0.5 - 0.5 * i * cos(b - 0.37)
      const high = lerp(plant, i > 0 ? 1 : 0, crest)
      const coil = smooth(-0.6, 0.98, sin(a - 2.36))
      pose(
        leg,
        mix(
          0.41 + 0.29 * i * sin(a),
          0.11 + 0.25 * beat,
          0.035 + 0.23 * sin(a - 1.74) + 0.28 * coil,
          0.23 + 1.04 * high,
        ),
        0,
        i * mix(0.24 + 0.11 * i * cos(a), 0.068, 0.079 + 0.23 * coil, 0.125 + 0.16 * high),
      )
      knee.rotation.x = lerp(
        knee.rotation.x,
        mix(-0.76 - 0.32 * i * cos(a), -0.106 - 0.37 * fold, -0.11 - 0.8 * coil, -0.24 - 1.17 * high),
        wet,
      )
      pose(
        ankle,
        mix(-0.36, -0.68 + 0.13 * beat, -0.73 + 0.41 * coil, -0.22 + 0.18 * high),
        -i * (0.08 + 0.18 * depth * coil),
        0,
      )
    }
    return wet * (1 - wall) * (0.55 + 0.45 * depth)
  }
  return { step }
}
