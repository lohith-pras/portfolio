'use client'
import {Canvas,useFrame} from '@react-three/fiber'
import {useRef} from 'react'
import {Group} from 'three'
import MiniLohith from '@/components/MiniLohith'
import {Sun} from '../story/Flight'
import District from './District'
import PersonalWorld from '../world/PersonalWorld'
export function Perch({jump}:{jump:{current:number}}){
  return <Canvas resize={{offsetSize:true}} orthographic camera={{position:[0,.22,5],zoom:1}}>
    <Sun/>
    <Seated jump={jump}/>
  </Canvas>
}
function Seated({jump}:{jump:{current:number}}){
  const figure=useRef<Group>(null!)
  useFrame(({camera,size})=>{
    figure.current.rotation.y=-.97+.72*Math.sin(Math.PI*jump.current)
    camera.zoom=size.height/1.66
    camera.position.set(0,.24,5)
    camera.rotation.set(0,0,0)
    camera.updateProjectionMatrix()
  })
  return <group ref={figure}><MiniLohith progress={jump} seated/></group>
}
export default function Monument({mode}:{mode?:1|2}){
  return <Canvas resize={{offsetSize:true}} orthographic shadows dpr={[1,1.5]}>{mode?<PersonalWorld mode={mode}/>:<District/>}</Canvas>
}
