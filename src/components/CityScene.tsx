'use client'

import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const axis = new T.Vector3(0, 1, 0)
// Orthographic survey of the 1672 × 941 reference. Anchors are measured in
// its image plane, then back-projected to their own elevation in world space.
const W = 1672, H = 941, pixelsPerUnit = 19
const eye = new T.Vector3(38, 30, 51).normalize()
const right = new T.Vector3(eye.z, 0, -eye.x).normalize()
const up = new T.Vector3().crossVectors(eye, right)
function locate(u: number, v: number, elevation = 0) {
  const p = right.clone().multiplyScalar((u-W/2)/pixelsPerUnit)
    .addScaledVector(up, (H/2-v)/pixelsPerUnit)
  return p.addScaledVector(eye, (elevation-p.y)/eye.y)
}
const street = (anchors: number[][]) => new T.CatmullRomCurve3(anchors.map(([u,v,h])=>locate(u,v,h)))
const roads = [
  street([[-180,926,3.4],[230,795,3.4],[510,702,3.4],[770,615,3.4],[995,566,3.4],[1090,508,3.4],[1204,424,3.4],[1183,365,3.4],[1075,309,3.4],[797,203,3.4],[484,75,3.4],[120,-95,3.4]]),
  street([[920,-100,1.35],[665,169,1.35],[494,227,1.35],[466,262,1.35],[552,312,1.35],[558,350,1.35],[446,402,1.35],[428,437,1.35],[533,500,1.35],[735,588,1.35],[960,699,1.35],[1495,940,1.35],[1800,1080,1.35]]),
]
const landmarks = [
  [234,218,143,495,0],[1354,251,136,469,0],[1488,186,103,438,1],
  [316,437,94,671,1],[940,426,92,598,1],[137,170,82,364,1],
]
const antennaRoofs = [[560,232],[1263,432],[1093,860]]
const reserved = [
  ...landmarks.map(([u,,diameter,base]) => ({p:locate(u,base), r:diameter/pixelsPerUnit/2})),
  ...antennaRoofs.map(([u,v]) => ({p:locate(u,v,4.6), r:2.2})),
]
const gray = { stone: '#373739', edge: '#535355', dark: '#242426', glass: '#202022', leaf: '#303032' }
type Shape = 'box' | 'column' | 'ball'
type Batch = { shape: Shape; color: string; transforms: T.Matrix4[] }

function planDistrict() {
  const batches = new Map<string,Batch>()
  const transform = new T.Object3D()
  function add(shape: Shape, color: string, x: number,y: number,z: number,w: number,h: number,d: number,angle=0, tilt?: T.Quaternion) {
    const key = shape + color
    if (!batches.has(key)) batches.set(key,{shape,color,transforms:[]})
    transform.position.set(x,y,z)
    transform.rotation.set(0,angle,0)
    if (tilt) transform.quaternion.copy(tilt)
    transform.scale.set(w,h,d)
    transform.updateMatrix()
    batches.get(key)!.transforms.push(transform.matrix.clone())
  }
  const samples = roads.flatMap(r=>r.getSpacedPoints(190))
  const away = (x:number,z:number,r:number) => samples.every(p=>(p.x-x)**2+(p.z-z)**2>r*r)
  let seed = 811
  function random() { seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296 }
  function mast(x:number,y:number,z:number) {
    const corners=[[-.34,-.34],[.34,-.34],[.34,.34],[-.34,.34]]
    function rod(a:T.Vector3,b:T.Vector3) {
      const v=b.clone().sub(a), mid=a.clone().lerp(b,.5)
      add('column',gray.edge,mid.x,mid.y,mid.z,.065,v.length(),.065,0,new T.Quaternion().setFromUnitVectors(axis,v.normalize()))
    }
    const joint=(i:number,n:number)=>new T.Vector3(x+corners[i][0]*(1-.14*n),y+n*1.15,z+corners[i][1]*(1-.14*n))
    for(let i=0;i<4;i++){
      rod(joint(i,0),joint(i,4))
      for(let n=0;n<4;n++) rod(joint(i,n),joint((i+1)%4,n+1))
    }
    for(let i=0;i<3;i++){
      const a=i*Math.PI*2/3
      add('box','#666669',x+Math.sin(a)*.44,y+4.15,z+Math.cos(a)*.44,.33,1.25,.17,a)
    }
    add('ball','#de604e',x,y+4.87,z,.14,.14,.14)
  }
  // Narrow service streets separate the blocks at ground level.
  for(let i=-8;i<=8;i++){
    const line=(i+.5)*8.6
    add('box','#212123',line,.025,0,1.12,.045,145)
    add('box','#212123',0,.032,line,155,.045,1.12)
  }
  let buildings=0
  for(let i=-7;i<=7;i++) for(let j=-6;j<=5;j++){
    const x=i*8.6+(random()-.5)*1.8,z=j*8.6+(random()-.5)*1.8
    const w=2.9+random()*2.6,d=3+random()*2
    const radius = Math.hypot(w,d)/2
    if(!away(x,z,radius+2) || reserved.some(({p,r}) => Math.hypot(x-p.x,z-p.z)<r+radius+.3)) continue
    add('box','#303032',x,.1,z,w+1.35,.2,d+1.35)
    if(random()<.29){
      add('column','#414143',x,.21,z,w*.92,.14,d*.86)
      add('column','#262628',x,.3,z,w*.85,.09,d*.79)
      for(let k=0;k<4;k++){
        const tx=x+(random()-.5)*w,tz=z+(random()-.5)*d
        add('column',gray.dark,tx,.66,tz,.15,1,.15)
        add('ball',gray.leaf,tx,1.6,tz,1.15,2,1.15)
      }
      continue
    }
    buildings++
    const h=2.6+random()**1.6*11, type=buildings%11
    const shape=type===0||type===1?'column':'box'
    const depth=shape==='column'?w:d
    add(shape,gray.stone,x,.2+h/2,z,w,h,depth)
    add(shape,gray.edge,x,h+.22,z,w+.1,.16,depth+.1)
    const rooftopWidth = type%3===0 ? .7 : .44
    add(shape,gray.dark,x+w*.07,h+.48,z,w*rooftopWidth,.46,depth*.5)
    add(shape,gray.stone,x+w*.07,h+.72,z,w*rooftopWidth+.04,.07,depth*.5+.04)
    if(type>4 && type%2===0){
      for(let vent=0;vent<3;vent++) add('column',gray.edge,x-w*.34,h+.36,z+depth*(vent-1)*.15,.32,.19,.32)
    }
    if(type>=3 && type<=6){
      const floors=Math.floor(h/.76)
      for(let f=1;f<=floors;f++){
        for(let bay=0;bay<5;bay++){
          add('box',gray.glass,x+w*((bay+.5)/5-.5),f*.72,z+depth/2+.015,w*.126,.33,.05)
        }
      }
      add('box',gray.edge,x-w*.25,h+.34,z,w*.15,.22,d*.51)
    }
    if(type===0){
      for(let level=1;level<h;level+=1.25) add('column',gray.edge,x,level,z,w+.28,.15,w+.28)
      add('ball',gray.stone,x,h+.65,z,w*.7,w*.39,w*.7)
    } else if(type===1){
      for(let n=0;n<20;n++){
        const a=n*Math.PI/10
        add('box',gray.dark,x+Math.sin(a)*w*.495,h*.51,z+Math.cos(a)*w*.495,.2,h*.91,.12,a)
      }
    } else {
      for(let n=1;n<=5 && (type===2 || type>6);n++){
        const dx=(n/6-.5)*w
        add('box',gray.glass,x+dx,h*.51,z+depth/2,.18,h*.85,.07)
      }
      for(let level=.8;level<h-.3;level+=.85) add('box',gray.glass,x+w/2,level,z,.04,.23,depth*.83)
    }
  }
  // Signature structures have authored silhouettes and rooflines.
  for(const [u,v,diameter,base,style] of landmarks){
    const p=locate(u,base), h=(base-v)/(pixelsPerUnit*up.y), w=diameter/pixelsPerUnit
    add('column',gray.stone,p.x,h*.5,p.z,w,h,w)
    if(style===0){
      for(let level=.8;level<h-1;level+=.95) add('column',gray.edge,p.x,level,p.z,w*1.05,.24,w*1.05)
      for(let n=0;n<10;n++){
        const rim=w*(.94-.016*n)
        add('column',gray.stone,p.x,h-.58+n*.15,p.z,rim,.17,rim)
      }
      add('column',gray.edge,p.x,h+.88,p.z,w*.8,.09,w*.8)
    } else {
      for(let n=0;n<18;n++){
        const a=n*Math.PI/9
        add('box',gray.dark,p.x+Math.sin(a)*w*.495,h*.47,p.z+Math.cos(a)*w*.495,.22,h*.88,.14,a)
      }
      for(let n=0;n<3;n++) add('column',gray.stone,p.x,h+.3+n*.55,p.z,w*(.8-n*.2),.6,w*(.8-n*.2))
      add('column',gray.edge,p.x,h+3.3,p.z,.08,4,.08)
    }
  }
  for(const [u,v] of antennaRoofs){
    const h=4.6,p=locate(u,v,h)
    add('box',gray.stone,p.x,h/2,p.z,3.1,h,3.4)
    add('box',gray.edge,p.x,h+.06,p.z,3.18,.12,3.48)
    for(let row=0;row<5;row++) for(let col=0;col<4;col++){
      add('box',gray.glass,p.x+(col-1.5)*.62,.65+row*.78,p.z+1.71,.43,.48,.055)
    }
    mast(p.x,h+.12,p.z)
  }
  for(const route of roads){
    const length=route.getLength()
    const count=Math.ceil(length/1.6)
    for(let i=0;i<count;i++){
      const u=i/count, p=route.getPointAt(u), t=route.getTangentAt(u)
      const heading=Math.atan2(t.x,t.z)
      add('box','#777577',p.x,p.y+.018,p.z,.065,.025,.73,heading)
      if(i%3===0){
        add('box',gray.stone,p.x,(p.y-.36)/2,p.z,.78,p.y-.36,1.0,heading)
        add('box',gray.edge,p.x,p.y-.53,p.z,2.75,.35,.92,heading)
      }
      if(i%7===0){
        const x=p.x+t.z*1.92,z=p.z-t.x*1.92
        add('column',gray.edge,x,p.y+1.05,z,.065,2.1,.065)
        add('box','#77767a',x-t.z*.2,p.y+2.1,z+t.x*.2,.51,.09,.15,heading)
      }
    }
  }
  return [...batches.values()]
}
const district=planDistrict()
const campus = locate(836, 430, 4)
// Shared pale masonry, with one accent family per neighbourhood.
function facade(x:number,z:number){
  const block=Math.round(x/8.6)+Math.round(z/8.6)*7
  const accent=x<0?(z<0?'#f7ab35':'#f37452'):(z<0?'#16a8ae':'#508bc4')
  return Math.abs(block)%3===0?accent:Math.abs(block)%2?'#fff1d4':'#d2e6e1'
}
const palette:Record<string,string> = {'#535355':'#fff4da','#303032':'#69b856','#202022':'#39637b','#242426':'#37616b','#212123':'#54827f'}
const storyDistrict = district.map(batch => ({
  ...batch, color:palette[batch.color] ?? batch.color, transforms: batch.transforms.filter(({elements:m}) => {
    const dx=m[12]-campus.x, dz=m[14]-campus.z
    return Math.abs(dx)>10 || Math.abs(dz)>10
  })
}))
const geometries = { box:new RoundedBoxGeometry(1,1,1,1,.028), column:new T.CylinderGeometry(.5,.5,1,28), ball:new T.SphereGeometry(.5,14,12) }
function Instances({batch,paint}:{batch:Batch;paint:boolean}){
  const ref=useRef<T.InstancedMesh>(null!)
  useLayoutEffect(()=>{
    batch.transforms.forEach((m,i)=>{
      ref.current.setMatrixAt(i,m)
      if(paint) ref.current.setColorAt(i,new T.Color(facade(m.elements[12],m.elements[14])))
    })
    ref.current.instanceMatrix.needsUpdate=true
    ref.current.computeBoundingSphere()
  },[batch,paint])
  return <instancedMesh ref={ref} args={[geometries[batch.shape],undefined,batch.transforms.length]} castShadow receiveShadow>
    <meshStandardMaterial color={paint?'white':batch.color} roughness={.85}/>
  </instancedMesh>
}

function ribbon(path:T.CatmullRomCurve3, offset:number, width:number, lift:number, thickness:number){
  const vertices:number[]=[], indices:number[]=[]
  for(let i=0;i<=160;i++){
    const p=path.getPointAt(i/160), t=path.getTangentAt(i/160)
    for(const [side,y] of [[-1,0],[1,0],[1,-thickness],[-1,-thickness]]){
      const lane=offset+side*width/2
      vertices.push(p.x+t.z*lane,p.y+lift+y,p.z-t.x*lane)
    }
    if(i<160) for(let edge=0;edge<4;edge++){
      const a=i*4+edge,b=i*4+(edge+1)%4
      indices.push(a,a+4,b,b,a+4,b+4)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals()
  return g
}
function Highway({route}:{route:T.CatmullRomCurve3}){
  const pieces=useMemo(()=>[ribbon(route,0,4,0,.42),ribbon(route,-1.94,.12,.22,.24),ribbon(route,1.94,.12,.22,.24),ribbon(route,-1.7,.045,.014,.014),ribbon(route,1.7,.045,.014,.014)], [route])
  return pieces.map((g,i)=><mesh key={i} geometry={g} receiveShadow castShadow><meshStandardMaterial color={i?'#757478':'#414144'} side={T.DoubleSide}/></mesh>)
}
function Traffic({route,phase,direction}:{route:T.CatmullRomCurve3;phase:number;direction:number}){
  const ref=useRef<T.Group>(null!)
  const time=useRef(phase)
  useFrame((_,dt)=>{
    time.current=(1+time.current+direction*Math.min(dt,.12)*(3.8+phase)/route.getLength())%1
    const p=route.getPointAt(time.current),t=route.getTangentAt(time.current)
    ref.current.position.set(p.x+t.z*.93*direction,p.y+.23,p.z-t.x*.93*direction)
    ref.current.rotation.y=Math.atan2(t.x*direction,t.z*direction)
  })
  return <group ref={ref} scale={1.3}>
    <mesh geometry={geometries.box} scale={[.62,.29,1.38]} castShadow><meshStandardMaterial color={phase>.5?'#747479':'#504e50'}/></mesh>
    <mesh position={[0,.19,-.03]} geometry={geometries.box} scale={[.52,.23,.76]}><meshStandardMaterial color="#313439"/></mesh>
    {[-.21,.21].map(x=><group key={x}>
      <mesh position={[x,.03,-.7]}><boxGeometry args={[.16,.08,.035]}/><meshBasicMaterial color="#fb644e"/></mesh>
      <mesh position={[x,.03,.7]}><boxGeometry args={[.15,.065,.035]}/><meshBasicMaterial color="#ded9cd"/></mesh>
    </group>)}
  </group>
}
function View(){
  const {camera,size}=useThree()
  useLayoutEffect(()=>{
    const cam=camera as T.OrthographicCamera
    cam.zoom=pixelsPerUnit*Math.max(size.width/W,size.height/H)
    cam.position.copy(eye).multiplyScalar(105)
    cam.lookAt(0,0,0);cam.updateProjectionMatrix()
  },[camera,size])
  return null
}
function CitySurfaces({story}:{story:boolean}){
  return <group>
    <mesh rotation={[-Math.PI/2,0,0]} receiveShadow><planeGeometry args={[320,320]}/><meshStandardMaterial color={story?'#9acb70':'#29292b'}/></mesh>
    {(story ? storyDistrict : district).map(batch=><Instances paint={story && batch.color===gray.stone} key={batch.shape+batch.color} batch={batch}/>)}
    {roads.map((route,i)=><Highway key={i} route={route}/>)}
  </group>
}
export default function CityScene({animate,children,landmark}:{animate:boolean;landmark?:React.ReactNode;children?:React.ReactNode}){
  return <Canvas resize={{offsetSize:true}} orthographic shadows="percentage" frameloop={animate?'always':'demand'} dpr={[1,1.5]} gl={{antialias:true,alpha:false}} camera={{far:200}}>
    <View/><color attach="background" args={['#171719']}/>
    <hemisphereLight args={['#efeff2','#646468',1.1]}/>
    <directionalLight position={[28,25,-14]} intensity={1.35}/>
    <directionalLight position={[-28,45,14]} intensity={2.6} castShadow shadow-mapSize={[2048,2048]} shadow-camera-left={landmark?-88:-53} shadow-camera-right={landmark?88:53} shadow-camera-top={landmark?80:48} shadow-camera-bottom={-48} shadow-camera-far={140} shadow-normalBias={.035}/>
    <CitySurfaces story={!!children || !!landmark}/>
    {landmark}
    {children && <group position={campus} scale={.48}>{children}</group>}
    {roads.map((route,i)=><group key={i}>{[.08,.24,.39,.53,.67,.81,.94].map((phase,j)=><Traffic key={phase} route={route} phase={phase} direction={j%2===0?1:-1}/>)}</group>)}
  </Canvas>
}
