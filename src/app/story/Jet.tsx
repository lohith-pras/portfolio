'use client'

import { BufferGeometry, Float32BufferAttribute, Vector2 } from 'three'

const ivory = '#fff4d9', coral = '#f3533f', teal = '#0c636a', glass = '#163946'
const body = [
  [0,-3],[.085,-2.89],[.17,-2.53],[.31,-1.98],[.41,-1.48],
  [.43,-1.13],[.43,1.97],[.414,2.24],[.36,2.5],[.265,2.73],[.158,2.91],[.08,2.98],[0,3]
].map(([r,x])=>new Vector2(r,x))
const engine = [[.142,.36],[.18,.356],[.198,.29],[.195,-.13],[.155,-.33],[.1,-.33],[.142,.36]]
  .map(([r,x])=>new Vector2(r,x))

// Each station gives the trailing and leading edge, height, span and thickness.
function foil(stations:number[][]) {
  const positions:number[] = [], indices:number[] = []
  stations.forEach(([back,front,y,z,t],i)=>{
    positions.push(back,y,z, front,y-t*.4,z, front,y+t*.5,z, back+.32*(front-back),y+t,z)
    const a=i*4
    if(i) for(let j=0;j<4;j++){
      const b=a+j,c=a+(j+1)%4
      indices.push(b,c,c-4,b,c-4,b-4)
    }
    if(!i || i===stations.length-1) indices.push(a,a+1,a+2,a,a+2,a+3)
  })
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(positions,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
const wing = foil([[-.9,.94,0,.23,.11],[-.99,.53,.034,1,.094],[-1.5,-.98,.2,2.6,.045]])
const winglet = foil([[-1.5,-.98,.2,2.6,.045],[-1.57,-1.14,.24,2.68,.033],[-1.75,-1.56,.54,2.8,.015]])
const stabilizer = foil([[-2.87,-1.99,0,.07,.074],[-2.98,-2.63,.12,1.12,.028]])
const fin = foil([[-2.91,-1.58,0,0,.13],[-2.93,-2.05,0,.38,.1],[-2.99,-2.61,0,1.11,.046]])

export default function Jet(){
  return <group>
    <mesh rotation-z={-Math.PI/2} castShadow>
      <latheGeometry args={[body,40]}/>
      <meshStandardMaterial color={ivory}/>
    </mesh>
    <mesh geometry={fin} rotation-x={-Math.PI/2} position-y={.09} castShadow>
      <meshStandardMaterial color={coral} side={2} flatShading/>
    </mesh>
    <mesh position={[2.57,.194,0]} scale={[.225,.122,.329]}>
      <sphereGeometry args={[1,24,12]}/>
      <meshStandardMaterial color={glass}/>
    </mesh>
    {[-1,1].map(side=><group key={side} scale-z={side}>
      <mesh geometry={wing} position-y={-.16} castShadow receiveShadow>
        <meshStandardMaterial color="#e5e4d9" side={2} flatShading/>
      </mesh>
      <mesh geometry={winglet} position-y={-.16}>
        <meshStandardMaterial color={coral} side={2} flatShading/>
      </mesh>
      <mesh geometry={stabilizer} position-y={.055} castShadow>
        <meshStandardMaterial color={teal} side={2} flatShading/>
      </mesh>
      <mesh position={[-2.656,.816,.018]} rotation-z={-.32}>
        <boxGeometry args={[.272,.08,.14]}/>
        <meshStandardMaterial color={ivory}/>
      </mesh>
      <mesh position={[.38,-.199,1.15]}>
        <boxGeometry args={[.53,.19,.084]}/>
        <meshStandardMaterial color="#919a9c"/>
      </mesh>
      <group position={[.575,-.375,1.15]} rotation-z={-Math.PI/2}>
        <mesh castShadow>
          <latheGeometry args={[engine,24]}/>
          <meshStandardMaterial color={teal} side={2}/>
        </mesh>
        <mesh>
          <cylinderGeometry args={[.146,.11,.61,24]}/>
          <meshStandardMaterial color="#172932"/>
        </mesh>
        <mesh position-y={.352} rotation-x={Math.PI/2}>
          <torusGeometry args={[.165,.019,8,24]}/>
          <meshStandardMaterial color="#c7cdca" metalness={.42}/>
        </mesh>
        <mesh position-y={.31}>
          <sphereGeometry args={[.047,12,8]}/>
          <meshStandardMaterial color="#869191"/>
        </mesh>
      </group>
      <mesh position={[.39,-.058,.424]}>
        <boxGeometry args={[3.46,.037,.014]}/>
        <meshStandardMaterial color={coral}/>
      </mesh>
      {Array.from({length:17},(_,i)=><mesh key={i} position={[-1.08+i*.18,.091,.418]} scale={[.046,.064,.021]} rotation-x={-.21}>
        <sphereGeometry args={[1,10,8]}/>
        <meshStandardMaterial color={glass}/>
      </mesh>)}
      <mesh position={[2.015,.074,.42]} rotation-x={-.18}>
        <boxGeometry args={[.137,.213,.012]}/>
        <meshStandardMaterial color={teal}/>
      </mesh>
    </group>)}
  </group>
}
