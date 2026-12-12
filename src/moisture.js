import { T, sat, lerp } from './core.js'
import { cloud, night, wet, snowfall } from './climate.js'

// One reservoir for hair and another for the layers of silk. Keep the same
// uniform object for the lifetime of the rig, including character swaps.
export function moisture() {
  const state = new T.Vector2()
  const frost = { value: 0 }
  function step(dt, swimming, submerged, climbing, speed, exposed = false) {
    if (!dt) return
    const sunlight = (1 - night.value) * (1 - cloud.value)
    const moving = sat(speed / 9)
    const rain = exposed ? wet.value : 0
    const flakes = exposed ? snowfall.value : 0
    const previous = frost.value
    if (swimming || climbing) frost.value *= Math.exp(-10 * dt)
    else {
      // Snow catches on damp fibres. Warmth and rainfall turn it back
      // into moisture, while rapid movement shakes a fraction loose.
      const melt = (1 - flakes) * (0.043 + 0.048 * sunlight + 0.24 * rain)
      frost.value = sat(
        previous +
          dt * (flakes * (0.24 + 0.055 * state.y) * (1 - previous) - melt - moving * 0.085 * previous),
      )
    }
    const thaw = Math.max(0, previous - frost.value)

    if (swimming || climbing) {
      const hair = climbing ? 1 : lerp(0.66, 1, submerged)
      state.x = Math.max(state.x, lerp(state.x, hair, 1 - Math.exp(-dt * 6)))
      state.y = lerp(state.y, 1, 1 - Math.exp(-dt * 9))
    } else {
      const evaporation = dt * (0.65 + 0.35 * sunlight + 0.44 * moving) * (1 - rain)
      state.x = lerp(state.x, 1, 1 - Math.exp(-dt * rain * 0.49))
      state.y = lerp(state.y, 1, 1 - Math.exp(-dt * rain * 0.34))
      state.x = sat(state.x + 0.71 * thaw - evaporation / 29)
      state.y = sat(state.y + 0.89 * thaw - evaporation / 41)
    }
  }
  return { state, step, frost }
}

// Sample the original mesh or weave so individual clusters move with
// the material. World up determines which surfaces retain the powder.
export const powderShader = `
uniform float frost;
uniform float snowNight;
float snowGrain(vec2 p){
  vec3 a=fract(p.xyx*vec3(.123,.137,.105));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.z)*a.y);
}
float snowNoise(vec2 p){
  vec2 q=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(snowGrain(q),snowGrain(q+vec2(1,0)),f.x),
    mix(snowGrain(q+vec2(0,1)),snowGrain(q+1.),f.x),f.y);
}
vec3 dustSnow(vec3 light,vec3 N,vec2 coord){
  if(frost<.002)return light;
  float up=dot(N,viewMatrix[1].xyz);
  float flakes=snowNoise(coord*4.3);
  float grain=snowNoise(coord+flakes*.44)*.54+flakes*.29+snowNoise(coord*.32)*.17;
  float level=frost*(.29+.64*smoothstep(.04,.92,up));
  float coverage=smoothstep(.91,1.18,level+grain*.79)*(.67+.31*smoothstep(.05,.77,up));
  vec3 ice=mix(vec3(.43,.62,.84),vec3(1.),.55*grain+.45*max(up,0.));
  ice*=1.-.65*snowNight;
  return mix(light,ice*(.94+.19*flakes),coverage);
}
`

// Anchor the drying front to the woven texture so highlights stay on
// their folds as the garment deforms. The lower hem holds water longest.
export function wetSilk(material, { state, frost }) {
  const compile = material.onBeforeCompile
  material.onBeforeCompile = (shader) => {
    compile(shader)
    shader.uniforms.frost = frost
    shader.uniforms.snowNight = night
    shader.uniforms.moisture = { value: state }
    shader.fragmentShader =
      powderShader +
      'uniform vec2 moisture;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      if(moisture.y>0.){
        vec2 weave=vMapUv*2.;
        float patchiness=.12*sin(17.*weave.x+4.*sin(weave.y*5.))+.07*sin(dot(weave,vec2(42.,31.)));
        float soaked=clamp(moisture.y+(patchiness+.32*(.5-fract(weave.y)))*4.*moisture.y*(1.-moisture.y),0.,1.);
        vec3 V=normalize(vViewPosition);
        vec3 H=normalize(V+normalize(vec3(.42,.85,.4)));
        float fresnel=pow(1.-clamp(abs(dot(normal,V)),0.,1.),3.);
        float shine=pow(max(0.,dot(normal,H)),85.);
        float light=clamp(length(outgoingLight)*1.5,.17,1.);
        vec3 reflected=vec3(.64,.87,1.)*(.25*fresnel+.84*shine)*light;
        outgoingLight=mix(outgoingLight,outgoingLight*vec3(.48,.54,.61)+reflected,soaked);
      }
      outgoingLight=dustSnow(outgoingLight,normal,vMapUv*vec2(58.,83.));
      #include <opaque_fragment>`,
      )
  }
  return material
}
