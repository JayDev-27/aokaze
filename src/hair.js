import { powderShader } from './moisture.js'
import { night } from './climate.js'
import { T, v, col, mesh, tau, pi, sin, cos, sat, lerp } from './core.js'

// Integrate a chain of angles, then reconstruct constant-length segments.
// Joint positions are relative to the tie. A turn travels down the chain
// instead of dragging every strand sideways by the same amount.
const segments = 9
export function hairMotion(male) {
  const length = (male ? 0.91 : 1.44) / segments
  const pins = Array.from({ length: segments + 1 }, () => v())
  const joints = Array.from({ length: segments }, () => ({ pitch: 0.19, roll: 0, dp: 0, dr: 0 }))
  const breeze = new T.Vector4()
  const clearance = { value: 0 }
  const limbs = Array.from({ length: 6 }, () => v())
  let wind = 0,
    side = 0
  function step(t, dt, speed, flight, turn, bob, tilt, water, arms, neck = 0, soaked = 0) {
    const moving = sat(speed / 9)
    const flow = lerp(Math.max(moving, flight) * (1 - 0.33 * soaked), 0.34 + 0.61 * moving, water)
    if (dt <= 0) return
    clearance.value = sat(flight * 30)
    if (arms)
      for (let i = 0; i < 2; i++) {
        const [arm, elbow, , hand] = arms[i]
        arm.updateMatrix()
        elbow.updateMatrix()
        hand.updateMatrix()
        limbs[i * 3].copy(arm.position)
        limbs[i * 3 + 1].copy(elbow.position).applyMatrix4(arm.matrix)
        limbs[i * 3 + 2]
          .set(0, -0.117, 0)
          .applyMatrix4(hand.matrix)
          .applyMatrix4(elbow.matrix)
          .applyMatrix4(arm.matrix)
      }
    const count = Math.max(1, Math.ceil(Math.min(0.1, dt) * 90))
    const h = Math.min(0.1, dt) / count
    for (let n = 0; n < count; n++) {
      wind = lerp(wind, flow, 1 - Math.exp(-10 * h))
      side = lerp(side, turn, 1 - Math.exp(-13 * h))
      let pitch = 0.17 + 0.55 * wind + 0.085 * flight + 0.07 * bob + 0.05 * sin(t * 2.7)
      // Bowing brings the head forward. Gravity pulls the tail back down.
      pitch = Math.max(-0.55, pitch + Math.min(0, tilt + 0.34) * 0.95)
      let roll = 0.055 * sin(t * 2.08) + 0.036 * sin(t * 3.4) - 0.51 * side
      // Compensate for the raised chin. In water the tie trails along
      // the spine and a slow current travels out to the loose ends.
      pitch = lerp(pitch * (1 - 0.19 * soaked), neck + 0.27 + 0.12 * sin(t * 1.87), water)
      roll *= 1 - 0.38 * soaked
      roll += water * (0.137 * cos(t * 1.62) - 0.09 * side)
      for (let i = 0; i < segments; i++) {
        const j = joints[i],
          r = (i + 1) / segments
        const k = (34 - 11 * r) * (1 - 0.36 * water)
        const drift = lerp(
          0.021 * sin(2.4 * t - r * 4) + 0.015 * wind * sin(t * 6 - r * 6),
          0.046 * sin(t * 1.96 - r * 4.1),
          water,
        )
        j.dp += ((pitch - j.pitch) * k * k - 1.54 * k * j.dp) * h
        j.dr += ((roll - j.roll) * k * k - 1.46 * k * j.dr) * h
        j.pitch += j.dp * h
        j.roll += j.dr * h
        pitch = j.pitch * 0.95 + 0.038 * wind + 0.032 * flight + drift
        roll = j.roll * 0.948 + 0.025 * sin(2.1 * t - 4 * r) + drift
      }
    }
    for (let i = 0; i < segments; i++) {
      const { pitch, roll } = joints[i]
      const down = length * cos(pitch)
      pins[i + 1].set(down * sin(roll), -down * cos(roll), length * sin(pitch)).add(pins[i])
    }
    breeze.set(t, wind, side, bob)
  }
  step(0, 1 / 120, 0, 0, 0, 0, 0, 0)
  return { step, pins, breeze, length, clearance, limbs, hem: new Float32Array(10) }
}

const vertex = `
attribute vec3 strand;
attribute vec3 fibre;
uniform vec3 chain[${segments + 1}];
uniform vec4 breeze;
uniform vec3 grip;
uniform mat4 headPose;
uniform mat4 torsoPose;
uniform vec3 limbs[6];
uniform float hem[10];
uniform float clearance;
uniform float segmentLength;
// Slide the loose ends over the outer contour of the animated sleeve.
vec3 avoid(vec3 q,vec3 a,vec3 b,float radius){
 vec3 ab=b-a;
 float u=clamp(dot(q-a,ab)/max(.0001,dot(ab,ab)),0.,1.);
 vec3 offset=q-(a+u*ab);
 float d=length(offset);
 // Brush past the inside of the arm when it reaches across a side lock.
 // A stable bias keeps adjacent strands together at a grazing contact.
 vec3 away=vec3(-sign(a.x)*.87,.27,sign(q.z)*.48);
 vec3 axis=normalize(offset+away*max(0.,radius*.6-d));
 return q+axis*max(0.,radius+.004-d);
}
varying vec3 hairSeed;
varying vec3 hairTangent;
varying vec3 comb;

vec3 groom(vec3 p,inout vec3 axis,inout vec3 surface){
 float time=breeze.x,wind=breeze.y,turn=breeze.z;
 float phase=strand.x;
 float loose=strand.y;
 float tip=uv.y*uv.y;
 float wave=sin(time*3.1+phase-uv.y*4.7)+.45*sin(time*6.3+phase*3.-uv.y*8.);
 if(strand.z>.5 && p.y<grip.y){
   vec3 local=p-grip;
   float at=clamp(-local.y/segmentLength,0.,${segments}.0-.00001);
   int n=int(floor(at));
   // Blend neighbouring tangents at each joint so the glossy streaks
   // and the ends of the wisps cross segment boundaries continuously.
   vec3 prev=chain[n+1]-chain[max(0,n-1)];
   vec3 next=chain[min(${segments},n+2)]-chain[n];
   vec3 down=normalize(mix(normalize(prev),normalize(next),fract(at)));
   vec3 side=normalize(cross(vec3(0.,0.,1.),down));
   vec3 back=cross(down,side);
   mat3 frame=mat3(side,-down,back);
   float flex=smoothstep(0.,1.5,at);
   surface=mix(surface,frame*surface,flex);
   axis=mix(axis,frame*axis,flex);
   vec3 center=mix(chain[n],chain[n+1],fract(at));
   vec3 offset=vec3(local.x,0.,local.z);
   p=grip+center+mix(offset,frame*offset,flex);
   p.x+=flex*tip*(.016+.029*wind)*loose*wave;
   p+=back*flex*tip*(.01+.035*wind)*loose*cos(phase+time*4.7-uv.y*6.);
   p+=side*flex*tip*(.015+.021*wind)*sin(phase*4.+uv.y*5.);
 }else if(strand.z<.5){
   // Short, face-framing locks lift outwards, clear of eyes and collar.
   float free=tip*smoothstep(.12,.44,uv.y);
   float fall=smoothstep(.02,.46,-p.y);
   float lift=free*wind*fall;
   p.x+=free*((.003+.007*wind+.013*fall)*loose*wave-turn*(.008+.086*fall));
   p.x+=sign(p.x)*.051*lift;
   p.z+=free*wind*(.008+.20*fall)+free*.004*wave;
   p.y+=lift*.087+free*.007*breeze.w;
 }
 // The shader animates the finest strands, so do the final clearance
 // check here, after all the offsets. Work in chest space through turns.
 vec3 q=(headPose*vec4(p,1.)).xyz;
 if(abs(strand.z)>.5){
   float tail=1.-smoothstep(.505,.595,q.y);
   // The mount and the shoulder blades sit behind the collar.
   float socket=1.-smoothstep(.085,.19,abs(q.y-.314));
   float depth=.19+.095*clearance*socket+.28*max(0.,.26-q.y)*smoothstep(.66,.99,torsoPose[1].y);
   q.z+=tail*max(0.,depth-q.z);
   // Check the pelvis in its own frame, including while bowing.
   vec3 hip=(torsoPose*vec4(q,1.)).xyz;
   float waist=1.-smoothstep(.09,.27,hip.y);
   float train=.241+.43*max(0.,.1-hip.y);
   float band=clamp((.2-hip.y)*8.,0.,8.999);
   int j=int(band);
   float cloth=mix(hem[j],hem[j+1],fract(band))+.029;
   q.z+=waist*max(0.,max(train,cloth)-hip.z)/max(.65,torsoPose[2].z);
 }else{
   // Slide side locks over the front of each shoulder.
   float fall=1.-smoothstep(.491,.545,q.y);
   float front=.115+.043*(1.-smoothstep(.06,.15,abs(q.x)));
   q.z-=fall*max(0.,q.z+front);
 }
 if(q.y<.77 && abs(q.x)>.035){
   int i=q.x<0.?0:3;
   q=avoid(q,limbs[i],limbs[i+1],.099);
   q=avoid(q,limbs[i+1],limbs[i+2],.095);
   if(q.y<.49){
     if(abs(strand.z)>.5)q.z=max(q.z,.17);
     else q.z=min(q.z,-.11-.052*(1.-smoothstep(.07,.145,abs(q.x))));
   }
 }
 if(clearance>0.&&q.z>.08){
   // Softly gather the trailing locks between the moving wing roots.
   float width=.129+.335*max(0.,q.z-.14);
   float spread=abs(q.x)/width;
   float x=width*spread*pow(1.+pow(spread,6.),-1./6.);
   q.x=mix(q.x,sign(q.x)*x,clearance*(1.-smoothstep(.57,.65,q.y)));
 }
 vec3 delta=q-headPose[3].xyz;
 return transpose(mat3(headPose))*delta/dot(headPose[0].xyz,headPose[0].xyz);
}
`

const shading = `
varying vec3 hairSeed;
varying vec3 hairTangent;
varying vec3 comb;
uniform float raven;
uniform vec2 moisture;
`
function silkHair(motion, male, midnight, head) {
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  material.name = 'Strands'
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      headPose: { value: head.matrix },
      torsoPose: { value: head.parent.matrix },
      limbs: { value: motion.limbs },
      hem: { value: motion.hem },
      clearance: motion.clearance,
      chain: { value: motion.pins },
      breeze: { value: motion.breeze },
      segmentLength: { value: motion.length },
      frost: motion.frost ?? { value: 0 },
      snowNight: night,
      moisture: { value: motion.moisture ?? new T.Vector2() },
      raven: { value: Number(midnight) },
      grip: { value: male ? v(0, -0.103, 0.236) : v(0, 0.138, 0.295) },
    })
    s.vertexShader =
      vertex +
      s.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `
   #include <beginnormal_vertex>
   vec3 direction=fibre;
   vec3 bent=groom(position,direction,objectNormal);
   hairTangent=normalize(normalMatrix*direction);
   hairSeed=position;
   comb=vec3(uv,strand.x);
   `,
        )
        .replace('#include <begin_vertex>', 'vec3 transformed=bent;')
    s.fragmentShader =
      powderShader +
      shading +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
     // Filter subpixel fibres, leaving a broad highlight along each lock.
     vec3 V=normalize(vViewPosition);
     vec3 H=normalize(V+normalize(vec3(.47,.72,.56)));
     float across=dot(normalize(hairTangent),H);
     float u=comb.x*6.28318+.085*sin(5.*comb.y+comb.z);
     float f=sin(u*15.)*.14+sin(u*29.+comb.z)*.075+sin(u*47.)*.055;
     float detail=1.-smoothstep(.018,.16,fwidth(u));
     float glint=exp(-pow(abs(across+.14+.034*sin(u*4.))*5.3,2.));
     float veil=exp(-pow(abs(across-.24)*3.85,2.));
     float facing=clamp(dot(normal,V),0.,1.);
     float rim=pow(1.-facing,3.);
     float bands=(.51+.49*facing)*(.83+.17*cos(5.*u)+detail*f);
     vec3 highlight=mix(vec3(.36,.31,.33),vec3(.114,.13,.19),raven);
     outgoingLight=(outgoingLight+.13*diffuseColor.rgb)*(1.+detail*f);
     outgoingLight+=highlight*(glint+.24*veil+.27*rim)*bands;
     if(moisture.x>0.){
       float damp=moisture.x*(1.+(1.-moisture.x)*(.65*(comb.y-.5)+.17*sin(u*4.)));
       float sheen=exp(-pow(abs(across+.075+.028*sin(u*4.))*13.,2.));
       float locks=.67+.33*cos(4.*u+.7*sin(8.*comb.y+comb.z));
       float light=clamp(length(outgoingLight)*1.4,.19,1.);
       vec3 glossy=outgoingLight*vec3(.45,.51,.61)*(.71+.34*locks)
         +vec3(.64,.83,1.)*(.93*sheen*locks+.17*rim)*light;
       outgoingLight=mix(outgoingLight,glossy,damp);
     }
     outgoingLight=dustSnow(outgoingLight,normal,(hairSeed.xy+hairSeed.z*vec2(.52,.88))*29.);
     #include <opaque_fragment>`,
      )
  }
  return material
}

// A transported cross-section stays perpendicular to the direction of
// growth even where a lock curls over the forehead. Flyaways use separate
// tapered ribbons sharing the same root and spring motion as their lock.
export function groom(head, pony, style) {
  const male = style === 3,
    player = male || style === 0
  const motion = hairMotion(male)
  const pos = [],
    norm = [],
    axis = [],
    color = [],
    uv = [],
    attr = [],
    index = []
  let id = 0,
    filaments = 0
  const p = v(),
    normal = v(),
    side = v(),
    binormal = v(),
    direction = v(),
    off = v()
  function addLock(parent, shade, points, width, depth = width * 0.6) {
    const tail = parent === pony
    // Keep every vertex of a lock on the same side of the collar.
    const layer = tail ? 1 : points.at(-1)[2] > 0.035 ? -1 : 0
    const path = new T.CatmullRomCurve3(points.map((row) => v(...row)))
    const rows = tail ? 30 : 17,
      cols = tail ? 10 : 8
    const centers = path.getPoints(rows)
    const seed = ++id * 2.39996
    const base = col(shade)
    if (style === 1) base.setHex(shade === 0xd7c7ef ? 0x2e2644 : 0x443859)
    if (style === 2) base.setHex(shade === 0xd7c7ef ? 0xca6656 : 0xffb770)
    const strands = player ? (tail ? 7 : width > 0.012 ? 3 : 1) : 0
    filaments += strands
    const stride = cols + 1 + strands * 2
    const loose = 0.62 + 0.35 * sin(17 * seed)
    side.set(1, 0, 0)
    for (let j = 0; j <= rows; j++) {
      const t = j / rows
      const center = centers[j]
      direction.subVectors(centers[Math.min(rows, j + 1)], centers[Math.max(0, j - 1)]).normalize()
      side.addScaledVector(direction, -side.dot(direction)).normalize()
      binormal.crossVectors(direction, side)
      p.copy(center)
      if (tail) p.add(pony.position)
      const size = (1 - t) ** 0.65 * (0.7 + 0.74 * sin(t * pi)) + 0.003
      function point(u, offset, lum, phase, flex, connect) {
        const k = pos.length / 3
        pos.push(p.x + offset.x, p.y + offset.y, p.z + offset.z)
        norm.push(normal.x, normal.y, normal.z)
        axis.push(direction.x, direction.y, direction.z)
        color.push(base.r * lum, base.g * lum, base.b * lum)
        uv.push(u, t)
        attr.push(phase, flex, layer)
        if (j && connect) index.push(k - stride - 1, k, k - stride, k - stride - 1, k - 1, k)
      }
      for (let i = 0; i <= cols; i++) {
        const a = (i * tau) / cols
        normal
          .copy(side)
          .multiplyScalar(sin(a) / width)
          .addScaledVector(binormal, cos(a) / depth)
          .normalize()
        off
          .copy(side)
          .multiplyScalar(sin(a) * width * size)
          .addScaledVector(binormal, cos(a) * depth * size)
        point(
          i / cols,
          off,
          0.76 + 0.12 * cos(a * 3 + seed) + 0.11 * sin(a * 5 + seed) + 0.13 * t,
          seed,
          loose,
          i > 0,
        )
      }
      for (let k = 0; k < strands; k++) {
        const phase = seed + k * 2.4
        const a = phase + 0.29 * sin(phase * 7 + 4 * t)
        const spread =
          size * (1.05 + 0.29 * t) +
          t * t * (0.64 + 0.5 * cos(phase * 7)) +
          sin(t * pi) * sin(phase * 2 + t * 4) * 0.28
        normal.copy(side).multiplyScalar(sin(a)).addScaledVector(binormal, cos(a))
        const w = (tail ? 0.00245 : 0.0017) * (1 - t ** 3)
        for (const sign of [-1, 1]) {
          off
            .copy(side)
            .multiplyScalar(sin(a) * width * spread + sign * w * cos(a))
            .addScaledVector(binormal, cos(a) * depth * spread - sign * w * sin(a))
            .addScaledVector(direction, t ** 4 * (tail ? 0.1 : 0.024) * sin(phase))
          point(0.5 + sign * 0.02, off, 1.03 + 0.46 * sin(phase * 5), phase, 1.17, sign > 0)
        }
      }
    }
  }
  function finish() {
    const geo = new T.BufferGeometry()
    for (const [name, values] of Object.entries({
      position: pos,
      normal: norm,
      color,
      uv,
      strand: attr,
      fibre: axis,
    })) {
      geo.setAttribute(name, new T.Float32BufferAttribute(values, name === 'uv' ? 2 : 3))
    }
    geo.setIndex(index)
    geo.computeBoundingSphere()
    geo.boundingSphere.radius += 1.4
    const hair = mesh(geo, silkHair(motion, male, male || style === 1, head), head)
    hair.name = 'Hair'
    hair.userData.filaments = filaments
    return motion
  }
  return { addLock, finish }
}
