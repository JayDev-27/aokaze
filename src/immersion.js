import { T, clock } from './core.js'

// Only draw two passes while crossing the surface. The outgoing frame is
// already on the canvas, so just blend the incoming linear colour over it.
export function immersion() {
  const size = new T.Vector2()
  const target = new T.WebGLRenderTarget(1, 1)
  const material = new T.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: { t: clock, depth: { value: 0 }, reef: { value: target.texture } },
    vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 st;uniform sampler2D reef;uniform float depth,t;
  void main(){
    float s=depth*(1.-depth)*4.;
    float wave=sin(st.x*16.+t*4.)+.45*sin(st.x*33.-t*7.+st.y*4.);
    float edge=st.y-depth*1.6+.3+.028*wave*s;
    vec2 uv=st+vec2(cos(st.y*22.+t*5.),wave)*.017*s;
    vec3 c=texture2D(reef,uv).rgb;
    c+=vec3(.11,.35,.39)*exp(-abs(edge)*17.)*s;
    gl_FragColor=vec4(c,mix(depth,1.-smoothstep(-.26,.26,edge),.66));
    #include <colorspace_fragment>
  }`,
  })
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  quad.frustumCulled = false
  const camera = new T.Camera()
  return (renderer, depth, draw) => {
    renderer.getDrawingBufferSize(size)
    target.setSize(size.x, size.y)
    const clear = renderer.autoClear
    try {
      renderer.setRenderTarget(target)
      draw()
      renderer.setRenderTarget(null)
      material.uniforms.depth.value = depth
      renderer.autoClear = false
      renderer.render(quad, camera)
    } finally {
      renderer.setRenderTarget(null)
      renderer.autoClear = clear
    }
  }
}
