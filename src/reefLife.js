import { T, Batch, clock, mesh, grid, group, col, sin, cos, pi, tau, sat } from './core.js'
import { height } from './land.js'

// Raised scutes follow the dome of the shell. Each hexagon has its own
// bevel, growth rings and honey-coloured margin.
function turtle(world, mat) {
  const turtle = group(world),
    b = new Batch(),
    oval = new T.SphereGeometry(1, 20, 12)
  const egg = (...args) => b.put(oval, ...args)
  egg(0, 0, 0, 0.61, 0.215, 0.78, 0xf9d18a)
  egg(0, 0.069, 0, 0.63, 0.289, 0.8, 0x364d39)
  const dome = (x, z) => 0.07 + 0.29 * Math.sqrt(sat(1 - (x * x) / 0.397 - (z * z) / 0.64))
  for (let j = -2; j <= 2; j++)
    for (let k = -2; k <= 2; k++) {
      const a = (k + Math.abs(j % 2) * 0.5) * 0.326,
        d = j * 0.259
      if ((a * a) / 0.32 + (d * d) / 0.49 > 1) continue
      const scute = grid(24, 6, (u, t, i, l) => {
        const n = i / 4,
          h = Math.floor(n),
          s = n - h,
          A = (h * pi) / 3 + pi / 6,
          B = A + pi / 3
        const x = a + 0.183 * t * ((1 - s) * cos(A) + s * cos(B)),
          z = d + 0.166 * t * ((1 - s) * sin(A) + s * sin(B))
        const r = Math.max(1, Math.hypot(x / 0.62, z / 0.79))
        return [
          x / r,
          dome(x / r, z / r) + 0.003 + 0.026 * (1 - t),
          z / r,
          [0x485428, 0xc48b39, 0x808036, 0xb8a141, 0x47805e, 0x364b32, 0xffda73][l],
        ]
      })
      b.put(scute, 0, 0, 0, 1, 1, 1, 0xffffff)
    }
  for (let j = 0; j < 36; j++) {
    const a = (j * tau) / 36
    egg(0.603 * sin(a), 0.069, 0.775 * cos(a), 0.072, 0.026, 0.061, j % 2 ? 0xc2a449 : 0xf4d58d, a)
  }
  egg(0, 0.003, 0.73, 0.18, 0.145, 0.29, 0x728e54)
  egg(0, 0.038, 0.94, 0.197, 0.177, 0.246, 0x77974b)
  egg(0, -0.045, 0.98, 0.186, 0.102, 0.206, 0xffdea1)
  for (let s of [-1, 1]) {
    egg(0.147 * s, 0.067, 1.035, 0.047, 0.06, 0.051, 0xd6bc5e)
    egg(0.162 * s, 0.069, 1.04, 0.043, 0.053, 0.04, 0x101623)
    egg(0.184 * s, 0.088, 1.061, 0.011, 0.014, 0.011, 0xffffff)
    egg(0.058 * s, 0.054, 1.17, 0.015, 0.012, 0.012, 0x402919)
    for (let j = 0; j < 11; j++) {
      const a = 0.77 + j * 0.202
      egg(
        s * 0.182 * sin(a),
        0.093 + 0.035 * sin(j * 18),
        0.94 + 0.22 * cos(a),
        0.023,
        0.027,
        0.024,
        0x364e32,
      )
    }
  }
  b.rod(0, 0.02, -0.63, 0, -0.05, -0.97, 0.092, 0x729655, 0.04)
  b.finish(turtle, mat, false)
  const fins = []
  for (let s of [-1, 1])
    for (let front of [true, false]) {
      const fin = group(turtle, s * 0.424, -0.047, front ? 0.354 : -0.46)
      const wing = grid(20, 22, (u, t, i, j) => {
        const a = u * tau,
          w = 0.225 * sin(pi * (0.13 + 0.87 * t)) ** 0.68
        return [
          s * (0.886 * t + 0.043 * cos(a)),
          0.26 * t * t - 0.047 * sin(a) * (1 - t * t),
          -0.56 * t * t + w * cos(a),
          sin(a) > 0 ? 0xffdf99 : j % 4 === 0 || i % 3 === 0 ? 0xaeb668 : 0x486438,
        ]
      })
      mesh(wing, mat, fin)
      fin.scale.setScalar(front ? 1 : 0.48)
      fins.push([fin, s, front])
    }
  return (t, k) => {
    const a = t * 0.21 + k * pi,
      stroke = t * 2.4 + k
    turtle.position.set(
      -19.7 + 4.35 * cos(a),
      -4.83 + 0.59 * sin(a * 3) + 0.18 * sin(stroke),
      17.1 + 4.93 * sin(a),
    )
    turtle.rotation.set(
      -0.21 * cos(a * 3),
      Math.atan2(-4.35 * sin(a), 4.93 * cos(a)),
      0.12 * sin(stroke * 0.5),
      'YXZ',
    )
    turtle.scale.setScalar(k ? 0.61 : 0.95)
    for (const [fin, s, front] of fins) {
      fin.rotation.z = s * (front ? 0.74 * sin(stroke) - 0.24 : 0.14 * cos(stroke))
      fin.rotation.y = s * (front ? 0.21 * cos(stroke) : 0.58)
    }
  }
}

// Transparent bells and ribbons share one instanced draw. Bend the oral
// arms progressively so their motion trails the pulse of each bell.
function medusae(world, rand) {
  const b = new Batch()
  b.put(
    grid(56, 18, (u, v, i, j) => {
      const a = u * tau,
        r = 0.41 * sin(v * 1.95) * (1 + 0.059 * v * v * sin(a * 14))
      return [
        r * cos(a),
        0.36 * cos(v * 1.95) + 0.031 * sin(a * 14) * v ** 4,
        r * sin(a),
        i % 7 === 0 || j === 18 ? 0xffeaff : 0x6c9dff,
      ]
    }),
    0,
    0,
    0,
    1,
    1,
    1,
    0xffffff,
  )
  for (let k = 0; k < 17; k++) {
    const a = (tau * k) / 17,
      r = k % 3 ? 0.33 : 0.145,
      L = rand(0.85, 2.15)
    b.put(
      grid(2, 20, (u, t) => {
        const w = (u - 0.5) * (k % 3 ? 0.015 : 0.096) * (1 - 0.88 * t),
          offset = r + 0.04 * sin(t * 19 + a)
        return [
          offset * cos(a) + w * cos(t * 22),
          -0.105 - t * L,
          offset * sin(a) + w * sin(t * 22),
          k % 3 ? 0x81efff : 0xff87df,
        ]
      }),
      0,
      0,
      0,
      1,
      1,
      1,
      0xffffff,
    )
  }
  const jelly = new T.InstancedMesh(
    b.finish(new T.Group()).geometry,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { t: clock },
      vertexShader: `uniform float t;varying vec3 tint;varying float fade;
    void main(){
      float a=t*2.+float(gl_InstanceID)*3.52;
      vec3 p=position;float h=max(0.,-.13-p.y);
      p.xz*=1.+.18*sin(a-h*2.);
      p.y*=1.-.12*sin(a);
      p.xz+=.093*h*vec2(sin(a-h*3.),cos(a*.72-h*3.));
      p.y+=.32*sin(a*.5);
      vec4 m=modelViewMatrix*instanceMatrix*vec4(p,1.);
      float rim=1.-abs(dot(normalize(normalMatrix*normal),normalize(m.xyz)));
      fade=smoothstep(.8,2.2,-m.z)*(1.-smoothstep(9.,25.,-m.z))*(.12+.39*rim*rim+.28*color.r);
      tint=color;
      gl_Position=projectionMatrix*m;
    }`,
      fragmentShader: `varying vec3 tint;varying float fade;
      void main(){ gl_FragColor=vec4(tint,fade); }`,
    }),
    19,
  )
  const o = new T.Object3D()
  for (let i = 0; i < jelly.count; i++) {
    const a = i * 2.4
    o.position.set(
      (i < 12 ? -26 : -15) + 2.27 * sin(a),
      rand(-6.7, -2.3),
      (i < 12 ? 8 : 19) + 2.53 * cos(a),
    )
    o.scale.setScalar(rand(0.35, 1.27))
    o.updateMatrix()
    jelly.setMatrixAt(i, o.matrix)
  }
  world.add(jelly)
}

function reefShelves(world, material, rand) {
  const b = new Batch()
  const plates = Array.from({ length: 4 }, (_, k) =>
    grid(36, 6, (u, t, i, j) => {
      const a = u * tau,
        r = t * (1 + 0.12 * sin(a * 7 + k) + 0.057 * cos(a * 13))
      return [
        r * cos(a),
        t * (0.31 + 0.17 * sin(a * 5 + k) + 0.046 * cos(a * 15)),
        r * sin(a),
        j === 6 ? 0xffffff : j % 2 ? 0xd5b4ab : 0xf5e1ce,
      ]
    }),
  )
  for (let i = 0; i < 68; i++) {
    const x = rand(-29, -10),
      z = rand(2, 26),
      y = height(x, z)
    if (y > -3 || Math.hypot(x + 20.4, (z - 17) * 0.53) < 3) continue
    const shade = col([0xff8651, 0xff5c9a, 0xffb040, 0x9768ff, 0x27c7ae][i % 5])
    for (let j = 0; j < 7; j++) {
      const a = j * 2.4,
        r = 0.62 - j * 0.052
      b.put(
        plates[j % 4],
        x + r * 0.6 * cos(a),
        y + 0.1 + j * 0.117,
        z + r * 0.6 * sin(a),
        r,
        r,
        r,
        shade,
        a,
        0.17,
      )
    }
    b.rod(x, y - 0.33, z, x, y + 0.82, z, 0.26, 0x60445e, 0.28)
    for (let j = 0; j < 5; j++) {
      const a = (tau * j) / 5
      b.rod(x, y + 0.84, z, x + 0.21 * sin(a), y + 0.84, z + 0.21 * cos(a), 0.054, 0xff5732, 0.14, 5)
    }
  }
  b.finish(world, material, false)
}

export function reefLife(world, marine, rand) {
  const mat = marine('turtle')
  const pair = [turtle(world, mat), turtle(world, mat)]
  medusae(world, rand)
  reefShelves(world, marine('coral'), rand)
  return (t) => pair.forEach((move, i) => move(t, i))
}
