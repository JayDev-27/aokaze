import { reefLife } from './reefLife.js'
// WebGL adaptations of Abyssal Garden's caustics, kelp sway, branching
// growth and swimming motion. Noniv/abyssal-garden a596354, MIT.
// Copyright (c) 2026 Maksymilian Dendura. See public/abyssal-garden-LICENSE.txt.
import {
  T,
  v,
  mesh,
  group,
  grid,
  Batch,
  col,
  pi,
  tau,
  sin,
  cos,
  clock,
  fb,
  noise,
  lerp,
  sat,
} from './core.js'
import { height } from './land.js'
import { night, cloud } from './climate.js'

const lightPattern = `
float caustic(vec2 uv,float t){
 vec2 p=uv*6.2831853, i=p;
 float c=0.;
 for(int j=1;j<=5;j++){
  float tt=t*(1.-3.5/float(j));
  i=p+vec2(cos(tt-i.x)+sin(tt+i.y),sin(tt-i.y)+cos(tt+i.x));
  float s=sin(i.x+tt),k=cos(i.y+tt);
  c+=abs(s*k)/(1.25*sqrt(s*s+k*k)+.0001);
 }
 return pow(abs(1.17-pow(c*.2,1.4)),8.);
}
`
function marine(mode = 'rock') {
  const m = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  m.customProgramCacheKey = () => 'abyss-' + mode
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { t: clock, night })
    s.vertexShader =
      'uniform float t;varying vec3 loc;varying vec3 rel;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    ${
      mode === 'kelp'
        ? `
      float h=position.y,ph=dot(instanceMatrix[3].xz,vec2(.31,.17));
      transformed.xz+=.044*pow(max(0.,h),1.25)*(vec2(sin(t*.5+ph+h*.29),cos(t*.37+ph*1.3+h*.17))+
        .35*vec2(sin(t*1.3+ph*3.+h*.6),cos(t*1.1+ph*2.+h*.43)));
      float reach=length(position.xz);
      transformed.y+=.057*sin(t*2.+ph+h*4.)*min(h,1.)+.081*reach*sin(t*1.5+ph+h*5.+reach*6.);
      transformed.z+=.08*reach*sin(t*1.2+ph+reach*4.+h*3.);
    
    `
        : mode === 'ray'
          ? `
      float w=abs(position.x);
      transformed.y+=.4*pow(w,1.65)*sin(t*1.49-1.3*w)-.1*sin(t*1.49);
      transformed.x+=.12*sin(t*1.59+position.z*2.)*smoothstep(.5,2.,-position.z);
    `
          : mode === 'fish'
            ? `
      transformed.x+=.17*sin(t*8.+instanceMatrix[3].x+position.z*4.)*max(.0,-position.z);
    `
            : ''
    }
    rel=position;vec4 local=vec4(transformed,1.);
    #ifdef USE_INSTANCING
     local=instanceMatrix*local;
    #endif
    loc=(modelMatrix*local).xyz;
  `,
      )
    s.fragmentShader =
      'uniform float t,night;varying vec3 loc;varying vec3 rel;\n' +
      lightPattern +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
   if(loc.y>.0)discard;
   vec2 uv=loc.xz+loc.y*vec2(.39,.18);
   float d=length(vViewPosition);
   ${
     ['kelp', 'rock', 'ray', 'turtle'].includes(mode)
       ? `
    // Keep the swimmer in view as the follow camera passes through scenery.
    if(d<1.1 || (d<4.6 && length(vViewPosition.xy)<.22*d))discard;
   `
       : ''
   }
   float streak=caustic(uv*.169,t*.43);
   float shade=.68+.23*sin(1.3*uv.x+.52*sin(uv.y*1.37)+t*.39)+.095*sin(2.43*uv.y+t*.61);
   vec3 transmission=exp(vec3(.103,.031,.012)*min(loc.y,0.));
   outgoingLight*=transmission*(shade+streak*.85)*(1.-.65*night);
   float grain=fract(52.982*fract(dot(loc.xz+loc.y,vec2(53.343,71.385))));
   ${
     mode === 'kelp'
       ? `
    float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
    float veins=sin(loc.y*147.+12.*sin(length(rel.xz)*21.));
    outgoingLight*=.88+.12*veins+.22*grain;
    outgoingLight+=diffuseColor.rgb*(.27+.21*rim+.23*streak);
    float sparkle=pow(.5+.5*sin(t*2.+rel.y*9.+loc.x*7.),6.);
    outgoingLight+=vec3(.62,1.,.32)*sparkle*pow(grain,44.)*.45;
   `
       : mode === 'sponges'
         ? `
    vec2 pores=fract(vec2(uv.x+uv.y,loc.y)*35.)-.5;
    outgoingLight*=.88+.27*grain-.41*(1.-smoothstep(.08,.28,length(pores)));
    outgoingLight+=diffuseColor.rgb*(.46+.14*streak);
   `
         : mode === 'rock'
           ? `
    float strata=sin(loc.y*17.+3.*sin(uv.x*4.+cos(uv.y*4.)))+.53*sin(loc.y*32.+uv.y*8.);
    outgoingLight*=.8+.14*grain+.13*strata;
    outgoingLight+=vec3(.04,.11,.09)*smoothstep(.65,1.33,strata)*clamp(normal.y+.3,0.,1.);
   `
           : mode === 'wood'
             ? `
    float grainLine=sin(rel.y*156.+1.8*sin(rel.z*8.+rel.y*6.)+sin(rel.x*93.));
    outgoingLight*=.83+.19*grainLine+.17*grain;
    outgoingLight+=vec3(.049,.023,.012)*(.71+grainLine*.35);
   `
             : mode === 'fish'
               ? `
    if(d<.98)discard;
    vec2 scales=rel.zy*72.;
    scales.x+=.5*mod(floor(scales.y),2.);
    outgoingLight*=.91+.18*smoothstep(.08,.5,length(fract(scales)-.5));
    outgoingLight+=vec3(.19,.35,.41)*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
   `
               : ''
   }
   outgoingLight+=diffuseColor.rgb*${mode === 'coral' ? '.54' : mode === 'fish' ? '.36' : '.105'};
   ${
     mode === 'sand'
       ? `
    float ripple=sin(uv.y*19.+sin(uv.x*2.7)+2.9*sin(uv.y*2.4+uv.x));
    outgoingLight*=.77+.086*ripple+.14*grain;
    vec2 offset=loc.xz-vec2(-20.4,17.4);
    float hull=length(vec2(dot(offset,vec2(.9,.42))*.46,dot(offset,vec2(-.42,.9))*.19));
    outgoingLight*=.43+.57*smoothstep(.35,1.35,hull);
    outgoingLight+=vec3(.09,.24,.27)*streak*(1.-night);
   `
       : ''
   }
   ${
     mode === 'ray'
       ? `
    float stars=fract(sin(dot(floor(rel.xz*48.),vec2(348.1,79.6)))*413.24);
    outgoingLight+=vec3(.2,.92,1.)*smoothstep(.946,1.,stars)*.46;
   `
       : ''
   }
   float grotto=1.-smoothstep(3.,11.,length(loc.xz-vec2(-26.,8.)));
   outgoingLight=mix(outgoingLight,outgoingLight.bgr*vec3(1.42,.67,1.96)+vec3(.05,.004,.14),.64*grotto);
   #include <opaque_fragment>`,
      )
  }
  return m
}
function ceiling(world) {
  const roof = mesh(
    new T.SphereGeometry(230, 40, 24),
    new T.ShaderMaterial({
      depthWrite: false,
      side: T.BackSide,
      uniforms: { t: clock, night, cloud },
      vertexShader:
        'varying vec3 direction;void main(){direction=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);}',
      fragmentShader: `varying vec3 direction;uniform float t,night,cloud;
  ${lightPattern}
  void main(){
    vec3 r=normalize(direction);
    vec2 uv=cameraPosition.xz+r.xz*(-cameraPosition.y/max(.065,r.y));
    uv+=.28*vec2(sin(.73*uv.y+t)+.48*cos(2.1*uv.x+t*.8),cos(.54*uv.x-t)+.38*sin(uv.y*1.9+t));
    float f=caustic(uv*.097,t*.41)+.4*caustic(vec2(uv.x+uv.y,uv.y-uv.x)*.12,t*.62);
    float light=max(0.,dot(r,normalize(vec3(-.36,.87,-.53))));
    float wave=sin(uv.y*4.+3.*sin(uv.x*.47+t*.73)+2.*sin(uv.y*1.1+t*.8)+t);
    vec3 c=mix(vec3(.002,.062,.154),vec3(.035,.62,.69),smoothstep(-.05,.98,r.y));
    c+=smoothstep(.09,.42,r.y)*vec3(.11,.39,.41)*(wave*.31+.41*sin(uv.x*6.+wave+t)+.23)*f;
    c+=vec3(.41,.74,.85)*pow(max(.0,wave),13.)*light*light*f;
    c+=vec3(.19,.57,.56)*smoothstep(.2,.83,r.y)*f;
    c+=vec3(.79,1.,.94)*(.56*pow(light,8.)+1.73*pow(light,75.));
    c*=1.-.73*night-.15*cloud;
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }`,
    }),
    world,
  )
  roof.frustumCulled = false
  roof.renderOrder = -10
}
export function abyss(renderer, camera) {
  const world = new T.Scene()
  world.fog = new T.FogExp2(0x075b78, 0.068)
  const key = new T.DirectionalLight(0xc8fffa, 2.9)
  key.position.set(-6, 16, -4)
  const ambient = new T.HemisphereLight(0x94eafe, 0x165783, 1.65)
  world.add(key, ambient)
  ceiling(world)
  let seed = 13585
  function rand(a = 0, b = 1) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return lerp(a, b, seed / 4294967296)
  }
  const pick = (arr) => arr[Math.floor(rand() * arr.length)]
  const seabed = coast(world)
  // Keep an open channel through the bridge and a sheltered central clearing.
  const reef = new Batch(),
    coral = new Batch(),
    grass = new Batch()
  const pebble = new T.IcosahedronGeometry(1, 1)
  const pp = pebble.attributes.position
  for (let i = 0; i < pp.count; i++) {
    const x = pp.getX(i),
      y = pp.getY(i),
      z = pp.getZ(i)
    const d = 1 + 0.23 * noise(x * 3 + y * 2, z * 4 + y * 0.33)
    pp.setXYZ(i, x * d, y * d, z * d)
  }
  pebble.computeVertexNormals()
  const swatches = [0xfa5561, 0xff9e34, 0xc96fff, 0xf972ab, 0x41f8c8]
  function branch(x, y, z, angle, size, c, depth) {
    const X = x + size * sin(angle),
      Y = y + size * cos(angle),
      Z = z + rand(-0.15, 0.15) * size
    coral.rod(x, y, z, X, Y, Z, size * 0.107, c, 0.79, 5)
    if (!depth) {
      coral.rock(X, Y, Z, 0.038, 0.056, 0.038, 0xffdaa4)
      return
    }
    for (const sign of [-1, 1])
      branch(X, Y, Z, angle * 0.7 + sign * rand(0.18, 0.96), size * rand(0.66, 0.93), c, depth - 1)
  }
  function sponge(x, y, z) {
    const color = pick(swatches)
    for (let j = 0; j < 7; j++) {
      const a = j * 2.4,
        h = rand(0.23, 0.75),
        r = rand(0.066, 0.131)
      const X = x + 0.32 * sin(a),
        Z = z + 0.32 * cos(a)
      coral.rod(x + 0.18 * sin(a), y, z + 0.18 * cos(a), X, y + h, Z, r * 0.7, color, 1.47, 8)
      coral.rod(X, y + h, Z, X, y + h + 0.012, Z, r * 0.71, 0x3b1431, 1, 8)
    }
  }
  for (let j = 0; j < 1440; j++) {
    const x = rand(-34, 10),
      z = rand(-6, 35),
      y = height(x, z)
    if (y > -1.89) continue
    const r = j < 282 ? rand(0.37, 1.54) : rand(0.055, 0.27)
    const h = r * rand(0.42, 0.92)
    reef.put(
      pebble,
      x,
      y - 0.075,
      z,
      r,
      h,
      r * rand(0.7, 1.53),
      pick([0x274865, 0x346067, 0x3c5769, 0x16686d]),
      rand(0, 6),
      0.16,
    )
    if (j < 273 && y < -3.2) {
      if (j % 3) {
        const tone = pick(swatches)
        for (let f = 0; f < 3; f++)
          branch(x + 0.13 * f, y + h * 0.62, z + 0.12 * f, rand(-0.63, 0.63), rand(0.16, 0.39), tone, 4)
      } else sponge(x, y + h * 0.58, z)
    }
  }
  const glow = grotto(world, rand)
  const eelgrass = grid(1, 4, (u, t) => [
    (u - 0.5) * 0.077 * (1 - t * 0.96) + 0.23 * t * t,
    t,
    0.068 * sin(t * 4),
    col(0x053745).lerp(col(0x67ef9e), t),
  ])
  for (let k = 0; k < 1800; k++) {
    const x = rand(-33, 6),
      z = rand(-5, 34)
    if (noise(x * 0.4, z * 0.4) < -0.18) continue
    for (let j = 0; j < 9; j++) {
      const X = x + rand(-0.39, 0.39),
        Z = z + rand(-0.39, 0.39),
        y = height(X, Z)
      if (y < -1.6)
        grass.put(
          eelgrass,
          X,
          y - 0.105,
          Z,
          1,
          rand(0.21, 0.84),
          1,
          pick([0x91bfff, 0xdffd91, 0xfffcd4]),
          rand(0, tau),
        )
    }
  }
  grass.finish(world, marine('coral'), false)
  // Crumbling stone arc above the garden.
  for (let j = 0; j <= 23; j++) {
    const a = (pi * j) / 23,
      x = -22 + 4.75 * cos(a),
      y = -12.8 + 6.13 * sin(a),
      z = 7
    reef.put(pebble, x, y, z, 1.07, 1.36, 1.72, 0x304f60, rand(-0.3, 0.3), 0.18, a)
    if (j % 3 === 0) branch(x, y + 0.75, z + 0.21, 0.11, 0.34, pick(swatches), 4)
  }
  reef.finish(world, marine(), false)
  coral.finish(world, marine('coral'), false)
  // Each kelp frond shares a stem and leaf profile; individual columns
  // differ in height, rotation, pigmentation and current phase.
  const plant = new Batch()
  // Twin braided stipes carrying irregularly twisted, ruffled laminae.
  for (let s = 0; s < 2; s++) {
    const stem = (h) => [0.09 * sin(h * 1.24 + s * pi), h, 0.09 * cos(h * 1.24 + s * pi)]
    for (let k = 0; k < 17; k++)
      plant.rod(...stem(k * 0.32), ...stem((k + 1) * 0.32), 0.022, 0x698932, 0.89, 4)
    for (let j = 0; j < 29; j++) {
      const a = 2.4 * j + s * pi,
        h = 0.07 + j * 0.186,
        len = rand(0.68, 1.32) * (1 - (0.24 * j) / 29)
      const phase = rand(0, tau),
        size = rand(0.105, 0.22),
        tilt = rand(0.38, 0.86)
      const blade = grid(2, 8, (u, t) => {
        const side = 2 * u - 1
        const w = side * size * sin(pi * t ** 0.67) ** 0.58 * (1 + 0.16 * sin(27 * t + phase))
        const tw = t * 1.86 * sin(phase) + 0.26 * sin(t * 8 + a)
        const c = col(0x144443).lerp(col(s ? 0xadcd3b : 0x70da89), 0.23 + 0.72 * t)
        return [
          w * cos(tw) + 0.081 * sin(phase + 7 * t) * t,
          len * t * (0.35 + 0.64 * t) + w * sin(tw) + 0.047 * t * sin(t * 16 + phase + u * 2),
          len * tilt * t + 0.092 * sin(4 * t) + 0.04 * sin(u * pi) * sin(pi * t),
          c.multiplyScalar(side ? 0.82 : 1.37),
        ]
      })
      plant.put(blade, ...stem(h), 1, 1, 1, 0xffffff, a)
    }
  }
  const kelp = new T.InstancedMesh(
    plant.finish(new T.Group()).geometry,
    marine('kelp'),
    matchMedia('(pointer:coarse)').matches ? 200 : 410,
  )
  const obj = new T.Object3D()
  let count = 0
  for (let j = 0; j < 930 && count < kelp.instanceMatrix.count; j++) {
    const x = rand(-35, 11),
      z = rand(-6, 34),
      y = height(x, z)
    if (
      y > -2.6 ||
      Math.abs(x) < 3.2 ||
      (Math.abs(x + 20) < 3.55 && z < 30) ||
      fb(x * 0.25, z * 0.25) < -0.06
    )
      continue
    obj.position.set(x, y - 0.16, z)
    obj.rotation.y = rand(0, tau)
    obj.scale.set(0.67, Math.min((-y - 0.5) / 6.38, rand(0.29, 1.59)), 0.7)
    obj.updateMatrix()
    kelp.setMatrixAt(count, obj.matrix)
    kelp.setColorAt(count++, col(pick([0xb1efac, 0x66d6a9, 0xfed96b, 0x69aabe])))
  }
  kelp.count = count
  world.add(kelp)
  kelpLights(world, kelp, rand)
  const outer = outerReef(world, kelp, pebble, rand)
  // A tilted hull, open ribs, broken masts and lengths of slack rigging.
  const wreck = group(world, -20.4, -12.74, 17.4)
  wreck.rotation.set(-0.08, -0.44, -0.28)
  const wood = new Batch()
  function section(t, h, i) {
    return [
      i * (0.2 + 1.41 * sin(pi * t) ** 0.56) * Math.sqrt(h),
      h * 2.12 + 1.6 * (t - 0.5) ** 2,
      t * 9.4 - 4.7,
    ]
  }
  for (let i of [-1, 1])
    for (let j = 0; j < 18; j++) {
      for (let k = 0; k < 8; k++) {
        const t = j / 18,
          h = k / 8,
          pt = section(t, h, i)
        if (j % 2 === 0) wood.rod(...pt, ...section(t, h + 0.125, i), 0.113, 0x4b2723, 1, 5)
        if (j > 5 && j < 12 && i === 1 && k > 2 && k < 7) continue
        const end = section(t + 1 / 18, h, i)
        const angle = Math.atan2(end[0] - pt[0], end[2] - pt[2])
        wood.box(
          (pt[0] + end[0]) * 0.5,
          (pt[1] + end[1]) * 0.5,
          (pt[2] + end[2]) * 0.5,
          0.106,
          0.244,
          Math.hypot(end[0] - pt[0], end[2] - pt[2]) + 0.046,
          k === 7 ? 0xc3955b : pick([0x70443b, 0x8b5737, 0x744838]),
          angle,
        )
        if (k === 7) wood.rod(...pt, ...end, 0.071, 0xc3905b, 1, 8)
      }
    }
  for (let z of [-2.4, 1.9]) {
    const h = z < 0 ? 6.73 : 4.72
    wood.rod(0, 0, z, 0, h, z, 0.136, 0x815434, 0.65)
    wood.rod(-2.6, h - 0.63, z, 2.6, h - 0.63, z, 0.079, 0xbb8a54)
    for (let i of [-1, 1]) {
      for (let j = 0; j < 10; j++) {
        function rope(t) {
          return [
            i * (2.56 - 1.45 * t),
            lerp(h - 0.63, 1.86, t) - sin(pi * t) * 0.64,
            z * (1 + 0.48 * t),
          ]
        }
        wood.rod(...rope(j * 0.1), ...rope(j * 0.1 + 0.1), 0.019, 0xcca884, 1, 4)
      }
    }
  }
  for (let j = 0; j < 19; j++) {
    const t = j / 19
    wood.box(
      0,
      1.72,
      (t - 0.5) * 9.4,
      0.39 + 2.43 * sin(pi * t) ** 0.56,
      0.082,
      0.48,
      j % 2 ? 0x643a2a : 0x77402e,
    )
    if (j % 3 === 0)
      for (const i of [-1, 1]) {
        const q = section(t, 0.91, i)
        wood.rod(...q, q[0], q[1] + 0.34, q[2], 0.049, 0x806338)
        wood.rock(q[0], q[1] + 0.37, q[2], 0.084, 0.086, 0.084, 0xe1ae52)
      }
  }
  // The surviving shrouds and rope steps are attached to the tilted hull.
  for (const side of [-1, 1]) {
    const shroud = (t, k) => [
      side * (1.15 * (1 - t) + 0.1) + k * (1 - 0.66 * t),
      2.02 + 4.05 * t,
      -2.46 + 0.11 * t,
    ]
    for (const k of [-0.269, 0.269]) wood.rod(...shroud(0, k), ...shroud(1, k), 0.018, 0xb79465, 1, 5)
    for (let j = 1; j < 17; j++)
      wood.rod(...shroud(j / 17, -0.269), ...shroud(j / 17, 0.269), 0.012, 0xad8052, 1, 5)
  }
  const stay = (t) => [0.038, 6.64 - 2 * t - 0.52 * sin(t * pi), -2.4 + 4.3 * t]
  for (let j = 0; j < 16; j++) wood.rod(...stay(j / 16), ...stay((j + 1) / 16), 0.023, 0xc29860, 1, 6)
  wood.finish(wreck, marine('wood'), false)
  const mast = grid(64, 24, (u, t) => [
    (u - 0.5) * 4.86,
    6.02 - t * (1.47 + 0.22 * sin(27 * u) + 0.18 * sin(44 * u) + 0.26 * sin(107 * u)),
    -2.4 + sin(t * pi) * 0.44 + 0.11 * sin(29 * u),
    u < 0.039 || u > 0.961 || t < 0.065
      ? 0xa36943
      : Math.hypot(u - 0.5, t - 0.4) < 0.144
        ? 0xa12a31
        : 0xcbb995,
  ])
  mesh(mast, marine('sail'), wreck)
  // Move the eye in front of solid rigging instead of cutting a hole in its silhouette.
  const ray = new T.Raycaster(),
    aim = v(),
    view = v(),
    previous = v()
  wreck.updateMatrixWorld(true)
  const animate = wildlife(world, rand)
  drift(world, rand)
  const ocean = reefLife(world, marine, rand)
  renderer.compileAsync(world, camera)
  return (renderer, camera, hero, t) => {
    const light = 1 - night.value * 0.69
    world.fog.color.set(0x06456e).multiplyScalar(light)
    ambient.intensity = 1.33 * light
    key.intensity = 2.65 * light
    animate(t, camera.position)
    ocean(t)
    seabed(hero.position)
    outer(hero.position, t)
    glow(t)
    const violet = 1 - sat((Math.hypot(camera.position.x + 26, camera.position.z - 8) - 2) / 10)
    world.fog.color.lerp(col(0x503480).multiplyScalar(light), violet * 0.76)
    key.color.set(0xc8fffa).lerp(col(0xffbefc), violet)

    const parent = hero.parent
    const shown = hero.visible
    previous.copy(camera.position)
    if (shown && hero.position.distanceToSquared(wreck.position) < 14 ** 2) {
      aim.copy(hero.position)
      aim.y += 1.03
      view.subVectors(previous, aim)
      ray.far = view.length()
      ray.set(aim, view.normalize())
      const hit = ray.intersectObject(wreck, true)[0]
      if (hit) {
        const reach = Math.max(0.08, hit.distance - 0.18)
        camera.position.copy(aim).addScaledVector(view, reach)
        hero.visible = reach > 0.86
      }
    }
    world.add(hero)
    try {
      renderer.render(world, camera)
    } finally {
      parent.add(hero)
      camera.position.copy(previous)
      hero.visible = shown
    }
  }
}
function wildlife(world, rand) {
  const rays = []
  for (let j = 0; j < 3; j++) {
    const body = new Batch()
    const g = grid(54, 18, (u, t) => {
      const x = 2 * u - 1,
        w = Math.abs(x),
        a = t * tau
      const nose = 0.51 - 0.81 * w ** 1.38 + 0.094 * Math.exp(-((w - 0.14) ** 2) * 310)
      const back = -0.49 + 0.16 * w
      return [
        x,
        (0.081 * (1 - w) ** 1.28 + 0.085 * Math.exp(-33 * x * x)) * sin(a),
        lerp(back, nose, 0.5 + 0.5 * cos(a)),
        sin(a) < 0 ? 0xb6ecfa : w > 0.89 ? 0x2ab5e8 : 0x152451,
      ]
    })
    body.put(g, 0, 0, 0, 1, 1, 1, 0xffffff)
    body.rod(0, 0, -0.41, 0, -0.067, -1.7, 0.023, 0x203f61, 0.03)
    for (let i of [-1, 1]) {
      body.rod(i * 0.138, 0.016, 0.424, i * 0.12, -0.07, 0.742, 0.061, 0x25405c, 0.19)
      body.rock(i * 0.193, 0.05, 0.342, 0.043, 0.035, 0.05, 0x0fcfcf)
    }
    const ray = body.finish(world, marine('ray'), false)
    ray.scale.setScalar(1.65 + j * 0.36)
    rays.push(ray)
  }
  const school = new Batch()
  const body = grid(20, 24, (u, t) => {
    const a = tau * u,
      f = sin(pi * t) ** 0.74
    return [
      0.117 * f * cos(a),
      0.223 * f * sin(a),
      0.48 - t * 0.88,
      t > 0.79 || t < 0.12
        ? 0xffb653
        : Math.abs(t - 0.27 + 0.052 * sin(a)) < 0.046 || Math.abs(t - 0.61 + 0.061 * sin(a)) < 0.069
          ? 0x172744
          : sin(a) < -0.39
            ? 0xffedba
            : 0xffb153,
    ]
  })
  school.put(body, 0, 0, 0, 1, 1, 1, 0xffffff)
  for (let i of [-1, 1]) {
    school.rock(0.093 * i, 0.052, 0.252, 0.023, 0.037, 0.035, 0x0d1925)
    school.rock(0.113 * i, 0.063, 0.269, 0.009, 0.014, 0.015, 0xffffff)
    school.put(
      grid(10, 5, (u, t) => [
        0.016 * sin(pi * u),
        i * (0.027 + 0.161 * u) * t,
        -0.325 - 0.24 * t + 0.085 * t * u,
        u > 0.84 ? 0xffeebe : 0xff7728,
      ]),
      0,
      0,
      0,
      1,
      1,
      1,
      0xffffff,
    )
    school.put(
      grid(8, 5, (u, t) => [
        0.091 + 0.085 * t,
        0.01 - 0.13 * u * t,
        0.15 - t * 0.206,
        u > 0.84 ? 0xffefac : 0xffa032,
      ]),
      0,
      0,
      0,
      i,
      1,
      1,
      0xffffff,
    )
    school.put(
      grid(14, 4, (u, t) => [
        0,
        i * (0.157 + 0.204 * t * sin(u * pi)),
        0.189 - u * 0.51 - 0.105 * t,
        t > 0.83 ? 0xffce47 : 0xe56a28,
      ]),
      0,
      0,
      0,
      1,
      1,
      1,
      0xffffff,
    )
  }
  const fish = new T.InstancedMesh(school.finish(new T.Group()).geometry, marine('fish'), 147)
  const swimmers = [],
    dummy = new T.Object3D()
  for (let i = 0; i < fish.count; i++) {
    swimmers.push([rand(-1.32, 1.32), rand(-0.7, 0.7), rand(-1, 1), rand(0.24, 0.72)])
    fish.setColorAt(i, col([0xfff8cc, 0x72eaff, 0xff8763, 0xe9fbb9, 0x64baff][i % 5]))
  }
  fish.frustumCulled = false
  world.add(fish)
  return (t, eye) => {
    for (const [j, ray] of rays.entries()) {
      const a = t * 0.227 + j * 2.09
      ray.position.set(-20.4 + 7 * cos(a), -4.1 - 0.88 * j + 1.08 * sin(2 * a), 12 + 9 * sin(a))
      ray.rotation.order = 'YXZ'
      ray.rotation.set(-0.19 * cos(2 * a), Math.atan2(-7 * sin(a), 9 * cos(a)), -0.19)
    }
    for (let j = 0; j < fish.count; j++) {
      const k = Math.floor(j / 21),
        [a, b, c, size] = swimmers[j]
      const phase = k * 3.97 + t * 0.48 + 0.37 * a
      const r = 3 + c
      const x = [-18, -24, -1, -14, -19, -25, 4][k] + r * cos(phase)
      const z = [9, 18, 5, 21, 25, 4, 3][k] + r * sin(phase)
      dummy.position.set(x, -2.3 - (k % 3) * 0.61 + b + 0.63 * sin(phase * 2 + b), z)
      dummy.rotation.set(-0.23 * cos(phase * 2 + b), -phase, 0, 'YXZ')
      dummy.scale.setScalar(size * Math.max(0.001, sat((dummy.position.distanceTo(eye) - 1.55) / 1.8)))
      dummy.updateMatrix()
      fish.setMatrixAt(j, dummy.matrix)
    }
    fish.instanceMatrix.needsUpdate = true
  }
}
function drift(world, rand) {
  const geom = new T.BufferGeometry()
  geom.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Array.from({ length: 3900 }, () => rand()),
      3,
    ),
  )
  const bubbles = new T.Points(
    geom,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { t: clock },
      vertexShader: `uniform float t;varying float fade,big;
   void main(){
    vec3 p=position*vec3(34.,15.,34.);
    big=step(.87,position.x);
    p.y+=t*(.067+big*.48);
    p.x+=.26*sin(p.y*2.+position.z*44.);
    vec3 delta=mod(p-cameraPosition+vec3(17.,7.5,17.),vec3(34.,15.,34.))-vec3(17.,7.5,17.);
    vec4 mv=viewMatrix*vec4(cameraPosition+delta,1.);
    gl_Position=projectionMatrix*mv;
    gl_PointSize=clamp((12.+big*44.)/max(.1,-mv.z),1.,22.);
    fade=smoothstep(.32,1.5,-mv.z)*(1.-smoothstep(6.,16.,length(delta)));
   }`,
      fragmentShader: `varying float fade,big;
   void main(){
    float r=length(gl_PointCoord-.5);
    float glow=mix(1.-smoothstep(.08,.48,r),.68*(1.-smoothstep(.002,.12,abs(r-.36)))+.66*(1.-smoothstep(.0,.2,length(gl_PointCoord-.32))),big);
    gl_FragColor=vec4(.58,.96,1.,glow*fade*.66);
   }`,
    }),
  )
  bubbles.frustumCulled = false
  world.add(bubbles)
  const shafts = new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { t: clock, night },
    vertexShader: `varying vec2 st;varying float d;
   void main(){st=uv;vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}`,
    fragmentShader: `uniform float t,night;varying vec2 st;varying float d;
  void main(){
   float u=st.x+.008*sin(t+st.y*4.);
   float stripe=.62+.18*sin(u*17.+t*.44)+.12*sin(43.*u+t*.58)+.08*sin(86.*u+t*.22);
   float beam=pow(max(0.,sin(st.x*3.14159)),2.)*stripe*pow(1.-st.y,1.3)*smoothstep(0.,.14,st.y);
   gl_FragColor=vec4(.4,.98,1.,beam*.243*(1.-night*.9)*smoothstep(.2,2.,d)*(1.-smoothstep(14.,34.,d)));
  }`,
  })
  for (let j = 0; j < 88; j++) {
    let w = rand(0.37, 3.3)
    mesh(
      grid(6, 5, (u, t) => [(u - 0.5) * w * (1 + t) + 6 * t, -16 * t, 3 * t]),
      shafts,
      world,
      rand(-37, 6),
      0,
      rand(-7, 33),
    )
  }
}

// Follow the diver with a patch of the same height field used by the physics.
// Snap to whole sample cells to keep the sand still while crossing tile edges.
function coast(world) {
  const g = grid(160, 160, (u, t) => [u, 0, t, 0xffffff])
  const bed = mesh(g, marine('sand'), world)
  const { position, color } = g.attributes
  let cx, cz
  return (p) => {
    const X = Math.round(p.x / 10.4) * 10.4,
      Z = Math.round(p.z / 10.4) * 10.4
    if (cx === X && cz === Z) return
    const dx = Math.round((X - cx) / 0.52),
      dz = Math.round((Z - cz) / 0.52)
    cx = X
    cz = Z
    const reverse = dx + 161 * dz < 0
    for (let n = 0; n < position.count; n++) {
      const i = reverse ? position.count - 1 - n : n
      const u = (i % 161) + dx,
        w = Math.floor(i / 161) + dz
      if (u >= 0 && u < 161 && w >= 0 && w < 161) {
        for (const attr of [position, color]) attr.copyAt(i, attr, u + 161 * w)
        continue
      }
      const x = X + ((i % 161) - 80) * 0.52,
        z = Z + (Math.floor(i / 161) - 80) * 0.52
      const y = height(x, z),
        shade = fb(0.45 * x, 0.45 * z)
      position.setXYZ(i, x, y, z)
      const c = col(0x153158).lerp(col(0xc1eed1), sat(0.6 + shade * 0.86))
      color.setXYZ(i, c.r, c.g, c.b)
    }
    position.needsUpdate = color.needsUpdate = true
    g.computeVertexNormals()
    g.computeBoundingSphere()
  }
}
// New shoals and reefs outside the lake are populated on demand.
function outerReef(world, kelp, pebble, rand) {
  const b = new Batch()
  for (let k = 0; k < 26; k++) {
    let x = rand(-1.32, 1.32),
      z = rand(-1, 1)
    const r = rand(0.19, 0.61),
      h = r * rand(0.45, 1.32)
    b.put(pebble, x, 0, z, r, h, 0.82 * r, k % 2 ? 0x34555c : 0x225362, k * 1.43)
    if (k % 2 === 0)
      for (let j = 0; j < 9; j++) {
        const a = j * 2.4,
          H = rand(0.26, 0.68),
          X = x + sin(a) * 0.29,
          Z = z + cos(a) * 0.29
        b.rod(x, 0.16, z, X, h + H, Z, 0.051, k % 4 ? 0xf861a6 : 0xf9a63d, 0.43, 5)
        b.rock(X, h + H, Z, 0.043, 0.077, 0.043, 0xffcd7b)
      }
  }
  const colonies = new T.InstancedMesh(b.finish(new T.Group()).geometry, marine('coral'), 54)
  const fronds = new T.InstancedMesh(kelp.geometry, kelp.material, 119)
  const fish = new Batch()
  fish.put(new T.SphereGeometry(1, 9, 7), 0, 0, 0, 0.082, 0.147, 0.27, 0xffb65b)
  for (const i of [-1, 1]) {
    fish.rock(i * 0.062, 0.033, 0.12, 0.021, 0.029, 0.027, 0x0e1829)
    fish.rock(0, i * 0.076, -0.29, 0.026, 0.105, 0.1, 0xf98632, 0, -0.7 * i)
  }
  const shoal = new T.InstancedMesh(fish.finish(new T.Group()).geometry, marine('fish'), 52)
  const obj = new T.Object3D()
  for (let m of [colonies, fronds, shoal]) {
    world.add(m)
    m.frustumCulled = false
  }
  let X, Z
  return (p, t) => {
    const visible = Math.hypot(p.x, p.z) > 52
    colonies.visible = fronds.visible = shoal.visible = visible
    if (!visible) return
    const x = Math.round(p.x / 9),
      z = Math.round(p.z / 9)
    if (X !== x || Z !== z) {
      X = x
      Z = z
      let n = 0,
        m = 0
      for (let i = x - 3; i <= x + 3; i++)
        for (let j = z - 3; j <= z + 3; j++) {
          const a = i * 9 + noise(i, j) * 3,
            b = j * 9 + noise(i - 5, j) * 3,
            y = height(a, b)
          if (y > -2.45) continue
          const s = 1 + noise(i + 15, j) * 0.48
          obj.position.set(a, y, b)
          obj.scale.setScalar(s)
          obj.rotation.set(0, 6 * s, 0)
          obj.updateMatrix()
          colonies.setMatrixAt(n++, obj.matrix)
          for (let k = 0; k < 3 && m < 119; k++) {
            const u = a + cos(k * 2.4) * 1.58,
              v = b + sin(k * 2.4) * 1.58,
              h = height(u, v)
            if (h > -2) continue
            obj.position.set(u, h, v)
            obj.scale.set(0.72, Math.min(0.7 * s, -h * 0.148), 0.72)
            obj.rotation.y = k + s
            obj.updateMatrix()
            fronds.setMatrixAt(m++, obj.matrix)
          }
        }
      colonies.count = n
      fronds.count = m
      colonies.instanceMatrix.needsUpdate = fronds.instanceMatrix.needsUpdate = true
    }
    for (let i = 0; i < shoal.count; i++) {
      const a = t * 0.37 + i * 0.021 + (i % 2) * pi,
        r = 5.7 + sin(i * 37)
      obj.position.set(p.x + r * cos(a), -2.4 + 0.73 * sin(i * 21 + t), p.z + r * sin(a))
      obj.rotation.set(0.16 * sin(i + t), -a, 0)
      obj.scale.setScalar(0.53 + 0.32 * sin(i * 11))
      obj.updateMatrix()
      shoal.setMatrixAt(i, obj.matrix)
    }
    shoal.instanceMatrix.needsUpdate = true
  }
}
// Glints modelled on Abyssal Garden's height-based sway and pulsing leaf lights.
function kelpLights(world, kelp, rand) {
  const points = [],
    matrix = new T.Matrix4()
  for (let j = 0; j < kelp.count; j++) {
    kelp.getMatrixAt(j, matrix)
    for (let k = 0; k < 16; k++) {
      const p = v(rand(-0.68, 0.68), rand(0.25, 5.65), rand(-0.64, 0.64)).applyMatrix4(matrix)
      points.push(p.x, p.y, p.z)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  const lights = new T.Points(
    g,
    new T.ShaderMaterial({
      uniforms: { time: clock },
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `uniform float time;varying float f,s;
   void main(){
    vec3 p=position;
    s=fract(p.x*76.+p.z*83.);
    p.xz+=vec2(.25*sin(time*.81+p.y),.16*cos(time*.6+p.y));
    vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
    gl_PointSize=clamp(58./max(1.,-mv.z),1.,11.);
    f=pow(.5+.5*sin(time*(.57+s)+p.y*11.),4.)*(1.-smoothstep(5.,22.,-mv.z))*smoothstep(.4,1.8,-mv.z);
   }`,
      fragmentShader: `varying float f,s;void main(){
    vec2 d=gl_PointCoord-.5;
    gl_FragColor=vec4(mix(vec3(.19,1.,.82),vec3(1.,.91,.16),s),f*exp(-19.*dot(d,d)));
   }`,
    }),
  )
  world.add(lights)
}
function grotto(world, rand) {
  const mass = new Batch(),
    polyps = new Batch()
  const sponge = grid(19, 12, (u, t, i, j) => {
    const a = u * tau
    const r =
      [0.66, 0.93, 1, 1.07, 1.13, 1.05, 0.89, 0.75, 0.79, 0.62, 0.54, 0.44, 0][j] *
      (1 + 0.047 * sin(8 * a))
    const y = [0, 0.11, 0.26, 0.46, 0.62, 0.78, 0.91, 0.97, 1, 1, 0.93, 0.75, 0.61][j]
    return [
      r * cos(a),
      y + 0.033 * sin(a * 4) * y,
      r * sin(a),
      j > 9 ? 0x431454 : j >= 7 ? 0xffde99 : col(0xb52b41).lerp(col(0xff9f46), t),
    ]
  })
  const petal = grid(2, 5, (u, t) => [
    (u - 0.5) * 0.21 * sin(pi * t) ** 0.52,
    t,
    0.62 * t * t + 0.024 * sin(u * pi),
    col(0x312253).lerp(col(0xff4de7), t * t),
  ])
  for (let i = 0; i < 125; i++) {
    const x = rand(-31, -21.6),
      z = rand(1.5, 14.9),
      y = height(x, z)
    if (y > -3.9 || Math.abs(z - 7) < 1.74) continue
    if (i % 3 === 0) {
      let h = rand(0.39, 1.29)
      mass.put(sponge, x, y - 0.11, z, h * 0.4, h, h * 0.4, 0xffffff, i * 0.81, rand(-0.21, 0.21))
    }
    for (let j = 0; j < 7; j++) {
      const X = x + rand(-0.53, 0.53),
        Z = z + rand(-0.53, 0.53),
        Y = height(X, Z)
      for (let k = 0; k < 8; k++) {
        const h = rand(0.19, 0.52)
        polyps.put(petal, X, Y - 0.042, Z, 0.58, h, h, 0xffffff, k * 2.4, k * 0.13 - 0.41)
      }
    }
  }
  mass.finish(world, marine('sponges'), false)
  polyps.finish(world, marine('coral'), false)
  const glow = new T.PointLight(0xff46f9, 11, 10)
  glow.position.set(-25, -8.4, 6)
  world.add(glow)
  return (t) => {
    glow.intensity = 12 + 1.6 * sin(t * 0.74)
  }
}
