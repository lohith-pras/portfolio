import * as T from 'three'
import {vehicle} from './vehicle'
import {roads} from './Roads'
import {batch} from './Streets'

export function makeTraffic(){
  const {track,root}=roads()
  const steel=new T.MeshStandardMaterial({color:0x777886,metalness:.45})
  const dark=new T.MeshStandardMaterial({color:0x282932})
  const signal=new T.MeshBasicMaterial({color:0xff8038})
  const phoneLight=new T.MeshBasicMaterial({color:0xffe3bd})
  const fixed=new T.Group()
  const cube=new T.BoxGeometry()
  function box(x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material){
    const mesh=new T.Mesh(cube,m)
    mesh.position.set(x,y,z);mesh.scale.set(w,h,d);fixed.add(mesh)
    return mesh
  }
  const plane=new T.PlaneGeometry()
  function pool(color:number,strength:number){
    return new T.ShaderMaterial({
      uniforms:{tint:{value:new T.Color(color)},strength:{value:strength}},
      transparent:true,depthWrite:false,
      vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 v;uniform vec3 tint;uniform float strength;void main(){gl_FragColor=vec4(tint,strength*(1.-smoothstep(.13,.5,length(v-.5))));}'
    })
  }
  const shadow=pool(0x06060a,.88),beam=pool(0xffedcb,.23)
  const car=new T.Group()
  const model=batch(vehicle())
  model.scale.setScalar(4.5/156)
  car.add(model)
  for(const child of model.children)child.castShadow=false
  for(const side of [-1,0,1]){
    const spot=new T.Mesh(plane,side?beam:shadow)
    spot.rotation.x=-Math.PI/2
    spot.scale.set(side?3.35:6.66,side?1.28:3.105,1)
    spot.position.set(side?3.35:0,.037,.5*side)
    car.add(spot)
  }
  root.add(car)
  function move(distance:number){
    const p=track.point(distance)
    const d=track.point(distance+.15).sub(track.point(distance-.15))
    car.position.copy(p);car.position.y+=.028
    car.rotation.y=Math.atan2(-d.z,d.x)
  }
  const corners=new T.Group()
  const bracket=new T.LineBasicMaterial({color:0xff974e,transparent:true,opacity:.9})
  for(const x of [-2.43,2.43])for(const z of [-1.12,1.12]){
    const pts=[[x*.8,.13,z],[x,.13,z],[x,.13,z*.65],[x,.13,z],[x,.66,z]]
    corners.add(new T.Line(new T.BufferGeometry().setFromPoints(pts.map(([x,y,z])=>new T.Vector3(x,y,z))),bracket))
  }
  car.add(corners)
  // Four roadside units share the sensing signal with two test receivers.
  const sources=[[8,9.15],[20.8,9.15],[8,14.8],[20.8,14.8]].map(([x,z])=>{
    const y=z<12?5.2:3.2
    box(x,.26,z,.84,.45,.84,dark)
    box(x,y/2,z,.11,y,.11,steel)
    for(const side of [-1,1]){
      box(x+side*.23,y-.52,z,.19,.95,.24,steel)
      box(x+side*.23,y-.22,z+.13,.115,.25,.025,signal)
    }
    box(x,y-.5,z,.68,.09,.12,dark)
    box(x,y+.14,z,.1,.55,.1,signal)
    return new T.Vector3(x,y+.4,z)
  })
  const phones=[11.6,17.3].map(x=>{
    box(x,.57,12,.61,1.14,.52,steel)
    box(x,1.62,12,.62,1.09,.17,dark)
    box(x,1.62,12.1,.5,.9,.03,phoneLight)
    return new T.Vector3(x,1.84,12)
  })
  for(const x of [9,19.9]){
    box(x,.51,12,1.25,1,1.85,dark)
    for(let i=0;i<6;i++)box(x,.26+i*.11,12.94,1,.042,.035,steel)
  }
  root.add(batch(fixed))
  const packet=new T.SphereGeometry(.087,10,8)
  function connection(from:T.Vector3,to:T.Vector3,color:T.MeshBasicMaterial){
    const geometry=new T.BufferGeometry().setFromPoints([from,to])
    const material=new T.LineBasicMaterial({color:color.color,transparent:true,depthWrite:false})
    const line=new T.Line(geometry,material),point=new T.Mesh(packet,color)
    line.frustumCulled=false;root.add(line,point)
    return (phase:number,opacity:number)=>{
      geometry.attributes.position.setXYZ(1,to.x,to.y,to.z)
      geometry.attributes.position.needsUpdate=true
      material.opacity=opacity
      point.position.copy(from).lerp(to,phase)
      point.scale.setScalar(Math.sin(phase*Math.PI)*opacity*2.5)
    }
  }
  const sensor=new T.Vector3()
  const links=sources.map((source,i)=>{
    const sense=connection(source,sensor,signal)
    const data=connection(source,phones[i%2],phoneLight)
    const pulse=new T.Mesh(new T.RingGeometry(.968,1,48),new T.MeshBasicMaterial({color:0xff9145,transparent:true,side:T.DoubleSide,depthWrite:false}))
    pulse.rotation.x=-Math.PI/2;pulse.position.copy(source);root.add(pulse)
    return (time:number,serve:boolean)=>{
      const phase=(time*.86+i*.25)%1
      const intensity=1-T.MathUtils.smoothstep(source.distanceTo(sensor),6,18)
      sense(phase,.06+.59*intensity)
      data(phase,serve?.52:0)
      pulse.scale.setScalar(.16+phase*1.6)
      pulse.material.opacity=(1-phase)*.55
    }
  })
  return {root,position:car.position,update(time:number,serve:boolean){
    move(time*3.52)
    sensor.copy(car.position);sensor.y+=1.46
    links.forEach(update=>update(time,serve))
    phoneLight.color.setHex(serve?0xffe3bd:0x383944)
  }}
}
