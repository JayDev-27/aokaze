import { sin, cos, smooth, sat } from './core.js'

export const pools = { value: 0 }
export function collectRain(dt, rain, snow, night) {
  const drying = (1 - rain) * (0.042 - 0.019 * night) + 0.22 * snow
  pools.value = sat(pools.value + dt * (0.24 * rain - drying))
}

// Same basin field on the CPU for boot contacts and GPU for shading.
export function puddleAt(x, z, up, amount = pools.value) {
  if (!amount || up < 0.966 || (x + 175) ** 2 + (z + 175) ** 2 < 4900) return 0
  const h =
    0.35 * sin(1.63 * x + 0.85 * sin(z * 2.1)) +
    0.28 * cos(2.08 * z + 0.86 * sin(2.41 * x)) +
    0.17 * sin(4.29 * x + 3.19 * z) +
    0.08 * cos(10.2 * z - 6.43 * x)
  return smooth(0.66, 0.75, h + amount * 0.54) * smooth(0.966, 0.996, up) * smooth(0, 0.24, amount)
}

const shader = `
uniform float poolLevel,skyDark,skyGold;
float impact(vec2 p,float t){
  vec2 id=floor(p);
  float seed=fract(sin(dot(id,vec2(12.99,78.23)))*783.3);
  float age=fract(t+seed);
  float r=length(fract(p)-.5+.23*(vec2(seed,fract(seed*13.))-.5));
  float crest=r-.378*age;
  return (1.-age)*exp(-abs(crest)*24.)*cos(crest*76.);
}
vec3 rainPools(vec3 base,vec3 pos,float slope,float rain,float time){
  if(poolLevel<.001||slope<.966||pos.y<.02||distance(pos.xz,vec2(-175.))<70.)return base;
  float x=pos.x,z=pos.z;
  float h=.35*sin(1.63*x+.85*sin(z*2.1))+.28*cos(2.08*z+.86*sin(2.41*x))
         +.17*sin(4.29*x+3.19*z)+.08*cos(10.2*z-6.43*x)+poolLevel*.54;
  float mask=smoothstep(.966,.996,slope)*smoothstep(0.,.24,poolLevel);
  base*=1.-.43*mask*smoothstep(.38,.69,h);
  if(h<.66)return base;
  vec3 sight=normalize(cameraPosition-pos);
  vec3 ray=reflect(-sight,vec3(0.,1.,0.));
  vec2 uv=pos.xz*2.42;
  float waves=rain*(impact(uv,2.3*time)+impact(mat2(.92,.97,-.97,.92)*uv+.37,1.74*time));
  vec2 skyUV=ray.xz/(.21+ray.y)+.026*pos.xz;
  float clouds=.5+.24*sin(skyUV.x*6.+.23*time)+.23*cos(skyUV.y*7.2+sin(13.*skyUV.x)+.28*time);
  vec3 sky=mix(vec3(.15,.37,.66),vec3(.79,.91,.98),clamp(clouds+.15*rain,0.,1.));
  sky=mix(sky,vec3(1.,.43,.29),.56*skyGold)*(1.-.91*skyDark);
  float rim=pow(1.-clamp(sight.y,0.,1.),3.);
  vec3 color=mix(base*.55,sky,.21+.52*rim);
  color+=sky*(waves*.39+.14*(1.-smoothstep(.66,.78,h)));
  return mix(base,max(vec3(0.),color),smoothstep(.66,.75,h)*mask);
}
`
export function poolShader(s, night, dusk) {
  Object.assign(s.uniforms, { poolLevel: pools, skyDark: night, skyGold: dusk })
  s.fragmentShader =
    shader +
    s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    outgoingLight=rainPools(outgoingLight,weatherPos,upward,wet,skyTime);
    #include <opaque_fragment>`,
    )
}
