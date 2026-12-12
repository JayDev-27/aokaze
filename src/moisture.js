import { T, sat, lerp } from './core.js'
import { cloud, night } from './climate.js'

// One reservoir for hair and another for the layers of silk. Keep the same
// uniform object for the lifetime of the rig, including character swaps.
export function moisture() {
  const state = new T.Vector2()
  function step(dt, swimming, submerged, climbing, speed) {
    if (swimming || climbing) {
      const hair = climbing ? 1 : lerp(0.66, 1, submerged)
      state.x = Math.max(state.x, lerp(state.x, hair, 1 - Math.exp(-dt * 6)))
      state.y = lerp(state.y, 1, 1 - Math.exp(-dt * 9))
    } else {
      const sunlight = (1 - night.value) * (1 - cloud.value)
      const evaporation = dt * (0.65 + 0.35 * sunlight + 0.44 * sat(speed / 9))
      state.x = Math.max(0, state.x - evaporation / 29)
      state.y = Math.max(0, state.y - evaporation / 41)
    }
  }
  return { state, step }
}

// Anchor the drying front to the woven texture so highlights stay on
// their folds as the garment deforms. The lower hem holds water longest.
export function wetSilk(material, state) {
  const compile = material.onBeforeCompile
  material.onBeforeCompile = (shader) => {
    compile(shader)
    shader.uniforms.moisture = { value: state }
    shader.fragmentShader =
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
      #include <opaque_fragment>`,
      )
  }
  return material
}
