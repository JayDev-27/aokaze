import { T, v, sat, smooth, lerp, sin, cos } from './core.js'
import { wet, snow } from './climate.js'

// A hanging strip is a chain of damped bending springs. Neighbouring strips
// pull on each other across the weft. Reconstruct the fabric from its rest
// edges instead of scaling the garment, so the embroidery follows the folds.
const rows = 9,
  columns = 8,
  stride = columns + 1
function clothGrid() {
  const pitch = new Float32Array((rows + 1) * stride),
    roll = pitch.slice(),
    dp = pitch.slice(),
    dr = pitch.slice()
  function advance(t, dt, load, cross, flutter, weight, phase, water) {
    const steps = Math.ceil(Math.min(dt, 0.1) * 90)
    const h = Math.min(dt, 0.1) / steps
    for (let s = 0; s < steps; s++) {
      const time = t - (steps - 1 - s) * h
      const current = time * 0.38
      for (let j = 1; j <= rows; j++) {
        const f = j / rows
        const k = ((32 - 12 * f) / weight) * (1 - 0.22 * water)
        const drag = (1.23 + 0.43 * water) * k
        for (let i = 0; i <= columns; i++) {
          const n = j * stride + i,
            u = i / columns,
            l = i ? n - 1 : n,
            r = i < columns ? n + 1 : n
          const breeze =
            sin(time * 6.7 - f * 6.2 + phase + u * 4.8) + 0.51 * sin(time * 10.9 - f * 9 - u * 7.3)
          const ripple =
            sin(current * 6.7 - 4.2 * f + phase + 2 * u) + 0.32 * cos(current * 10.5 - 5 * f + phase)
          const wave = lerp(breeze, ripple, water)
          const wind = load * (0.77 + 0.32 * f) + flutter * wave * (0.34 + 0.66 * f)
          const side =
            cross +
            flutter *
              0.66 *
              lerp(
                cos(time * 5.2 - 5 * f + 3 * u + phase),
                cos(current * 4.8 - 3 * f + phase + u),
                water,
              )
          const bend = lerp(wind, pitch[n - stride], j === 1 ? 0 : 0.64)
          const twist = lerp(side, roll[n - stride], j === 1 ? 0 : 0.62)
          dp[n] +=
            h * ((bend - pitch[n] + 0.26 * (pitch[l] + pitch[r] - 2 * pitch[n])) * k * k - drag * dp[n])
          dr[n] +=
            h * ((twist - roll[n] + 0.26 * (roll[l] + roll[r] - 2 * roll[n])) * k * k - drag * dr[n])
        }
      }
      for (let n = stride; n < pitch.length; n++) {
        pitch[n] += dp[n] * h
        roll[n] += dr[n] * h
      }
    }
  }
  return { advance, pitch, roll }
}

function sample(grid, x, y) {
  const i = Math.min(columns - 1, Math.floor(x)),
    j = Math.min(rows - 1, Math.floor(y)),
    n = j * stride + i
  return lerp(
    lerp(grid[n], grid[n + 1], x - i),
    lerp(grid[n + stride], grid[n + stride + 1], x - i),
    y - j,
  )
}

// In hip coordinates, track the moving centre lines of both thighs and
// boots. The radius tapers at the knee. Resolve the rendered vertices too,
// including those between the much coarser spring samples.
function legCapsule() {
  const start = v(),
    axis = v(),
    offset = v()
  let inv
  function set(a, b) {
    start.copy(a)
    axis.subVectors(b, start)
    inv = 1 / axis.lengthSq()
  }
  function project(p, thigh, margin, fixedRadius) {
    offset.subVectors(p, start)
    // Continue slightly above the joint to cover the rounded hip.
    const t = Math.max(thigh ? -0.08 : 0, Math.min(1, offset.dot(axis) * inv))
    offset.addScaledVector(axis, -t)
    const radius = fixedRadius ?? (thigh ? 0.122 - 0.057 * t * t : 0.079 - 0.015 * t) + margin
    const d2 = offset.lengthSq()
    if (d2 < radius * radius && d2 > 1e-12) p.addScaledVector(offset, radius / Math.sqrt(d2) - 1)
  }
  return { set, project }
}

const fabrics = {
  wrap: { weight: 1.05, flow: 0.31 },
  train: { weight: 1.16, flow: 0.62 },
  cape: { weight: 1.02, flow: 0.61 },
  sash: { weight: 0.77, flow: 0.92 },
  sleeve: { weight: 0.71, flow: 0.29 },
  ribbon: { weight: 0.65, flow: 0.86 },
}
export function wardrobe(body, chest, legs, arms, hem) {
  const pieces = []
  const hands = [legCapsule(), legCapsule()]
  const floor = new T.Vector3()
  const joint = v(),
    finger = v()
  const torso = v()
  function fitWaist(p, margin) {
    torso.copy(p).applyMatrix4(toChest)
    if (torso.y < 0 || torso.y > 0.28) return
    const w = 0.15 + margin,
      d = 0.116 + margin
    const r = torso.x ** 2 / (w * w) + torso.z ** 2 / (d * d)
    if (r < 1 && r > 0) {
      const expand = 1 / Math.sqrt(r)
      torso.x *= expand
      torso.z *= expand
      p.copy(torso).applyMatrix4(chest.matrix)
    }
  }
  const capsules = Array.from({ length: 4 }, legCapsule)
  const p = v(),
    knee = v(),
    ankle = v(),
    toChest = new T.Matrix4()
  const relative = new T.Matrix4(),
    inverse = new T.Matrix4()
  function attach(mesh, kind, side = 0) {
    mesh.name = kind
    mesh.userData.flexible = true
    const g = mesh.geometry,
      pos = g.attributes.position
    const rest = pos.array.slice()
    // grid() emits each triangle as [current, nextRow, nextColumn].
    const width = g.index.array[1],
      height = pos.count / width
    pos.setUsage(T.DynamicDrawUsage)
    g.attributes.normal.setUsage(T.DynamicDrawUsage)
    g.computeBoundingSphere()
    g.boundingSphere.radius += 1.2
    const net = clothGrid()
    const wrapped = kind === 'train' || kind === 'wrap'
    const sleeve = kind === 'sleeve',
      cape = kind === 'cape',
      ribbon = kind === 'ribbon'
    const { flow, weight } = fabrics[kind]
    const phase = pieces.length * 2.41
    const edge = new Float32Array(width)
    for (let i = 0; i < width; i++) {
      const n = i * 3
      edge[i] = wrapped ? smooth(-0.09, 0.12, rest[n + 2]) : 1
    }
    function update(t, dt, air, cross, flutter, flight, water) {
      net.advance(
        t,
        dt,
        flow * air,
        cross * (wrapped ? 0.54 : sleeve ? 0.16 : 1),
        flutter / weight,
        weight,
        phase,
        water,
      )

      // Each local garment has a different anchor. Transform only through
      // the animated bones between the anchor and the pelvis.
      if (!wrapped) {
        relative.identity()
        for (let bone = mesh.parent; bone !== body; bone = bone.parent) {
          bone.updateMatrix()
          relative.premultiply(bone.matrix)
        }
        inverse.copy(relative).invert()
      }
      const lift = Math.max(0, legs[0][0].rotation.x, legs[1][0].rotation.x)
      const push = Math.max(0, -legs[0][0].rotation.x, -legs[1][0].rotation.x)
      for (let i = 0; i < width; i++) {
        const u = i / (width - 1)
        const a = edge[i]
        const x = (kind === 'wrap' || sleeve ? Math.abs(2 * u - 1) : u) * columns
        const strideAngle = wrapped ? push * a - lift * (1 - a) : 0
        const root = i * 3
        let px = rest[root],
          py = rest[root + 1],
          pz = rest[root + 2]
        for (let j = 1; j < height; j++) {
          const f = j / (height - 1),
            n = (j * width + i) * 3,
            last = n - 3 * width
          const dx = rest[n] - rest[last],
            dy = rest[n + 1] - rest[last + 1],
            dz = rest[n + 2] - rest[last + 2]
          let pitch = sample(net.pitch, x, f * rows)
          let roll = sample(net.roll, x, f * rows)
          if (wrapped) {
            pitch = pitch * a + strideAngle * (0.74 - 0.32 * f)
            roll *= 0.15 + 0.85 * a
            if (kind === 'wrap') roll *= 0.39
          }
          if (cape) {
            const free = smooth(0.21, 0.42, f)
            pitch *= free
            roll *= free
          }
          if (sleeve) {
            pitch *= 0.16 + 0.32 * f
            roll = side * (0.036 + 0.04 * air) + roll * 0.25
          }
          // Apply crosswind first so it still steers a horizontal sash.
          const c = cos(pitch),
            s = sin(pitch),
            cr = cos(roll),
            sr = sin(roll),
            down = dx * sr + dy * cr
          px += dx * cr - dy * sr
          py += down * c + dz * s
          pz += dz * c - down * s
          p.set(px, py, pz)
          if (!wrapped) p.applyMatrix4(relative)
          if (!ribbon && !sleeve) {
            // A low crouch gathers the train against the ground. Redirect
            // excess length rearwards so the hem does not flatten into a disk.
            const low = 0.016 - body.position.y - p.dot(floor)
            if (low > 0 && water < 0.05) {
              p.z += 0.72 * low
              p.addScaledVector(floor, low - 0.72 * low * floor.z)
            }
            if (!cape && p.y > -0.25) fitWaist(p, kind === 'wrap' ? 0 : 0.014)
            if (kind === 'sash' || kind === 'train') {
              for (const hand of hands) hand.project(p, false, 0, 0.069)
            }
            const pad = kind === 'wrap' ? 0.004 : kind === 'train' ? 0.014 : 0.026
            for (let k = 0; k < 4; k++) capsules[k].project(p, k % 2 === 0, pad)
            // A raised knee can push cloth against the other thigh.
            if (lift > 0.74 && Math.abs(p.x) < 0.15)
              for (let k = 0; k < 4; k += 2) capsules[k].project(p, true, pad)
          }
          if (!wrapped && kind !== 'sash') {
            p.applyMatrix4(toChest)
            if (sleeve) {
              if (flight > 0.01 && p.y > 0.08) p.z = Math.min(p.z, 0.113 + 0.36 * (1 - flight))
            } else {
              // Lay the shoulder yoke against the back, under the harness.
              // Limit the loose ends to the space between the inner feathers.
              if (cape) {
                p.z = Math.max(p.z, 0.116)
                p.z = Math.min(p.z, 0.126 + 1.6 * Math.max(0, 0.221 - p.y))
              } else p.z = Math.max(p.z, 0.194 + 0.094 * flight * (1 - smooth(0.384, 0.5, p.y)))
              if (flight > 0) {
                const gap =
                  0.129 + 0.335 * Math.max(0, p.z - 0.14) + 0.42 * (1 - smooth(0, 0.29, flight))
                p.x = Math.max(-gap, Math.min(gap, p.x))
              }
            }
            p.applyMatrix4(chest.matrix)
          }
          // Record the outside of the moving train in hip space. Give
          // each sample to both adjacent height bands for interpolation.
          if (hem && (wrapped || cape || kind === 'sash') && p.z > 0 && p.y < 0.2) {
            const band = Math.min(8, Math.floor((0.2 - p.y) * 8))
            hem[band] = Math.max(hem[band], p.z)
            hem[band + 1] = Math.max(hem[band + 1], p.z)
          }
          if (!wrapped) p.applyMatrix4(inverse)
          if (sleeve) {
            // Keep the bell of the sleeve outside the fitted glove.
            const d = Math.sqrt(p.x * p.x + p.z * p.z),
              r = 0.05 - 0.008 * f
            if (d < r && d > 0) {
              p.x *= r / d
              p.z *= r / d
            }
          }
          pos.setXYZ(j * width + i, p.x, p.y, p.z)
        }
      }
      pos.needsUpdate = true
      g.computeVertexNormals()
    }
    pieces.push(update)
    return mesh
  }
  function step(t, dt, speed, flight, turn, vertical, water, soaked = 0) {
    if (dt <= 0) return
    hem?.fill(0)
    chest.updateMatrix()
    toChest.copy(chest.matrix).invert()
    body.updateMatrix()
    const m = body.matrix.elements
    floor.set(m[1], m[5], m[9])
    for (let i = 0; i < arms.length; i++) {
      const [arm, elbow, , hand] = arms[i]
      arm.updateMatrix()
      elbow.updateMatrix()
      hand.updateMatrix()
      relative.copy(chest.matrix).multiply(arm.matrix).multiply(elbow.matrix)
      joint.set(0, -0.087, 0).applyMatrix4(relative)
      finger.set(0, -0.123, 0).applyMatrix4(hand.matrix).applyMatrix4(relative)
      hands[i].set(joint, finger)
    }
    for (let i = 0; i < 2; i++) {
      const [upper, lower, , foot] = legs[i]
      upper.updateMatrix()
      lower.updateMatrix()
      knee.copy(lower.position).applyMatrix4(upper.matrix)
      ankle.copy(foot.position).applyMatrix4(lower.matrix).applyMatrix4(upper.matrix)
      capsules[2 * i].set(upper.position, knee)
      capsules[2 * i + 1].set(knee, ankle)
    }
    const yaw = body.parent.rotation.y + body.rotation.y
    const gust =
      (0.077 + 0.046 * wet.value + 0.035 * snow.value) * (sin(t * 1.68) + 0.55 * cos(2.41 * t))
    const speedWind = Math.max(sat(speed / 9), flight)
    const air =
      0.045 +
      speedWind * 0.77 +
      0.31 * flight +
      gust * sin(yaw) -
      0.012 * Math.max(-8, Math.min(8, vertical))
    const cross = gust * cos(yaw) - 0.32 * turn + 0.039 * sin(3.1 * t)
    const flutter = 0.076 + 0.165 * speedWind + 0.08 * flight
    // Buoyancy lifts the loose ends when hovering. Flow straightens
    // them into the slipstream at speed, with extra drag on turns.
    const weight = 1 - 0.36 * soaked
    const lift = 0.52 - 0.28 * speedWind + 0.105 * sin(1.95 * t) + 0.07 * floor.z
    const current = 0.135 * sin(1.51 * t) - 0.51 * turn
    for (const update of pieces)
      update(
        t,
        dt,
        lerp(air * weight, lift, water),
        lerp(cross * weight, current, water),
        lerp(flutter * weight, 0.23, water),
        flight,
        water,
      )
  }
  return { attach, step }
}
