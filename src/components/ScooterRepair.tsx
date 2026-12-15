'use client'

import {useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import {MeshStandardMaterial, PointLight} from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const panel=new RoundedBoxGeometry(1,1,1,2,.19)
const red='#ee3828', rubber='#182131', metal='#bdccd3', amber='#ffb422'
function part(x:number,y:number,z:number,w:number,h:number,d:number,color:string){
  return <mesh geometry={panel} position={[x,y,z]} scale={[w,h,d]} castShadow>
    <meshStandardMaterial color={color}/>
  </mesh>
}

export default function ScooterRepair({action,parked=false}:{parked?:boolean;action:{current:number}}){
  const lamp=useRef<MeshStandardMaterial>(null!)
  const glow=useRef<PointLight>(null!)
  useFrame(({clock})=>{
    const active=action.current
    lamp.current.emissiveIntensity=active*3
    glow.current.intensity=active*(.42+.1*Math.sin(clock.elapsedTime*6))
  })
  return <group>
    {[.78,2.38].map(x=><group key={x} position={[x,.32,0]}>
      <mesh castShadow><torusGeometry args={[.23,.09,10,24]}/><meshStandardMaterial color={rubber}/></mesh>
      <mesh rotation-x={Math.PI/2}><cylinderGeometry args={[.17,.17,.12,20]}/><meshStandardMaterial color={metal}/></mesh>
      {part(0,0,.08,.14,.14,.08,rubber)}
    </group>)}
    {part(1.62,.42,0,1.6,.15,.49,red)}
    {part(1.59,.51,0,1.2,.07,.47,rubber)}
    {part(.89,.72,0,1.11,.43,.68,red)}
    {part(.85,.77,.345,.57,.047,.021,'#ffe0ac')}
    {part(.38,.85,0,.12,.12,.51,amber)}
    {part(.9,.95,0,1,.08,.67,rubber)}
    {part(.85,1,0,.84,.04,.58,'#058062')}
    {part(.84,1.04,0,.24,.05,.23,rubber)}
    {[-1,1].map(i=><group key={i}>
      {part(.84,1.045,.15*i,.24,.027,.035,metal)}
      {part(.61,1.045,.19*i,.09,.065,.08,amber)}
      {part(1.1,1.05,.14*i,.13,.07,.09,metal)}
    </group>)}
    <pointLight ref={glow} position={[.75,1.22,0]} color="#53ffb9" distance={.68}/>
    <group position={[1.37,parked?1.15:.98,0]} rotation-z={parked?Math.PI:1.25}>
      {part(.51,0,0,1.08,.16,.68,rubber)}
      {part(.51,.084,0,.81,.03,.5,'#405063')}
    </group>
    <group position={[2.23,.96,0]} rotation-z={.23}>
      {part(0,0,0,.13,1.32,.14,metal)}
      {part(0,-.015,0,.25,.81,.55,red)}
      {part(0,.62,0,.1,.11,.94,rubber)}
      {part(.07,.6,0,.32,.29,.48,red)}
      <mesh position={[.242,.6,0]} rotation-z={Math.PI/2}>
        <cylinderGeometry args={[.125,.125,.06,16]}/>
        <meshStandardMaterial ref={lamp} color="#ffeebc" emissive="#ffdf84"/>
      </mesh>
    </group>
    {part(2.41,.665,0,.6,.11,.27,red)}
    <group visible={!parked} position={[.52,0,.86]} rotation-y={.3}>
      {part(0,.11,0,.82,.22,.42,'#2268ae')}
      {part(0,.23,0,.76,.04,.37,rubber)}
      {part(-.18,.28,.08,.28,.09,.1,amber)}
      {part(.1,.28,.08,.31,.035,.035,metal)}
      {part(.04,.28,-.09,.42,.04,.055,metal)}
      {part(.24,.28,-.09,.1,.05,.14,metal)}
    </group>
  </group>
}
