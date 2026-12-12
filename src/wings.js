import { T, group, mesh, grid, col, pi, sin, cos, clock } from './core.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
// A feather has two curved vanes sharing the quill. Vary the barb angle
// toward its tip; displace the outer flights more than the small coverts.
const plume = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
plume.onBeforeCompile = (s) => {
  s.uniforms.time = clock
  s.vertexShader =
    'varying vec2 vane; uniform float time;\n' +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      `
 #include <begin_vertex>
 vane=uv;
 transformed.y+=.042*position.x*position.x*sin(time*3.8-abs(position.x)*2.2);
 transformed.z+=.047*uv.y*uv.y*sin(time*4.8-position.x*3.);
 `,
    )
  s.fragmentShader =
    'varying vec2 vane;\n' +
    s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
 float w=abs(vane.x*2.-1.), t=vane.y;
 float f=t-w*(.06+.05*t)+.012*w*w;
 float a=abs(sin(46.*f+sin(53.*f)*.46));
 if(vane.y>.22&&w>.73+3.8*a+.2*sin(18.*f))discard;
 float shaft=1.-smoothstep(.012,.052+fwidth(w),w);
 float rib=cos(508.*f)*.07+cos(227.*f)*.045;
 outgoingLight*=.89+.18*w+rib*(1.-smoothstep(.001,.009,fwidth(f)));
 outgoingLight+=diffuseColor.rgb*.18+vec3(.34,.25,.14)*shaft*(1.-t);
 #include <opaque_fragment>`,
    )
}
export function wing(parent, i, male) {
  const pivot = group(parent, i * 0.061, 0.325, 0.081)
  const feathers = []
  const ivory = male ? 0x98f5f9 : 0xfff9eb,
    core = male ? 0x113065 : 0xffe9cc,
    edge = male ? 0x153d86 : 0xc74656
  for (let row = 0; row < 4; row++) {
    const count = [17, 19, 20, 18][row]
    for (let j = 0; j < count; j++) {
      const q = j / (count - 1),
        l = 1 - q,
        root = 0.008 + l * (1.07 - row * 0.17),
        x1 = (male ? 2.36 : 2.21) * l ** 0.86 + 0.14 + 0.11 * sin(q * pi),
        y1 = (male ? 0.94 : 1.16) - 1.77 * q ** 0.66 - 0.09 * sin(q * 6),
        start = 0.62 * sin(root * 1.25),
        factor = [1, 0.67, 0.45, 0.28][row],
        color = col(core).lerp(col(ivory), row === 0 ? 0.18 : row * 0.29),
        fringe = col(edge).lerp(col(ivory), row === 0 ? 0.04 : 0.34 + row * 0.16)
      feathers.push(
        grid(8, 17, (u, t) => {
          const a = u * 2 - 1,
            s = sin(t * pi) ** 0.61,
            b = (male ? 0.139 : 0.132) * (1 - row * 0.11) * a * s * (1.04 - 0.28 * a)
          const v = t * factor
          const c = color
            .clone()
            .lerp(col(ivory), 0.46 * sin(t * pi))
            .lerp(fringe, t ** (male ? 1.85 : 3.2))
          return [
            i * (root + (x1 - root) * v + b * (0.91 - q * 0.5) + 0.117 * sin(pi * t) * factor),
            start +
              (y1 - start) * v +
              b * (0.58 + l * 0.43) +
              0.1 * sin(pi * t) * l -
              0.056 * sin(pi * t * 2) * q * factor,
            0.135 * root +
              (0.58 + q * 0.18) * v +
              0.032 * (1 - a * a) * s +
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
  mesh(mergeGeometries(feathers), plume, pivot)
  pivot.visible = false
  return pivot
}
