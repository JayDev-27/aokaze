import { T, group, mesh, grid, col, pi, sin, cos, clock } from './core.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
// A feather has two curved vanes sharing the quill. Vary the barb angle
// toward its tip; displace the outer flights more than the small coverts.
const plume = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
plume.onBeforeCompile = (s) => {
  s.uniforms.time = clock
  s.vertexShader =
    'varying vec2 vane; varying float flight; uniform float time;\n' +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      `
 #include <begin_vertex>
 vane=uv;
 flight=smoothstep(.22,.93,position.z);
 float span=abs(position.x);
 float flex=sin(time*3.15-span*1.53);
 transformed.y+=.029*span*span*flex+.018*flight*sin(time*6.2-span*3.7);
 transformed.z+=.049*flight*uv.y*uv.y*sin(time*4.8-span*3.);
 `,
    )
  s.fragmentShader =
    'varying vec2 vane; varying float flight;\n' +
    s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
 float w=abs(vane.x*2.-1.), t=vane.y;
 // Split barbs follow the shaft, with fine detail filtered at distance.
 float f=t-w*(.095+.06*t)+.035*w*w+.016*sin(7.*t)*w;
 float df=fwidth(f), dw=max(.004,fwidth(w));
 float notch=abs(sin(36.*f+sin(19.*f)*.87));
 float fine=1.-smoothstep(.003,.023,df);
 if(t>.33 && w>.98+3.6*notch-.32*fine*flight) discard;
 float shaft=(1.-smoothstep(.0,.049+dw,w))*.06/(.06+dw);
 float barbs=.11*cos(421.*f+.52*sin(70.*f))+.055*cos(228.*f);
 float seam=smoothstep(.61,1.,w);
 float sheen=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),3.);
 float quill=1.-smoothstep(.63,.99,t);
 vec3 pearl=vec3(1.,.82,.56);
 float trim=(1.-smoothstep(.003,.016+df,abs(f-.736)))*flight;
 outgoingLight*=.82+.19*t-.18*seam+.1*(vane.x-.5)+barbs*fine;
 outgoingLight+=diffuseColor.rgb*(.105+.16*sheen)+pearl*(.57*shaft*quill+.32*trim+.08*seam*t);
 #include <opaque_fragment>`,
    )
}
export function wing(parent, i, male) {
  const pivot = group(parent, i * 0.18, 0.325, 0.18)
  const feathers = []
  const ivory = male ? 0xa8f5ff : 0xfffaf4,
    core = male ? 0x1a4272 : 0xe9b9a4,
    edge = male ? 0x092b7f : 0xb82747
  for (let row = 0; row < 4; row++) {
    const count = [16, 19, 21, 18][row]
    for (let j = 0; j < count; j++) {
      const q = (j + 0.21 * (row % 2)) / (count - 1 + 0.21 * (row % 2)),
        primary = row === 0 ? (1 - q) ** 2 : 0,
        l = 1 - q,
        root = 0.008 + l * (1.07 - row * 0.17),
        x1 =
          (male ? 2.36 : 2.21) * l ** 0.86 +
          0.14 +
          0.11 * sin(q * pi) +
          primary * (0.23 + 0.064 * cos(3.8 * j)),
        y1 = (male ? 0.94 : 1.16) - 1.77 * q ** 0.66 - 0.09 * sin(q * 6) + 0.17 * primary * cos(q * 8),
        start = 0.62 * sin(root * 1.25),
        factor = [1, 0.73, 0.49, 0.32][row] * (1 + 0.029 * sin(j * 18 + row)),
        color = col(core).lerp(col(ivory), row === 0 ? 0.18 : row * 0.29),
        fringe = col(edge).lerp(col(ivory), row === 0 ? 0.04 : 0.34 + row * 0.16)
      feathers.push(
        grid(10, 20, (u, t) => {
          const a = u * 2 - 1,
            s = sin(t * pi) ** (0.51 + primary * 0.22),
            b = (male ? 0.158 : 0.151) * (1 - row * 0.11) * a * s * (1.04 - 0.28 * a)
          const v = t * factor
          const c = color
            .clone()
            .lerp(col(ivory), 0.42 * sin(t * pi))
            .lerp(fringe, t ** (male ? 1.57 : 2.35))
          return [
            i * (root + (x1 - root) * v + b * (0.91 - q * 0.5) + 0.117 * sin(pi * t) * factor),
            start +
              (y1 - start) * v +
              b * (0.58 + l * 0.43) +
              (0.12 + 0.084 * primary) * sin(pi * t) * l -
              0.056 * sin(pi * t * 2) * q * factor,
            0.135 * root +
              (0.58 + q * 0.18) * v +
              (0.042 * (1 - a * a) + 0.009 * Math.exp(-a * a * 58)) * s +
              (0.003 + 0.011 * t) * j +
              (0.014 + 0.055 * t) * row +
              0.014 * a,
            c.multiplyScalar(0.74 + 0.28 * t + 0.085 * cos(j * 14) + 0.075 * a),
          ]
        }),
      )
    }
  }
  // Continuous leading edge and scapular feathers. The inboard end
  // overlaps the shoulder socket even when the feathers are folded.
  feathers.push(
    grid(14, 30, (u, t) => {
      const a = u * 2 * pi,
        x = 1.15 * t,
        r = 0.083 * (1 - t ** 2) + 0.012
      return [
        i * (x - 0.028),
        0.62 * sin(x * 1.25) + r * sin(a) - 0.061,
        0.115 * x + 0.031 + r * cos(a),
        col(core).lerp(col(ivory), 0.62 + 0.35 * t),
      ]
    }),
  )
  for (let k = 0; k < 14; k++) {
    const q = k / 13
    feathers.push(
      grid(8, 13, (u, t) => {
        const w = (u - 0.5) * 0.17 * sin(pi * t) ** 0.64
        return [
          i * (-0.04 + 0.32 * q + (0.159 + 0.21 * q) * t + w * 0.6),
          0.229 * q - (0.29 - 0.17 * q) * t + w,
          0.049 + 0.032 * q + 0.18 * t + 0.025 * sin(pi * u),
          col(core).lerp(col(ivory), 0.21 + 0.59 * t),
        ]
      }),
    )
  }
  // Sweep the inner vanes outwards with depth. This leaves a tapered
  // passage above the spine even when a bank lowers one shoulder.
  const fan = mergeGeometries(feathers)
  const pos = fan.attributes.position
  for (let j = 0; j < pos.count; j++) {
    const depth = Math.max(0, pos.getZ(j))
    pos.setX(j, pos.getX(j) + i * (0.024 + 0.57 * depth))
  }
  fan.computeVertexNormals()
  mesh(fan, plume, pivot)
  pivot.name = 'Wing'
  pivot.visible = false
  return pivot
}
