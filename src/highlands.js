import { biomeDetails } from './biomeDetails.js'
import { pineForest } from './conifers.js'
import { leafTexture, flowerAtlas } from './garden.js'
import {
  T,
  mesh,
  scene,
  grid,
  geometry,
  col,
  clock,
  paint,
  Batch,
  solids,
  sin,
  cos,
  tau,
  noise,
  fb,
  smooth,
  sat,
  hypot,
} from './core.js'
import {
  zones,
  locate,
  transition,
  rangeHeight as ground,
  step,
  start,
  slices,
  rings,
  caldera,
  inCourtyard,
  lodgeRadius,
} from './range.js'
import { night, seasons } from './climate.js'
import { grassPatch } from './meadow.js'
import { critters } from './fauna.js'

const rockColors = [0x526283, 0x716676, 0x4e5564, 0x3c5753, 0x897d64, 0x94634a, 0xaf5130, 0x322837]
function tint(x, z, h) {
  const [i, j, t] = transition(x, z)
  const f = sat(0.45 + 0.66 * fb(x * 0.16, z * 0.16) + 0.23 * noise(x * 0.62, z * 0.62))
  const shade = (k) => {
    let c = col(zones[k][1]).lerp(col(zones[k][2]), f)
    const steep = 1 - smooth(0.37, 1.3, Math.abs(h - ground(x + 1, z)) + Math.abs(h - ground(x, z + 1)))
    if (k !== 6) c.lerp(col(rockColors[k]), (1 - steep) * 0.85)
    if (k < 3) c.lerp(col(0xecf9ff), smooth(33, 51, h + f * 10) * (0.48 + 0.52 * steep))
    return c
  }
  return shade(i)
    .lerp(shade(j), t)
    .lerp(col(0xffdc9b), 0.86 * smooth(2, 0.2, h))
}
export const textureCode = `
float hash2(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);}
float valueNoise(vec2 p){
 vec2 f=fract(p); p=floor(p); f=f*f*(3.-2.*f);
 return mix(mix(hash2(p),hash2(p+vec2(1,0)),f.x),mix(hash2(p+vec2(0,1)),hash2(p+1.),f.x),f.y);
}
`
export function mineral(rocks = false, occlusion) {
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  m.customProgramCacheKey = () => (rocks ? 'stone' : 'range')
  m.onBeforeCompile = (s) => {
    s.uniforms.now = clock
    s.uniforms.groundShadow = { value: occlusion }
    s.fragmentShader =
      textureCode +
      'uniform sampler2D groundShadow;uniform float now;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
   vec3 p=weatherPos;
   vec2 uv=p.xz+p.y*vec2(.47,.69);
   float n=valueNoise(uv*1.3)+.53*valueNoise(uv*6.1)+.32*valueNoise(uv*25.);
   float vein=sin(p.y*12.+n*3.+sin(uv.x*1.4+uv.y));
   float face=${rocks ? '1.' : '1.-smoothstep(.55,.96,upward)'};
   outgoingLight*=.75+.28*n+face*(.085*vein-.21*smoothstep(.89,1.,vein));
   if(p.x< -151. && abs(p.z)<.38*abs(p.x)){
     float ripple=sin(uv.x*19.+3.*sin(uv.y*1.2+uv.x*.23)+.48*n);
     float bands=sin(p.y*6.1+.56*n+sin(p.z*.72));
     outgoingLight*=1.+.085*ripple+face*(.098*bands-.115*smoothstep(.89,.99,bands));
     outgoingLight+=face*vec3(.067,.025,.009)*smoothstep(.66,.99,bands);
   }
   if(p.z< -153. && abs(p.x)<.38*abs(p.z)){
     float frost=valueNoise(uv*53.);
     float drift=sin(uv.y*8.+2.7*sin(uv.x*.89)+n);
     outgoingLight*=1.+.044*drift+.14*(frost-.5);
     outgoingLight+=vec3(.41,.72,1.)*smoothstep(.858,.99,frost)*(.52+.45*sin(17.*n+now*3.1));
   }
   ${
     rocks
       ? ''
       : `
   outgoingLight*=texture2D(groundShadow,p.xz/600.+.5).r;
   vec2 d=p.xz+175.;
   float r=length(d);
   if(r<70.){
     float basalt=abs(sin(uv.x*2.4+n*4.3)+sin(uv.y*2.9+sin(uv.x*3.4)));
     float crack=1.-smoothstep(.009,.091,basalt);
     float heat=valueNoise(uv*.48+now*.09);
     outgoingLight*=.68+.25*n+.12*basalt;
     outgoingLight+=vec3(.68,.108,.008)*crack*smoothstep(.49,.81,heat);

     float a=atan(d.y,d.x);
     // Fixed channels cut through the basalt. Their crust travels down
     // the slope in angular / radial coordinates, independently of the banks.
     float bend=a*5.+.44*sin(.248*r+sin(a*3.))+.18*sin(.53*r)+.22*(n-1.);
     float stream=sin(bend),bank=abs(stream);
     float width=.31+.095*sin(3.*a)+.07*sin(.59*r)+.046*(n-.9);
     float pool=1.-smoothstep(6.7,9.1,r+.48*n);
     float runout=1.-smoothstep(42.,60.,r+4.*sin(5.*a));
     // Keep the forge, its forecourt and the travel point on cool rock.
     float cool=smoothstep(5.,9.,distance(p.xz,vec2(-149.2)))*smoothstep(5.,10.,distance(p.xz,vec2(-140.)));
     float flow=max(pool,(1.-smoothstep(width-.094,width+.095,bank))*runout)*cool;
     float halo=exp(-6.*max(0.,bank-width))*runout*cool;
     outgoingLight+=vec3(.22,.024,.002)*halo*(.79+.21*sin(r-now*2.));
     if(flow>.002){
       float speed=.68+.34*sin(3.*a)+.36*cos(bend*2.);
       float crossStream=sin(bend+.08*sin(r*.81))*max(1.3,r*.17);
       vec2 q=vec2(crossStream,(r-now*1.27)*.73);
       // Near the vent, plates drift and turn rather than streaming outward.
       q=mix(q,d+vec2(.33,-.23)*now,pool);
       float curl=valueNoise(q*.87+vec2(.21,-.36)*now)-.5;
       q+=vec2(.62*curl+.18*sin(r*1.8-now),.46*speed+.3*curl);
       float grain=valueNoise(q*6.2)+.39*valueNoise(q*15.7);
       vec2 cell=q*vec2(1.6,1.12)+grain*.116;
       float first=8.,second=8.;
       for(int u=-1;u<2;u++)for(int v=-1;v<2;v++){
         vec2 offset=vec2(float(u),float(v)),id=floor(cell)+offset;
         vec2 center=offset+.15+.7*vec2(hash2(id),hash2(id+42.23))-fract(cell);
         float dist=dot(center,center);
         second=min(second,max(first,dist));
         first=min(first,dist);
       }
       float fissure=1.-smoothstep(.008,.132,sqrt(second)-sqrt(first));
       float folds=valueNoise(q*vec2(2.83,1.36)+now*.19);
       float molten=.27+.56*curl+.33*folds+.21*grain+.37*fissure;
       molten-=.12*pool*(1.-fissure);
       molten+=.02*pool-.18*(1.-flow)+.09*sin(r*2.2+7.*curl-now*2.);
       vec3 crust=vec3(.034,.019,.024)*(.49+.9*grain)+vec3(.24,.008,0.)*smoothstep(.21,.46,molten);
       vec3 ember=mix(vec3(.91,.029,.002),vec3(2.5,.32,.005),smoothstep(.46,.8,molten));
       ember+=vec3(1.3,.69,.19)*smoothstep(.75,1.07,molten);
       vec3 lava=mix(crust,ember,smoothstep(.385,.59,molten));
       outgoingLight=mix(outgoingLight,lava,flow)+vec3(.19,.016,.001)*flow*molten;
     }
   }`
   }
   #include <opaque_fragment>`,
      )
  }
  return seasons(m, rocks ? 'halls' : 'range')
}
function ridge(i, mat) {
  const g = grid(slices, rings, (u, t) => {
    const [x, z] = locate(i + 0.5 - u, start + t * rings),
      h = ground(x, z)
    return [x, h, z, tint(x, z, h)]
  })
  mesh(g, mat)
}
// Fractured layers, taper and tilted bedding planes instead of regular columns.
export function crag(seed, tip = 0.55) {
  const profile = [0.69, 1, 0.93, 1, 0.84, 0.92, tip]
  const g = grid(10, 6, (u, t, i, j) => {
    const a = u * tau + seed + 0.14 * t
    const r = profile[j] * (0.95 + 0.21 * noise(cos(a) * 3 + seed, sin(a) * 3 + j * 0.46))
    return [
      cos(a) * r,
      t + 0.059 * sin(a * 3 + seed + j * 0.6) + 0.046 * cos(a),
      sin(a) * r,
      col(0xffffff).multiplyScalar(0.57 + 0.53 * t + (j % 2) * 0.17),
    ]
  })
  // Close the upper face with a cap.
  const idx = Array.from(g.index.array)
  for (let k = 1; k < 9; k++) idx.push(66, 67 + k, 66 + k, 0, k, k + 1)
  g.setIndex(idx)
  const flat = g.toNonIndexed()
  flat.computeVertexNormals()
  return flat
}
function smoke() {
  const positions = Float32Array.from({ length: 1200 }, (_, i) => Math.abs(sin((i + 10) * 372.158)))
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(positions, 3))
  const plume = new T.Points(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { now: clock, night },
      vertexShader: `uniform float now;varying float life,ash;
  void main(){ash=step(.72,position.x);life=fract(position.z+now*mix(.29,.064,ash));
   float a=position.y*6.283+life;
   float r=(position.x+.15)*(6.+life*8.);
   float y=mix(48.94+sin(life*3.14159)*(2.+position.y*6.),51.+life*35.,ash);
   vec3 p=vec3(-175.+r*cos(a)+life*life*13.,y,-175.+r*sin(a));
   vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;
   gl_PointSize=clamp(mix(103.,4600.+life*6400.,ash)/max(1.,-m.z),1.,255.);}`,
      fragmentShader: `uniform float night;varying float life,ash;void main(){
  float f=(1.-smoothstep(.03,.49,length(gl_PointCoord-.5)))*(1.-life);
  vec3 fumes=vec3(.23,.2,.24)*(1.-night*.54)+vec3(.61,.121,.014)*exp(-9.*life);
  gl_FragColor=vec4(mix(vec3(1.,.49,.09),fumes,ash),f*mix(1.,.26,ash));}`,
    }),
  )
  plume.frustumCulled = false
  scene.add(plume)
}
export async function highlands(paintFrame) {
  let ctx
  const ao = paint(1536, 1536, (c, w) => {
    ctx = c
    c.fillStyle = 'white'
    c.fillRect(0, 0, w, w)
    c.translate(w / 2, w / 2)
    c.scale(w / 600, -w / 600)
  })
  function shade(x, z, w) {
    const g = ctx.createRadialGradient(x, z, 0, x, z, w)
    g.addColorStop(0, '#242441b5')
    g.addColorStop(0.46, '#24244142')
    g.addColorStop(1, '#24244100')
    ctx.fillStyle = g
    ctx.fillRect(x - w, z - w, w * 2, w * 2)
  }
  const mat = mineral(false, ao),
    stone = mineral(true),
    rocks = Array.from({ length: 7 }, (_, k) => crag(k * 9.3))
  const foliage = seasons(
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
    'canopy',
  )
  function cutout(map) {
    const m = new T.MeshLambertMaterial({
      map,
      vertexColors: true,
      side: T.DoubleSide,
      alphaTest: 0.46,
    })
    m.onBeforeCompile = (s) => {
      s.uniforms.t = clock
      s.vertexShader =
        'uniform float t;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
     transformed.x+=.081*uv.y*sin(t*2.83+position.z+position.x*1.21);`,
        )
      s.fragmentShader = s.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''),
      )
    }
    return seasons(m, 'canopy')
  }
  const crown = cutout(leafTexture()),
    blooms = cutout(flowerAtlas())
  const parts = []
  const globe = new T.SphereGeometry(1, 8, 6)
  const leaf = grid(2, 4, (u, t) => [
    (u - 0.5) * 0.4 * sin(t * Math.PI),
    t * 0.86 - 0.21 * t * t + 0.049 * sin(u * Math.PI),
    t * t * 0.64,
    col(0x618968).lerp(col(0xf7ffde), t),
  ])
  for (let i = 0; i < 8; i++) {
    await paintFrame()
    ridge(i, mat)
    let seed = 8127 + i * 37
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    const b = new Batch(),
      plants = new Batch(),
      small = new Batch()
    const pines = []
    const [cx, cz] = locate(i)
    const cards = [],
      rgb = [],
      norm = [],
      coords = [],
      index = []
    function card(x, y, z, w, h, a, tint, flower = -1) {
      let b = cards.length / 3
      for (let j = 0; j < 4; j++) {
        const q = (j % 2) * 2 - 1,
          t = j >> 1,
          dx = q * w * cos(a),
          dz = q * w * sin(a)
        cards.push(x + dx - 0.44 * t * h * sin(a), y + h * t, z + dz + 0.44 * t * h * cos(a))
        const c = col(tint).multiplyScalar(0.55 + 0.59 * t)
        rgb.push(c.r, c.g, c.b)
        norm.push(0.26 * q * cos(a), 1, 0.26 * q * sin(a))
        if (flower < 0) coords.push(j % 2, t)
        else
          coords.push(
            ((flower % 2) + 0.004 + 0.992 * (j % 2)) * 0.5,
            (1 - (flower >> 1) + 0.004 + 0.992 * t) * 0.5,
          )
      }
      index.push(b, b + 1, b + 2, b + 2, b + 1, b + 3)
    }
    function finishCards(material) {
      if (!cards.length) return
      const m = mesh(geometry(cards, index, rgb, coords, norm), material)
      cards.length = index.length = rgb.length = coords.length = norm.length = 0
      return m
    }
    function place() {
      const r = 177 + rand() * 81,
        a = i + rand() - 0.5
      const [x, z] = locate(a, r)
      return [x, ground(x, z), z]
    }
    function path(x, z) {
      const lateral = Math.abs(x * cos(i * step) + z * sin(i * step))
      return (
        (lateral < 6.6 && hypot(x, z) < 233) || inCourtyard(x, z, 2.6) || hypot(x - cx, z - cz) < 14
      )
    }
    for (let k = 0; k < 365; k++) {
      const [x, y, z] = place()
      if (y < 0.4 || path(x, z) || caldera(x, z) < 46) continue
      const pillar = k < 15 && (i === 6 || i === 7)
      const w = pillar ? 2.3 + rand() * 4 : 0.2 + rand() ** 4 * 2.8
      const h = pillar ? w * (2.2 + rand() * 2) : w * (0.44 + rand() * 1.35)
      const g = rocks[k % 7],
        rot = rand() * tau
      b.put(
        g,
        x,
        y - h * 0.37,
        z,
        w,
        h,
        w * 0.93,
        col(rockColors[i]).multiplyScalar(0.68 + rand()),
        rot,
      )
      if (i === 0) b.put(g, x, y + h * 0.4, z, w * 0.91, h * 0.3, w * 0.86, 0xe4faff, rot)
      shade(x, z, w * 1.74)
      if (w > 1.15) solids.push([x, z, w * 0.7, y + h * 0.58])
    }
    for (let k = 0; k < [124, 0, 265, 340, 16, 86, 70, 0][i]; k++) {
      let [x, y, z] = place()
      if (y < 0.54 || path(x, z)) continue
      const h = (i === 6 ? 1.7 : 5) + rand() * (i === 6 ? 2.2 : 8)
      shade(x + h * 0.15, z - h * 0.12, h * 0.58)
      shade(x, z, h * 0.17)
      solids.push([x, z, h * 0.035, y + h * 0.77])
      if (i === 6) {
        for (let arm of [-1, 0, 1]) {
          const X = x + arm * h * 0.16,
            Y = y + h * (1 - Math.abs(arm) * (0.12 + 0.27 * rand())),
            w = h * (arm ? 0.046 : 0.068)
          if (arm) plants.rod(x, y + h * 0.29, z, X, y + h * 0.42, z, w, 0x438054, 1, 8)
          plants.rod(X, y + h * (arm ? 0.41 : -0.18), z, X, Y, z, w, 0x458b5b, 0.92, 10)
          plants.put(globe, X, Y, z, w, w, w, 0x90ba63)
          plants.put(globe, X, Y + w, z, 0.08, 0.11, 0.08, 0xff5371)
        }
      } else {
        plants.rod(x, y - 1, z, x, y + h * 0.93, z, h * 0.038, i === 5 ? 0xefe4ce : 0x573934, 0.18, 6)
        if (i === 5)
          for (let band = 0; band < 13; band++) {
            const a = band * 2.4,
              t = 0.035 * band
            const r = h * 0.038 * (1 - t * 0.86)
            plants.box(
              x + sin(a) * r,
              y + t * h,
              z + cos(a) * r,
              r * 1.13,
              0.028 + 0.02 * cos(band * 4),
              0.025,
              0x654036,
              a,
            )
          }
        if (i === 0 || i === 2) {
          pines.push([x, y, z, h, i === 0])
        } else {
          const c = i === 5 ? [0xef7433, 0xf6bb39, 0xc74324] : [0x4b923b, 0x83ba34, 0x206850]
          for (let j = 0; j < 8; j++) {
            const a = j * 2.41,
              w = h * (0.18 + rand() * 0.14),
              d = h * (0.29 - j * 0.038)
            const X = x + cos(a) * d,
              Z = z + sin(a) * d,
              Y = y + h * (0.54 + j * 0.064)
            plants.rod(x, y + 0.37 * h, z, X, Y, Z, 0.16, 0x623e33, 0.24, 5)
            for (let n = 0; n < 9; n++) {
              const dir = n * 2.4 + a
              card(
                X + w * 0.6 * sin(dir),
                Y - w * 0.75 + w * 0.27 * sin(n * 8),
                Z + w * 0.6 * cos(dir),
                w * 0.94,
                w * 1.51,
                dir,
                col(c[k % 3]).multiplyScalar(0.56 + j * 0.134),
              )
            }
          }
        }
      }
    }
    const [houseX, houseZ] = locate(i, lodgeRadius)
    shade(houseX, houseZ, 8)
    // Layer leaf clusters over the tree growing through the library roof.
    if (i === 3)
      for (let k = 0; k < 26; k++) {
        const a = k * 2.4,
          r = 1 + 3.32 * Math.abs(sin(k * 7))
        const [x, z] = locate(i, 211 - r * cos(a), r * sin(a))
        const y = ground(houseX, houseZ) + 9.3 - r * 0.86 + 0.53 * sin(3 * k)
        for (let j = 0; j < 12; j++) {
          const dir = j * 2.4
          card(
            x + 1.32 * sin(dir),
            y - 0.76 + j * 0.083,
            z + 1.32 * cos(dir),
            1.31,
            2.2,
            dir,
            col([0x367535, 0x488938, 0x8db535][j % 3]).multiplyScalar(0.64 + j * 0.064),
          )
        }
      }
    const leaves = pines.length ? pineForest(pines) : finishCards(crown)
    if (i > 0 && i < 6) {
      for (let k = 0; k < 550; k++) {
        const [x, , z] = k < 75 ? [cx + rand() * 32 - 16, 0, cz + rand() * 32 - 16] : place()
        const kind = [
          0,
          k % 4 === 0 ? 3 : 1,
          k % 3 === 0 ? 0 : 3,
          k % 5 === 0 ? 1 : 0,
          k % 3,
          k % 4 === 0 ? 0 : 2,
        ][i]
        for (let j = 0; j < 10; j++) {
          const X = x + rand() * 4 - 2,
            Z = z + rand() * 4 - 2,
            h = (0.22 + rand() * 0.4) * (i === 1 ? 0.72 : kind === 3 ? 1.21 : 0.89),
            Y = ground(X, Z)
          if (
            inCourtyard(X, Z) ||
            Y < 0.18 ||
            Math.abs(Y - ground(X + 0.29, Z)) > 0.31 ||
            Math.abs(Y - ground(X, Z + 0.29)) > 0.31
          )
            continue
          for (let a = 0; a < 2; a++) card(X, Y - 0.07, Z, h * 0.39, h, j + a * 1.57, 0xffffff, kind)
        }
      }
    }
    const flowers = finishCards(blooms)
    for (let k = 0; k < 430; k++) {
      const [x, y, z] = place()
      if (
        inCourtyard(x, z) ||
        i === 0 ||
        i === 7 ||
        Math.abs(y - ground(x + 0.4, z)) > 0.37 ||
        Math.abs(y - ground(x, z + 0.4)) > 0.37 ||
        y < 0.18 ||
        caldera(x, z) < 48 ||
        hypot(x - cx, z - cz) < 2
      )
        continue
      const h = 0.24 + rand() * (i === 1 ? 0.41 : 1.04)
      const tone = [0x38757b, 0xaab545, 0x52a122, 0x4ac359, 0xbddc39, 0xd1a32c, 0x78b18a, 0x994846][i]
      for (let j = 0; j < 9; j++)
        small.put(leaf, x, y - 0.055, z, h, h * (0.48 + rand()), h, tone, j * 2.4, 0.66 - j * 0.12)
      if (k % 3 === 0 && i !== 6) {
        const c = [0xbbeeff, 0xc080ff, 0x6a58ff, 0xffacae, 0xfff5af, 0xfd4126, 0xff5678, 0xff6325][i]
        for (let j = 0; j < 5; j++)
          small.rock(
            x + sin(j * 2.4) * 0.17,
            y + h * (0.47 + rand() * 0.38),
            z + cos(j * 2.4) * 0.17,
            0.078,
            0.12,
            0.078,
            c,
          )
      }
    }
    // Small fragments on the passes, basalt columns and ash around the crater.
    for (let k = 0; k < 530; k++) {
      const a = k * 2.4,
        d = 2.8 + Math.sqrt(rand()) * 32
      const x = cx + sin(a) * d,
        z = cz + cos(a) * d
      if (inCourtyard(x, z, 1.5)) continue
      const h = ground(x, z)
      const c = col(rockColors[i]).multiplyScalar(0.79 + rand() * 0.55)
      const w = 0.037 + rand() ** 4 * 0.22
      b.put(rocks[k % 7], x, h - w * 0.31, z, w, w * 0.72, w * 0.84, c, a)
      if (i !== 7 || k % 4 || Math.abs(x - z) < 6.8 || hypot(x - cx, z - cz) < 14) continue
      const scale = 0.29 + rand() * 1.09
      for (let j = 0; j < 4; j++) {
        const X = x + 0.87 * scale * cos(j * 2.4),
          Z = z + 0.87 * scale * sin(j * 2.4),
          Y = ground(X, Z)
        const H = scale * (2.61 - 0.39 * j)
        const foot = Math.min(
          Y - 0.59,
          ground(X + scale * 0.58, Z),
          ground(X - scale * 0.58, Z),
          ground(X, Z + scale * 0.58),
          ground(X, Z - scale * 0.58),
        )
        b.rod(X, foot - 0.12, Z, X, Y + H, Z, scale * 0.52, c, 0.84, 6)
        b.rod(X, Y + H * 0.97, Z, X, Y + H + 0.072, Z, scale * 0.45, 0x595366, 0.92, 6)
      }
      solids.push([x, z, scale * 1.03, h + scale * 2.61])
    }
    const land = b.finish(scene, stone, false)
    const trees = plants.p.length ? plants.finish(scene, foliage, false) : null
    const herbs = small.p.length ? small.finish(scene, foliage, false) : null
    parts.push([cx, cz, land, trees, herbs, leaves, flowers, biomeDetails(i)])
  }
  smoke()
  const sparks = new T.BufferGeometry()
  const ash = []
  for (let i = 0; i < 1024; i++) {
    const x = -155 + sin(i * 213) * 31,
      z = -155 + cos(i * 11) * 31
    ash.push(x, ground(x, z), z)
  }
  sparks.setAttribute('position', new T.Float32BufferAttribute(ash, 3))
  const glints = new T.Points(
    sparks,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { now: clock },
      vertexShader: `uniform float now;varying float fade;
      void main(){
        float age=fract(position.x*73.+position.z*44.+now*.34);
        vec3 p=position+vec3(age*1.2+sin(now*2.+position.z)*.34,age*6.,sin(age*7.+position.x)*.36);
        vec4 m=modelViewMatrix*vec4(p,1.);
        fade=sin(age*3.14)*(1.-smoothstep(8.,35.,-m.z));
        gl_Position=projectionMatrix*m;gl_PointSize=clamp(32./max(.1,-m.z),1.,11.);
      }`,
      fragmentShader: `varying float fade;void main(){gl_FragColor=vec4(1.,.33,.04,fade*(1.-smoothstep(.19,.49,length(gl_PointCoord-.5))));}`,
    }),
  )
  scene.add(glints)
  const pasture = grassPatch(),
    fauna = critters()
  return (p, t, encounter) => {
    for (const [x, z, rocks, trees, herbs, leaves, flowers, details] of parts) {
      const d = hypot(p.x - x, p.z - z)
      rocks.visible = d < 188
      if (trees) trees.visible = d < 207
      if (leaves) leaves.visible = d < 207
      if (flowers) flowers.visible = d < 112
      if (herbs) herbs.visible = d < 118
      details(p, d)
    }
    pasture(p)
    fauna(p, t, encounter)
  }
}
