import { T, grid, mesh, clock, pi, sin, cos, lerp, sat } from './core.js'

// Cross sections from chin to crown in head-local millimetres. Width,
// front and rear depth are independent so the jaw can taper in profile.
const sections = [
  [-166, 1, 110, 109],
  [-164, 10, 119, 89],
  [-157, 24, 127, 62],
  [-146, 41, 133, 34],
  [-126, 63, 135, -12],
  [-100, 88, 143, -56],
  [-72, 111, 149, -96],
  [-47, 126, 154, -122],
  [-20, 135, 155, -137],
  [8, 136, 157, -145],
  [39, 136, 155, -147],
  [80, 128, 142, -132],
  [124, 104, 109, -108],
  [163, 66, 62, -60],
  [183, 1, 0, 0],
]
function profile(y, j) {
  let i = 0
  while (i < sections.length - 2 && sections[i + 1][0] < y) i++
  const a = sections[Math.max(i - 1, 0)],
    b = sections[i],
    c = sections[i + 1],
    d = sections[Math.min(i + 2, sections.length - 1)]
  const span = c[0] - b[0],
    t = (y - b[0]) / span
  const m = (span * (c[j] - a[j])) / (c[0] - a[0]),
    n = (span * (d[j] - b[j])) / (d[0] - b[0])
  return lerp(b[j], c[j], t * t * (3 - 2 * t)) + t * (1 - t) * (m * (1 - t) - n * t)
}
const sq = (x) => x * x
const hill = (x, y, w, h) => Math.exp(-sq(x / w) - sq(y / h))
function sculpt(male) {
  return grid(144, 112, (u, t) => {
    // Concentrate vertices around the features without a seam through the lips.
    const a = (u - 0.5) * 2 * pi
    const angle = a - 0.56 * sin(a)
    const y = -166 + 349 * (0.48 * t + 0.52 * t * t)
    const jaw = hill(0, y + 118, 1, 39)
    const x = sin(angle) * (profile(y, 1) + (male ? 8 * jaw * Math.min(1, (y + 166) * 0.08) : 0))
    const f = profile(y, 2),
      back = profile(y, 3),
      z = (f + back) / 2
    const facing = cos(angle),
      ax = Math.abs(x)
    let depth = z + (f - z) * facing * (1 + 0.15 * (1 - facing * facing))
    if (facing > 0) {
      const tip = male ? -71 : -65,
        lip = male ? -98 : -94
      depth += (male ? 16 : 11) * hill(x, y + 41, 13, 44)
      depth += (male ? 19 : 16) * hill(x, y - tip, 13, 12)
      depth += 5 * hill(ax - 11, y - tip + 4, 7, 7)
      depth += 5 * hill(ax - 49, y - 9, 39, 14) - 6 * hill(ax - 52, y + 15, 37, 22)
      depth += 8 * hill(ax - 61, y + 51, 43, 31)
      depth += 7 * hill(ax - 52, y + 18, 24, 14)
      depth += (male ? 7 : 4) * jaw * hill(x, y + 137, 49, 26)
      depth += 5 * hill(x, y - lip, 34, 20)
      depth += 3.4 * hill(x, y - lip - 4, 21, 4) + 3.7 * hill(x, y - lip + 5, 20, 5)
      depth -= 1.6 * hill(x, y - lip + 15, 19, 6)
    }
    return [x * 0.001, (y + (male ? 4 : 9) * Math.max(0, (-y - 100) / 66) ** 2) * 0.001, -depth * 0.001]
  })
}

// The pigment follows the curved surface in object space. Distance fields
// keep the lid edges, iris, tear line and lip line legible at gameplay scale.
const pigment = `
varying vec3 skull;
uniform float seconds;
uniform float masculine;
uniform vec4 mood;
uniform vec2 gaze;
float bell(vec2 q){return exp(-dot(q,q));}
float edge(float d,float aa){return 1.-smoothstep(-aa,aa,d);}
vec3 portrait(vec3 skin){
 float m=masculine;
 vec2 p=skull.xy;
 float x=abs(p.x),y=p.y;
 float aa=clamp(fwidth(p.y)*.54,.35,3.4);
 float t=seconds+m*1.32;
 float joy=mood.x, focus=mood.y, part=mood.z, rest=mood.w;

 if(skull.z> -56.)return skin;
 float face=1.-smoothstep(90.,131.,x);
 float blush=bell(vec2((x-67.)/34.,(y+49.)/21.));
 vec3 color=skin*mix(vec3(1.),vec3(1.015,.744,.77),blush*(1.-m*.45+.26*joy));
 color*=1.-.19*smoothstep(13.,53.,y)-.24*smoothstep(69.,124.,x);
 color*=1.-.17*smoothstep(104.,168.,-y);
 color*=1.-vec3(.068,.12,.11)*bell(vec2((x-13.)/9.,(y+43.)/24.));
 color+=vec3(.084,.066,.047)*bell(vec2(x/18.,(y+129.)/9.));
 color+=vec3(.069,.038,.019)*bell(vec2((x-55.)/26.,(y+41.)/7.));
 // Sculpted nasal bridge, warm tip and subtle shadow beneath the nostrils.
 float nose=y+65.+6.*m;
 color*=1.-vec3(.061,.18,.18)*bell(vec2(x/17.,nose/12.));
 color*=1.-vec3(.29,.48,.44)*bell(vec2((x-7.)/5.,(nose+6.)/2.6));
 color+=vec3(.27,.245,.2)*bell(vec2((p.x+1.)/4.,(nose-2.)/2.9));
 color+=vec3(.08,.061,.054)*bell(vec2((p.x+2.)/3.7,(nose-21.)/16.));
 // Cupid's bow, lip volume, dimples and a slight change in expression.
 float u=x/(28.+4.*joy-4.*part),smile=(3.95-2.9*m+.72*sin(t*1.43)+6.3*joy-2.8*focus)*min(1.,u*u);
 float v=y+94.+m*5.-smile;
 float opening=part*6.7*max(0.,1.-u*u);
 float line=v+.81*cos(.24*x);
 v=sign(v)*max(0.,abs(v)-opening);
 float extent=1.-smoothstep(.33,1.09,u);
 float upper=5.+2.*exp(-pow(abs(u-.31)*6.,2.))-.9*exp(-u*u*64.);
 float lip=edge(max(v-upper*extent,-v-8.*extent),aa+1.)*(1.-smoothstep(.71,1.07,u));
 color=mix(color,mix(vec3(.76,.178,.164),vec3(.72,.265,.19),m),lip*(.62+.21*smoothstep(-6.,3.,v)));
 color=mix(color,vec3(.197,.033,.038),edge(abs(line)-opening-(1.04-.38*u),aa)*.86*(1.-smoothstep(.83,1.09,u)));
 color=mix(color,vec3(.97,.87,.77),joy*edge(abs(line-opening*.49)-opening*.4,aa)*smoothstep(1.,3.,opening));
 color+=vec3(.23,.142,.089)*bell(vec2((p.x+3.)/8.,(v+4.2)/1.4));
 color*=1.-.12*bell(vec2(x/17.,(v+14.)/4.));
 // Separate upper and lower lid curves meet on a blink. The iris keeps
 // its size as the lid descends and the gaze shifts independently.
 float cycle=mod(t+.18*sin(t*1.47),7.83);
 float blink=1.-smoothstep(.014,.115,min(abs(cycle-.3),abs(cycle-4.96)));
 float q=(x-52.)/31.;
 blink=max(blink,rest);
 float slope=mix(1.8,4.3,m)+focus*1.2;
 float eyeY=y+17.-q*slope;
 float curve=pow(max(0.,1.-q*q),.69);
 float lower=(-10.9+2.5*m+3.1*joy+1.7*focus)*curve;
 float closed=mix(lower*.66,6.5*curve,joy);
 float upperLid=mix((15.6-4.5*m-3.6*focus+1.1*joy)*curve+1.7*curve*q,closed,blink);
 lower=mix(lower,closed,blink);
 float socket=bell(vec2(q*.93,(eyeY-8.)/18.));
 color*=1.-vec3(.14,.32,.32)*socket;
 vec3 ink=mix(vec3(.061,.019,.037),vec3(.019,.012,.022),m);
 if(abs(q)<1.48){
  float eye=edge(max((abs(q)-1.)*31.,max(lower-eyeY,eyeY-upperLid)),aa)*(1.-smoothstep(.88,1.,blink));
  vec3 white=mix(vec3(.97,.936,.9),vec3(.568,.46,.5),.7*pow(abs(q),3.)+.72*smoothstep(upperLid-10.,upperLid,eyeY));
  float glance=(1.-.64*focus)*(1.43*sin(t*.69)+1.25*tanh(7.*sin(t*1.23)))+gaze.x;
  vec2 iris=vec2(x-50.8-sign(p.x)*glance,y+15.1-.69*sin(t*.82)-gaze.y);
  vec2 uv=iris/vec2(15.7-2.*m,17.1-2.4*m);
  float r=length(uv);
  float arc=atan(uv.y,uv.x);
  float fibre=.072*sin(arc*43.+r*5.)+.049*sin(arc*67.-r*9.);
  vec3 tint=mix(vec3(.018,.64,.62),vec3(1.,.392,.045),m);
  vec3 jewel=tint*(.108+.85*smoothstep(-.31,.86,-uv.y)+fibre)*(.58+.42*smoothstep(.22,.61,r));
  jewel+=vec3(.17,.21,.12)*bell(vec2(uv.x*1.34,(uv.y+.69)*6.));
  jewel=mix(jewel,ink*.43,smoothstep(.79,1.,r));
  jewel=mix(jewel,vec3(.008,.007,.022),edge(r-.42,aa/15.));
  jewel+=vec3(.115,.103,.142)*bell(vec2(uv.x*1.3,(uv.y-.48)*5.));
  vec3 sclera=mix(white,jewel,edge(r-1.,aa/14.));
  sclera*=.47+.53*smoothstep(0.,12.,upperLid-eyeY);
  vec2 glint=vec2(iris.x*sign(p.x),iris.y);
  sclera+=vec3(1.25,1.27,1.32)*(edge(length(glint-vec2(5.,4.))-2.95,aa)+.82*edge(length(glint+vec2(6.,5.))-1.44,aa));
  color=mix(color,sclera,eye);
  float lash=upperLid+.78;
  float weight=(2.24-.5*m+.84*q)*(1.-smoothstep(.87,1.28,q))*smoothstep(-1.06,-.53,q);
  float lidLine=eyeY-lash;
  if(q>.82)lidLine=eyeY-(1.-blink)*((1.-m*.26)*9.8+(q-.82)*3.5)-blink*lower;
  float liner=edge(abs(lidLine)-weight,aa)*(1.-smoothstep(1.15,1.29,q))*smoothstep(-1.06,-.85,q);
  liner=max(liner,edge(abs(eyeY-lash)-weight,aa)*smoothstep(-1.05,-.88,q)*(1.-smoothstep(.8,1.,q)));
  // Small tapered lash fans at the outer corner.
  for(int j=0;j<3;j++){
    float f=float(j),x0=.63+f*.112,s=q-x0;
    float h=(11.7-1.61*f)*(1.-blink)*(1.-m*.29)+s*(23.-6.*f)-blink*4.;
    liner=max(liner,edge(abs(eyeY-h)-1.+4.*s,aa)*smoothstep(-.055,.002,s)*(1.-smoothstep(.08,.2,s))*(1.-.67*m));
  }
  color=mix(color,ink,liner);
  float limit=1.-smoothstep(.79,1.02,abs(q));
  color=mix(color,ink,limit*.35*edge(abs(eyeY-lash-5.6)-.55,aa+.4));
  color=mix(color,ink,limit*(.29+.24*q)*edge(abs(eyeY-lower+1.)-.83,aa));
  color+=vec3(.18,.11,.095)*limit*bell(vec2(q,(eyeY-lower+3.5)/1.4));
  float brow=13.+(4.+m*2.7)*q-(5.+1.2*m)*q*q-2.4*m+.81*sin(t*1.22);
  brow+=joy*2.8-focus*3.4+focus*2.6*q+sign(p.x)*gaze.x*.23;
  float arch=(1.-smoothstep(.5,1.22,q))*smoothstep(-1.18,-.82,q);
  float browInk=arch*edge(abs(y-brow)-(2.2+1.42*m)*arch,aa+.25);
  color=mix(color,mix(vec3(.197,.101,.128),ink,m),browInk*.92);
 }
 return mix(skin,color,face);
}
`
// Keep the albedo and light response identical across face, neck, ears
// and bare fingers. Only the face has the local feature shader.
const skins = new Map()
export function skinMaterial(male, facial = false, expression) {
  const key = (male ? 'ren' : 'yuna') + (facial ? '-portrait' : '-skin')
  if (!expression && skins.has(key)) return skins.get(key)
  const material = new T.MeshLambertMaterial({ side: T.DoubleSide })
  material.name = key
  material.color.setRGB(...(male ? [0.93, 0.579, 0.461] : [1, 0.683, 0.562]))
  material.customProgramCacheKey = () => (facial ? 'portrait' : 'skin')
  material.onBeforeCompile = (s) => {
    if (!facial) {
      // Subtle contact shadow below the chin. Fingers and ears are modelled
      // around their own joint origins, well below the neck's local height.
      s.vertexShader =
        'varying float occlusion;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nocclusion=smoothstep(.5,.574,position.y);',
        )
      s.fragmentShader =
        'varying float occlusion;\n' +
        s.fragmentShader.replace(
          '#include <color_fragment>',
          '#include <color_fragment>\ndiffuseColor.rgb*=1.-occlusion*vec3(.14,.19,.185);',
        )
    } else {
      s.uniforms.seconds = clock
      s.uniforms.mood = { value: expression?.mood ?? new T.Vector4(0, 0, 0, 0) }
      s.uniforms.gaze = { value: expression?.gaze ?? new T.Vector2() }
      s.uniforms.masculine = { value: Number(male) }
      s.vertexShader =
        'varying vec3 skull; uniform vec4 mood;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          skull=position*1000.;
          // Raise cheeks and mouth corners, then drop the jaw as the lips part.
          float front=1.-smoothstep(-119.,-67.,skull.z);
          float cheek=exp(-pow(abs(abs(skull.x)-50.)*.029,2.)-pow(abs(skull.y+60.)*.033,2.));
          float jaw=1.-smoothstep(-146.,-88.,skull.y);
          transformed.y+=front*(mood.x*cheek*.0036-mood.z*jaw*.006);
          transformed.z-=front*(mood.x*cheek*.002-mood.z*jaw*.003);`,
        )
      s.fragmentShader =
        pigment +
        s.fragmentShader.replace(
          '#include <color_fragment>',
          '#include <color_fragment>\ndiffuseColor.rgb=portrait(diffuseColor.rgb);',
        )
    }
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    vec3 wrap=diffuseColor.rgb*vec3(.269,.242,.254)+.81*reflectedLight.indirectDiffuse+.49*reflectedLight.directDiffuse;
    float softness=dot(normal,normalize(vec3(.45,.61,.64)));
    wrap*=.9+.21*smoothstep(-.35,.87,softness);
    wrap+=vec3(.037,.03,.021)*pow(max(softness,0.),4.)*diffuseColor.r;
    float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
    outgoingLight=wrap+rim*diffuseColor.rgb*vec3(.127,.083,.069);
    #include <opaque_fragment>`,
    )
  }
  if (!expression) skins.set(key, material)
  return material
}
// Uniforms belong to each actor, even when two characters have the same
// complexion. A guide waving should never animate the player's face.
export function portrait(head, male) {
  const mood = new T.Vector4(0, 0, 0, 0),
    gaze = new T.Vector2()
  const face = mesh(sculpt(male), skinMaterial(male, true, { mood, gaze }), head)
  face.name = 'Face'
  return function express(dt, t, run, dash, flight, turn, impact, rise, gesture, swim) {
    const { action, weight } = gesture
    const joy = weight * ([0.85, 0.29, 1, 0.12, 0.83, 0.93, 0.94][action] || 0)
    const focus = sat(
      0.42 * run + 0.32 * dash + 0.25 * flight + 0.33 * impact + (action === 3 ? 0.65 * weight : 0),
    )
    const breath = (0.09 + 0.15 * (0.5 + 0.5 * sin(t * 5.6))) * run + 0.24 * dash
    const part = swim
      ? 0
      : sat(
          breath +
            0.26 * rise +
            0.16 * flight +
            weight * (action === 2 ? 0.97 : action === 0 ? 0.28 : 0),
        )
    const rest =
      action === 1
        ? weight
        : action === 2
          ? weight * 0.98
          : action === 6
            ? weight * 0.26
            : 0.11 * impact
    const ease = 1 - Math.exp(-dt * 11)
    mood.x = lerp(mood.x, sat(joy + 0.23 * flight), ease)
    mood.y = lerp(mood.y, focus, ease)
    mood.z = lerp(mood.z, part, ease)
    mood.w = lerp(mood.w, rest, ease)
    gaze.x = lerp(gaze.x, -6.4 * turn, 1 - Math.exp(-dt * 21))
    gaze.y = lerp(gaze.y, 2.2 * rise - 1.6 * impact - (action === 6 ? 5 * weight : 0), ease)
  }
}
