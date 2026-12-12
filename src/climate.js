import { collectRain, poolShader } from './puddles.js'
import { T, scene, clock, smooth, lerp } from './core.js'

export const canopyClip = { value: new T.Vector4() }
const uniform = () => ({ value: 0 })
export const night = uniform(),
  snow = uniform(),
  snowfall = uniform(),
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
  float cover=smoothstep(.0,.95,snow*(1.+patchiness)*${type === 'halls' || type === 'range' ? 'smoothstep(.53,.84,upward)' : '1.'});
  diffuseColor.rgb*=1.-wet*.27;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.81,.90,1.)*(.93+patchiness*.26),cover*.96);
  `,
      )
    if (type === 'earth' || type === 'range') poolShader(s, night, dusk)
  }
  return material
}
export function hours(h) {
  const noon = Math.abs(h - 12)
  return { dark: smooth(5.8, 8.15, noon), gold: smooth(3.4, 5.65, noon) * (1 - smooth(6, 8, noon)) }
}
function precipitation(rain) {
  // Project fall velocity into view space. Streaks lean with gusts and
  // foreshorten when looking up, regardless of camera heading.
  const count = rain ? 5200 : 3950
  const geom = new T.InstancedBufferGeometry()
  const quad = new T.PlaneGeometry(2, 2)
  geom.setIndex(quad.index)
  geom.setAttribute('position', quad.attributes.position)
  geom.setAttribute(
    'seed',
    new T.InstancedBufferAttribute(Float32Array.from({ length: count * 4 }, Math.random), 4),
  )
  geom.instanceCount = count
  const mat = new T.ShaderMaterial({
    depthWrite: false,
    transparent: true,
    uniforms: { t: clock, amount: rain ? wet : snowfall, night },
    vertexShader: `attribute vec4 seed;
    uniform float t;
    varying vec2 st;
    varying float fade,spin;
    void main(){
      vec3 box=vec3(27.,17.,27.);
      float gust=sin(.87*t)+.46*cos(1.53*t);
      float s=seed.w;
      vec3 vel=vec3(1.61+.52*gust,-(14.+6.*s),.56+.23*gust);
      vec3 a=seed.xyz*box;
      ${
        rain
          ? `
      a+=vec3(1.61*t-.6*cos(.87*t)+.16*sin(1.53*t),vel.y*t,.56*t-.26*cos(.87*t));
      `
          : `
      float phase=seed.y*261.+t*(.64+.81*s);
      a+=vec3(.71*t+.86*sin(phase)+.28*gust,-t*(.69+1.17*s)+.17*cos(phase),.28*t+.72*cos(phase*1.31));
      `
      }
      vec3 rel=mod(a-cameraPosition+box*.5,box)-box*.5;
      vec4 mv=viewMatrix*vec4(cameraPosition+rel,1.);
      fade=smoothstep(.51,2.1,-mv.z)*(1.-smoothstep(8.8,13.48,length(rel)));
      st=position.xy;
      spin=t*(.75+s)+seed.x*234.;
      ${
        rain
          ? `
      vec2 along=(mat3(viewMatrix)*vel).xy;
      vec2 dir=normalize(along+vec2(.001,0.));
      mv.xy+=dir*st.y*(.024+length(along)*(.005+.005*s))+vec2(dir.y,-dir.x)*st.x*(.004+.005*s+.00062*abs(mv.z));
      `
          : `
      mv.xy+=st*(.008+.029*s*s+.001*abs(mv.z));
      `
      }
      gl_Position=projectionMatrix*mv;
    }`,
    fragmentShader: `uniform float amount,night;
    varying vec2 st;
    varying float fade,spin;
    void main(){
      ${
        rain
          ? `
      float a=(1.-smoothstep(.0,1.,abs(st.x)))*(.61+.31*st.y)*(1.-smoothstep(.63,1.,abs(st.y)));
      vec3 c=vec3(.69,.85,1.);
      `
          : `
      float r=length(st);
      float star=pow(abs(cos(3.*(atan(st.y,st.x)+spin))),5.);
      float a=(1.-smoothstep(.17,.82+.18*star,r))*(.74+.21*cos(spin*2.))+.19*star*(1.-smoothstep(.66,1.,r));
      vec3 c=vec3(.93,.97,1.);
      `
      }
      gl_FragColor=vec4(c*mix(vec3(1.),vec3(.47,.67,1.),night),a*amount*fade);
      #include <colorspace_fragment>
    }`,
  })
  const m = new T.Mesh(geom, mat)
  m.layers.set(1)
  m.frustumCulled = false
  m.renderOrder = 6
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
    collectRain(dt, wet.value, snow.value, dark)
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
