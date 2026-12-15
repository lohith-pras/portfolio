import {useFrame} from '@react-three/fiber'
import {useRef} from 'react'
import {ExtrudeGeometry,Group,Path,Shape} from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import ScooterRepair from '@/components/ScooterRepair'
import Blocks from './Blocks'

function outline(r:number){
  const path=new Shape()
  path.moveTo(-6,2.4+r)
  path.lineTo(6,2.4+r)
  path.absarc(6,2.4,r,Math.PI/2,0,true)
  path.lineTo(6+r,-2.4)
  path.absarc(6,-2.4,r,0,-Math.PI/2,true)
  path.lineTo(-6,-2.4-r)
  path.absarc(-6,-2.4,r,-Math.PI/2,-Math.PI,true)
  path.lineTo(-6-r,2.4)
  path.absarc(-6,2.4,r,Math.PI,Math.PI/2,true)
  return path
}
function slab(radius:number,depth:number){
  return new ExtrudeGeometry(outline(radius),{depth,bevelEnabled:false,curveSegments:20}).rotateX(Math.PI/2)
}
const base=slab(4.85,.68), pavement=slab(4.85,.16), street=slab(4.34,.05), inner=slab(2.24,.08)
const stripe=new RoundedBoxGeometry(.46,.012,.038,1,.005)
const body=new RoundedBoxGeometry(1.17,.32,.55,2,.085)
const glass=new RoundedBoxGeometry(.73,.22,.48,2,.09)
const lanes=[outline(2.79),outline(3.8)]
const divider=outline(3.3)
const paint=['#e5dfcf','#607e8a','#d49b36','#244151','#e7ebeb','#984933']
function Traffic({lane,index,embedded}:{lane:number;index:number;embedded:boolean}){
  const ref=useRef<Group>(null!)
  const scooter=lane===1&&index===0
  const path:Path=lanes[lane]
  useFrame(({clock})=>{
    const u=(index/8+(lane?1:-1)*clock.elapsedTime*(lane?.033:.027)+100)%1
    const p=path.getPointAt(u),d=path.getTangentAt(u)
    ref.current.position.set(p.x,-.045,p.y)
    ref.current.rotation.y=Math.atan2(-d.y,d.x)+(lane?0:Math.PI)
  })
  return <group ref={ref} scale={embedded?.69:1}>
    {scooter?<group scale={.365} position-x={-.52}>
      <ScooterRepair parked action={{current:1}}/>
      <mesh position={[.9,1.49,0]} geometry={glass} rotation-z={1.3}><meshStandardMaterial color="#193445"/></mesh>
      <mesh position={[1.04,2,0]}><sphereGeometry args={[.25,12,8]}/><meshStandardMaterial color="#faf6eb"/></mesh>
    </group>:<>
      <mesh position-y={.21} geometry={body} castShadow><meshStandardMaterial color={paint[(index+lane)%6]}/></mesh>
      <mesh position={[-.06,.41,0]} geometry={glass} castShadow><meshStandardMaterial color="#243745"/></mesh>
      <mesh position={[-.06,.515,0]} geometry={glass} scale={[.79,.14,.95]}><meshStandardMaterial color={paint[(index+lane)%6]}/></mesh>
      {[-1,1].map(s=><mesh key={s} position={[s*.36,.125,0]} rotation-x={Math.PI/2}><cylinderGeometry args={[.12,.12,.57,10]}/><meshStandardMaterial color="#232a2d"/></mesh>)}
    </>}
  </group>
}
export default function District({embedded=false}:{embedded?:boolean}){
  useFrame(({camera,size})=>{
    if(embedded) return
    camera.zoom=Math.min(size.width/25,size.height/20)
    camera.position.set(11,20,33)
    camera.lookAt(0,2.8,0)
    camera.updateProjectionMatrix()
  })
  return <>
    {!embedded && <><hemisphereLight args={['#fffaf2','#b8c5d4',1.25]}/>
    <directionalLight position={[-9,17,8]} intensity={2.4} castShadow shadow-mapSize={[2048,2048]} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} shadow-normalBias={.012}/></>}
    <mesh geometry={base} position-y={-.22}><meshStandardMaterial color="#917962"/></mesh>
    <mesh geometry={pavement} position-y={-.065} receiveShadow><meshStandardMaterial color="#bdc3ac"/></mesh>
    <mesh geometry={street} position-y={-.045} receiveShadow><meshStandardMaterial color="#50565b"/></mesh>
    <mesh geometry={inner} receiveShadow><meshStandardMaterial color="#c7c1ac"/></mesh>
    {Array.from({length:55},(_,i)=>{
      const p=divider.getPointAt(i/55),d=divider.getTangentAt(i/55)
      return <mesh key={i} geometry={stripe} position={[p.x,-.036,p.y]} rotation-y={Math.atan2(-d.y,d.x)}><meshStandardMaterial color="#e2ddca"/></mesh>
    })}
    {lanes.map((_,i)=>Array.from({length:8},(_,j)=><Traffic key={i+'-'+j} lane={i} index={j} embedded={embedded}/>))}
    <Blocks embedded={embedded}/>
  </>
}
