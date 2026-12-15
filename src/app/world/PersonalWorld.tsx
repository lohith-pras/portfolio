import {useFrame} from '@react-three/fiber'
import {useRef} from 'react'
import {Group} from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {Block} from '@/components/BlrStreet'
import ScooterRepair from '@/components/ScooterRepair'
import Neighbourhood from '../story/Neighbourhood'
import {Cloud,Sun} from '../story/Flight'
import Jet from '../story/Jet'

const navy='#1e4553', gold='#ffc452', ivory='#fff2cf'
const rounded=new RoundedBoxGeometry(1,1,1,3,.07)
function Slab({w,h,d,y,color}:{w:number;h:number;d:number;y:number;color:string}){
  return <mesh geometry={rounded} scale={[w,h,d]} position-y={y} castShadow receiveShadow><meshStandardMaterial color={color}/></mesh>
}
function Chip(){
  const dots=useRef<Group>(null!)
  useFrame(({clock})=>{
    dots.current.children.forEach((m,i)=>{m.visible=Math.sin(clock.elapsedTime*3-i*.73)>-.26})
  })
  return <group rotation-x={.43}>
    <Slab w={4.4} h={.68} d={4.4} y={.35} color="#174c58"/>
    <Slab w={3.64} h={.14} d={3.64} y={.74} color="#222e44"/>
    {[0,1,2,3].map(i=><group key={i} rotation-y={i*Math.PI/2}>
      {Array.from({length:8},(_,j)=><Block key={j} at={[(j-3.5)*.5,.32,2.46]} size={[.25,.2,.69]} color={gold}/>)}
    </group>)}
    <group ref={dots}>{Array.from({length:49},(_,i)=><mesh key={i} position={[(i%7-3)*.44,.83,(Math.floor(i/7)-3)*.44]}>
      <boxGeometry args={[.24,.05,.24]}/><meshBasicMaterial color={i%4?'#4ff7cd':'#ff8651'}/>
    </mesh>)}</group>
  </group>
}
function Mast(){
  const waves=useRef<Group>(null!)
  useFrame(({clock})=>{waves.current.children.forEach((m,i)=>{m.visible=(clock.elapsedTime*1.3)%1>i%3*.25})})
  return <group>
    {[-1,1].map(s=><group key={s}>
      <Block at={[.45*s,3,0]} size={[.14,6.1,.22]} color={navy}/>
      {Array.from({length:5},(_,j)=><group key={j} position={[0,j*1.04+.56,0]} rotation-z={s*.7}>
        <Block at={[0,0,0]} size={[.08,1.35,.11]} color={navy}/>
      </group>)}
      <Block at={[s*.56,5.72,0]} size={[.32,1.55,.46]} color={ivory}/>
    </group>)}
    <Block at={[0,6,0]} size={[.16,2.4,.15]} color="#ee4a31"/>
    <mesh position-y={7.2}><sphereGeometry args={[.25]}/><meshBasicMaterial color="#ff4725"/></mesh>
    <group ref={waves}>{[0,1,2,3,4,5].map(i=><mesh key={i} position-y={7.2} rotation-z={(i<3?0:Math.PI)-.66}>
      <torusGeometry args={[.66+i%3*.41,.064,8,30,1.32]}/><meshBasicMaterial color="#148493"/>
    </mesh>)}</group>
  </group>
}
export default function PersonalWorld({mode}:{mode:1|2}){
  const plane=useRef<Group>(null!)
  const island=mode===2
  useFrame(({camera,size,clock})=>{
    camera.zoom=Math.min(size.width/(island?21:25),size.height/(island?20:18))
    camera.position.set(island?4:8,island?22:16,30)
    camera.lookAt(0,island?1.7:2.9,0)
    camera.updateProjectionMatrix()
    plane.current.position.y=9.5+.18*Math.sin(clock.elapsedTime*1.5)
  })
  return <>
    <Sun/>
    {island?<>
      <mesh position-y={-.65} receiveShadow><cylinderGeometry args={[9.4,9.05,1.2,64]}/><meshStandardMaterial color={navy}/></mesh>
      <mesh position-y={-.1} receiveShadow><cylinderGeometry args={[9.42,9.42,.2,64]}/><meshStandardMaterial color="#83b99f"/></mesh>
      <mesh rotation-x={-Math.PI/2} position-y={.02}><ringGeometry args={[5.45,8,80]}/><meshStandardMaterial color="#486273"/></mesh>
      {Array.from({length:40},(_,i)=><group key={i} rotation-y={i*Math.PI/20}><Block at={[0,.05,6.75]} size={[.58,.025,.08]} color={ivory}/></group>)}
    </>:<>
      <Slab w={22} h={1.1} d={11} y={-.7} color="#b6825a"/>
      <Slab w={22} h={.36} d={11} y={-.18} color="#a6c968"/>
      <group position-z={2.6}>
        <Slab w={21.6} h={.09} d={4} y={.03} color="#526374"/>
        {Array.from({length:12},(_,i)=><Block key={i} at={[(i-5.5)*1.8,.09,0]} size={[.85,.02,.1]} color={ivory}/>)}
      </group>
    </>}
    <group position={island?[-5,0,-2]:[-7,0,-2.2]} rotation-y={island?.65:0}><Neighbourhood mini german={false}/></group>
    <group position={island?[4.7,0,-2]:[.15,0,-2.5]} rotation-y={island?-.45:0}><Neighbourhood mini german/></group>
    <group position={island?[0,0,-5.8]:[7.6,0,-3.7]}><Mast/></group>
    <group position={island?[0,1.14,-.2]:[6.3,1.33,1.45]} scale={1.04}><Chip/></group>
    <group position={island?[-3.9,.09,6.6]:[-7,.09,3]} scale={1.8} rotation-y={.15}><ScooterRepair parked action={{current:1}}/></group>
    <group ref={plane} visible={!island} position-x={-2.6} scale={.88} rotation={[.1,-.24,.18]}><Jet/></group>
    {!island && <Cloud x={-8} y={7.2} z={-4} s={.64}/>}
  </>
}
