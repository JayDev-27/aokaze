import { T, v, lerp, smooth, sat, sin, cos, pi, tau } from './core.js'

// The contact half-angle shrinks with speed. The foot travels backwards at
// ground speed until toe-off, then takes a higher path back to heel strike.
export function gait(male) {
  let cycle = 0,
    velocity = 0,
    lead = 1,
    grounded = true,
    climbRate = 0,
    drive = 0
  const target = v(),
    worldToHip = new T.Quaternion(),
    flat = new T.Quaternion()
  const toe = new T.Euler(),
    spinAxis = v(0, 1, 0)
  const scaleZ = male ? 1.04 : 1
  const thigh = 0.441,
    shin = 0.41
  const state = { strike: 0, cycle: 0, walk: 0, move: 0, drive: 0, climb: 0, pace: 1 }
  function advance(dt, speed, jump, vertical, flight) {
    state.strike = 0
    if (dt <= 0) return state
    const change = 1 - Math.exp(-dt * 17)
    velocity = lerp(velocity, speed / scaleZ, change)
    drive = lerp(drive, Math.max(-1, Math.min(1, (speed / scaleZ - velocity) * 0.42)), change)
    climbRate = lerp(climbRate, jump ? Math.max(-1, Math.min(1, vertical / 7)) : 0, change)
    const move = smooth(0.025, 1.04, velocity)
    const walk = 1 - smooth(1.9, 3.85, velocity)
    const pace = lerp(9.5 + 0.57 * velocity, 4.61 + 1.57 * velocity, walk)
    if (grounded && jump) lead = sin(cycle) > 0 ? -1 : 1
    // Crossing the start of stance is heel strike. Use the same contact
    // half-angle as the IK solver, even if a long frame skips the instant.
    const contact = Math.min(1.65, 0.315 / Math.max(0.01, velocity / pace))
    const phase = cycle + contact
    const deltaPhase = dt * pace * move
    if (!jump && !grounded) state.strike = 2
    else if (!jump && speed > 0.28 && Math.floor(phase / pi) !== Math.floor((phase + deltaPhase) / pi))
      state.strike = Math.floor((phase + deltaPhase) / pi) % 2 === 0 ? 1 : -1
    grounded = !jump
    // Do not keep pedalling while airborne. Resume on the leading foot.
    if (!jump) cycle = (cycle + deltaPhase) % tau
    else if (vertical < 0 && flight < 0.25) cycle = lead === 1 ? tau - 0.3 : pi - 0.3
    state.cycle = cycle
    state.move = move
    state.walk = walk
    state.drive = drive
    state.climb = climbRate
    state.pace = pace
    return state
  }
  function legsPose(legs, body, t, air, flight, bank, dash, gesture) {
    const { walk, pace, move } = state
    const ratio = velocity / pace
    const contact = Math.min(1.65, 0.315 / Math.max(0.01, ratio))
    const reach = contact * ratio
    const dance = gesture.action === 4 || gesture.action === 5 ? gesture.weight : 0
    const beat = sin(gesture.time * 6)
    const descent = smooth(0.12, 0.96, -climbRate)
    const launch = sat(climbRate)
    worldToHip.copy(body.quaternion).invert()
    for (const [leg, knee, i, ankle] of legs) {
      const phase = ((cycle + (i > 0 ? pi : 0)) % tau) - pi
      const step = sat(((phase < 0 ? phase + tau : phase) - contact) / (tau - 2 * contact))
      const stance = Math.abs(phase) <= contact
      const lift = stance ? 0 : sin(pi * step) ** 2
      const swing = smooth(0.12, 0.89, step)
      // A short roll past the planted interval gives a continuous velocity
      // at both ends of the swing, even for a fast sprint.
      const interval = tau - 2 * contact
      const carry = ratio * interval * step * (1 - step)
      const arc = carry * (Math.exp(-step * 9) - Math.exp((step - 1) * 9))
      const z = stance ? phase * ratio : reach * (1 - 2 * swing) + arc
      const heel = 0.154 * walk + 0.046
      const roll = 0.28 + 0.2 * (1 - walk)
      const pitch =
        (stance
          ? heel * (1 - smooth(-contact, -0.28 * contact, phase)) -
            roll * smooth(0.18 * contact, contact, phase)
          : lerp(-roll, heel, smooth(0.36, 0.83, step)) - 0.46 * (1 - walk) * lift) * move
      const sole = Math.max(
        0.073 * cos(pitch) + 0.037 * sin(pitch),
        0.056 * cos(pitch) - 0.181 * sin(pitch),
      )
      const stepUp = lift * move * lerp(0.192 + 0.087 * dash, 0.076, walk) * (1 + 0.38 * cos(pi * step))
      const skip = dance * Math.max(0, i * beat)
      // Set a target in avatar space and undo pelvis twist and lateral sway
      // before solving the two linked bones. Keep each planted sole level.
      target.set(
        i * (0.123 - 0.044 * move + 0.026 * skip),
        sole + stepUp + 0.09 * skip ** 2,
        z - 0.035 * i * (1 - move) - 0.094 * skip,
      )
      target.sub(body.position)
      if (gesture.spin) target.applyAxisAngle(spinAxis, gesture.spin)
      target.applyQuaternion(worldToHip).sub(leg.position)
      const down = Math.hypot(target.x, target.y)
      const forward = -target.z
      const bend = Math.acos(
        Math.max(
          -1,
          Math.min(
            0.9999,
            (down * down + forward * forward - thigh * thigh - shin * shin) / (2 * thigh * shin),
          ),
        ),
      )
      const hip = Math.atan2(forward, down) + Math.atan2(shin * sin(bend), thigh + shin * cos(bend))
      const leading = i === lead
      const float = sin(t * 2.45 + i * 0.83)
      const tuck = leading ? 0.67 + 0.34 * launch : -0.29 + 0.13 * launch
      const flightHip = (leading ? 0.14 : -0.19) + 0.23 * climbRate + 0.08 * i * bank + 0.065 * float
      const airHip = lerp(lerp(tuck, leading ? 0.216 : -0.14, descent), flightHip, flight)
      const airKnee = lerp(
        lerp(leading ? -0.98 : -1.29, leading ? -0.27 : -0.49, descent),
        (leading ? -0.52 : -0.345) - 0.075 * float - 0.12 * i * bank - 0.12 * launch,
        flight,
      )
      leg.rotation.set(
        lerp(hip, airHip, air),
        0,
        lerp(Math.atan2(target.x, -target.y), i * 0.068, air),
        'ZXY',
      )
      knee.rotation.x = lerp(-bend, airKnee, air)
      toe.set(pitch, gesture.spin - i * (0.105 - 0.076 * move), 0)
      flat.setFromEuler(toe)
      ankle.quaternion
        .copy(body.quaternion)
        .multiply(leg.quaternion)
        .multiply(knee.quaternion)
        .invert()
        .multiply(flat)
      toe.set(-0.35 - 0.18 * flight + 0.08 * float - 0.07 * i * bank, -0.06 * i, 0)
      ankle.quaternion.slerp(flat.setFromEuler(toe), air)
    }
  }
  return {
    advance,
    legsPose,
    get strike() {
      return state.strike
    },
    get lead() {
      return lead
    },
  }
}
