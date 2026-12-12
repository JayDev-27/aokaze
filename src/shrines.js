import { hallScale } from './stairs.js'
import { houseStyle, finial } from './housecraft.js'
import { cliffs } from './falls.js'
import { roofs, roofPoint } from './roofs.js'
import { lanterns } from './wild.js'
import { groundFloor, atlas, halls } from './halls.js'
import {
  T,
  v,
  scene,
  mesh,
  group,
  grid,
  clock,
  rand,
  pick,
  noise,
  pi,
  tau,
  sin,
  cos,
  abs,
  max,
  hypot,
  solids,
  Batch,
  col,
  paint,
} from './core.js'
import { height, road, deck, isles, plots } from './land.js'
import { tree } from './garden.js'
import { dusk, night, seasons } from './climate.js'
const red = 0xe84023,
  dark = 0x332338,
  roof = 0x28405b,
  gold = 0xffb74c,
  wood = 0x873633,
  white = 0xfff1d1
const b = new Batch()
function architectureMaterial() {
  const noiseTex = paint(256, 256, (ctx, w) => {
    const pixels = ctx.createImageData(w, w)
    for (let i = 0; i < w * w; i++) {
      let x = i % w,
        y = i >> 8
      let value =
        203 +
        noise(x * 0.08, y * 0.11) * 20 +
        noise(x * 0.04, y * 0.7) * 24 +
        (((i * 31543) % 89) - 45) * 0.32
      pixels.data.set([value, value, value, 255], i * 4)
    }
    ctx.putImageData(pixels, 0, 0)
  })
  noiseTex.wrapS = noiseTex.wrapT = T.RepeatWrapping
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  mat.onBeforeCompile = (s) => {
    s.uniforms.grain = { value: noiseTex }
    s.uniforms.atlas = { value: atlas }
    s.uniforms.dusk = dusk
    s.uniforms.night = night
    s.vertexShader =
      'varying vec2 coord;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
  coord=vec2(position.x+position.z*.81,position.y+.3*position.z*abs(normal.y))*.65;`,
      )
    s.fragmentShader =
      'uniform sampler2D grain,atlas; uniform float dusk,night; varying vec2 coord;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
  vec3 side=abs(normalize(cross(dFdx(weatherPos),dFdy(weatherPos))));
  vec2 axis=side.z>side.x?weatherPos.xy:weatherPos.zy;
  if(side.y>.94)axis=weatherPos.xz;
  bool tile=vColor.b>vColor.r*1.58 && vColor.b<.26&&vColor.g<.159;
  bool stone=abs(vColor.r-.127)<.004&&abs(vColor.b-.195)<.006;
  vec2 uv=axis/(stone?3.4:2.25);
  if(tile)uv=vec2(side.z>side.x?weatherPos.x:weatherPos.z,weatherPos.y*1.5+.35*(side.z>side.x?weatherPos.z:weatherPos.x))*.29;
  vec2 at=(.009+.982*fract(uv))*.5+vec2(tile?.5:0.,stone?0.:.5);
  vec3 tex=texture2D(atlas,at).rgb;
  if(tile) diffuseColor.rgb=mix(diffuseColor.rgb,tex*(vec3(.17,.25,.42)+vColor.rgb*7.5),.77);
  else if(stone)diffuseColor.rgb=tex*vec3(.81,.93,1.1);
  else if(vColor.r>vColor.b*1.37&&vColor.g<.22)diffuseColor.rgb*=.55+1.26*tex.rrr;
  else diffuseColor.rgb*=.68+.48*texture2D(grain,coord).rgb;`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
   if(vColor.r>.49&&vColor.g>.17&&vColor.g<.75&&vColor.b<.212){
    outgoingLight+=vec3(1.,.43,.1)*(dusk*.62+night*1.06);
   }
   #include <opaque_fragment>`,
        )
  }
  return seasons(mat, 'halls')
}
function lamp(x, y, z, r) {
  lanterns.push([x, y, z, r])
  b.rod(x, y - r, z, x, y + r, z, r * 0.8, 0xff732d, 1, 12)
  for (let i of [-1, 1]) {
    b.rod(x, y + i * r, z, x, y + i * r * 1.21, z, r * 0.52, dark)
    b.rod(x, y + i * r * 0.72, z, x, y + i * r * 0.83, z, r * 0.85, gold)
  }
  b.rod(x, y - r, z, x, y - r * 1.94, z, r * 0.09, gold, 1.6)
}
function gate(x, y, z, s) {
  for (let i of [-1, 1]) {
    let X = x + i * 2.5 * s
    const foot = Math.min(y - 0.45 * s, height(X, z) - 0.62 * s)
    b.rod(X, foot, z, X, y + 0.11 * s, z, 0.42 * s, 0x494056, 0.86, 14)
    b.rod(X, y - 0.75, z, X - i * 0.24 * s, y + 5.65 * s, z, 0.27 * s, red, 0.81, 16)
    for (let [a, h, r, c] of [
      [-0.44, 1.04, 0.36, dark],
      [0.51, 0.11, 0.37, gold],
      [4.96, 0.38, 0.31, dark],
      [5.25, 0.13, 0.34, gold],
    ]) {
      b.rod(
        X - i * a * s * 0.043,
        y + a * s,
        z,
        X - i * (a + h) * s * 0.043,
        y + (a + h) * s,
        z,
        r * s,
        c,
        1,
        14,
      )
    }
    solids.push([X, z, 0.35 * s, y + 5.7 * s])
    b.rod(x + i * 3.1 * s, y + 5.44 * s, z, x + i * 3.1 * s, y + 4.66 * s, z, 0.022 * s, dark)
    lamp(x + i * 3.1 * s, y + 4.39 * s, z, 0.29 * s)
  }
  b.box(x, y + 4.16 * s, z, 7.13 * s, 0.27 * s, 0.29 * s, red)
  b.box(x, y + 5.35 * s, z, 7.39 * s, 0.34 * s, 0.58 * s, red)
  for (let i = -8; i <= 8; i++) {
    let a = i * 0.48,
      dy = 0.44 * (a / 4) ** 4
    for (let [h, w, d, c] of [
      [5.53, 0.15, 0.79, gold],
      [5.73, 0.32, 0.88, dark],
    ])
      b.box(x + a * s, y + (h + dy) * s, z, 0.54 * s, w * s, d * s, c, 0, 0, 0.44 * (a / 4) ** 3)
  }
  b.box(x, y + 4.76 * s, z, 0.82 * s, 1.29 * s, 0.51 * s, gold)
  b.box(x, y + 4.76 * s, z, 0.7 * s, 1.14 * s, 0.54 * s, roof)
  for (let i of [-1, 1])
    b.box(x, y + 4.76 * s, z + i * 0.28 * s, 0.32 * s, 0.32 * s, 0.028 * s, gold, 0, 0, pi / 4)
  for (let i = -12; i < 12; i++) {
    let Y = (k) => y + s * (3.52 + 0.52 * (k / 12) ** 2)
    b.rod(x + i * 0.18 * s, Y(i), z, x + (i + 1) * 0.18 * s, Y(i + 1), z, 0.052 * s, 0xe9b660)
    if (i % 3 === 0) {
      b.box(x + i * 0.18 * s, Y(i) - 0.14 * s, z, 0.11 * s, 0.28 * s, 0.032 * s, white, 0, 0, -0.28)
      b.box(
        x + (i * 0.18 - 0.02) * s,
        Y(i) - 0.34 * s,
        z,
        0.11 * s,
        0.22 * s,
        0.035 * s,
        white,
        0,
        0,
        0.34,
      )
    }
  }
}
function pathLamp(x, z) {
  let y = height(x, z)
  lanterns.push([x, y + 1.49, z, 0.26])
  for (let [dy, w, h, c] of [
    [0.11, 0.58, 0.29, 0x626378],
    [0.64, 0.17, 1.13, red],
    [1.18, 0.46, 0.13, dark],
    [1.49, 0.37, 0.51, 0xffc35e],
    [1.78, 0.62, 0.13, roof],
    [1.91, 0.36, 0.16, roof],
    [2.07, 0.11, 0.23, gold],
  ])
    b.box(x, y + dy, z, w, h, w, c)
  for (let i of [-0.185, 0.185])
    for (let j of [-0.185, 0.185]) b.box(x + i, y + 1.48, z + j, 0.048, 0.59, 0.048, dark)
  solids.push([x, z, 0.22, y + 2])
}
function layer(x, y, z, s, top, fancy, entry, style) {
  const { wood, red, gold, flare } = style
  roofs.push({ x, y, z, s, top, fancy, entry, flare })
  const block = (a, h, o, w, H, d, c) => b.box(x + a * s, y + h * s, z + o * s, w * s, H * s, d * s, c)
  if (!entry) {
    // The balcony is a ring. Leave the stairwell clear through all floors.
    for (const side of [-1, 1]) {
      for (const [h, H, c] of [
        [0.15, 0.5, dark],
        [0.59, 0.59, wood],
        [2.69, 0.87, white],
      ]) {
        const w = h === 0.15 ? 0.61 : 0.16,
          d = h === 0.15 ? 3.01 : 2.81
        block(0, h, side * d, 6.6, H, w, c)
        block(side * d, h, 0, w, H, 5.74, c)
      }
      for (let j = -6; j <= 6; j++) {
        block(j * 0.44, 1.64, side * 2.82, 0.033, 1.64, 0.046, wood)
        block(side * 2.82, 1.64, j * 0.44, 0.046, 1.64, 0.033, wood)
      }
      for (let h of [0.93, 2.13, 2.31]) {
        block(side * 2.8, h, 0, 0.135, 0.06, 5.7, wood)
        block(0, h, side * 2.8, 5.7, 0.06, 0.135, wood)
      }
    }
    for (let k of [-1, 1]) {
      for (let j = -2; j <= 2; j++) {
        block(j * 1.32, 1.72, 2.9 * k, 0.18, 3.2, 0.21, wood)
        block(2.9 * k, 1.72, j * 1.32, 0.21, 3.2, 0.18, wood)
      }
      block(0, 2.93, k * 3, 6.4, 0.24, 0.27, red)
      block(k * 3, 2.93, 0, 0.27, 0.24, 6.4, red)
      block(0, 0.74, k * 3.19, 6.6, 0.13, 0.12, red)
      block(k * 3.19, 0.74, 0, 0.12, 0.13, 6.6, red)
      for (let j = -3; j <= 3; j++) {
        block(j, 0.56, k * 3.19, 0.088, 0.75, 0.1, wood)
        block(k * 3.19, 0.56, j, 0.1, 0.75, 0.088, wood)
      }
      if (fancy) for (let j of [-1, 1]) lamp(x + j * 3.33 * s, y + 2.63 * s, z + k * 3.33 * s, s * 0.33)
    }
  } else for (let i of [-1, 1]) lamp(x + i * 1.46 * s, y + 2.29 * s, z + 3.37 * s, 0.229 * s)
  for (let k = 0; k < 4; k++) {
    let rot = (k * pi) / 2
    const point = (u, t) => roofPoint(u, t, top, flare)
    let g = grid(14, 5, (u, t, i, j) => [
      ...point(2 * u - 1, t),
      j === 0 ? 0x24364e : pick([0x3f5773, 0x39526c, 0x425a74]),
    ])
    b.put(g, x, y, z, s, s, s, style.glaze, rot)
    function pt(u, t, dh = 0) {
      let [a, h, o] = point(u, t)
      return [
        x + (cos(rot) * a + sin(rot) * o) * s,
        y + (h + dh) * s,
        z + (cos(rot) * o - sin(rot) * a) * s,
      ]
    }
    for (let i = -7; i < 7; i++) {
      for (let [r, c, dy] of [
        [0.135, dark, -0.05],
        [0.045, gold, -0.15],
      ])
        b.rod(...pt(i / 7, 0, dy), ...pt((i + 1) / 7, 0, dy), r * s, c, 1, 5)
      for (let j = 0; j < 3; j++)
        b.rod(
          ...pt(i / 7, j / 3),
          ...pt(i / 7, (j + 1) / 3),
          s * (i === -7 ? 0.112 : 0.045),
          i === -7 && fancy ? gold : roof,
          1,
          4,
        )
    }
    b.rod(...pt(-1, 0), ...pt(-1, 0, 0.5), 0.13 * s, gold, 0.1)
  }
  if (top) {
    finial(b, x, y, z, s, style, fancy)
    block(0, 5.96, 0, 1, 0.32, 1, gold)
    b.rod(x, y + 6 * s, z, x, y + (fancy ? 8.8 : 6.8) * s, z, s * 0.16, dark, 0.2)
    if (fancy)
      for (let j = 0; j < 6; j++)
        b.rock(
          x,
          y + (6.21 + j * 0.36) * s,
          z,
          (0.65 - 0.07 * j) * s,
          0.12 * s,
          (0.65 - 0.07 * j) * s,
          gold,
        )
  }
}
function pagoda(x, y, z, s, n = 1, sky = false) {
  s = hallScale(s, n)
  const sy = Math.max(0.975, s)
  const style = houseStyle(halls.length, n)
  groundFloor(b, x, y, z, s, sy, sky, n, style)
  b.box(x, y - 1.37 * s, z, 6.7 * s, 2.8 * s, 6.7 * s, 0x64637a)
  for (let k = 0; k < 4; k++)
    b.box(x, y - (0.15 + k * 0.78) * s, z, 6.82 * s, 0.11 * s, 6.82 * s, k === 0 ? wood : 0x474255)
  y += 3.1 * (sy - s)
  for (let i = 0; i < n; i++) {
    layer(x, y, z, s, i === n - 1, n > 1, i === 0, style)
    y += s * 4.14
  }
}
function island(x, y, z, r) {
  for (let j = 0; j < 36; j++) {
    let a = j * 2.4,
      d = r * Math.sqrt(rand()),
      h = rand(0.41, 0.91) * r + (r - d) * 1.25
    let X = x + sin(a) * d,
      Z = z + cos(a) * d
    rand() // preserve the seeded tree layout after replacing the old stone pillars

    if (j < 11) {
      let h = r * rand(0.21, 0.47)
      if (z === -100) {
        X = x + (j % 2 === 0 ? -1 : 1) * (10 + j * 0.33)
        Z = z + sin(j * 4) * 9
      } else if (j % 2 === 0) {
        X = x + 0.81 * r * cos(j * 2.5)
        Z = z + 0.75 * r * sin(j * 2.5) - 0.19 * r
      } else continue
      tree(X, z === -100 ? 26 : y + 1.46, Z, h, j % 2 === 0, false)
    }
  }
  b.rod(x, y - r * 0.88, z, x, y, z, r * 0.69, 0x5b5660, 1.2, 13)
  for (let j = 0; j < 13; j++) {
    let X = x + rand(-1, 1) * r
    b.rock(
      X,
      y - r * rand(0.91, 1.65),
      z + rand(-r, r),
      r * 0.05,
      r * rand(0.046, 0.138),
      r * 0.061,
      0x596683,
      rand(0, 3),
      0.3,
    )
  }
}
export async function town(paintFrame) {
  gate(3.66, height(3.66, 29.5), 29.5, 1.04)
  gate(0, 1.32, -7, 1.1)
  gate(-0.5, height(-0.5, -37), -37, 1.43)
  for (let z of [35, 22, 17, -13, -31, -43, 53])
    for (let i of [-1, 1]) pathLamp((z === -43 ? -1 : road(z)) + 2.95 * i, z)
  for (let i = 0; i < 46; i++) {
    let z = i * 0.5 - 6.75,
      h = deck(z),
      a = Math.atan2(deck(z + 0.25) - deck(z - 0.25), 0.5)
    b.box(0, h - 0.1, z, 4.8, 0.2, 0.498, pick([0x995a40, 0xb76d4b, 0xa36246]), 0, -a)
    for (let k of [-1, 1]) {
      for (let j of [0.39, 0.87, -0.23])
        b.box(k * 2.19, h + j, z, 0.19, 0.16, 0.56, j < 0 ? wood : red, 0, -a)
      if (i % 4 === 0) {
        b.box(k * 2.19, h + 0.36, z, 0.24, 1.36, 0.24, red)
        b.rock(k * 2.19, h + 1.12, z, 0.18, 0.23, 0.18, gold)
      }
    }
  }
  // Split the skyline into buildings so off-screen towers can be culled.
  const facade = architectureMaterial()
  b.finish(scene, facade)
  let batchStart = performance.now()
  for (let [x, z, s, n] of plots) {
    pagoda(x, height(x, z), z, s, n)
    b.finish(scene, facade)
    if (performance.now() - batchStart > 32) {
      await paintFrame()
      batchStart = performance.now()
    }
  }
  for (let [x, z, h] of [
    [0, 78, 1.06],
    [88, -20, 1],
    [0, 121, 1.16],
    [124, 19, 1.08],
  ])
    gate(x, height(x, z), z, h)
  for (let z of [66, 89, 104, 116, 130]) for (let i of [-1, 1]) pathLamp(road(z) + 2.85 * i, z)
  for (let x of [57, 72, 86, 101, 114])
    for (let i of [-1, 1]) pathLamp(x, -21 - 2 * sin(x * 0.18) + 2.8 * i)
  await paintFrame()
  island(-39, 24, -100, 16)
  pagoda(-39, 26, -100, 1.79, 5, true)
  b.rod(-39, 23.4, -100, -39, 25.98, -100, 17.79, 0x8ba662, 1, 48)

  for (let j = 0; j < 14; j++) {
    b.box(-39, 25.95, -94 + j * 0.83, 4.86, 0.1, 0.79, j % 2 ? 0xe7c28f : 0xd8b986)
    if (j % 3 === 1)
      for (let k of [-1, 1]) {
        b.box(-39 + k * 2.6, 26.52, -94 + j * 0.83, 0.17, 1.08, 0.17, red)
        lamp(-39 + k * 2.6, 27.25, -94 + j * 0.83, 0.28)
      }
  }
  for (let i of [-1, 1]) pagoda(-39 + i * 11, 26, -98, 1.32, i === 1 ? 3 : 2, true)
  cliffs()
  for (let [x, y, z, R] of isles.slice(1)) {
    let r = R / 1.125
    island(x, y - 1.46, z, r)
    pagoda(x, y, z, r * 0.16, 2, true)
    b.rod(x, y - 1.57, z, x, y - 0.015, z, R, 0x89b856, 1, 36)
  }
  b.finish(scene, facade)
}
