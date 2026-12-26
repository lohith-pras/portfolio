import * as T from 'three'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'

// The shared look: soft reflections, grain on large surfaces, and light that spills. Anything brighter than 1 glows.
const near={value:.1},clock={value:0}
const grain=`
  float hash3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float noise3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
    return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
      mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z);}
`
/** Gives still scenery a worn surface, and lets the ground fade into the page where the camera cuts it off. */
export function weather(root:T.Object3D){
  const seen=new Set<T.Material>()
  root.traverse(o=>{
    if(!(o instanceof T.Mesh)||!(o.material instanceof T.MeshStandardMaterial)||seen.has(o.material))return
    seen.add(o.material)
    o.material.onBeforeCompile=shader=>{
      shader.uniforms.cut=near
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 place;varying float up;')
        .replace('#include <project_vertex>',`#include <project_vertex>
          vec4 spot=vec4(transformed,1.);
          #ifdef USE_INSTANCING
            spot=instanceMatrix*spot;
          #endif
          place=(modelMatrix*spot).xyz;up=normalize(mat3(modelMatrix)*objectNormal).y;`)
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 place;varying float up;uniform float cut;'+grain)
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          float worn=.6*noise3(place*1.7)+.4*noise3(place*9.);
          // From far away the grain is finer than a pixel and would only flicker.
          worn=mix(worn,.5,smoothstep(.02,.07,length(fwidth(place))));
          roughnessFactor=clamp(roughnessFactor+(worn-.5)*.3,.12,1.);
          diffuseColor.rgb*=.93+.14*worn;`)
        .replace('#include <opaque_fragment>',`#include <opaque_fragment>
          if(up>.7&&place.y<.7)gl_FragColor.rgb=mix(vec3(.004,.004,.0052),gl_FragColor.rgb,smoothstep(cut,cut+2.6,vViewPosition.z));`)
    }
  })
}
/** Windows whose lights go on and off through the night, each in its own time. */
export function lived(color:number){
  const material=new T.MeshBasicMaterial({color})
  material.onBeforeCompile=shader=>{
    shader.uniforms.clock=clock
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 place;')
      .replace('#include <project_vertex>','#include <project_vertex>\nplace=(modelMatrix*vec4(transformed,1.)).xyz;')
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 place;uniform float clock;'+grain)
      .replace('#include <opaque_fragment>',`float own=hash3(floor(place*.9)+.5),turn=fract(own*7.3+clock*.012);
        outgoingLight*=mix(.05,.75+.5*own,smoothstep(0.,.004,turn)*(1.-smoothstep(.78,.784,turn)));
        #include <opaque_fragment>`)
  }
  return material
}
/** A wire or line that carries something: bright pulses run along it. The colour object can be shared. */
export function flowing(color:T.Color,{speed=.7,gap=1,glow=5,through=false}={}){
  return new T.ShaderMaterial({
    uniforms:{color:{value:color},clock,power:{value:1}},transparent:through,depthTest:!through,depthWrite:!through,premultipliedAlpha:through,
    blending:through?T.AdditiveBlending:T.NormalBlending,
    vertexShader:'varying vec2 v;varying float side;void main(){v=uv;side=abs(normalize(normalMatrix*normal).z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 v;varying float side;uniform vec3 color;uniform float clock,power;void main(){
      float live=max(color.r,max(color.g,color.b))-min(color.r,min(color.g,color.b));
      float p=fract(v.x/${gap.toFixed(2)}-clock*${speed.toFixed(2)}),pulse=smoothstep(.62,.97,p)*(1.-smoothstep(.97,1.,p));
      gl_FragColor=vec4(color*(.35+.5*side+live*pulse*${glow.toFixed(1)})*power,${through?'0.':'1.'});}`
  })
}

const vertexShader='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'
const levels=5
/** Draws the scene with its glow. The canvas stays see-through, so the page shows wherever nothing is drawn. */
export function makeLook(renderer:T.WebGLRenderer,scene:T.Scene){
  const maker=new T.PMREMGenerator(renderer),room=new RoomEnvironment()
  const environment=maker.fromScene(room,.04)
  scene.environment=environment.texture
  scene.environmentIntensity=.2
  room.dispose();maker.dispose()
  const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:4})
  const steps=Array.from({length:levels},()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false}))
  const pass=(fragmentShader:string,blending:T.Blending=T.NoBlending)=>new T.ShaderMaterial({
    uniforms:{map:{value:null},glow:{value:null},pixel:{value:new T.Vector2()},first:{value:0}},
    vertexShader,fragmentShader,blending,depthTest:false,depthWrite:false
  })
  const down=pass(`varying vec2 v;uniform sampler2D map;uniform vec2 pixel;uniform float first;
    vec3 tap(vec2 o){vec3 c=min(texture2D(map,v+o*pixel).rgb,vec3(24.));
      return first>.5?c*smoothstep(1.3,2.4,max(c.r,max(c.g,c.b))):c;}
    void main(){gl_FragColor=vec4((tap(vec2(0.))*4.+tap(vec2(-1,-1))+tap(vec2(1,-1))+tap(vec2(-1,1))+tap(vec2(1,1)))/8.,1.);}`)
  const up=pass(`varying vec2 v;uniform sampler2D map;uniform vec2 pixel;
    vec3 tap(float x,float y){return texture2D(map,v+vec2(x,y)*pixel).rgb;}
    void main(){gl_FragColor=vec4((tap(-1.,-1.)+tap(1.,-1.)+tap(-1.,1.)+tap(1.,1.)+2.*(tap(0.,-1.)+tap(0.,1.)+tap(-1.,0.)+tap(1.,0.))+4.*tap(0.,0.))/16.,1.);}`,T.AdditiveBlending)
  const show=pass(`varying vec2 v;uniform sampler2D map,glow;
    vec3 tone(vec3 c){float p=max(c.r,max(c.g,c.b));if(p<.72)return c;
      float d=.28,n=1.-d*d/(p+d-.72);c*=n/p;return mix(c,vec3(n),1.-1./(.12*(p-n)+1.));}
    vec3 show(vec3 c){return mix(1.055*pow(c,vec3(1./2.4))-.055,c*12.92,vec3(lessThanEqual(c,vec3(.0031308))));}
    void main(){
      vec4 c=texture2D(map,v);
      vec3 base=show(tone(c.a>0.?max(c.rgb/c.a,0.):vec3(0.)))*c.a,light=show(tone(texture2D(glow,v).rgb*.16));
      gl_FragColor=vec4(base+light*(1.-base),max(c.a,max(light.r,max(light.g,light.b))));
    }`)
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),show),stage=new T.Scene(),eye=new T.Camera()
  quad.frustumCulled=false
  stage.add(quad)
  function run(material:T.ShaderMaterial,from:T.WebGLRenderTarget,to:T.WebGLRenderTarget|null){
    material.uniforms.map.value=from.texture
    material.uniforms.pixel.value.set(1/from.width,1/from.height)
    quad.material=material
    renderer.setRenderTarget(to)
    renderer.render(stage,eye)
  }
  return {
    resize(){
      const {x,y}=renderer.getDrawingBufferSize(new T.Vector2())
      target.setSize(x,y)
      steps.forEach((step,i)=>step.setSize(Math.max(1,x>>i+1),Math.max(1,y>>i+1)))
    },
    draw(camera:T.OrthographicCamera,time:number){
      near.value=camera.near;clock.value=time
      renderer.setRenderTarget(target)
      renderer.clear()
      renderer.render(scene,camera)
      renderer.autoClear=false
      steps.forEach((step,i)=>{
        down.uniforms.first.value=Number(i===0)
        run(down,i?steps[i-1]:target,step)
      })
      for(let i=levels-1;i>0;i--)run(up,steps[i],steps[i-1])
      show.uniforms.glow.value=steps[0].texture
      run(show,target,null)
      renderer.autoClear=true
    },
    dispose(){
      environment.dispose();target.dispose();steps.forEach(step=>step.dispose())
      for(const m of [down,up,show])m.dispose()
      quad.geometry.dispose()
    }
  }
}
