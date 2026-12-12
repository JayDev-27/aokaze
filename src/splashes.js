import { T, v, sin, cos, tau, sat, smooth } from './core.js'
import { waterline } from './water.js'
import { night, dusk, cloud } from './climate.js'

// All impacts use world coordinates, even though the draw travels with
// the avatar between the two render scenes during a dive.
export const streamFlow = { value: new T.Vector2() }
export const streamContacts = { value: Array.from({ length: 4 }, () => v()) }

const drop = 0,
  bubble = 1,
  ring = 2,
  foam = 3,
  sheet = 4,
  powder = 5
const vertexShader = `
attribute vec4 centerSize;
attribute vec4 profile;
attribute vec3 velocity;
varying vec2 st;
varying vec4 style;
void main(){
  style=profile;
  st=position.xy;
  vec3 p=centerSize.xyz;
  float radius=centerSize.w;
  float kind=profile.x;
  vec4 view=viewMatrix*vec4(p,1.);
  if(kind==2.){
    vec3 right=vec3(cos(profile.w),0.,-sin(profile.w));
    vec3 across=profile.w>8.?vec3(0.,1.25,0.):vec3(-right.z,0.,right.x);
    view=viewMatrix*vec4(p+radius*(st.x*right+st.y*across),1.);
  }else{
    vec2 vel=(mat3(viewMatrix)*velocity).xy;
    vec2 axis=normalize(vel+vec2(0.,.0001));
    float stretch=kind==0.?1.+min(1.65,length(vel)*.34):kind==4.?2.7:1.;
    view.xy+=radius*(axis*st.y*stretch+vec2(axis.y,-axis.x)*st.x);
  }
  style.z*=smoothstep(.2,.85,-view.z);
  gl_Position=projectionMatrix*view;
}`
const fragmentShader = `
varying vec2 st;
varying vec4 style;
uniform float night,dusk,cloud;
float hash(vec2 p){
  vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float noise2(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
void main(){
  float kind=floor(style.x+.5),age=style.y,alpha=style.z;
  vec2 q=st;
  float r=length(q);
  float aa=min(.2,max(.01,fwidth(r)));
  if(r>1.)discard;
  vec3 c=vec3(.81,.97,1.);
  if(kind==2.){
    vec2 p=q*vec2(9.,12.)+style.w;
    float n=noise2(p+age*2.);
    float d=r+.052*(n-.5)+.021*sin(q.x*16.+age*4.);
    float crest=1.-smoothstep(.012,.052+aa,abs(d-.84));
    float echo=1.-smoothstep(.008,.038+aa,abs(d-.65));
    float trough=1.-smoothstep(.01,.054+aa,abs(d-.76));
    c=mix(c,vec3(.002,.21,.29),trough);
    if(style.w>8.)c=mix(c,vec3(.025,.36,.51),.76*(1.-crest));
    alpha*=(.91*crest+.39*echo+.38*trough)*(.22+.78*smoothstep(.1,.64,n))*(1.-smoothstep(.91,1.,r));
  }else if(kind==3.||kind==4.||kind==5.){
    vec2 p=(q+style.w)*vec2(6.,4.)+vec2(0.,age*1.7);
    float n=.56*noise2(p)+.28*noise2(p*2.5)+.16*noise2(p*5.);
    float lace=smoothstep(.3,.66,n);
    float fill=kind==4.?smoothstep(-.87,.64,q.y):1.;
    alpha*=(.1+.9*lace)*(1.-smoothstep(.18,1.,r+.45*(.5-n)))*fill;
    c=kind==5.?vec3(.86,.94,1.):mix(vec3(.24,.78,.89),vec3(1.45),lace);
  }else{
    float edge=1.-smoothstep(1.-aa-.09,1.,r);
    float rim=smoothstep(.56,.91,r);
    float glint=1.-smoothstep(.035,.245+aa,distance(q,vec2(-.36,.47)));
    float arc=smoothstep(.42,.94,-q.y+.3*q.x)*rim;
    c=mix(vec3(.16,.66,.86),vec3(.8,.96,1.),rim)+glint*2.3+arc;
    alpha*=edge*(kind==1.?.10+.68*rim+.92*glint+.6*arc:.62+.38*rim+glint);
  }
  c*=mix(vec3(1.),vec3(1.,.76,.68),.68*dusk)*(1.-.62*night-.21*cloud);
  gl_FragColor=vec4(c,clamp(alpha,0.,1.));
  #include <colorspace_fragment>
}`

export function splashes(capacity = 360) {
  const geo = new T.InstancedBufferGeometry()
  geo.instanceCount = 0
  const quad = new T.PlaneGeometry(2, 2)
  geo.setIndex(quad.index)
  geo.setAttribute('position', quad.attributes.position)
  function buffer(name, n) {
    const a = new T.InstancedBufferAttribute(new Float32Array(capacity * n), n)
    a.setUsage(T.DynamicDrawUsage)
    geo.setAttribute(name, a)
    return a
  }
  const centers = buffer('centerSize', 4),
    profiles = buffer('profile', 4),
    velocities = buffer('velocity', 3)
  const mesh = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: { night, dusk, cloud },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
    }),
  )
  mesh.name = 'Water contacts'
  mesh.layers.set(1)
  mesh.frustumCulled = false
  mesh.renderOrder = 5
  mesh.visible = false
  // Compact the active prefix on expiry. No particle objects are created
  // while swimming, and all droplets and wavelets share one draw call.
  const pool = Array.from({ length: capacity }, () => ({ p: v(), velocity: v() }))
  let count = 0
  const random = Math.random
  function emit(kind, point, radius, life, opacity, angle = random() * tau) {
    if (count >= capacity) return
    const m = pool[count++]
    m.kind = kind
    m.life = life
    m.impact = false
    m.age = 0
    m.opacity = opacity
    m.angle = angle
    m.radius = radius
    m.p.copy(point)
    m.velocity.set(0, 0, 0)
    return m
  }
  // Store the plane in the angle. Two extra turns leave the tangent
  // unchanged and distinguish waterfall ripples from horizontal ones.
  function ripple(point, size, wall) {
    const m = emit(
      ring,
      point,
      size,
      wall ? 0.36 : 1.48,
      0.89,
      wall ? wall.angle + tau * 2 : random() * tau,
    )
    if (!m) return
    if (wall) m.velocity.y = -1.62
    else m.p.y += 0.014
  }
  function burst(point, strength, wall) {
    ripple(point, wall ? 0.47 : strength * 1.12, wall)
    const n = Math.ceil(strength * 28)
    for (let j = 0; j < n; j++) {
      const a = wall ? wall.angle + 3.26 * (random() - 0.5) : (tau * (j + random())) / n
      const s = (0.42 + 1.51 * random()) * strength * (wall ? 1.55 : 1)
      const size = 0.009 + 0.038 * random() ** 2
      const wide = j % 5 === 0
      const m = emit(
        wide ? sheet : drop,
        point,
        wide ? 0.117 * strength : size,
        wide ? 0.29 : 0.66,
        0.94,
      )
      if (!m) break
      m.impact = !wall && !wide && j % 4 === 1 && point.y === 0
      m.velocity.set(s * sin(a), (0.93 + 2.64 * random()) * strength, s * cos(a))
      m.p.addScaledVector(m.velocity, 0.035)
    }
  }
  function air(point, amount) {
    for (let j = 0; j < amount; j++) {
      const size = random()
      const m = emit(bubble, point, 0.012 + 0.058 * size ** 2, 0.88 + random() * 0.81, 0.94)
      if (!m) break
      m.velocity.set((random() - 0.5) * 0.36, 0.51 + size * 0.65, (random() - 0.5) * 0.36)
      m.p.x += 0.098 * sin(m.angle)
      m.p.z += 0.098 * cos(m.angle)
    }
  }
  function advance(dt) {
    for (let i = 0; i < count; i++) {
      const m = pool[i]
      const { p, velocity } = m
      let kind = m.kind
      m.age += dt
      if (m.age >= m.life || (kind === bubble && velocity.y > 0 && p.y >= -0.02)) {
        count--
        pool[i] = pool[count]
        pool[count] = m
        i--
        continue
      }
      if (kind === bubble && velocity.y > 0) {
        p.x += dt * 0.13 * sin(m.angle + 9 * m.age)
        p.z += dt * 0.12 * cos(m.angle + 7 * m.age)
      } else if (kind === drop || kind === sheet || kind === powder) velocity.y -= dt * 9.81
      p.addScaledVector(velocity, dt)
      // Reuse a falling bead for the little wavelet at re-entry.
      if (m.impact && p.y <= 0) {
        kind = m.kind = ring
        m.impact = false
        m.age = 0
        m.life = 0.46
        m.radius = 0.18
        m.opacity = 0.63
        p.y = 0.012
        velocity.set(0, 0, 0)
      }
      const u = m.age / m.life
      let radius = m.radius
      if (kind === ring) radius *= 0.12 + 1.08 * u * (1.6 - 0.72 * u)
      if (kind === foam || kind === bubble) radius *= 0.71 + 0.64 * u
      const fade = (1 - smooth(kind === ring ? 0.06 : 0.31, 1, u)) * m.opacity
      centers.setXYZW(i, p.x, p.y, p.z, radius)
      profiles.setXYZW(i, kind, u, fade, m.angle)
      velocities.setXYZ(i, velocity.x, velocity.y, velocity.z)
    }
    mesh.visible = count > 0
    geo.instanceCount = count
    if (count)
      for (const a of [centers, profiles, velocities]) {
        a.clearUpdateRanges()
        a.addUpdateRange(0, count * a.itemSize)
        a.needsUpdate = true
      }
  }

  const prev = v(),
    point = v(),
    joints = Array.from({ length: 5 }, () => v())
  const lastY = new Float32Array(5),
    rising = new Uint8Array(5)
  let actor,
    wasSwimming = false,
    lastClimb = null,
    under = false,
    trail = 0,
    mist = 0,
    breath = 0
  function step(dt, hero, swimming, climb, speed, ice) {
    if (!dt) return
    const p = hero.root.position
    const reset = actor !== hero || prev.distanceToSquared(p) > 9
    const deep = swimming && p.y < waterline - 0.32
    if (reset) {
      if (actor !== hero) hero.root.add(mesh)
      rising.fill(0)
      actor = hero
      count = trail = mist = breath = 0
      wasSwimming = swimming
      under = deep
      lastClimb = climb
    }
    if (!climb && (lastClimb || reset)) streamFlow.value.set(0, 0)
    const moving = sat(speed / 5)
    const dripping = smooth(0.79, 1, hero.damp.state.y)
    if (swimming || climb || dripping || wasSwimming || lastClimb) {
      for (let i = 0; i < 5; i++) {
        hero.contacts[i].getWorldPosition(joints[i])
        if (reset) lastY[i] = joints[i].y
      }
      if (!ice && swimming && (!wasSwimming || deep !== under)) {
        point.copy(p).y = 0
        burst(point, wasSwimming ? 0.91 : 1.23)
        if (deep) air(joints[0], 17)
      }
      if (!ice && wasSwimming && !swimming && !climb && p.y < -0.8) burst(point.set(p.x, 0, p.z), 0.77)
      if (swimming && !deep && !ice) {
        trail += dt * (1.12 + moving * 6)
        if (trail >= 1) {
          trail %= 1
          point.copy(p).y = 0
          ripple(point, 0.83 + moving * 0.38)
        }
        for (let i = 1; i <= 2; i++) {
          const hand = joints[i]
          const entering = hand.y <= 0 && lastY[i] > 0
          const leaving = hand.y > 0 && lastY[i] <= 0
          if ((entering || leaving) && !reset) {
            point.copy(hand).y = 0
            burst(point, (entering ? 0.38 : 0.24) + 0.41 * moving)
          }
        }
        mist += dt * moving * 49
        while (mist >= 1) {
          mist--
          point.copy(p)
          const angle = hero.root.rotation.y + (random() < 0.5 ? -1 : 1) * (1.04 + random() * 0.81)
          point.x += 0.32 * sin(angle)
          point.z += 0.32 * cos(angle)
          point.y = 0.037
          const m =
            random() < 0.29
              ? emit(bubble, point, 0.016 + 0.031 * random(), 0.42, 0.86)
              : emit(foam, point, 0.18 + 0.23 * random(), 0.6 + random() * 0.37, 0.81)
          if (m) m.velocity.set(0.32 * sin(angle), 0, 0.32 * cos(angle))
        }
      } else if (deep) {
        breath += dt * (2.3 + moving * 6 + Math.min(5, Math.abs(p.y - prev.y) / dt))
        if (breath >= 1) {
          breath %= 1
          air(joints[0], 2 + Math.floor(random() * 3))
          if (speed > 0.2 || Math.abs(p.y - prev.y) > 0.01) {
            air(joints[1 + Math.floor(random() * 2)], 2)
            air(joints[3 + Math.floor(random() * 2)], 3)
          }
        }
      } else if (climb) {
        const a = climb.angle
        streamFlow.value.set(climb.dx, climb.dz)
        for (let i = 0; i < 4; i++) streamContacts.value[i].copy(joints[i + 1])
        if (!lastClimb && wasSwimming) burst(point.set(p.x, 0, p.z), 1)
        for (let i = 1; i < 5; i++) {
          const up = joints[i].y - lastY[i] > p.y - prev.y
          if (!up && rising[i]) burst(joints[i], i <= 2 ? 0.69 : 0.51, climb)
          rising[i] = Number(up)
        }
        mist += dt * 78
        while (mist >= 1) {
          mist--
          const joint = joints[1 + Math.floor(random() * 4)]
          const type = random() < 0.42 ? foam : random() < 0.34 ? bubble : drop
          const size = type === foam ? 0.11 + 0.09 * random() : 0.012 + 0.034 * random() ** 2
          const m = emit(type, joint, size, 0.39, 0.92)
          if (m)
            m.velocity.set(sin(a) + 3 * (random() - 0.5), -random() * 2, cos(a) + 3 * (random() - 0.5))
        }
      } else if (lastClimb && p.y >= lastClimb.y) {
        point.copy(p).y = p.y + 0.105
        burst(point, 0.76)
      } else if (dripping) {
        mist += dt * 14 * dripping
        while (mist >= 1) {
          mist--
          // Shed the last drops from a cuff or the back of the hem.
          if (random() < 0.5) point.copy(joints[1 + Math.floor(random() * 2)])
          else point.set(0.37 * (random() - 0.5), 0.36, 0.4).applyMatrix4(hero.root.matrixWorld)
          const m = emit(drop, point, 0.009 + 0.012 * random(), 0.49, 0.85 * dripping)
          if (m) m.velocity.y = -0.24
        }
      }
      for (let i = 0; i < 5; i++) lastY[i] = joints[i].y
    }
    prev.copy(p)
    wasSwimming = swimming
    lastClimb = climb
    under = deep
    advance(dt)
  }
  function kick(boot, surface, force) {
    if (surface === 'puddle') burst(boot, 0.26 + 0.18 * force)
    if (surface === 'snow')
      for (let n = 0; n < 10; n++) {
        const puff = emit(powder, boot, 0.037 + 0.072 * random(), 0.29, 0.81)
        if (puff)
          puff.velocity.set((random() - 0.5) * 1.71, (0.52 + random()) * force, (random() - 0.5) * 1.71)
      }
  }
  return { step, mesh, kick }
}
