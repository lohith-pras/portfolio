import * as T from 'three'
import {vehicle} from './vehicle'
import {roads} from './Roads'
import {batch} from './Streets'

// An illustration of the thesis problem, not its data. The power map uses metres.
// One unit on the bench is 14.2 m, and the root shrinks it to fit.
const metres=14.2
const nodes=[[85,85],[-85,85],[-85,-85],[85,-85]].map(([x,y])=>new T.Vector2(x,y))
const users=[new T.Vector2(0,80),new T.Vector2(0,-80)]

export function makeTraffic(){
  // Outside, a few cars drive the ring road. The thesis scene plays on the bench at the IDC.
  const {root:circuit,belt}=roads()
  const fleet=new T.Group(),count=6,shape=batch(vehicle()),size=3.5/156
  const parts=shape.children.map(child=>{
    const {geometry,material}=child as T.Mesh,part=new T.InstancedMesh(geometry,material,count)
    part.frustumCulled=false
    fleet.add(part)
    return part
  })
  // Headlights on the road ahead, and red light behind. One quad each, brighter towards the car.
  const beams=[[0xfff0d0,1,7,3.1],[0xff2a1c,-1,4.6,1.5]].map(([color,ahead,length,width])=>{
    const quad=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
    const part=new T.InstancedMesh(quad,new T.ShaderMaterial({
      uniforms:{tint:{value:new T.Color(color)}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 v;uniform vec3 tint;void main(){float x=${ahead>0?'v.x':'1.-v.x'},y=abs(v.y-.5)*2.;
        float spread=mix(.32,1.,x);gl_FragColor=vec4(tint,.5*pow(1.-x,2.)*smoothstep(0.,.05,x)*(1.-smoothstep(spread*.3,spread,y)));}`
    }),count)
    part.frustumCulled=false
    fleet.add(part)
    return {part,ahead,length,width}
  })
  const pose=new T.Object3D(),inner=new T.Object3D(),place=new T.Matrix4()
  inner.rotation.order='YXZ'
  function drive(time:number){
    for(let i=0;i<count;i++){
      const way=i%2?1:-1,at=belt.length*i/count+way*time*(3.1+.12*i)
      const here=belt.point(at,way*1.45),next=belt.point(at+way*.4,way*1.45)
      pose.position.copy(here);pose.position.y+=.02
      pose.rotation.set(0,Math.atan2(here.z-next.z,next.x-here.x),0)
      pose.scale.setScalar(size);pose.updateMatrix()
      for(const part of parts){part.setMatrixAt(i,pose.matrix);part.instanceMatrix.needsUpdate=true}
      for(const {part,ahead,length,width} of beams){
        inner.position.set(ahead*(length/2+1.7)/size,1.5,0);inner.scale.set(length/size,1,width/size);inner.updateMatrix()
        part.setMatrixAt(i,place.multiplyMatrices(pose.matrix,inner.matrix));part.instanceMatrix.needsUpdate=true
      }
    }
  }
  const root=new T.Group()
  root.scale.setScalar(.2)
  root.position.set(8.75,1.29,-6.75)
  const steel=new T.MeshStandardMaterial({color:0x777886,metalness:.45})
  const dark=new T.MeshStandardMaterial({color:0x282932})
  const screen=new T.MeshBasicMaterial({color:0x8cc8ff}),lit=new T.Color(0x6cb8ff).multiplyScalar(2.2)
  const fixed=new T.Group()
  const cube=new T.BoxGeometry()
  function box(x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material){
    const mesh=new T.Mesh(cube,m)
    mesh.position.set(x,y,z);mesh.scale.set(w,h,d);fixed.add(mesh)
  }
  const spot=(p:T.Vector2,y=0)=>new T.Vector3(p.x/metres,y,-p.y/metres)
  // Radiated power on the table: 12 antennas per radio, one beam for each phone and one for the car.
  const field=new T.ShaderMaterial({
    uniforms:{
      nodes:{value:nodes},users:{value:users},car:{value:new T.Vector2()},
      sending:{value:[0,0,0,0]},serving:{value:1},size:{value:new T.Vector2(24.6*metres,12.6*metres)}
    },
    transparent:true,depthWrite:false,
    vertexShader:'varying vec2 p;uniform vec2 size;void main(){p=(uv-.5)*size;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 p;
      uniform vec2 nodes[4],users[2],car;uniform float sending[4],serving;
      float side(vec2 node,vec2 to){vec2 a=normalize(-node),b=normalize(to-node);return a.x*b.y-a.y*b.x;}
      float gain(float u){float x=1.5708*u,s=sin(x),n=abs(s)<.001?12.:sin(12.*x)/s;return n*n/12.;}
      float level(float power,float low,float high){return smoothstep(low,high,10.*log(power+1e-9)/log(10.));}
      void main(){
        float sense=0.,data=0.;
        for(int i=0;i<4;i++){
          vec2 d=p-nodes[i];float u=side(nodes[i],p),spread=1./(12.566*max(dot(d,d),40.));
          sense+=spread*sending[i]*gain(u-side(nodes[i],car));
          data+=spread*serving*(gain(u-side(nodes[i],users[0]))+gain(u-side(nodes[i],users[1])));
        }
        vec3 colour=vec3(1.,.42,.12)*level(sense,-44.,-14.)+vec3(.2,.5,.95)*level(data,-42.,-20.)*.75;
        gl_FragColor=vec4(colour*colour*2.6,min(.6,max(colour.r,colour.b)));
      }`
  })
  const map=new T.Mesh(new T.PlaneGeometry(24.6,12.6),field)
  map.rotation.x=-Math.PI/2;map.position.y=.03
  root.add(map)
  const car=new T.Group()
  const model=batch(vehicle())
  model.scale.setScalar(1.9/156)
  car.add(model)
  for(const child of model.children)child.castShadow=false
  root.add(car)
  const signals=nodes.map(node=>{
    const {x,z}=spot(node),y=z<0?3.2:2.2,signal=new T.MeshBasicMaterial()
    box(x,.2,z,.7,.4,.7,dark)
    box(x,y/2,z,.11,y,.11,steel)
    box(x,y,z,.62,1,.24,dark)
    box(x,y,z+.13,.4,.76,.03,signal)
    return signal
  })
  for(const user of users){
    const {x,z}=spot(user)
    box(x,.16,z,.7,.32,.5,dark)
    box(x,.86,z,.6,1.08,.13,dark)
    box(x,.86,z+.08,.48,.9,.02,screen)
  }
  root.add(batch(fixed))
  // Every radio listens for the echo, whether it sends or not.
  const echo=new T.LineBasicMaterial({color:0xfff1da,transparent:true,opacity:.2,depthWrite:false})
  const dot=new T.MeshBasicMaterial({color:0xfff1da,transparent:true,opacity:.8})
  const dots=new T.SphereGeometry(.1,10,8)
  const echoes=nodes.map(node=>{
    const to=spot(node,spot(node).z<0?3.2:2.2)
    const line=new T.Line(new T.BufferGeometry().setFromPoints([to,to]),echo),point=new T.Mesh(dots,dot)
    line.frustumCulled=false;root.add(line,point)
    return (from:T.Vector3,phase:number)=>{
      const at=line.geometry.attributes.position
      at.setXYZ(1,from.x,from.y,from.z);at.needsUpdate=true
      point.position.lerpVectors(from,to,phase)
    }
  })
  let served=1,before=0
  const off=new T.Color(0x3b3c47),orange=new T.Color(0xff7020).multiplyScalar(3.4),sensor=new T.Vector3(),toward=new T.Vector2()
  return {circuit,fleet,root,car,update(time:number,serve:boolean,outside:boolean,reduced:boolean){
    fleet.visible=outside
    if(outside)drive(time)
    const angle=time*.22,{car:target,sending,serving}=field.uniforms
    target.value.set(48*Math.cos(angle),34*Math.sin(angle))
    const heading=Math.atan2(34*Math.cos(angle),-48*Math.sin(angle))
    car.position.copy(spot(target.value,.04))
    car.rotation.y=heading
    // A flat side reflects best straight ahead, so the radios that face one send louder.
    signals.forEach((signal,n)=>{
      const view=toward.subVectors(nodes[n],target.value).angle()-heading
      const strength=Math.sin(view)**6
      sending.value[n]=60*strength
      signal.color.copy(off).lerp(orange,Math.min(1,strength*1.6))
    })
    // The data beams fade with the switch. Without motion, time stands still and they simply change.
    served=reduced?Number(serve):T.MathUtils.damp(served,Number(serve),9,T.MathUtils.clamp(time-before,0,.1))
    before=time
    serving.value=3*served
    screen.color.copy(off).lerp(lit,served)
    sensor.copy(car.position).setY(.6)
    echoes.forEach((move,n)=>move(sensor,(time*.7+n*.25)%1))
  }}}
