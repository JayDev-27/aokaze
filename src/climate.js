import { T, scene, clock, col, sat, smooth, sin, cos, pi, lerp, rand, v } from './core.js'

export const canopyClip = { value: new T.Vector4() }
const uniform = () => ({ value: 0 })
export const night = uniform(),
  snow = uniform(),
  wet = uniform(),
  cloud = uniform(),
  bloom = { value: 1 },
  dusk = uniform()
export const conditions = { night, snow, wet, cloud, bloom, dusk }
export function seasons(material, type) {
  const orig = material.onBeforeCompile,
    tag = material.customProgramCacheKey()
  material.customProgramCacheKey = () => type + tag
  material.onBeforeCompile = (s) => {
    orig.call(material, s)
    Object.assign(s.uniforms, conditions, { canopyClip, skyTime: clock })
    s.vertexShader =
      'varying vec3 weatherPos;varying float upward;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
  weatherPos=position; upward=abs(normal.y);`,
      )
    s.fragmentShader =
      'uniform float skyTime; uniform vec4 canopyClip; varying vec3 weatherPos;varying float upward;uniform float snow,wet,bloom;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
  ${
    type === 'canopy'
      ? `
   if(distance(weatherPos,cameraPosition)<1.78)discard;
   vec2 dx=abs(weatherPos.xz-canopyClip.xy);
   if(max(dx.x,dx.y)<canopyClip.z&&weatherPos.y<canopyClip.w)discard;`
      : ''
  }
  vec2 cloudUV=weatherPos.xz*.097+vec2(-skyTime*.079,skyTime*.032);
  float drift=sin(cloudUV.x+.61*sin(cloudUV.y*2.))+.64*sin(cloudUV.y*1.34+cloudUV.x*.31);
  diffuseColor.rgb*=mix(vec3(1.),vec3(.72,.79,.9),smoothstep(.73,1.57,drift));
  float patchiness=.09*sin(weatherPos.x*3.7+sin(weatherPos.z*4.))+.11*sin(weatherPos.z*1.7);
  float cover=smoothstep(.0,.95,snow*(1.+patchiness)*${type === 'halls' ? 'smoothstep(.53,.84,upward)' : '1.'});
  diffuseColor.rgb*=1.-wet*.27;
  ${
    type === 'earth'
      ? `
    float puddle = smoothstep(.045,.147,patchiness)*smoothstep(.91,1.,upward)*wet;
    vec3 sight=normalize(cameraPosition-weatherPos);
    float gloss=pow(1.-clamp(abs(sight.y),0.,1.),3.);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.47,.67,.81),puddle*(.19+.58*gloss));
    cover*=.77+.23*diffuseColor.g;
  `
      : ''
  }
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.81,.90,1.)*(.93+patchiness*.26),cover*.96);
  `,
      )
  }
  return material
}
export function hours(h) {
  const noon = Math.abs(h - 12)
  return { dark: smooth(5.8, 8.15, noon), gold: smooth(3.4, 5.65, noon) * (1 - smooth(6, 8, noon)) }
}
function precipitation(rain) {
  const count = rain ? 2800 : 3400
  const geom = new T.BufferGeometry()
  geom.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Array.from({ length: count * 3 }, () => Math.random()),
      3,
    ),
  )
  let mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { t: clock, amount: uniform(), night },
    vertexShader: `uniform float t;varying float f;
  void main(){
    vec3 box=vec3(28.,16.,28.);
    vec3 a=position*box+vec3(1.24*t,${rain ? '-17.' : '-1.35'}*t*(.82+position.x*.35),.37*t);
    ${rain ? '' : 'a.x+=.9*sin(position.y*234.+t);a.z+=.55*cos(position.x*631.+1.4*t);'}
    vec3 rel=mod(a-cameraPosition+box*.5,box)-box*.5;
    vec4 mv=viewMatrix*vec4(cameraPosition+rel,1.);
    f=smoothstep(.5,2.,-mv.z)*(1.-smoothstep(8.,14.,length(rel)));
    gl_Position=projectionMatrix*mv;
    gl_PointSize=clamp(${rain ? '160.' : '41.'}*(.45+position.z)/max(1.,-mv.z),1.,${rain ? '50.' : '13.'});
  }`,
    fragmentShader: `uniform float amount,night;varying float f;void main(){
   vec2 d=gl_PointCoord-.5;
   ${rain ? 'd.x=(d.x+.13*d.y)*14.;' : ''}
   gl_FragColor=vec4(mix(vec3(1.),vec3(.62,.78,1.),night),amount*f*(1.-smoothstep(.08,.49,length(d)))*${rain ? '.51' : '.95'});
  }`,
  })
  let m = new T.Points(geom, mat)
  m.frustumCulled = false
  scene.add(m)
  return m
}
export const skySequence = [
  'bloom',
  'sun',
  'snow',
  'sun',
  'bloom',
  'sun',
  'rain',
  'sun',
  'bloom',
  'snow',
  'sun',
  'bloom',
]
export function advanceTime(h, dt) {
  return (h + dt / (h >= 7 && h < 17 ? 45 : 15)) % 24
}
export function weather() {
  const flakes = precipitation(false),
    drops = precipitation(true)
  const mode = document.querySelector('#weather'),
    light = document.querySelector('#light')
  let h = 11.6,
    condition = 'sun',
    remaining = 47,
    cycle = 0,
    force = false
  const sequence = skySequence
  mode.onchange = () => {
    force = true
    remaining = 0
  }
  light.onchange = () => {
    force = true
  }
  let status = ''
  return (dt, inside) => {
    remaining -= dt
    if (mode.value !== 'auto') condition = mode.value
    else if (remaining <= 0) {
      condition = sequence[cycle++ % sequence.length]
      remaining = condition === 'rain' ? 18 + Math.random() * 9 : 36 + Math.random() * 30
    }
    if (light.value === 'cycle') h = advanceTime(h, dt)
    else h = Number(light.value)
    const { dark, gold } = hours(h)
    night.value = dark
    dusk.value = gold
    let smoothChange = force ? 1 : 1 - Math.exp(-0.71 * dt)
    let cold = Number(condition === 'snow'),
      rain = Number(condition === 'rain')
    wet.value = lerp(wet.value, rain, smoothChange)
    snow.value = lerp(snow.value, cold, force ? 1 : 1 - Math.exp(-0.23 * dt))
    cloud.value = lerp(cloud.value, rain + cold * 0.76, smoothChange)
    const open =
      condition === 'bloom' ? 1 : (1 - dark * 0.87) * (1 - wet.value * 0.69) * (1 - snow.value)
    bloom.value = lerp(bloom.value, open, force ? 1 : 1 - Math.exp(-dt * 0.9))
    flakes.material.uniforms.amount.value = lerp(
      flakes.material.uniforms.amount.value,
      cold,
      smoothChange,
    )
    drops.material.uniforms.amount.value = wet.value
    for (let m of [flakes, drops]) m.visible = !inside && m.material.uniforms.amount.value > 0.01
    let label =
      (Math.floor(h) + '').padStart(2, '0') +
      ':' +
      (Math.floor((h % 1) * 60) + '').padStart(2, '0') +
      ' · ' +
      { sun: 'Clear', snow: 'Snow', bloom: 'Bloom', rain: 'Rain' }[condition]
    if (status !== label) {
      status = label
      document.querySelector('#time').textContent = label
    }
    force = false
    return condition === 'bloom'
  }
}
