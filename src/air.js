import { moonMap } from './moon.js'
import {
  T,
  scene,
  mesh,
  v,
  col,
  rand,
  clock,
  pi,
  tau,
  sin,
  cos,
  noise,
  fb,
  grid,
  Batch,
  pick,
  max,
  abs,
  smooth,
  paint,
} from './core.js'
import { height } from './land.js'
export const sun = new T.DirectionalLight(0xfff0ce, 2.67)
import { night, dusk, cloud, snow, wet, bloom, conditions } from './climate.js'
let hemi
export function lighting(d = dusk.value) {
  sun.color.set(0xfff0ce).lerp(col(0xff9d75), d)
  sun.intensity = 2.67 - d * 0.89
  hemi.color.set(0xc4deff).lerp(col(0x9793e2), d)
  hemi.intensity = 1.44 - 0.26 * d
  const n = night.value,
    c = cloud.value
  sun.intensity = (2.67 - d * 1.05) * (1 - 0.69 * n) * (1 - 0.74 * c)
  sun.color.lerp(col(0xa7c8ff), n)
  hemi.intensity = (1.44 - 0.25 * d) * (1 - 0.61 * n)
  hemi.groundColor.set(0xffc4c9).lerp(col(0x4569a5), n)
  hemi.color.lerp(col(0xa7c4ff), n)
  scene.fog.color.set(0xb9e3ff).lerp(col(0xffb5b0), d).lerp(col(0xb2c8dc), c).lerp(col(0x233c74), n)
  scene.fog.density = 0.00445 + c * 0.0055 + n * 0.00165
}
export function sky() {
  scene.fog = new T.FogExp2(0xb9e3ff, 0.006)
  hemi = new T.HemisphereLight(0xfffaff, 0xffc4c9, 1.44)
  hemi.color.set(0xc4deff)
  sun.position.set(-117, 164, 77)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, {
    left: -144,
    right: 144,
    bottom: -144,
    top: 144,
    near: 1,
    far: 415,
  })
  const shadowSize = matchMedia('(pointer:coarse)').matches ? 2048 : 4096
  sun.shadow.mapSize.set(shadowSize, shadowSize)
  sun.shadow.bias = -0.00024
  sun.shadow.normalBias = 0.038
  sun.shadow.radius = 2
  scene.add(hemi, sun, sun.target)
  const clouds = new T.TextureLoader().load('./clouds.jpg')
  let dome = mesh(
    new T.SphereGeometry(560, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { lunar: { value: moonMap() }, sky: { value: clouds }, time: clock, ...conditions },
      vertexShader: `varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
      fragmentShader: `varying vec3 d;uniform sampler2D sky,lunar;uniform float time,dusk,night,cloud,snow;
  void main(){vec3 r=normalize(d);float a=atan(r.x,-r.z);float u=a/3.14159265+.5+.128*sin(a)+time*.00064;
  float h=asin(r.y);float f=abs(fract(u*.5)*2.-1.);
  vec3 c=texture2D(sky,vec2(f,clamp(h*1.71+.065,.001,.999))).rgb;
  c=mix(c,vec3(.088,.34,.77),smoothstep(.49,.6,h));
  c=mix(vec3(.81,.93,1.),c,smoothstep(-.055,.12,h));
  float s=max(0.,dot(r,normalize(mix(vec3(-.7,1.,.47),vec3(-.48,.345,-1.),dusk))));
  vec3 evening=mix(vec3(1.,.68,.53),vec3(.18,.15,.46),smoothstep(.0,.68,h));
  evening+=pow(c.r,1.8)*vec3(.55,.26,.19);
  c=mix(c,evening,dusk);
  c+=vec3(1.,.87,.58)*(.33*pow(s,9.)+.64*pow(s,180.)+smoothstep(.9993,.9996,s));
  vec2 skyUV=vec2(a,h)*123.;
  vec2 cell=floor(skyUV);
  float seed=fract(sin(dot(cell,vec2(172.12,38.47)))*438.386);
  float stars=step(.956,seed)*(1.-smoothstep(.01,.17,length(fract(skyUV)-.5)))*(.7+.29*sin(time*2.+seed*124.));
  vec3 dark=mix(vec3(.117,.224,.421),vec3(.015,.035,.126),smoothstep(.0,.64,h));
  dark+=vec3(.12,.17,.287)*pow(c.r,2.5)+stars*smoothstep(.03,.31,h);
  vec3 axis=normalize(vec3(.31,.444,-1.));
  vec3 east=normalize(cross(axis,vec3(0.,1.,0.)));
  vec2 uv=vec2(dot(r,east),dot(r,cross(east,axis)))/.069;
  float moon=length(r-axis);
  float radius=length(uv);
  float relief=texture2D(lunar,uv*.5+.5).r;
  float disc=1.-smoothstep(.98,1.015,radius);
  vec3 N=vec3(uv,sqrt(max(0.,1.-dot(uv,uv))));
  float incidence=max(0.,dot(N,normalize(vec3(-.34,.18,.95))));
  vec3 rock=vec3(.93,.965,1.)*(.18+relief*(.48+.43*pow(incidence,.42)));
  dark+=vec3(.49,.74,1.)*(.19*exp(-moon*6.)+.31*exp(-abs(moon-.069)*43.));
  dark=mix(dark,rock,disc*step(0.,dot(r,axis)));
  
  c=mix(c,dark,night);
  c=mix(c,vec3(.56,.64,.72)*(.7+c.r*.39)*(1.-.73*night),cloud*.87);
 // Two folded curtains in spherical coordinates, with fine vertical rays.
  if(snow>.005 && h>.035){
    float fade=smoothstep(.04,.21,h)*(1.-smoothstep(.77,1.32,h));
    for(int i=0;i<2;i++){
      float k=float(i),t=time*.12+k*4.2;
      float phase=a+.09*sin(a*4.+t)+.034*sin(a*7.-t);
      float base=.28+.18*k+.083*sin(phase*3.+t)+.061*sin(phase*6.-t);
      float y=h-base;
      float folds=.61+.26*sin(phase*13.+t)+.13*sin(phase*32.);
      float rays=.81+.12*sin(phase*115.+t)+.07*cos(phase*267.-t);
      vec3 light=mix(vec3(.07,1.,.66),vec3(.51,.23,.96),smoothstep(.01,.26,y)+.11*k);
      float band=smoothstep(-.04,.025,y)*exp(-max(y,0.)*6.);
      c+=light*fade*snow*folds*rays*band*(.48+.75*night);
    }
  }
  if(night>.01 && h>.04){
    // Stagger two showers around the horizon. Wrap longitude at the seam.
    for(int i=0;i<2;i++){
      float t=time*.4+float(i)*.5;
      float cycle=floor(t),p=fract(t)*2.65;
      if(p<1.){
        float seed=cycle*13.17+float(i)*4.71;
        float az=seed+.61*p;
        float x=mod(a-az+1.047198,2.094395)-1.047198;
        float y=h-(.52+.17*sin(seed)-.33*p);
        float along=clamp((.61*x-.33*y)/.481,-.5,0.);
        float dist=length(vec2(x,y)-along*vec2(.61,-.33));
        float tail=exp(-dist*520.)*pow(1.+along*2.,1.7);
        float head=exp(-length(vec2(x,y))*153.);
        c+=night*vec3(.77,.91,1.)*(tail+head*1.8)*smoothstep(0.,.16,p)*(1.-smoothstep(.63,1.,p));
      }
    }
  }
 gl_FragColor=vec4(c,1.);}`,
    }),
  )
  dome.frustumCulled = false
  dome.renderOrder = -20
  // Successive ridges break up the horizon in every direction.
  for (let j = 0; j < 3; j++) {
    const r = 280 + 41 * j
    let g = grid(480, 24, (u, t) => {
      let a = t * tau,
        theta = u * tau,
        rr = r + 50 * t + noise(80 * u, 10 * t) * 3
      let x = cos(theta) * rr,
        z = sin(theta) * rr
      let h =
        (0.68 + fb(cos(theta) * 9 + j, sin(theta) * 9) * 0.74 + noise(63 * u, j) * 0.24) *
        [52, 98, 143][j]
      h *= 1 - 0.68 * smooth(-0.68, -1, sin(theta)) * (j === 0 ? 1 : 0.7)
      let y = -6 + (h + 10) * Math.pow(Math.sin(t * pi), 0.76) + fb(x * 0.2, z * 0.2) * 8
      let c = col([0x377d78, 0x4872a4, 0x7592bc][j])
        .lerp(col(0xcbd5ff), smooth(12, 88, y))
        .lerp(col(0xfaffff), smooth(59, 67, y + noise(x, z) * 5))
      return [x, y, z, c]
    })
    mesh(g, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide }))
  }
}
const rt = new T.WebGLRenderTarget(640, 360, { type: T.HalfFloatType, depthBuffer: true })
const mirror = new T.PerspectiveCamera(),
  matrix = new T.Matrix4()
let sea
export const wake = { value: new T.Vector4(0, 0, 0, 0) }
export function reflectionQuality(q) {
  const w = [640, 1280, 384][q]
  rt.setSize(w, (w * 9) / 16)
}
export function ocean() {
  const depth = new Uint8Array(768 * 768)
  for (let i = 0; i < depth.length; i++)
    depth[i] = Math.max(
      0,
      Math.min(
        255,
        Math.round(
          48 * (1 - height(((i % 768) + 0.5) * 0.75 - 288, (Math.floor(i / 768) + 0.5) * 0.75 - 288)),
        ),
      ),
    )
  const shore = new T.DataTexture(depth, 768, 768, T.RedFormat)
  shore.minFilter = shore.magFilter = T.LinearFilter
  shore.needsUpdate = true
  const mat = new T.ShaderMaterial({
    uniforms: {
      t: clock,
      wake,
      ...conditions,
      shore: { value: shore },
      reflection: { value: rt.texture },
      pm: { value: matrix },
    },
    vertexShader: `varying vec4 rp;varying vec3 wp;uniform mat4 pm;void main(){
 wp=(modelMatrix*vec4(position,1.)).xyz;rp=pm*vec4(wp,1.);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
    fragmentShader: `varying vec4 rp;varying vec3 wp;uniform float t,dusk,night,cloud,wet,snow;uniform vec4 wake;uniform sampler2D reflection,shore;
 float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
 vec3 v=cameraPosition-wp;float dist=length(v);v=normalize(v);
 vec2 p=wp.xz*vec2(1.6,6.);
 float a=n(p+vec2(t*.58,t))-.5,b=n(2.2*p-vec2(0.,t*1.3))-.5;
 float flicker=n(p*4.4+vec2(t*1.7,-t*2.4))-.5;
 vec2 slope=vec2(b+.27*flicker,a+.6*b+.28*flicker);
 vec2 uv=rp.xy/rp.w*.5+.5+slope*vec2(.014,.039);
 vec3 refl=texture2D(reflection,uv).rgb;
 float f=pow(1.-clamp(v.y,0.,1.),3.);
 vec3 base=mix(vec3(.012,.38,.49),vec3(.07,.83,.76),n(wp.xz*.16+a*.3)*.8+v.y*.4);
 float depth=texture2D(shore,wp.xz/576.+.5).r*5.3125-1.;
 base=mix(base,vec3(.29,.94,.77),1.-smoothstep(0.,1.9,depth));
 base*=mix(vec3(1.),vec3(.58,.4,.66),dusk);
 vec3 c=mix(base,refl,.29+.62*f);
 vec3 normal=normalize(vec3(slope.x*.24,1.,slope.y*.32));
 vec3 l=normalize(mix(vec3(-.7,1.,.47),vec3(-.48,.345,-1.),dusk));
 float glitter=pow(max(0.,dot(normal,normalize(v+l))),224.);
 c+=mix(vec3(1.8,1.57,1.07),vec3(2.75,.97,.41),dusk)*glitter*(1.-cloud);
 c+=vec3(.07,.093,.059)*(1.-smoothstep(1.,3.8,depth))*pow(.5+.5*sin(p.y+flicker*6.+t+3.*sin(p.x)),4.);
 float shoreFoam=1.-smoothstep(.02,.21,depth+.12*sin(t*1.8+wp.x*.9)+a*.14);
 c=mix(c,vec3(.79,1.,1.),shoreFoam*.78);
 c+=smoothstep(.59,.73,a+b*.82)*vec3(1.,1.35,1.4);
 c=mix(c,mix(vec3(.55,.82,1.),vec3(1.,.53,.48),dusk),smoothstep(44.,170.,dist));
 c*=mix(vec3(1.),vec3(.067,.103,.25),night)*(1.-.33*cloud);
 if(wet>.01){
  vec2 cell=wp.xz*2.8;
  float seed=hash(floor(cell));
  float life=fract(t*2.3+seed*13.);
  float radius=length(fract(cell)-.5);
  c+=wet*.36*(1.-life)*(1.-smoothstep(.012,.045,abs(radius-.47*life)))*(1.-smoothstep(3.,22.,dist));
 }
 if(wake.z>0.){
   vec2 offset=wp.xz-wake.xy;
   float r=length(offset);
   float ring=mod(r-t*1.46+.035*sin(offset.x*9.+t)+.045*sin(offset.y*8.),.69);
   float glint=(1.-smoothstep(.006,.047,abs(ring-.32)))*smoothstep(.18,.41,r)*(1.-smoothstep(.53,1.6+wake.w,r));
   c+=vec3(.31,.56,.56)*glint*(.35+wake.w*.53);
 }
 if(snow>.03 && ((wp.x> -55.&&wp.x<42.&&wp.z> -16.&&wp.z<46.)||distance(wp.xz,vec2(-8.6,75.5))<9.)){
   vec2 P=wp.xz*.46+vec2(n(wp.xz*1.3),n(wp.xz*1.1+3.))*.066;
   float first=9.,second=9.;
   for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
    vec2 id=floor(P)+vec2(float(x),float(y));
    vec2 r=id-P+vec2(hash(id),hash(id+12.4));
    float D=dot(r,r);
    second=min(second,max(D,first));first=min(first,D);
   }
   float line=(1.-smoothstep(.001,.018,second-first))*(.13+.5*n(P*1.27));
   float frost=n(P*1.3)*.61+n(P*6.)*.26+.13*n(P*75.);
   vec3 ice=mix(vec3(.08,.32,.53),vec3(.73,.94,1.),frost);
   ice=mix(ice,texture2D(reflection,rp.xy/rp.w*.5+.5).rgb,.16+.28*f);
   ice+=vec3(.72,.93,1.)*(line+.17*smoothstep(.51,.77,frost)+.25*(1.-smoothstep(.0,.8,depth)));
   ice*=mix(vec3(1.),vec3(.18,.27,.49),night);
   c=mix(c,ice,smoothstep(.1,.61,snow+.11*(frost-.5)));
 }
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
  })
  sea = mesh(new T.PlaneGeometry(620, 620), mat)
  sea.rotation.x = -pi / 2
}
export function reflect(renderer, cam) {
  sea.visible = false
  mirror.copy(cam)
  mirror.layers.set(0)
  mirror.position.y *= -1
  let dir = cam.getWorldDirection(v())
  dir.y *= -1
  mirror.up.set(0, -1, 0)
  mirror.lookAt(mirror.position.clone().add(dir))
  mirror.updateMatrixWorld()
  matrix.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)
  let plane = new T.Plane(v(0, 1, 0), 0).applyMatrix4(mirror.matrixWorldInverse),
    c = new T.Vector4(...plane.normal.toArray(), plane.constant)
  let p = mirror.projectionMatrix.elements
  let q = new T.Vector4(
    (Math.sign(c.x) + p[8]) / p[0],
    (Math.sign(c.y) + p[9]) / p[5],
    -1,
    (1 + p[10]) / p[14],
  )
  c.multiplyScalar(2 / c.dot(q))
  p[2] = c.x
  p[6] = c.y
  p[10] = c.z + 1
  p[14] = c.w
  renderer.setRenderTarget(rt)
  renderer.render(scene, mirror)
  renderer.setRenderTarget(null)
  sea.visible = true
}
export function birds() {
  let flocks = []
  let wing = grid(5, 1, (u, t) => [
    u,
    Math.sin(pi * u) * 0.28,
    (t - 0.5) * (0.36 - 0.36 * u) + u * u * 0.3,
  ])
  const material = new T.MeshBasicMaterial({ color: 0x30426a, side: T.DoubleSide })
  for (let i = 0; i < 31; i++) {
    let g = new T.Group()
    scene.add(g)
    mesh(wing, material, g)
    mesh(wing, material, g).scale.x = -1
    g.scale.setScalar(rand(0.36, 0.8))
    flocks.push(g)
  }
  const texture = paint(64, 64, (ctx) => {
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.moveTo(5, 31)
    ctx.bezierCurveTo(26, -8, 80, 18, 51, 31)
    ctx.bezierCurveTo(73, 50, 26, 64, 5, 31)
    ctx.fill()
  })
  let geo = new T.PlaneGeometry(0.09, 0.06)
  let petals = new T.InstancedMesh(
    geo,
    new T.MeshBasicMaterial({ map: texture, alphaTest: 0.45, color: 0xffb8d3, side: T.DoubleSide }),
    420,
  )
  scene.add(petals)
  petals.frustumCulled = false
  const dummy = new T.Object3D(),
    r = Array.from({ length: 420 }, () => [rand(0, 32), rand(0, 14), rand(0, 32)])
  return (t, player, inside = false, festival = false) => {
    petals.visible = !inside && snow.value < 0.2 && wet.value < 0.4
    petals.count = festival ? 420 : 195
    flocks.forEach((g, i) => {
      let a = t * 0.12 + i * 0.09,
        k = i % 3
      g.position.set(
        29 * cos(a) + k * 26 - 20,
        17 + sin(a * 3) * 2 + k * 5 + (i % 7),
        28 * sin(a) - 42 + k * 28,
      )
      g.rotation.y = -a
      g.children[0].rotation.z = 0.19 + 0.39 * sin(t * 5 + i)
      g.children[1].rotation.z = -g.children[0].rotation.z
    })
    r.forEach(([x, y, z], i) => {
      dummy.position.set(
        player.x + ((x + t * 1.1 - player.x + 1600) % 32) - 16 + cos(t + i),
        player.y + ((y - ((0.86 * t) % 14) + 14) % 14) - 2 + sin(t * 2 + i) * 0.25,
        player.z + ((z + t * 0.33 - player.z + 1600) % 32) - 16,
      )
      dummy.rotation.set(i + t, t * 0.77 + i, 2 * t + i)
      dummy.updateMatrix()
      petals.setMatrixAt(i, dummy.matrix)
    })
    petals.instanceMatrix.needsUpdate = true
  }
}
