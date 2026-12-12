import { T, scene, v, tau, sin, cos } from './core.js'

// Sample the same travelling wave as the skeleton. The residual trail uses
// earlier tail positions so embers and ice keep their momentum on turns.
export function wakeTrail(blue, patrol) {
  const path = Array.from({ length: 93 }, () => v())
  const points = 1100,
    coords = new T.BufferAttribute(new Float32Array(points * 3), 3)
  const geom = new T.BufferGeometry()
  geom.setAttribute('position', coords)
  const seed = new T.BufferAttribute(new Float32Array(points * 2), 2)
  geom.setAttribute('dust', seed)
  const mat = new T.ShaderMaterial({
    uniforms: { ice: { value: blue ? 1 : 0 } },
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `attribute vec2 dust;varying vec2 st;varying float fade;
   void main(){st=dust;vec4 p=modelViewMatrix*vec4(position,1.);
   gl_Position=projectionMatrix*p;
   fade=smoothstep(1.,5.,-p.z)*(1.-smoothstep(104.,216.,-p.z));
   gl_PointSize=clamp((dust.y<.18?1380.:51.+123.*dust.y)/max(1.,-p.z),1.4,154.);
   }`,
    fragmentShader: `varying vec2 st;varying float fade;uniform float ice;
   void main(){vec2 p=gl_PointCoord-.5;float d=length(p);
     float spark=1.-smoothstep(.0,.46,d);
     float crystal=1.-smoothstep(.04,.4,abs(p.x)+abs(p.y)*.48);
     float ray=exp(-abs(p.x*p.y)*149.)*(1.-smoothstep(.18,.5,d));
     float core=mix(spark*spark,crystal+.3*ray,ice);
     vec3 c=mix(mix(vec3(1.,.115,.01),vec3(1.,.82,.18),spark),mix(vec3(.04,.39,1.),vec3(.64,1.,1.),spark),ice);
     float alpha=st.y<.18?.068*spark*spark:core;
     gl_FragColor=vec4(c,alpha*fade*(1.-st.x));
   }`,
  })
  const motes = new T.Points(geom, mat)
  motes.frustumCulled = false
  scene.add(motes)
  const ribbon = new T.BufferGeometry()
  const edges = new T.BufferAttribute(new Float32Array(path.length * 2 * 3 * 3), 3)
  const uv = [],
    idx = []
  for (let k = 0; k < 3; k++)
    for (let j = 0; j < path.length; j++) {
      const i = 2 * (k * path.length + j)
      uv.push(0, j / 92, 1, j / 92)
      if (j) idx.push(i - 2, i - 1, i, i, i - 1, i + 1)
    }
  ribbon.setIndex(idx)
  ribbon.setAttribute('position', edges)
  ribbon.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const veil = new T.Mesh(
    ribbon,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { ice: { value: blue ? 1 : 0 }, t: { value: 0 } },
      vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 st;uniform float ice,t;
   void main(){float f=st.y;
     float grain=.53+.22*sin(f*79.-t*9.)+.19*cos(131.*f-t*12.+st.x*6.);
     float h=abs(st.x*2.-1.+.19*sin(f*60.-t*7.));
     float fire=(1.-smoothstep(.03,1.,h))*(.27+.67*grain)+.63*exp(-h*18.);
     vec3 c=mix(vec3(1.,.16+.48*grain,.019),vec3(.09,.53+.37*grain,1.),ice);
     gl_FragColor=vec4(c,fire*smoothstep(0.,.13,f)*(1.-smoothstep(.54,1.,f))*.84);
   }`,
    }),
  )
  veil.frustumCulled = false
  scene.add(veil)
  const tangent = v(),
    lateral = v(),
    up = v(),
    axis = v(0, 1, 0)
  return (t) => {
    veil.material.uniforms.t.value = t
    for (let j = 0; j < path.length; j++) {
      if (j <= 60) patrol(t, 0.58 * j, blue, path[j])
      else patrol(t - (j - 60) * 0.083, 34.8, blue, path[j])
    }
    for (let j = 0; j < path.length; j++) {
      tangent.subVectors(path[Math.min(92, j + 1)], path[Math.max(0, j - 1)]).normalize()
      lateral.crossVectors(tangent, axis).normalize()
      up.crossVectors(lateral, tangent)
      for (let k = 0; k < 3; k++) {
        const a = t * 2.9 - j * 0.188 + (tau * k) / 3
        const r = 1.73 - j * 0.014 + 0.38 * sin(j * 0.31 - t * 4) + Math.max(0, j - 58) * 0.057
        for (let i = 0; i < 2; i++) {
          const d = r + (i - 0.5) * (blue ? 0.67 : 1.14)
          edges.setXYZ(
            2 * (k * 93 + j) + i,
            path[j].x + d * (cos(a) * lateral.x + sin(a) * up.x),
            path[j].y + d * sin(a) * up.y,
            path[j].z + d * (cos(a) * lateral.z + sin(a) * up.z),
          )
        }
      }
    }
    for (let i = 0; i < points; i++) {
      const life = (i * 0.618034 + t * (0.43 + (0.26 * (i % 7)) / 7)) % 1
      const track = 1 + ((i * 71) % 54) + life * 37,
        j = Math.floor(track),
        q = track - j,
        p = path[j],
        n = path[j + 1]
      const a = i * 37.72 + life * 2.15,
        d = 1.36 + life * (i % 17) * 0.22
      coords.setXYZ(
        i,
        p.x + q * (n.x - p.x) + d * sin(a),
        p.y + q * (n.y - p.y) + d * cos(a * 1.31) + (blue ? -2 : 3) * life * life,
        p.z + q * (n.z - p.z) + d * sin(a * 1.69),
      )
      seed.setXY(i, life, (i * 0.754878) % 1)
    }
    coords.needsUpdate = seed.needsUpdate = edges.needsUpdate = true
  }
}
