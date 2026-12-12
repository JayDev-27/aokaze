import { streamFlow, streamContacts } from './splashes.js'
import { cascades, streamRadius } from './currents.js'
import { T, scene, group, Batch, grid, mesh, col, clock, noise, sin, cos, tau, fb } from './core.js'
import { isles } from './land.js'
import { night, dusk, cloud } from './climate.js'
import { crag, mineral, textureCode } from './highlands.js'

const waterUniforms = { now: clock, night, cloud, dusk }
const color = `vec3 light(vec3 c){return c*mix(vec3(1.),vec3(1.,.65,.55),dusk*.51)*(1.-.67*night-.19*cloud);}`
const sheet = new T.ShaderMaterial({
  side: T.DoubleSide,
  transparent: true,
  depthWrite: false,
  uniforms: { ...waterUniforms, streamFlow, streamContacts },
  vertexShader: `varying vec3 hitPos;varying vec2 st;uniform float now;varying float dist;
 void main(){
  st=uv;vec3 p=position;
  p.z+=uv.y*(.117*sin(uv.x*33.+now*2.-uv.y*13.)+.29*sin(uv.y*7.+now*1.8));
  p.x+=.16*uv.y*sin(uv.y*11.+now*1.7);
  hitPos=(modelMatrix*vec4(p,1.)).xyz;
  vec4 m=modelViewMatrix*vec4(p,1.);dist=-m.z;gl_Position=projectionMatrix*m;
 }`,
  fragmentShader: `varying vec3 hitPos;
 uniform vec2 streamFlow;
 uniform vec3 streamContacts[4];
 varying vec2 st;uniform float now,night,dusk,cloud;varying float dist;
 ${textureCode}
 ${color}
 void main(){
  float v=st.y;
  float u=st.x+.013*sin(v*13.+now*1.7)+.022*v*valueNoise(st*vec2(14.,28.)-vec2(0.,now*11.));
  // The fingers and boots split the sheet. Each wake opens out
  // downstream and breaks into froth along the two outer ridges.
  float trough=0.,rim=0.;
  if(dot(streamFlow,streamFlow)>.5 && dist<20.){
    for(int j=0;j<4;j++){
      vec3 delta=hitPos-streamContacts[j];
      float y=-delta.y;
      float mask=(1.-smoothstep(.12,1.56,y))*smoothstep(-.22,.025,y)
        *(1.-smoothstep(.52,1.15,abs(dot(delta.xz,streamFlow))));
      float x=dot(delta.xz,vec2(streamFlow.y,-streamFlow.x))+.03*sin(21.*y-now*15.);
      float d=abs(x)-.12-.24*max(0.,y);
      float ridge=mask*(1.-smoothstep(.02,.103,abs(d)));
      rim=max(rim,ridge);
      trough=max(trough,mask*(1.-smoothstep(-.12,.04,d)));
      u+=sign(x)*.039*ridge;
    }
  }
  float t=v*11.-now*4.7;
  float stream=valueNoise(vec2(u*13.,t*.23));
  float fine=valueNoise(vec2(u*73.,t*.87));
  float spray=valueNoise(vec2(u*143.,t*5.));
  float edge=abs(u-.5)+.053*stream+.04*v*fine;
  float lace=smoothstep(.34,.75,.56*stream+.24*spray+.37*fine);
  float froth=clamp(lace+.3*v+.23*smoothstep(.82,.99,v),0.,1.);
  vec3 c=mix(vec3(.15,.64,.76),vec3(.96,1.,1.),froth);
  c=mix(c,vec3(.71,.88,1.),smoothstep(76.,220.,dist));
  float a=(1.-smoothstep(.39,.535,edge))*(.19+.66*lace+.24*stream+.13*v);
  c=mix(c,vec3(.021,.29,.46),trough*(.85-.23*spray));
  c+=rim*(.61+.44*spray);
  gl_FragColor=vec4(light(c),max(a,.86*max(trough,rim)));
 }`,
})
const spray = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: waterUniforms,
  vertexShader: `varying float f,mist;uniform float now;
 void main(){
  mist=step(.73,position.x);
  float s=fract(position.y+now*(.82-.47*mist));
  float a=position.z*6.283;
  vec3 p=vec3((position.x-.5)*3.+s*cos(a)*2.,.11+s*(1.-s)*(3.8+8.*mist),s*2.*sin(a));
  vec4 m=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*m;gl_PointSize=clamp((38.+mist*1300.)/max(1.,-m.z),1.,232.);
  f=(1.-s)*(1.-.88*mist);
 }`,
  fragmentShader: `uniform float night,dusk,cloud;varying float f,mist;${color}
 void main(){gl_FragColor=vec4(light(vec3(.84,.99,1.)),f*(1.-smoothstep(.01,.49,length(gl_PointCoord-.5))));}`,
})
const foam = new T.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: waterUniforms,
  side: T.DoubleSide,
  vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec2 st;uniform float now,night,cloud,dusk;
 ${textureCode}
 ${color}
 void main(){
  float r=length(st-.5)*2.;
  float n=valueNoise(st*14.+now*.93)*.64+.36*valueNoise(st*46.-now*1.43);
  float ring=sin(40.*r-6.*now+5.*n);
  float a=(1.-smoothstep(.32,.98,r))*(.4+.36*ring+.64*n);
  gl_FragColor=vec4(light(vec3(.82,.99,1.)),a);
 }`,
})
function waterfall(x, y, z, r, angle, width) {
  const g = group(scene, x, y, z)
  g.rotation.y = angle
  // The stream starts horizontally on the lip and accelerates under gravity.
  for (let k = -1; k <= 1; k++) {
    const w = width * (k ? 0.31 : 1),
      offset = k * width * 0.49
    mesh(
      grid(22, 36, (u, t) => [
        offset + (u - 0.5) * w * (1 + 0.55 * t) + 0.21 * sin(8 * t + k) * t,
        0.112 - (y + 0.16) * t * t,
        streamRadius(r, t) +
          0.81 * k * t +
          0.17 * sin(u * 11 + k) * t +
          0.23 * k * t -
          ((offset + (u - 0.5) * w) ** 2 / (2 * r)) * (1 - t),
      ]),
      sheet,
      g,
    )
  }
  const bottom = r + 4
  const pool = mesh(new T.PlaneGeometry(width * 3, 6), foam, g, 0, 0.045 - y, bottom)
  pool.rotation.x = -Math.PI / 2
  const geom = new T.BufferGeometry()
  geom.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Array.from({ length: 1032 }, (_, i) => 0.5 + 0.5 * noise(i * 3.7, i * 17.1)),
      3,
    ),
  )
  const mist = new T.Points(geom, spray)
  mist.position.set(0, -y, bottom)
  mist.scale.x = width * 0.4
  g.add(mist)
}
export function cliffs() {
  const b = new Batch()
  const rocks = Array.from({ length: 9 }, (_, j) => crag(j * 18.71, 0.77))
  const stone = mineral(true)
  for (const [i, [x, y, z, r]] of isles.entries()) {
    const crust = grid(96, 13, (u, t) => {
      const a = tau * u,
        f = fb(cos(a) * 7, t * 4 + sin(a) * 9)
      const R = r * (0.99 + 0.055 * f - t ** 2 * 0.73)
      return [
        x + R * cos(a),
        y - 0.02 - r * (0.14 + t * (0.86 + 0.19 * sin(11 * a))) * t,
        z + R * sin(a),
        col(0x485273)
          .lerp(col(0x989098), 0.48 + 0.49 * f)
          .lerp(col(0x6d9940), t === 0 ? 1 : 0),
      ]
    })
    mesh(crust, stone)
    for (let k = 0; k < 77; k++) {
      const a = k * 2.4,
        d = r * (0.86 + 0.089 * sin(833 * k)),
        w = r * (0.094 + 0.046 * cos(k * 37))
      const X = x + sin(a) * d,
        Z = z + cos(a) * d
      const h = r * (0.41 + 0.26 * cos(3 * k) + 0.32 * Math.abs(sin(k * 17)))
      const shade = col(0x536081).lerp(col(0xaf948b), 0.35 + 0.31 * sin(k * 7))
      b.put(rocks[k % 9], X, y - 0.08 * r, Z, w, -h, w * 1.1, shade, a)
      if (k % 3 === 0) {
        b.put(rocks[(k + 1) % 9], X, y - h - 0.15 * r, Z, w * 0.28, -w * 0.86, w * 0.31, shade, a, 0.4)
      }
    }
    for (const { island, angle, width } of cascades)
      if (island === i) waterfall(x, y, z, r, angle, width)
  }
  b.finish(scene, stone, false)
}
