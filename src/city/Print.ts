import * as T from 'three'

// A fingerprint made of light. It always faces the camera, and lights up line by line as it is read.
export function makePrint(size:number){
  const material=new T.ShaderMaterial({
    uniforms:{tint:{value:new T.Color(0xff9a55)},read:{value:0},shown:{value:0},time:{value:0},size:{value:size}},
    transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,premultipliedAlpha:true,
    vertexShader:'uniform float size;varying vec2 p;void main(){p=position.xy*2.;gl_Position=projectionMatrix*(modelViewMatrix*vec4(0.,0.,0.,1.)+vec4(position.xy*size*vec2(.8,1.),0.,0.));}',
    fragmentShader:`varying vec2 p;uniform vec3 tint;uniform float read,shown,time;
      void main(){
        float edge=length(p*vec2(1.,.92))+.03*sin(p.y*9.);
        vec2 q=p-vec2(.04,.08);
        // Ridges run around the core and open out towards the wrist.
        float around=length(q*vec2(1.12,mix(.62,.95,smoothstep(-.4,.3,q.y))));
        float wave=around*23.+.55*atan(q.x,-q.y)+.5*sin(q.x*5.+q.y*3.)+.35*sin(q.y*11.-q.x*4.);
        float ridge=sin(wave*1.55),line=smoothstep(-.1,.1+fwidth(ridge),ridge);
        line*=.55+.45*smoothstep(-.6,.2,sin(wave*.7+p.x*17.)*sin(p.y*21.));
        float height=p.y*.5+.5,seen=smoothstep(read+.01,read-.03,height);
        float bar=read>0.&&read<1.?exp(-abs(height-read)*55.):0.;
        float idle=.32+.1*sin(time*2.4);
        float mask=1.-smoothstep(.86,.98,edge);
        vec3 c=tint*(line*mask*mix(idle,2.6,seen)+bar*4.*step(edge,1.05));
        gl_FragColor=vec4(c*shown,0.);
      }`
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(),material)
  mesh.renderOrder=5
  /** `read` runs from 0 to 1 while the finger is down. */
  return {mesh,update(time:number,shown:number,read:number,color:T.Color){
    mesh.visible=shown>.01
    const u=material.uniforms
    u.time.value=time;u.shown.value=shown;u.read.value=read;u.tint.value.copy(color)
  }}
}
