'use client'
import {Canvas,useFrame} from '@react-three/fiber'
import {useMemo,useRef} from 'react'
import {Group,Vector3,MathUtils,MeshBasicMaterial} from 'three'
import District from '../heroes/District'
import MiniLohith from '@/components/MiniLohith'
import BlrStreet,{Block} from '@/components/BlrStreet'
import College from '@/components/College'
import Germany from '@/components/Germany'

import {Desk} from './Activities'
import ScooterRepair from '@/components/ScooterRepair'
import LabExperiment from '@/components/LabExperiment'

type Props={
  progress:{current:number}
  entry:{current:{t:number;cx:number;cy:number;unit:number;bx:number;by:number;height:number}}
}
const cityScale=5.4
const cityCentre=new Vector3(0,2.8*cityScale,-23)
const initialView=new Vector3(11,17.2,33).normalize()
const stops=[.16,.284,.432,.535,.643,.775,.94]
const depths=[1,-2,1,0,-2,1,-2]
const smooth=MathUtils.smoothstep
function route(p:number){
  for(let i=0;i<stops.length;i++){
    const stop=stops[i]
    const arrive=stop-(i===3?0:.018)
    const leave=i===6?1.1:stop+(i===3?0:.024)
    if(p<=leave){
      const from=i===0?.095:stops[i-1]+(i===4?0:.024)
      const t=smooth(p,from,arrive)
      const u=i-1+t
      // Step out onto the promenade to pass the equipment between visits.
      const z=MathUtils.lerp(depths[Math.max(0,i-1)],depths[i],smooth(t,.32,.89))
        +(i===0?0:1.75*smooth(t,0,.09)*(1-smooth(t,.42,.84)))
      return {i,x:i===0?4*u:12*u,z,lift:Math.sin(t*Math.PI),activity:i===3?0:smooth(p,arrive-.008,arrive+.012)*(1-smooth(p,leave-.01,leave+.008))}
    }
  }
  throw new Error('Invalid scroll progress')
}
function Journey({progress,entry}:Props){
  const boy=useRef<Group>(null!), street=useRef<Group>(null!)
  const point=useMemo(()=>new Vector3(),[])
  const actions=useMemo(()=>stops.map(()=>({current:0})),[])
  const action=useRef(0)
  const stride=useRef(0)
  const shadow=useRef<MeshBasicMaterial>(null!)
  const foot=useMemo(()=>new Vector3(),[])
  const target=useMemo(()=>new Vector3(),[])
  const direction=useMemo(()=>new Vector3(),[])
  useFrame(({camera,size})=>{
    const p=progress.current
    const {t,cx,cy,unit,bx,by,height}=entry.current
    const {i,x,z,lift,activity}=route(p)
    const walk=smooth(t,.24,.84)
    const follow=smooth(t,.54,1)
    action.current=activity
    actions.forEach((a,j)=>a.current=j===i?activity:0)
    street.current.position.set(-x-4,0,-z)
    street.current.children.forEach((g,j)=>{g.visible=Math.abs(j*12-x)<32 && (j<3 || t>=.96)})
    boy.current.visible=t>=.24 && (p<.48 || p>.607)
    const travel=Math.exp(-(((p-.535)/.043)**2))
    const focus=i===3?0:smooth(p,stops[i]-.044,stops[i]-.005)*(i===6?1:1-smooth(p,stops[i]+.012,stops[i]+.047))
    const span=11+lift*13+travel*5-focus*(i===2||i===6?5.9:4)
    const end=Math.min(size.width/4.9,size.height/span)
    const start=unit/cityScale
    camera.zoom=start*Math.pow(end/start,follow)
    direction.set(38+23*Math.sin(x*.26)-30*focus,30+48*lift+18*travel,51).normalize()
    direction.lerp(initialView,1-follow).normalize()
    camera.position.copy(direction).multiplyScalar(180)
    camera.lookAt(0,0,0)
    target.copy(cityCentre).lerp(point.set(-4,0,0),follow)
    camera.position.add(target)
    camera.translateX((size.width/2-cx)*(1-follow)/camera.zoom+(focus*(i===2||i===6?1.15:.65)+lift*1.5)*follow)
    camera.translateY(((cy-size.height/2)*(1-follow)+(.09+.084*focus)*size.height*follow)/camera.zoom)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    // Walk from the button to the near curb, then turn onto the workshop pavement.
    foot.set(-4-20*(1-walk),0,4*(1-walk))
    if(t<.84){
      point.copy(foot).project(camera)
      const dx=(bx-(point.x+1)*size.width/2)*(1-walk)
      const dy=((1-point.y)*size.height/2-by)*(1-walk)
      foot.add(target.set(dx,dy,0).applyQuaternion(camera.quaternion).divideScalar(camera.zoom))
      foot.addScaledVector(direction,25*(1-walk))
    }
    boy.current.position.copy(foot)
    const screenHeight=MathUtils.lerp(height*.76,Math.min(44,height*.61),walk)
    const ratio=Math.max(1,screenHeight/(1.7*camera.zoom))
    boy.current.scale.setScalar(MathUtils.lerp(ratio,1,smooth(t,.77,.98)))
    shadow.current.opacity=.2*smooth(t,.24,.31)*(1-smooth(t,.76,.86))
    boy.current.rotation.y=MathUtils.lerp(-.32,-Math.atan2(route(Math.min(p+.0001,1)).z-z,.022),walk)
    stride.current=p+(walk-1)*.174

  },-1)
  return <>
    <group position={[0,-.32,-23]} scale={cityScale}><District embedded/></group>
    <group ref={street}>
      {stops.map((t,i)=><group key={t} position={[i*12,0,depths[i]]}>
        {i!==3 && <Block at={[0,-.63,-2]} size={[12,.42,23]} color="#92b978"/>}
        {i!==3 && <group>
          <Block at={[.5,-.035,0]} size={[5,.06,2.7]} color={i<3?'#edc69b':'#b8cbcd'}/>
          {i===2?<ScooterRepair action={actions[i]}/>:i===6?<LabExperiment action={actions[i]}/>:<Desk stage={i} action={actions[i]}/>}
        </group>}
        <Block at={[0,-.17,-depths[i]]} size={[12,.33,5.5]} color={i<3?'#e9c296':'#d3d3ca'}/>
        <Block at={[0,-.16,6.9-depths[i]]} size={[12,.22,8.5]} color={i===3?'#547780':'#586370'}/>
        {i!==3 && <Block at={[0,-.32,-6]} size={[12,.56,9]} color="#92ba78"/>}
        {Array.from({length:6},(_,j)=><group key={j} position={[2*j-5,0,1.35-depths[i]]}>
          <Block at={[0,.01,1.42]} size={[1,.08,.17]} color={i<3?'#313845':'#ffffff'}/>
          <Block at={[0,-.035,4]} size={[1,.02,.09]} color="#fff6d8"/>
        </group>)}
        {i===0?<BlrStreet/>:i<3?<College stage={i}/>:i===3?null:<Germany stage={i-1}/>}
      </group>)}
    </group>
    <group ref={boy} position-x={-4}>
      <mesh rotation-x={-Math.PI/2} position-y={.006} scale={[.53,.28,1]}>
        <circleGeometry args={[1,24]}/>
        <meshBasicMaterial ref={shadow} transparent depthWrite={false} color="#344036"/>
      </mesh>
      <MiniLohith progress={progress} action={action} gait={stride}/></group>
  </>
}
export default function Walk(props:Props){
  return <Canvas orthographic shadows dpr={[1,1.5]} camera={{far:400}}>
    <hemisphereLight args={['#fffaf2','#b8c5d4',1.25]}/>
    <directionalLight position={[-38,65,30]} intensity={2.55} castShadow shadow-mapSize={[2048,2048]} shadow-camera-left={-62} shadow-camera-right={62} shadow-camera-top={62} shadow-camera-bottom={-62} shadow-camera-far={190} shadow-normalBias={.025}/>
    <Journey {...props}/>
  </Canvas>
}
