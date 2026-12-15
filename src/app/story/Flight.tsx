'use client'
import {Canvas,useFrame} from '@react-three/fiber'
import {Group,MathUtils} from 'three'
import {useRef} from 'react'
import Jet from './Jet'
import Neighbourhood from './Neighbourhood'

type Props={progress:{current:number}}
export function Sun(){
  return <>
    <hemisphereLight args={['#fffaf2','#b5cde2',1.65]}/>
    <directionalLight position={[-9,19,12]} intensity={2.35} castShadow shadow-mapSize={[2048,2048]} shadow-camera-left={-36} shadow-camera-right={36} shadow-camera-top={24} shadow-camera-bottom={-24} shadow-camera-far={85}/>
  </>
}
export function Cloud({x,y,z,s=1}:{x:number;y:number;z:number;s?:number}){
  return <group position={[x,y,z]} scale={s}>
    {[-1,0,1].map(i=><mesh key={i} position={[i*1.18,i===0?.4:0,0]} scale={[1.35,i===0?1.2:.72,1]}>
      <sphereGeometry args={[1,16,12]}/><meshStandardMaterial color="#ffffff" roughness={1}/>
    </mesh>)}
  </group>
}
function Fly({progress}:Props){
  const plane=useRef<Group>(null!), map=useRef<Group>(null!)
  useFrame(({camera,size})=>{
    const t=MathUtils.smoothstep(progress.current,.465,.62)
    const arc=Math.sin(Math.PI*t)
    const x=38*t-19
    plane.current.position.set(x,8+3*arc,5)
    plane.current.rotation.set(.21*Math.sin(2*Math.PI*t),-.16,.19*Math.cos(Math.PI*t)+.10)
    plane.current.scale.setScalar(.84+arc*.55)
    camera.zoom=Math.min(size.width/(20+arc*14),size.height/(18+arc*4))
    camera.position.set(6,13,28)
    camera.lookAt(0,0,0)
    camera.position.x=x*.8+6
    camera.position.y+=3.8+arc*1.5
    camera.updateProjectionMatrix()
    map.current.visible=progress.current>.46 && progress.current<.63
  })
  return <group ref={map}>
    <group position-x={-16}><Neighbourhood german={false}/></group>
    <group position-x={16}><Neighbourhood german/></group>
    <group ref={plane}><Jet/></group>
    {[-25,-17,-8,0,8,17,24].map((x,i)=><Cloud key={i} x={x} y={7+i%3} z={-8} s={.6+(i%2)*.65}/>)}
    <Cloud x={-4} y={.5} z={6}/><Cloud x={4} y={2} z={4} s={.7}/>
  </group>
}
export default function Flight(props:Props){
  return <Canvas orthographic shadows dpr={[1,1.5]}><Sun/><Fly {...props}/></Canvas>
}
