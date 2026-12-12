import { T, clock, grid, group, mesh, Batch, solids, pi, tau, cos, sin, v } from './core.js'
import { night, dusk, cloud } from './climate.js'
import { textureCode } from './highlands.js'

// A turned celadon basin with separate lips, fluted marble pedestal and
// chased brass filigree. All dimensions are relative to the water garden.
export function fountain(parent, x, z) {
  const g = group(parent, x, 0, z)
  const b = new Batch(),
    ivory = 0xd4d3ba,
    jade = 0x287672,
    ink = 0x21384b,
    gold = 0xedb862
  const lathe = (points, c) =>
    b.put(
      new T.LatheGeometry(
        points.map(([a, h]) => new T.Vector2(a, h)),
        96,
      ),
      0,
      0,
      0,
      1,
      1,
      1,
      c,
    )
  const ring = (r, h, w, c) => b.put(new T.TorusGeometry(r, w, 8, 96), 0, h, 0, 1, 1, 1, c, 0, pi / 2)
  lathe(
    [
      [0.01, 0],
      [2.16, 0],
      [2.19, 0.065],
      [2.17, 0.134],
      [2.05, 0.185],
      [2.03, 0.28],
      [2.07, 0.55],
      [1.95, 0.55],
      [1.91, 0.28],
      [0.04, 0.28],
    ],
    jade,
  )
  for (let [y, r, w, c] of [
    [0.063, 2.159, 0.04, ink],
    [0.156, 2.09, 0.044, ivory],
    [0.233, 2.052, 0.026, gold],
    [0.484, 2.066, 0.019, gold],
    [0.56, 2.021, 0.087, ivory],
    [0.598, 2.09, 0.017, gold],
    [0.58, 1.93, 0.018, gold],
  ])
    ring(r, y, w, c)
  lathe(
    [
      [0.68, 0.26],
      [0.73, 0.57],
      [0.58, 0.7],
      [0.41, 0.75],
      [0.33, 0.89],
      [0.34, 1.12],
      [0.45, 1.26],
      [0.84, 1.39],
      [1.11, 1.62],
      [1.09, 1.69],
      [1.01, 1.68],
      [0.92, 1.59],
      [0.16, 1.57],
    ],
    ivory,
  )
  lathe(
    [
      [0.43, 1.54],
      [0.42, 1.71],
      [0.29, 1.79],
      [0.19, 2.14],
      [0.32, 2.24],
      [0.19, 2.34],
    ],
    jade,
  )
  for (const [r, y, w] of [
    [0.63, 0.66, 0.04],
    [0.39, 0.8, 0.024],
    [0.39, 1.19, 0.029],
    [0.64, 1.31, 0.032],
    [1.088, 1.64, 0.038],
    [0.387, 1.75, 0.021],
    [0.224, 2.04, 0.022],
    [0.32, 2.24, 0.021],
  ])
    ring(r, y, w, gold)
  const petal = grid(6, 10, (u, t) => [
    (u - 0.5) * Math.pow(sin(t * pi), 0.56),
    t * (0.31 + 0.7 * t) + 0.17 * (u - 0.5) ** 2,
    t + 0.07 * sin(pi * u),
  ])
  for (let i = 0; i < 40; i++) {
    const a = (tau * i) / 40
    b.box(2.056 * sin(a), 0.357, 2.056 * cos(a), 0.134, 0.134, 0.034, gold, a, 0, pi / 4)
    b.box(2.074 * sin(a), 0.357, 2.074 * cos(a), 0.089, 0.089, 0.016, ink, a, 0, pi / 4)
    b.rock(2.087 * sin(a), 0.357, 2.087 * cos(a), 0.027, 0.029, 0.026, ivory)
    b.put(petal, 0.358 * sin(a), 1.149, 0.358 * cos(a), 0.167, 0.45, 0.745, i % 2 ? jade : gold, a)
    if (i % 2 === 0)
      b.rod(0.342 * sin(a), 0.8, 0.342 * cos(a), 0.35 * sin(a), 1.17, 0.35 * cos(a), 0.041, ivory, 1, 7)
    if (i % 2 === 0)
      b.put(
        petal,
        0.157 * sin(a),
        2.012,
        0.157 * cos(a),
        0.185,
        i % 4 ? 0.199 : 0.326,
        i % 4 ? 0.43 : 0.312,
        i % 4 ? gold : ivory,
        a,
      )
  }
  const marble = new T.MeshPhongMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    specular: 0x988573,
    shininess: 52,
  })
  marble.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 stone;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nstone=position;')
    s.fragmentShader =
      'varying vec3 stone;\n' +
      textureCode +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    vec2 p=stone.xz+stone.y*vec2(.7,.4);
    float n=valueNoise(p*5.)+.33*valueNoise(p*19.)+.13*valueNoise(p*74.);
    diffuseColor.rgb*=.84+.18*n-.19*smoothstep(.94,1.,sin(p.x*26.+n*11.+p.y*14.));
   `,
      )
  }
  b.finish(g, marble, false)
  const uniforms = { t: clock, night, dusk, cloud }
  const pool = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    vertexShader: `varying vec3 local,wp;
 void main(){local=position;wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
    fragmentShader: `uniform float t,night,dusk,cloud;varying vec3 local,wp;
 ${textureCode}
 void main(){
   vec2 p=local.xz;float r=length(p);
   float angle=atan(p.x,p.y);
   vec2 q=vec2(mod(angle+.314159,.628318)-.314159,r-1.71);
   float splash=length(q*vec2(1.7,1.));
   float a=valueNoise(p*11.+vec2(t*.34,t)),b=valueNoise(p*25.-t*.83);
   float ring=smoothstep(.4,1.,cos(splash*68.-t*8.+b*2.))*exp(-splash*3.7);
   vec3 v=normalize(cameraPosition-wp);
   vec3 N=normalize(vec3((a-.5)*.47,1.,(b-.5)*.35));
   float gloss=pow(1.-max(0.,dot(v,N)),3.);
   float firefly=pow(max(0.,dot(normalize(v+normalize(vec3(-.45,1.,.36))),N)),165.);
   float caustic=pow(.5+.5*sin(3.*a+5.*b+sin(p.x*17.+t)),7.);
   vec3 c=mix(vec3(.007,.18,.22),vec3(.034,.68,.62),.43*a+caustic*.33+.21*r);
   c=mix(c,vec3(.79,.91,1.),.11+gloss*.73);
   c+=vec3(.47,.87,1.)*(ring+.53*exp(-splash*9.)+.31*exp(-abs(r-1.16)*11.));
   c+=firefly*(1.-cloud)*1.83;
   c*=1.-night*.65-dusk*.22;
   c+=vec3(.33,.142,.03)*(night+dusk)*caustic;
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
 }`,
  })
  for (const [w, y] of [
    [1.955, 0.518],
    [1.089, 1.687],
  ])
    mesh(new T.CircleGeometry(w, 96).rotateX(-pi / 2), pool, g, 0, y, 0)
  const flow = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    vertexShader: `uniform float t;varying vec2 st;varying vec3 N,eye;
 void main(){
 st=uv;vec3 p=position;
 p.xz+=uv.y*.009*sin(uv.y*23.-t*9.+p.x*7.);
 N=normalMatrix*normal;
 vec4 m=modelViewMatrix*vec4(p,1.);eye=-m.xyz;gl_Position=projectionMatrix*m;
 }`,
    fragmentShader: `uniform float t,night;varying vec2 st;varying vec3 N,eye;
 ${textureCode}
 void main(){
   float fresnel=pow(1.-abs(dot(normalize(N),normalize(eye))),2.);
   float n=valueNoise(vec2(st.x*30.,st.y*16.-t*7.));
   float streak=valueNoise(vec2(st.x*118.,st.y*8.-t*11.));
   float l=.26+.32*n+.42*streak;
   vec3 c=mix(vec3(.063,.4,.49),vec3(.9,1.,1.),l+fresnel*.39);
   c+=smoothstep(.77,.91,l)*.61;
   gl_FragColor=vec4(c*(1.-night*.59),.15+.56*l+.19*fresnel);
   #include <colorspace_fragment>
 }`,
  })
  for (let k = 0; k < 10; k++) {
    const a = (k * tau) / 10
    const curve = new T.CatmullRomCurve3(
      Array.from({ length: 31 }, (_, i) => {
        const t = i / 30,
          r = 0.165 + 1.545 * t
        return v(r * sin(a), 2.32 + t * 2.89 - 4.71 * t * t, r * cos(a))
      }),
    )
    mesh(new T.TubeGeometry(curve, 44, 0.022, 7, false), flow, g)
    mesh(
      grid(10, 16, (u, t) => {
        const A = a + 0.31416 + (u - 0.5) * (0.28 - t * 0.1),
          r = 1.08 + 0.204 * t + 0.022 * sin(pi * t)
        return [sin(A) * r, 1.69 - 1.19 * t * t, cos(A) * r]
      }),
      flow,
      g,
    )
  }
  mesh(new T.CylinderGeometry(0.044, 0.089, 0.66, 12), flow, g, 0, 2.63, 0)
  const drops = new T.BufferGeometry()
  drops.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Array.from({ length: 5700 }, (_, i) => 0.5 + 0.499 * sin(i * 416.27)),
      3,
    ),
  )
  const spray = new T.Points(
    drops,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float t;varying float fade;
   void main(){
    float a=6.283185*position.x,h=fract(position.y+t*(1.6+.49*position.z));
    float theta=floor(position.x*10.)*.6283185;
    vec3 p=vec3(sin(theta),0.,cos(theta))*1.71;
    if(position.z<.46)p=vec3(sin(a),0.,cos(a))*1.27;
    if(position.z>.86)p=vec3(0.,2.31,0.);
    p.y+=.524+h*(1.-h)*(.31+position.z*.97);
    p.xz+=vec2(cos(a*37.),sin(a*37.))*(.032+.283*h);
    vec4 m=modelViewMatrix*vec4(p,1.);fade=.78*(1.-h*h);
    gl_PointSize=clamp(16./max(1.,-m.z),1.,6.);gl_Position=projectionMatrix*m;
   }`,
      fragmentShader: `varying float fade;void main(){gl_FragColor=vec4(.81,.97,1.,fade*(1.-smoothstep(.19,.5,length(gl_PointCoord-.5))));}`,
    }),
  )
  spray.frustumCulled = false
  g.add(spray)
  solids.push([parent.position.x + x, parent.position.z + z, 2.08, parent.position.y + 2.85])
}
