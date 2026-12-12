import { gestureRig } from './emotes.js'
import { wing } from './wings.js'
import {
  T,
  v,
  group,
  scene,
  mesh,
  grid,
  col,
  pi,
  tau,
  sin,
  cos,
  abs,
  sat,
  lerp,
  rand,
  clock,
} from './core.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
const cream = 0xfff7ef,
  hair = 0xfdf6ff,
  silver = 0xd7c7ef,
  scarlet = 0xe22339,
  wine = 0x8e1036,
  navy = 0x252043,
  ink = 0x19162e,
  gold = 0xf2b961,
  skin = 0xffdec6,
  jade = 0x55eadb
function silk() {
  let m = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
  m.onBeforeCompile = (s) => {
    s.uniforms.time = clock
    s.vertexShader =
      'uniform float time; varying vec3 textile;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      textile=position;
      #ifdef USE_MAP
        float flutter=smoothstep(.25,.92,-position.y);
        float breeze=sin(time*2.9+position.y*8.+position.x*5.);
        transformed.x+=flutter*(.026*breeze+.017*sin(time*1.77+position.y*4.));
        transformed.z+=flutter*(.016*sin(time*3.15+position.x*10.)+.025);
      #endif`,
      )
    s.fragmentShader =
      'varying vec3 textile;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
   float edge=1.-max(0.,dot(normal,normalize(vViewPosition)));
   outgoingLight+=vec3(1.,.77,.56)*pow(edge,3.)*.086+diffuseColor.rgb*.12;
   if(vColor.r>.65 && vColor.g<.64 && vColor.b<.2)
     outgoingLight+=vec3(.64,.42,.16)*pow(max(0.,dot(normal,normalize(vec3(.3,.7,1.)+normalize(vViewPosition)))),20.);
      outgoingLight*=.973+.027*cos(textile.y*829.);
   
   #include <opaque_fragment>`,
      )
  }
  return m
}
const mat = silk()
const clothMap = new T.TextureLoader().load('./silk.jpg')
clothMap.colorSpace = T.SRGBColorSpace
clothMap.anisotropy = 8
const renMat = silk()
renMat.map = new T.TextureLoader().load('./ren-silk.jpg')
renMat.map.colorSpace = T.SRGBColorSpace
renMat.map.anisotropy = 8
const silkMat = silk()
silkMat.map = clothMap
// Preserve the silk embroidery while re-dyeing the fabric under the gold thread.
function dye(style) {
  const m = silk()
  m.map = clothMap
  const compile = m.onBeforeCompile
  m.customProgramCacheKey = () => 'brocade' + style
  m.onBeforeCompile = (s) => {
    compile(s)
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
    vec3 base=diffuseColor.rgb;
    float crimson=smoothstep(.035,.25,base.r-max(base.g*1.95,base.b));
    float silver=smoothstep(.1,.58,min(base.g,base.b));
    vec3 brocade=${style === 1 ? 'vec3(.008,.53,.48)' : 'vec3(.43,.086,.76)'};
    diffuseColor.rgb=mix(base,brocade*(.23+1.38*base.r),crimson);
    diffuseColor.rgb=mix(diffuseColor.rgb,base*${style === 1 ? 'vec3(.28,1.,.89)' : 'vec3(.94,.51,.98)'},silver);
  `,
    )
  }
  return m
}
// UV islands all have their selvage along the lower edge.
function drape(parent, tile, g, tileScale = 1) {
  const ren = tile >= 4
  tile %= 4
  const uv = g.attributes.uv
  for (let j = 0; j < uv.count; j++) {
    const x = uv.getX(j),
      y = uv.getY(j)
    uv.setXY(
      j,
      ((tile % 2) + 0.008 + 0.984 * x) * 0.5,
      1 - (Math.floor(tile / 2) + 0.008 + 0.984 * (1 - tileScale + tileScale * y)) * 0.5,
    )
  }
  return mesh(g, ren ? renMat : silkMat, parent)
}
function cord(g, c, path, r = 0.004) {
  return shape(
    g,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(path.map((p) => v(...p))),
      Math.max(12, path.length * 2),
      r,
      6,
    ),
    c,
  )
}
function shape(parent, g, c) {
  if (!g.attributes.color) {
    let a = [],
      color = col(c)
    for (let j = 0; j < g.attributes.position.count; j++) a.push(...color.toArray())
    g.setAttribute('color', new T.Float32BufferAttribute(a, 3))
  }
  return mesh(g, mat, parent)
}
function oval(parent, c, x, y, z, w, h, d, angle = 0) {
  let m = shape(parent, new T.SphereGeometry(1, 16, 12), c)
  m.position.set(x, y, z)
  m.scale.set(w, h, d)
  m.rotation.z = angle
  return m
}
// Elliptical cross sections for tailored fabric, boots and limbs.
function loft(parent, c, rows, pleat = 0) {
  return shape(
    parent,
    grid(pleat ? 80 : 24, rows.length - 1, (u, t, i, j) => {
      let [y, w, d, x = 0, z = 0] = rows[j],
        a = u * tau,
        f = 1 + pleat * cos(a * 16) * t
      return [
        x + w * f * sin(a),
        y + pleat * 0.15 * cos(16 * a) * t,
        z + d * f * cos(a),
        typeof c === 'function' ? c(a, t, j) : c,
      ]
    }),
  )
}
function lock(g, c, points, w, d = w * 0.6) {
  let curve = new T.CatmullRomCurve3(points.map((p) => v(...p)))
  return shape(
    g,
    grid(12, 21, (u, t) => {
      let p = curve.getPoint(t),
        a = u * tau,
        size = Math.pow(1 - t, 0.61) * (0.68 + sin(t * pi) * 0.72) + 0.004
      let color = col(c).multiplyScalar(
        0.72 +
          0.16 * cos(2 * a) +
          0.27 * Math.exp(-((t - 0.42) ** 2) * 130) +
          0.12 * cos(a * 5 + t * 2),
      )
      return [p.x + sin(a) * w * size, p.y, p.z + cos(a) * d * size, color]
    }),
  )
}
function band(g, c, y, w, d, h) {
  return loft(g, c, [
    [y + h / 2, w, d],
    [y - h / 2, w, d],
  ])
}
function jewel(g, x, y, z, size) {
  let s = shape(g, new T.OctahedronGeometry(1), gold)
  s.position.set(x, y, z)
  s.scale.set(size, size * 1.5, size * 0.65)
  oval(g, jade, x, y, z + Math.sign(z) * size * 0.54, size * 0.59, size * 0.87, size * 0.34)
}
function ribbon(g, side, w, l, y, x, z, flare) {
  let stream = group(g, x, y, z)
  shape(
    stream,
    grid(10, 20, (u, t, i) => {
      let X = side * (t * flare + sin(t * 5) * 0.08) + (u - 0.5) * w * (1 + t * 0.64)
      return [
        X,
        -t * l + abs(u - 0.5) * 0.14 * t * t,
        z * 0.09 + sin(7 * t + side) * 0.035 + t * 0.18 + sin(u * pi) * 0.028,
        i < 2 || i > 8 || t === 0.9 ? gold : t > 0.9 ? wine : scarlet,
      ]
    }),
  )
  return stream
}
function blossom(g, x, y, z, r) {
  for (let j = 0; j < 5; j++) {
    let a = (j * tau) / 5
    oval(g, scarlet, x + sin(a) * r * 0.53, y + cos(a) * r * 0.53, z, r * 0.37, r * 0.61, r * 0.28, -a)
  }
  oval(g, gold, x, y, z + 0.008, r * 0.32, r * 0.32, r * 0.32)
}
// The two portraits share a UV sheet. The narrow projection keeps eyes off the temples.
const faces = new T.TextureLoader().load('./faces.jpg')
faces.colorSpace = T.SRGBColorSpace
faces.anisotropy = 4
function blossomPin(g, x, y, z) {
  for (let j = 0; j < 8; j++) {
    const a = (j * pi) / 4
    oval(g, gold, x + 0.021 * sin(a), y + 0.021 * cos(a), z, 0.006, 0.021, 0.004, -a)
  }
  oval(g, 0x064c56, x, y, z - 0.004, 0.016, 0.016, 0.008)
}
function headModel(g, male = false) {
  const f = grid(112, 76, (u, t) => {
    const a = tau * u,
      b = pi * t,
      front = Math.max(0, -cos(a)),
      jaw = sat((t - 0.56) * 2.38)
    const nose = Math.exp(-((t - 0.61) ** 2) * 575) * front ** 72
    const bridge = Math.exp(-((t - 0.564) ** 2) * 130) * front ** 96
    const mouth = Math.exp(-((t - 0.657) ** 2) * 840) * front ** 20
    const socket = Math.exp(-((t - 0.523) ** 2) * 380 - (Math.abs(a - pi) - 0.393) ** 2 * 16)
    const cheek = Math.exp(-((t - 0.59) ** 2) * 120)
    const x = sin(a) * 0.136 * sin(b) * (1 - (male ? 0.54 : 0.64) * jaw + 0.038 * cheek)
    const y = cos(b) * 0.183 + (male ? 0.013 : 0.018) * jaw ** 2
    const z =
      cos(a) * 0.147 * sin(b) -
      0.021 * t -
      (male ? 0.069 : 0.058) * jaw -
      (male ? 0.022 : 0.017) * nose -
      0.009 * bridge -
      0.008 * mouth -
      0.011 * cheek * front +
      0.004 * socket -
      0.007 * front ** 4 * Math.exp(-((t - 0.475) ** 2) * 255)
    return [x, y, z]
  })
  const uv = f.attributes.uv
  for (let j = 0; j < uv.count; j++) {
    let u = (uv.getX(j) - 0.5) * tau,
      t = uv.getY(j),
      y = cos(pi * t) * 0.183
    let a = 0.5 + u / (male ? 1.79 : 1.87),
      b = (male ? 0.343 : 0.365) + (-y - 0.017) / (male ? 0.19 : 0.18)
    b -= 0.043 * sin((b - 0.35) * 14) * Math.exp(-32 * (b - 0.35) ** 2)
    uv.setXY(j, (Number(male) + 0.012 + 0.976 * sat(a)) * 0.5, 1 - (0.015 + 0.97 * sat(b)))
  }
  let face = new T.MeshLambertMaterial({
    map: faces,
    side: T.DoubleSide,
    color: male ? 0xfff8f4 : 0xfff8f7,
  })
  face.customProgramCacheKey = () => (male ? 'ren' : 'yuna')
  face.onBeforeCompile = (s) => {
    s.uniforms.time = clock
    s.fragmentShader =
      'uniform float time;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
 // Work in local portrait coordinates, origin at the top left.
 vec2 uv=vec2(vMapUv.x*2.-${male ? '1.' : '0.'},1.-vMapUv.y);
 vec2 offset=vec2(abs(uv.x-.5)-.228,uv.y-${male ? '.343' : '.367'});
 float side=sign(uv.x-.5);
 float eye=1.-smoothstep(.139,.204,abs(offset.x));
 float blink=1.-smoothstep(.013,.105,abs(mod(time+1.24+.15*sin(time*1.7),4.51)-.14));
 float lash=offset.y-.022+.024*pow(min(1.,abs(offset.x)*6.3),2.);
 float lid=eye*(1.-smoothstep(.049,.104,abs(offset.y)));
 vec2 sampleUV=vMapUv;
 // Small shifts of gaze and a lowering upper lid. Keep brows and nose still.
 float gaze=sin(time*.79+.32*sin(time*2.1))*.009;
 sampleUV.x-=.5*gaze*lid*(1.-smoothstep(.065,.115,abs(offset.x)));
 sampleUV.y+=blink*lid*(.119-.209*smoothstep(-.01,.01,lash));
 vec3 albedo=texture2D(map,sampleUV).rgb;
 float line=(1.-smoothstep(.003,.011,abs(lash)))*eye*blink;
 albedo=mix(albedo,vec3(.067,.025,.034),line);
 vec2 iris=(offset-vec2(gaze*side,0.))*vec2(side,1.);
 float pupil=1.-smoothstep(.034,.058,length(iris));
 float spark=1.-smoothstep(.006,.015,length(iris-vec2(.016,-.011)));
 float glint=1.-smoothstep(.001,.008,length(iris+vec2(.02,-.012)));
 albedo+=(1.-blink)*(vec3(.94,.94,1.)*(spark+.63*glint)+pupil*smoothstep(.0,.043,iris.y)*${male ? 'vec3(.88,.31,.036)' : 'vec3(.018,.54,.58)'});
 float blush=exp(-dot(offset-vec2(.041,.159),offset-vec2(.041,.159))*66.);
 albedo*=mix(vec3(1.),vec3(1.025,.84,.86),blush);
 albedo*=1.-.14*smoothstep(.32,.49,abs(uv.x-.5))-.16*(1.-smoothstep(.08,.41,uv.y));
 diffuseColor.rgb*=albedo;`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
 vec3 fill=reflectedLight.indirectDiffuse/max(vec3(.001),diffuseColor.rgb);
 vec3 sun=reflectedLight.directDiffuse/max(vec3(.001),diffuseColor.rgb);
 float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
 outgoingLight=diffuseColor.rgb*(vec3(.49,.46,.49)+.65*fill+.32*sun);
 outgoingLight+=rim*(.11*diffuseColor.rgb+vec3(.038,.019,.026));
 #include <opaque_fragment>`,
        )
  }
  mesh(f, face, g)
  const dark = male ? 0x11182a : silver,
    light = male ? 0x333955 : hair
  oval(g, dark, 0, 0.036, 0.046, 0.161, 0.179, 0.151)
  shape(
    g,
    grid(82, 25, (u, t) => {
      let a = u * tau,
        b = t * (2.18 + 1.12 * cos(a) + 0.063 * sin(a * 7))
      return [
        0.16 * sin(a) * sin(b),
        0.203 * cos(b) + 0.008,
        0.179 * cos(a) * sin(b) + 0.012,
        col(light).lerp(col(dark), sat(b * 0.38 + 0.19 * cos(a * 35))),
      ]
    }),
  )
  for (let i of [-1, 1]) {
    oval(g, skin, i * 0.134, -0.025, 0.001, 0.026, 0.04, 0.021)
    if (!male || i === 1) jewel(g, i * 0.151, -0.088, 0.001, 0.014)

    // Swept, overlapping fringe fans outward from a slightly off-centre part.
    for (let j = 0; j < 21; j++) {
      const q = j / 20,
        x = 0.022 + i * q * 0.143 - 0.022 * q,
        end = 0.035 - 0.098 * q ** 4 + 0.019 * sin(j * 2.75)
      const z = -0.185 + 0.098 * q * q
      lock(
        g,
        j % 4 ? light : dark,
        [
          [0.02, 0.204, -0.032],
          [0.022 + i * 0.082 * q, 0.174 - q * 0.013, -0.124 + 0.065 * q * q],
          [x * 0.8, 0.107 - q * q * 0.022, z - 0.002],
          [x, 0.068 - 0.059 * q * q, z - 0.016],
          [x + i * (0.032 + 0.043 * sin(3 * q)) - 0.016, end, z + 0.013 + q * 0.021],
        ],
        j % 4 ? 0.024 : 0.006,
        0.01,
      )
    }
    for (let j = 0; j < 13; j++) {
      const q = j / 12,
        len = male ? 0.14 + 0.08 * q : 0.32 + 0.18 * q + 0.086 * sin(j * 3.4)
      lock(
        g,
        j % 4 ? light : dark,
        [
          [0.08 * i, 0.157, -0.061],
          [0.148 * i, 0.081, -0.093 + 0.18 * q],
          [0.156 * i, -0.042, -0.112 + 0.21 * q],
          [(0.137 + 0.039 * q) * i, -len * 0.64, -0.145 + 0.234 * q],
          [(0.13 + 0.067 * q + 0.019 * sin(j)) * i, -len, -0.166 + 0.29 * q],
        ],
        j % 3 ? 0.024 : 0.009,
        0.015,
      )
    }
    for (let j = 0; j < 18; j++) {
      const q = j / 17,
        a = i * (1.68 * q)
      lock(
        g,
        j % 3 ? light : dark,
        [
          [0.028, 0.188, -0.025],
          [0.104 * sin(a), 0.169, 0.113 * cos(a)],
          [0.166 * sin(a), 0.065, 0.179 * cos(a)],
          [0.164 * sin(a), -0.056, 0.174 * cos(a)],
          [0.119 * sin(a), -0.18 + 0.029 * sin(j * 5), 0.12 * cos(a)],
        ],
        0.025,
        0.025,
      )
    }
    // Broad swept locks sit over fine strands and curl clear of the eyes.
    for (let k = 0; k < 4; k++) {
      const a = k * 0.012
      lock(
        g,
        k === 1 ? dark : light,
        [
          [0.022 + i * 0.013, 0.199, -0.059],
          [i * (0.042 + a), 0.154 + a, -0.157 + a],
          [i * (0.099 + a), 0.076 + a, -0.162 + 1.4 * a],
          [i * (0.141 + a), 0.041 - a, -0.128 + 1.3 * a],
          [i * (0.172 + a), 0.045 - 2 * a, -0.099 + a],
        ],
        0.024 - k * 0.002,
        0.013,
      )
    }
    if (male && i === 1) {
      cord(
        g,
        gold,
        [
          [0.151, -0.029, -0.04],
          [0.171, -0.067, -0.069],
          [0.164, -0.122, -0.077],
        ],
        0.003,
      )
      jewel(g, 0.164, -0.128, -0.077, 0.014)
    }
    for (let j = 0; j < 6; j++) {
      const q = j / 5,
        x = i * (0.083 + 0.061 * q)
      lock(
        g,
        j % 2 ? light : dark,
        [
          [0.019, 0.205, -0.042],
          [x * 0.71, 0.158, -0.156 + q * 0.053],
          [x, 0.067, -0.173 + 0.071 * q],
          [x + i * 0.019, -0.019, -0.166 + 0.055 * q],
          [x + i * 0.034, -0.112 + 0.065 * q, -0.14 + 0.035 * q],
        ],
        0.009,
        0.004,
      )
    }
    if (!male) {
      blossom(g, i * 0.146, 0.039, -0.105, 0.038)
      blossom(g, i * 0.16, 0.091, -0.063, 0.026)
      cord(
        g,
        gold,
        [
          [i * 0.152, 0.04, -0.096],
          [i * 0.177, 0.118, -0.041],
          [i * 0.188, 0.162, 0.046],
        ],
        0.005,
      )
      for (let k = 0; k < 2; k++) {
        const x = i * (0.175 + 0.021 * k)
        cord(
          g,
          gold,
          [
            [i * 0.152, 0.04, -0.096],
            [x, -0.033, -0.094],
            [x, -0.097 - 0.051 * k, -0.086],
          ],
          0.002,
        )
        jewel(g, x, -0.109 - 0.051 * k, -0.086, 0.011)
      }
    }
  }
  // A few fine strands break the outline of the main locks.
  for (let j = 0; j < 7; j++) {
    const x = (j - 3) * 0.027
    lock(
      g,
      j % 3 ? light : dark,
      [
        [0.014, 0.208, -0.041],
        [x * 0.68, 0.15, -0.167 + x * x * 3],
        [x, 0.068, -0.194 + x * x * 4],
        [x + 0.027, 0.021 + 0.023 * sin(j * 4), -0.18 + x * x * 3],
      ],
      0.004,
      0.002,
    )
  }
  if (male) {
    // Loose crown strands follow the skull before curling past the temples.
    for (let side of [-1, 1])
      for (let j = 0; j < 14; j++) {
        const u = j / 13,
          sweep = side * (0.135 + 0.048 * u),
          lift = 0.016 * sin(j * 3.7)
        lock(
          g,
          [0x20223a, 0x12152a, 0x373448, 0x2c2b41][j % 4],
          [
            [0.017, 0.198, -0.027],
            [0.022 + 0.038 * side, 0.226 + lift, -0.061 + u * 0.11],
            [sweep * 0.72, 0.179 + lift, -0.123 + u * 0.196],
            [sweep, 0.093 + lift, -0.104 + u * 0.212],
            [sweep * 1.084, 0.037 - 0.083 * u, -0.076 + u * 0.179],
            [sweep * 1.19, -0.002 + 0.046 * sin(j * 4), -0.087 + u * 0.155],
          ],
          j % 3 ? 0.017 : 0.007,
          0.011,
        )
      }
    for (let j = 0; j < 23; j++) {
      let a = j * 2.4
      lock(
        g,
        j % 2 ? 0x262b46 : 0x13182b,
        [
          [0.09 * sin(a), 0.124, 0.06 * cos(a)],
          [0.137 * sin(a), 0.07, 0.121 + 0.056 * cos(a)],
          [0.159 * sin(a), -0.058, 0.116 + 0.061 * cos(a)],
          [0.164 * sin(a) + 0.034, -0.17 - 0.12 * cos(a), 0.139 + 0.098 * cos(a)],
        ],
        0.033,
      )
    }
    for (let i of [-1, 1])
      for (let j = 0; j < 13; j++) {
        const q = j / 12,
          x = i * (0.12 + 0.051 * q)
        lock(
          g,
          [0x131526, 0x303049, 0x171b2c][j % 3],
          [
            [0.035, 0.193, -0.033],
            [x * 0.71, 0.174 - 0.034 * q, -0.126 + q * 0.098],
            [x * 0.96, 0.082, -0.129 + 0.14 * q],
            [x + i * 0.02, -0.018, -0.098 + 0.16 * q],
            [
              i * (0.144 + 0.048 * sin(j * 4)),
              -0.19 - 0.18 * q + 0.044 * cos(j * 6),
              0.014 + 0.233 * q,
            ],
          ],
          0.024,
          0.015,
        )
      }
    for (let j = 0; j < 9; j++) {
      const q = j / 8
      lock(
        g,
        j % 2 ? 0x22263c : 0x191b2d,
        [
          [0.048, 0.199, -0.042],
          [0.064, 0.18, -0.148],
          [-0.007 - 0.081 * q, 0.108, -0.191 + 0.02 * q],
          [-0.036 - 0.11 * q, 0.043 + 0.022 * q, -0.18 + 0.054 * q],
          [-0.018 - 0.159 * q, -0.009 + 0.112 * q, -0.174 + 0.091 * q],
        ],
        0.02,
        0.011,
      )
    }
  }
}
function bake(parent) {
  for (let child of [...parent.children]) if (child.isGroup) bake(child)
  for (const material of [mat, silkMat, renMat]) {
    let gs = []
    for (let child of [...parent.children])
      if (child.material === material) {
        child.updateMatrix()
        let g = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry
        g.applyMatrix4(child.matrix)
        if (material === mat) g.deleteAttribute('uv')
        gs.push(g)
        parent.remove(child)
      }
    if (gs.length) mesh(mergeGeometries(gs), material, parent)
  }
}
export function makeYuna(style = 0) {
  let root = group(scene),
    body = group(root, 0, 0.91, 0),
    chest = group(body),
    head = group(chest, 0, 0.661, -0.014),
    pony = group(head, 0, 0.138, 0.159)
  const male = style === 3
  headModel(head, male)
  head.scale.setScalar(male ? 0.747 : 0.764)
  if (male) {
    root.scale.set(1.035, 1.085, 1.04)
    chest.scale.x = 1.058
  }
  if (male) {
    for (let j = 0; j < 23; j++) {
      const a = j * 2.4
      lock(
        pony,
        j % 3 ? 0x172033 : 0x292841,
        [
          [0, -0.056, -0.047],
          [sin(a) * 0.068, -0.157, 0.046 + cos(a) * 0.053],
          [sin(a) * 0.096, -0.39, 0.106 + cos(a) * 0.064],
          [0.064 + 0.11 * sin(a), -0.65, 0.129 + 0.06 * cos(a)],
          [0.103 * sin(a) - 0.039, -0.91 - 0.21 * cos(a), 0.13 + 0.09 * cos(a)],
        ],
        0.038,
      )
    }
    const tie = band(pony, gold, -0.241, 0.091, 0.071, 0.03)
    tie.position.z = 0.077
  }
  if (style !== 1 && !male)
    for (let j = 0; j < 34; j++) {
      let a = j * 2.4,
        d = rand(0.045, 0.12),
        len = rand(0.92, 1.41) * (style === 2 ? 0.47 : 1)
      lock(
        pony,
        [silver, hair, 0xf0e5ff, hair][j % 4],
        [
          [0, 0, 0],
          [cos(a) * d, 0.045 + sin(a) * 0.047, 0.11],
          [cos(a) * d * 1.08, -0.2, 0.176 + sin(a) * d],
          [cos(a) * d * 0.98 + 0.052, -len * 0.72, 0.23 + sin(a) * d],
          [cos(a) * d * 1.56 - 0.07, -len, 0.31 + sin(a) * 0.147],
        ],
        rand(0.027, 0.052),
      )
    }
  const shade = male ? 0x11233e : 0x321934,
    accent = male ? 0x107588 : wine,
    main = male ? 7 : 0
  const torso = [
    [0.491, 0.061, 0.06],
    [0.466, 0.105, 0.075],
    [0.437, 0.166, 0.087],
    [0.398, male ? 0.194 : 0.172, 0.103],
    [0.356, male ? 0.186 : 0.166, male ? 0.112 : 0.129, 0, male ? -0.006 : -0.018],
    [0.317, male ? 0.178 : 0.156, male ? 0.113 : 0.122, 0, -0.01],
    [0.263, male ? 0.158 : 0.137, 0.101],
    [0.212, male ? 0.147 : 0.119, 0.087],
    [0.159, male ? 0.139 : 0.114, 0.084],
    [0.101, 0.136, 0.098],
    [0.04, 0.163, 0.117],
    [0, 0.171, 0.126],
  ]
  function contour(t) {
    const n = t * (torso.length - 1),
      k = Math.min(torso.length - 2, Math.floor(n))
    return [0, 1, 2, 4].map((j) => lerp(torso[k][j] || 0, torso[k + 1][j] || 0, n - k))
  }
  drape(
    chest,
    male ? 7 : 2,
    grid(64, 44, (u, t) => {
      let [y, w, d, z] = contour(t),
        a = tau * u
      const pleat = 0.002 * sin(9 * a + t * 24) * sin(t * pi)
      return [
        sin(a) * (w + pleat),
        y,
        z + cos(a) * (d + pleat),
        col(0xffffff).multiplyScalar(0.89 + pleat * 49),
      ]
    }),
  )
  if (male) {
    // Drape the uniform front over the rib cage with a separate UV projection
    // so that the clasps and crossed placket stay in proportion at the waist.
    drape(
      chest,
      5,
      grid(46, 36, (u, t) => {
        const [y, w, d, z] = contour(0.84 * t),
          a = (0.5 - u) * pi
        const ripple = 0.0025 * sin(16 * a + 31 * t) * t
        return [
          sin(a) * (w + 0.006),
          y,
          z - cos(a) * (d + 0.008 + ripple),
          col(0xffffff).multiplyScalar(1.02 + ripple * 53),
        ]
      }),
    )
    loft(chest, 0x111a2b, [
      [0.526, 0.066, 0.064],
      [0.5, 0.071, 0.068],
      [0.466, 0.096, 0.079],
    ])
    band(chest, 0xd8a460, 0.527, 0.067, 0.064, 0.004)
    for (let i of [-1, 1]) {
      cord(
        chest,
        0xcaa45f,
        [
          [i * 0.064, 0.522, 0],
          [i * 0.047, 0.517, -0.048],
          [0, 0.493, -0.074],
        ],
        0.0026,
      )
      for (let k = 0; k < 2; k++)
        cord(
          chest,
          gold,
          [
            [i * 0.158, 0.42, -0.053],
            [i * 0.193, 0.407, -0.067],
            [i * 0.224, 0.393 - 0.015 * k, -0.071],
            [i * 0.246, 0.403, -0.039],
          ],
          0.002,
        )
    }
  }
  loft(chest, male ? 0xe5af91 : skin, [
    [0.62, 0.05, 0.049],
    [0.531, 0.043, 0.044],
    [0.48, 0.054, 0.051],
    [0.446, 0.09, 0.068],
  ])
  if (!male) {
    band(chest, shade, 0.492, 0.062, 0.061, 0.048)
    band(chest, gold, 0.515, 0.063, 0.062, 0.005)
    // Raised collar and two fitted lapels track the curvature of the ribs.
    for (const i of [-1, 1]) {
      function lapel(u, t) {
        let [y, w, d, z] = contour(t * 0.627)
        const a = i * (0.86 * (1 - t) ** 2 + 0.11 + 0.36 * t + u * (0.32 + 0.21 * (1 - t))) - 0.23 * t
        return [(w + 0.008) * sin(a), y + 0.019 * (1 - t), z - (d + 0.008) * cos(a)]
      }
      drape(
        chest,
        main,
        grid(12, 32, (u, t) => [...lapel(u, t), 0xffffff]),
        0.46,
      )
      for (let u of [0, 1])
        cord(
          chest,
          gold,
          Array.from({ length: 18 }, (_, k) => lapel(u, k / 17)),
          0.0032,
        )
    }
    for (let k = 0; k < 3; k++) {
      const z = [-0.121, -0.148, -0.154][k],
        y = 0.408 - 0.032 * k
      oval(chest, gold, 0, y, z, 0.009, 0.009, 0.005)
    }
  }
  loft(chest, shade, [
    [0.221, 0.133, 0.096],
    [0.154, 0.131, 0.099],
    [0.06, 0.163, 0.122],
  ])
  for (let y of [0.215, 0.095, 0.072])
    band(chest, gold, y, y > 0.13 ? 0.143 : 0.16, y > 0.13 ? 0.102 : 0.123, 0.008)
  drape(
    chest,
    main,
    grid(72, 10, (u, t) => {
      const a = u * tau
      return [
        (0.146 + 0.012 * t) * sin(a),
        0.19 - 0.075 * t + 0.015 * sin(a * 2),
        (0.109 + 0.012 * t) * cos(a),
        0xffffff,
      ]
    }),
    0.17,
  )
  if (!male) {
    jewel(chest, 0, 0.149, -0.128, 0.033)
    jewel(chest, 0, 0.438, -0.101, 0.025)
    for (let i of [-1, 1]) {
      cord(
        chest,
        gold,
        [
          [i * 0.047, 0.496, -0.045],
          [i * 0.051, 0.466, -0.076],
          [0, 0.433, -0.106],
        ],
        0.003,
      )
      cord(
        chest,
        shade,
        [
          [i * 0.059, 0.492, -0.029],
          [i * 0.085, 0.458, -0.061],
          [i * 0.061, 0.43, -0.097],
          [i * 0.018, 0.395, -0.131],
        ],
        0.008,
      )
      for (let j = 0; j < 4; j++)
        oval(
          chest,
          gold,
          i * (0.019 + j * 0.014),
          0.398 + 0.014 * j,
          -0.133 + 0.012 * j,
          0.005,
          0.006,
          0.005,
        )
    }
  } else {
    const clasp = shape(chest, new T.TorusGeometry(0.029, 0.005, 8, 26), gold)
    clasp.position.set(0, 0.131, -0.126)
    oval(chest, 0x1c9da6, 0, 0.131, -0.126, 0.021, 0.022, 0.009)
  }
  let legs = [],
    arms = [],
    tails = [],
    wings = []
  for (let i of [-1, 1]) {
    if (!male) {
      if (style !== 1) {
        const bow = group(head, i * 0.036, 0.149, 0.144)
        drape(
          bow,
          0,
          grid(28, 16, (u, t) => {
            const a = t * tau
            return [
              i * (0.018 + 0.163 * u - 0.021 * u * u * cos(a)),
              0.036 * u + sin(a) * (0.021 + 0.039 * u),
              cos(a) * (0.022 + 0.024 * u) + sin(u * pi) * 0.046,
              0xffffff,
            ]
          }),
        )
        tails.push(ribbon(head, i, 0.031, 0.622, 0.143, i * 0.066, 0.174, 0.176))
      } else oval(head, hair, i * 0.129, 0.092, 0.088, 0.091, 0.094, 0.09)
    }
    const leg = group(body, 0.087 * i, 0, 0),
      knee = group(leg, 0, -0.441, 0)
    leg.rotation.z = i * (male ? 0.056 : 0.032)
    leg.rotation.y = -i * 0.075
    const legTone = male ? 0x182238 : 0x43324d
    loft(leg, legTone, [
      [0.062, 0.08, 0.094],
      [0.009, 0.092, 0.111, 0, 0.01],
      [-0.073, 0.092, 0.107],
      [-0.164, 0.086, 0.092, 0, -0.006],
      [-0.259, 0.074, 0.078, 0, -0.007],
      [-0.353, 0.057, 0.063],
      [-0.409, 0.055, 0.056],
      [-0.454, 0.05, 0.051],
      [-0.47, 0.038, 0.04],
    ])
    if (!male) {
      band(leg, ink, -0.3, 0.07, 0.074, 0.044)
      band(leg, gold, -0.28, 0.073, 0.077, 0.006)
      jewel(leg, -0.032 * i, -0.31, -0.067, 0.012)
    }
    loft(knee, legTone, [
      [0.034, 0.051, 0.055],
      [-0.008, 0.052, 0.052],
      [-0.067, 0.051, 0.054, 0, 0.007],
      [-0.156, 0.056, 0.063, 0, 0.015],
      [-0.343, 0.032, 0.04, 0, 0.009],
    ])
    const boot = [
      [0.011, 0.056, 0.057],
      [-0.057, 0.055, 0.061, 0, 0.004],
      [-0.123, 0.061, 0.072, 0, 0.012],
      [-0.18, 0.058, 0.069, 0, 0.016],
      [-0.232, 0.049, 0.061, 0, 0.016],
      [-0.301, 0.037, 0.046, 0, 0.011],
      [-0.358, 0.035, 0.044],
      [-0.4, 0.043, 0.053],
      [-0.431, 0.05, 0.066, 0, -0.01],
    ]
    loft(knee, ink, boot)
    drape(
      knee,
      main,
      grid(34, 10, (u, t) => {
        const a = u * tau
        return [
          sin(a) * 0.059,
          -0.073 * t + 0.058 * (1 - t) * cos(a * 2),
          0.063 * cos(a) + 0.005,
          0xffffff,
        ]
      }),
      0.46,
    )
    for (let j of [-1, 1])
      cord(
        knee,
        gold,
        boot.map(([y, w, d, x, z]) => [j * 0.61 * w, y, (z || 0) - d * 0.81]),
        0.0025,
      )
    jewel(knee, 0, -0.028, -0.061, 0.017)
    band(knee, gold, -0.361, 0.039, 0.046, 0.008)
    const ankle = group(knee, 0, -0.41, 0)
    legs.push([leg, knee, i, ankle])
    loft(ankle, shade, [
      [0.044, 0.034, 0.043],
      [0.019, 0.043, 0.066, 0, -0.014],
      [-0.005, 0.049, 0.108, 0, -0.051],
      [-0.021, 0.053, 0.123, 0, -0.066],
      [-0.044, 0.052, 0.122, 0, -0.066],
    ])
    loft(ankle, accent, [
      [-0.03, 0.055, 0.124, 0, -0.066],
      [-0.052, 0.051, 0.122, 0, -0.066],
      [-0.056, 0.047, 0.115, 0, -0.066],
    ])
    loft(ankle, ink, [
      [-0.034, 0.044, 0.053],
      [-0.073, 0.034, 0.037],
    ])
    oval(ankle, gold, 0, -0.017, -0.155, 0.037, 0.014, 0.038)
    const arm = group(chest, (male ? 0.187 : 0.169) * i, 0.38, 0),
      elbow = group(arm, 0, -0.264, 0)

    // Long fitted gloves, articulated forearms and curled individual fingers.
    loft(arm, shade, [
      [0.056, 0.012, 0.012],
      [0.042, 0.046, 0.046],
      [0.01, 0.061, 0.064],
      [-0.055, 0.055, 0.057],
      [-0.124, 0.049, 0.052],
      [-0.19, 0.042, 0.049],
      [-0.264, 0.038, 0.04],
      [-0.29, 0.021, 0.028],
    ])
    loft(elbow, shade, [
      [0.026, 0.031, 0.033],
      [0, 0.04, 0.044],
      [-0.058, 0.045, 0.048],
      [-0.136, 0.037, 0.041],
      [-0.232, 0.025, 0.029],
      [-0.268, 0.024, 0.029],
    ])
    const hand = group(elbow, 0, -0.25, 0)
    const fingers = []
    arms.push([arm, elbow, i, hand, fingers])
    hand.rotation.y = i * 0.31
    loft(hand, ink, [
      [0.014, 0.025, 0.031],
      [-0.041, 0.024, 0.041],
      [-0.079, 0.018, 0.039],
      [-0.089, 0.014, 0.033],
    ])
    for (let j = 0; j < 4; j++) {
      const len = [0.072, 0.079, 0.073, 0.057][j],
        z = (j - 1.5) * 0.018
      const finger = group(hand, 0, -0.077, z)
      fingers.push(finger)
      cord(
        finger,
        male ? shade : skin,
        [
          [0, 0, 0],
          [0, -0.027, z * 0.04],
          [-i * 0.009, -0.006 - len * 0.77, z * 0.12],
          [-i * 0.02, -0.003 - len, z * 0.09],
        ],
        0.0085,
      )
    }
    cord(
      hand,
      ink,
      [
        [0, -0.021, -0.018],
        [-0.014 * i, -0.055, -0.047],
        [-0.029 * i, -0.089, -0.046],
      ],
      0.012,
    )
    band(elbow, gold, -0.238, 0.031, 0.034, 0.009)
    drape(
      arm,
      male ? 7 : 2,
      grid(40, 24, (u, t) => {
        const a = tau * u,
          r = 0.013 + 0.061 * sin(Math.min(1, 3.17 * t) * pi * 0.5) - 0.018 * t * t
        return [
          r * sin(a),
          0.064 - 0.219 * t,
          (r + 0.008) * cos(a),
          col(0xffffff).multiplyScalar(0.85 + 0.12 * cos(a * 9 + t * 2)),
        ]
      }),
    )
    band(arm, accent, -0.142, 0.064, 0.067, 0.034)
    band(arm, gold, -0.156, 0.064, 0.068, 0.007)
    if (male) {
      for (let k = 0; k < 1; k++) {
        const y = 0.067 - k * 0.034
        drape(
          arm,
          7,
          grid(36, 12, (u, t) => {
            const a = tau * u,
              r = 0.014 + (0.079 - k * 0.008) * Math.sqrt(t)
            return [
              r * sin(a),
              y - t * 0.077 + i * 0.015 * sin(a) + 0.022 * sin(a * 2 + 0.8),
              1.1 * r * cos(a),
              0xffffff,
            ]
          }),
          0.46,
        )
      }
    }
    drape(
      elbow,
      main,
      grid(48, 28, (u, t) => {
        const a = tau * u,
          fold = cos(a * 9 + t * 2),
          r = 0.048 + (male ? 0.016 : 0.083) * t ** 1.6 + 0.004 * t * fold
        return [
          sin(a) * r,
          -0.002 - t * (male ? 0.204 : 0.275 + 0.102 * cos(a)),
          cos(a) * r + t * (male ? 0.003 : 0.074),
          col(0xffffff).multiplyScalar(0.87 + 0.13 * fold),
        ]
      }),
    )
    if (!male) blossom(elbow, i * 0.099, -0.215, 0.056, 0.024)
    for (let j = 0; j < 2; j++) {
      const chain = Array.from({ length: 13 }, (_, k) => {
        const q = k / 12,
          a = q * i * 1.48
        return [0.166 * sin(a), 0.15 - (0.057 + j * 0.033) * sin(q * pi) - 0.018 * q, -0.129 * cos(a)]
      })
      cord(chest, gold, chain, 0.002)
      for (let k = 2; k < 12; k += 3) oval(chest, j ? jade : gold, ...chain[k], 0.004, 0.006, 0.005)
    }
    if (!style || male) wings.push([wing(chest, i, male), i])
  }
  const skirt = group(body)
  // Wrap skirt, split side panels and an independently moving embroidered train.
  drape(
    skirt,
    male ? 7 : 2,
    grid(100, 28, (u, t) => {
      let a = tau * u,
        fold = cos(16 * a + 0.6 * t) * (male ? 0.14 : 1),
        r = 0.149 + 0.047 * Math.sin(t * 1.65) + (male ? 0.019 : 0.086) * t ** 2 + 0.012 * fold * t
      return [
        sin(a) * r,
        0.094 - (male ? 0.176 : style === 1 ? 0.56 : style === 2 ? 0.32 : 0.383) * t + 0.008 * fold * t,
        cos(a) * r * 0.84,
        col(0xffffff).multiplyScalar(0.81 + 0.18 * fold),
      ]
    }),
  )
  for (let i of [-1, 1]) {
    drape(
      skirt,
      main,
      grid(56, 42, (u, t) => {
        let a = i * (0.006 + u * (3.14 - (male ? 1.22 : 0.74) * t) + 0.07 * t),
          fold = cos(a * 11 + t),
          r = 0.159 + 0.069 * Math.sin(t * 1.65) + 0.132 * t + 0.014 * fold * t
        return [
          sin(a) * r,
          0.089 -
            t *
              ((male ? 0.925 : style === 1 ? 0.76 : style === 2 ? 0.59 : 0.817) -
                (style === 1 ? 0.11 : 0.46) * u ** 1.65) +
            0.035 * sin(3 * pi * u) * t,
          cos(a) * r * 0.875 + t * t * 0.13,
          col(0xffffff).multiplyScalar(0.85 + 0.15 * fold),
        ]
      }),
    )
    const stole = group(body, i * 0.132, 0.144, 0.07)
    drape(
      stole,
      male ? 7 : 0,
      grid(18, 30, (u, t) => {
        let w = (u - 0.5) * (0.043 + 0.048 * t)
        return [
          i * (0.215 * t + 0.041 * sin(t * 5)) + w,
          -t * (i === 1 ? 0.681 : 0.54) + 0.057 * t * u,
          0.346 * t + 0.024 * sin(pi * u) + 0.041 * sin(t * 6),
          0xffffff,
        ]
      }),
    )
    tails.push(stole)
  }
  if (male) {
    // Asymmetric shoulder mantle, pinned at the collar.
    drape(
      chest,
      7,
      grid(32, 14, (u, t) => {
        const a = -1.51 + u * 2.54
        return [
          -(0.071 + 0.141 * t) * cos(a) - 0.037 * t,
          0.496 - 0.103 * t - 0.058 * sin(u * pi) * t,
          (0.074 + 0.114 * t) * sin(a),
          0xffffff,
        ]
      }),
      0.46,
    )
    blossomPin(chest, -0.174, 0.401, -0.094)
    const cape = group(chest, 0, 0.435, 0.123)
    drape(
      cape,
      6,
      grid(54, 50, (u, t) => {
        let fold = cos(u * 28 + t * 3)
        return [
          (u - 0.5) * (0.369 + 0.14 * t) + 0.033 * t,
          -t * (0.866 + 0.08 * u + 0.093 * sin(pi * u)),
          0.021 + 0.014 * fold + t * 0.287 + 0.03 * sin(t * pi),
          col(0xffffff).multiplyScalar(0.87 + 0.13 * fold),
        ]
      }),
    )
    tails.push(cape)
  } else {
    for (let i of [-1, 1]) oval(chest, wine, i * 0.078, 0.135, 0.121, 0.096, 0.049, 0.041, 0.37 * i)
    jewel(chest, 0, 0.136, 0.174, 0.036)
  }
  if (style && !male) {
    skirt.scale.y = style === 1 ? 1.06 : 1.08
    skirt.scale.x = 1.1
    if (style === 1) {
      // Mio's sea-glass stole, pearl collar and folded floral comb.
      drape(
        chest,
        0,
        grid(52, 13, (u, t) => {
          const a = tau * u,
            w = 0.101 + t * 0.16
          return [
            sin(a) * w,
            0.5 - 0.18 * t + 0.019 * t * cos(6 * a),
            cos(a) * (0.081 + 0.081 * t),
            0xffffff,
          ]
        }),
        0.32,
      )
      for (let j = -6; j <= 6; j++) {
        const a = j * 0.203
        oval(
          chest,
          0xcffbee,
          sin(a) * 0.19,
          0.369 - 0.058 * cos(a),
          -0.162 * cos(a),
          0.011,
          0.011,
          0.011,
        )
      }
      for (let j = 0; j < 4; j++) blossom(head, -0.145, 0.09 + j * 0.022, 0.01, 0.043 - j * 0.005)
    }
    if (style === 2) {
      let umbrella = group(chest, -0.266, 0.006, 0.03)
      umbrella.rotation.z = 0.14
      loft(umbrella, 0x512820, [
        [1.19, 0.011, 0.011],
        [0.01, 0.011, 0.011],
      ])
      loft(
        umbrella,
        (a, t, j) => (j === 3 ? gold : cos(a * 10) < 0 ? 0xd0abff : 0x58367c),
        [
          [1.16, 0.02, 0.02],
          [1.1, 0.29, 0.29],
          [0.97, 0.64, 0.64],
          [0.948, 0.66, 0.66],
        ],
        0.023,
      )
      oval(umbrella, gold, 0, 1.16, 0, 0.036, 0.066, 0.036)
    }

    const colors = [hair, silver, 0xeee1fa, scarlet, wine].map(col)
    const swaps = (
      style === 1
        ? [0x443859, 0x2e2644, 0x695172, 0x078581, 0x125164]
        : [0xffb770, 0xca6656, 0xffc984, 0x7951c5, 0x492660]
    ).map(col)
    root.traverse((m) => {
      if (m.material !== mat) return
      let attr = m.geometry.attributes.color
      for (let j = 0; j < attr.count; j++) {
        let r = attr.getX(j),
          g = attr.getY(j),
          b = attr.getZ(j)
        for (let k = 0; k < colors.length; k++) {
          let c = colors[k],
            l = swaps[k],
            weight = r / c.r
          if (weight > 0.22 && weight < 1.37 && abs(g - c.g * weight) + abs(b - c.b * weight) < 0.064) {
            attr.setXYZ(j, l.r * weight, l.g * weight, l.b * weight)
            break
          }
        }
      }
    })
  }
  const mount = group(chest, 0, 0.314, 0.116)
  oval(mount, 0x182137, 0, 0, 0.008, 0.133, 0.081, 0.057)
  for (let i of [-1, 1]) {
    cord(
      mount,
      gold,
      [
        [0, -0.078, 0.055],
        [i * 0.093, -0.027, 0.064],
        [i * 0.145, 0.071, 0.07],
        [i * 0.065, 0.035, 0.07],
        [0, -0.078, 0.055],
      ],
      0.009,
    )
  }
  jewel(mount, 0, 0.009, 0.089, 0.036)
  bake(root)
  if (style === 1 || style === 2) {
    const brocade = dye(style)
    root.traverse((m) => {
      if (m.material === silkMat) m.material = brocade
    })
  }
  const gestures = gestureRig(body, chest, head, arms)
  let wingSpread = 0,
    cycle = 0,
    run = 0,
    air = 0,
    bank = 0
  return {
    root,
    emote: gestures.play,
    update(t, dt, speed, jump, glide, swim = false, submerged = 0, climbing = false, turn = 0) {
      const ease = 1 - Math.exp(-dt * 14)
      run = lerp(run, sat(speed / 5), ease)
      air = lerp(air, Number(jump), ease)
      bank = lerp(bank, turn, 1 - Math.exp(-dt * 8))
      const dash = sat((speed - 4) / 5)
      const pace = 5.8 + 4.6 * run + 3.3 * dash
      cycle = (cycle + dt * pace) % tau
      wingSpread = lerp(wingSpread, Number(glide), 1 - Math.exp(-dt * 15))
      const stride = -sin(cycle) * run * (1 - air)
      const sway = cos(cycle) * run * (1 - air)
      body.rotation.y = 0.102 * (1 - run) * (1 - air) - 0.105 * stride
      body.rotation.z = -0.019 * sway - bank * (0.11 + 0.19 * wingSpread)
      body.position.x = 0.027 * sway
      chest.rotation.z = 0.02 * sin(t * 0.93) * (1 - run) + 0.04 * stride
      head.rotation.z = 0.021 * cos(t * 1.2) - 0.03 * stride + 0.057 * bank
      body.position.y =
        0.924 +
        0.005 * sin(2 * t) * (1 - run) +
        (1 - air) * run * (-0.046 + (0.048 + dash * 0.038) * sin(cycle) ** 2)
      chest.rotation.x = -0.17 * run - 0.1 * dash - 0.24 * wingSpread
      chest.rotation.y = stride * 0.24 - 0.041 * (1 - run) + 0.083 * bank
      head.rotation.y =
        -0.073 * (1 - run) - stride * 0.12 + 0.1 * sin(t * 1.17) * (1 - run) + 0.27 * bank
      head.rotation.x = 0.138 * run + 0.13 * wingSpread + 0.027 * sin(t * 1.8)
      pony.rotation.z = 0.105 * sin(t * 2.66) + 0.16 * run * sin(cycle - 0.59) + 0.09 - 0.23 * bank
      pony.rotation.x =
        -0.57 * run +
        0.11 * sin(t * 2.8) -
        0.21 -
        0.25 * wingSpread +
        0.07 * run * sin(2 * cycle - 0.86)
      skirt.rotation.x = -0.17 * run
      skirt.scale.z = 1 + 0.57 * run + 0.36 * air
      skirt.rotation.z = 0.024 * sin(t * 2.6) + 0.036 * stride - 0.084 * bank
      for (const [leg, knee, i, ankle] of legs) {
        // Solve the hip and knee toward a planted ankle, then lift the heel
        // on the return stroke. Each leg is half a cycle out of phase.
        const phase = ((cycle + (i > 0 ? pi : 0)) % tau) - pi
        const contact = Math.min(1.39, (0.39 * pace) / Math.max(0.01, speed))
        const swing = sat((abs(phase) - contact) / (pi - contact))
        const lift = swing * swing * (3 - 2 * swing)
        const forward =
          -Math.sign(phase) * Math.min(abs(phase), contact) * Math.min(0.6, speed / pace) * (1 - lift) -
          0.21 * run * lift
        const down = body.position.y - 0.073 - (0.12 + 0.18 * run + 0.079 * dash) * lift * sat(speed)
        const bend = Math.acos(
          Math.max(
            -1,
            Math.min(0.998, (forward ** 2 + down ** 2 - 0.441 ** 2 - 0.41 ** 2) / (2 * 0.441 * 0.41)),
          ),
        )
        const hip = Math.atan2(forward, down) + Math.atan2(0.41 * sin(bend), 0.441 + 0.41 * cos(bend))
        leg.rotation.x = lerp(
          hip + (1 - run) * i * 0.044,
          i > 0 ? 0.54 - 0.22 * wingSpread : -0.27,
          air,
        )
        knee.rotation.x = lerp(-bend, -0.63, air)
        ankle.rotation.x = lerp(bend - hip - 0.63 * lift * run, -0.23, air)
      }
      for (let [a, b, i] of arms) {
        a.rotation.z = lerp(
          a.rotation.z,
          i * (glide ? 1.27 : jump ? 0.78 : 0.164 + 0.034 * sin(t * 1.67 + i) + 0.074 * run),
          1 - Math.exp(-dt * 14),
        )
        a.rotation.x = lerp(
          -i * stride * (0.65 + 0.22 * dash) - 0.22 * run + (1 - run) * (-0.065 + 0.076 * i),
          -0.32,
          air,
        )
        b.rotation.x = 0.185 + (0.78 + 0.19 * dash - 0.13 * i * stride) * run * (1 - air)
      }
      tails.forEach((s, j) => {
        s.rotation.x =
          (male ? -0.06 : -0.29) -
          0.62 * run +
          0.19 * sin(t * 3 + j) +
          0.088 * run * cos(cycle * 2 - j * 0.71)
        s.rotation.z = 0.12 * sin(t * 2.6 + j * 0.52) + (male ? 0.06 : 0.18)
      })
      const stroke = sin(t * 3.55)
      body.rotation.x = lerp(
        body.rotation.x,
        swim ? lerp(-0.38 - 0.52 * run, -1.19, submerged) : glide ? -0.22 : 0,
        sat(dt * 10),
      )
      if (swim) {
        body.position.y += (1 - submerged) * 0.089 * run
        body.rotation.y = 0.092 * stroke
        chest.rotation.x = -0.04
        chest.rotation.y = 0.11 * stroke
        head.rotation.x = lerp(0.42, 0.83, submerged)
        for (const [arm, elbow, i] of arms) {
          arm.rotation.x = lerp(1.08, 1.58, submerged) + lerp(0.51, 0.98, submerged) * stroke
          arm.rotation.z = i * (1.12 + 0.49 * cos(t * 3.55))
          elbow.rotation.x = 0.34 + 0.4 * stroke
        }
        for (const [leg, knee, i] of legs) {
          leg.rotation.x = 0.12 + i * 0.32 * sin(6 * t)
          knee.rotation.x = -0.3 - 0.21 * i * cos(6 * t)
        }
      }
      if (climbing) {
        const step = sin(t * 9)
        chest.rotation.y = step * 0.23
        chest.rotation.x = -0.18
        head.rotation.x = 0.49
        for (const [arm, elbow, i] of arms) {
          arm.rotation.x = 1.89 + i * 0.87 * step
          arm.rotation.z = i * 0.24
          elbow.rotation.x = 0.82 - i * 0.58 * step
        }
        for (const [leg, knee, i] of legs) {
          leg.rotation.x = 0.72 - i * 0.58 * step
          knee.rotation.x = -0.92 + i * 0.52 * step
        }
      }
      gestures.step(dt, speed > 0.38 || jump || swim || glide, swim && submerged < 0.1 && speed < 0.38)
      if (glide) head.rotation.x += 0.19
      mount.visible = wingSpread > 0.035
      mount.scale.setScalar(wingSpread)
      for (let [w, i] of wings) {
        w.visible = wingSpread > 0.035
        w.scale.set(wingSpread, Math.sqrt(wingSpread), Math.sqrt(wingSpread))
        w.rotation.z =
          i * (0.09 + 0.093 * sin(t * 2.63) + 0.038 * sin(t * 4.81) + 0.33 * (1 - wingSpread)) -
          0.14 * bank
        w.rotation.y = -i * (0.075 + 0.045 * cos(t * 2.63) + 0.44 * (1 - wingSpread))
      }
    },
  }
}
