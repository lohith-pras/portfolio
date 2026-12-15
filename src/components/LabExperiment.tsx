'use client'

import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CanvasTexture, Group, MathUtils, SRGBColorSpace } from 'three'

type Point = [number,number,number]
const graphite = '#233140', mint = '#00a995', silver = '#c3d4d6'

function Box({at,size,color}: {at:Point;size:Point;color:string}){
  return <mesh position={at} castShadow receiveShadow>
    <boxGeometry args={size}/><meshStandardMaterial color={color}/>
  </mesh>
}

// Each edge produces opposite polarity events as the target crosses the sensor.
function drawEvents(ctx:CanvasRenderingContext2D, phase:number, live:boolean){
  ctx.fillStyle='#071723'
  ctx.fillRect(0,0,384,216)
  ctx.fillStyle='#274251'
  for(let x=8;x<384;x+=16) for(let y=40;y<216;y+=16) ctx.fillRect(x,y,2,2)
  ctx.fillStyle=live?'#54ffcd':'#859495'
  ctx.font='bold 22px monospace'
  ctx.fillText(live?'● LIVE':'○ IDLE',12,25)
  ctx.fillStyle='#f1f9ff'
  ctx.fillText('EVENTS',290,25)
  if(!live) return
  for(let i=5;i>=0;i--){
    const t=phase-i*.068
    const x=192+121*Math.sin(t)
    ctx.globalAlpha=Math.abs(Math.cos(t))**.45*(1-i*.16)
    for(let j=-8;j<=8;j++){
      const dx=Math.round(Math.sqrt(81-j*j))*5
      for(const side of [-1,1]){
        ctx.fillStyle=side*Math.cos(t)>0?'#ff6144':'#47f6ff'
        ctx.fillRect(Math.round(x/5)*5+side*dx,120+j*5,5,5)
      }
    }
  }
  ctx.globalAlpha=1
}

export default function LabExperiment({action}:{action:{current:number}}){
  const target=useRef<Group>(null)
  const phase=useRef(0)
  const previousFrame=useRef(-1)
  const {ctx,texture}=useMemo(()=>{
    const canvas=document.createElement('canvas')
    canvas.width=384
    canvas.height=216
    const ctx=canvas.getContext('2d')!
    drawEvents(ctx,0,false)
    const texture=new CanvasTexture(canvas)
    texture.colorSpace=SRGBColorSpace
    return {ctx,texture}
  },[])
  useEffect(()=>()=>texture.dispose(),[texture])
  useFrame((_,dt)=>{
    const power=MathUtils.smoothstep(action.current,.08,.65)
    if(!power && previousFrame.current===-1) return
    phase.current=power?phase.current+Math.min(dt,.06)*2.6*power:0
    target.current!.position.x=1.8+.5*Math.sin(phase.current)
    const frame=power?Math.floor(phase.current*12):-1
    if(frame!==previousFrame.current){
      drawEvents(ctx,phase.current,power>0)
      texture.needsUpdate=true
      previousFrame.current=frame
    }
  })
  return <group>
    {/* Table and compact keyboard under the operator's hands */}
    {[-1,1].map(s=><group key={s} position-x={1.65+s*.97}>
      <Box at={[0,.05,-.59]} size={[.11,.1,1.72]} color={graphite}/>
      <Box at={[0,.51,-.75]} size={[.1,.91,.16]} color={silver}/>
      <Box at={[0,.91,-.59]} size={[.12,.1,1.72]} color={graphite}/>
    </group>)}
    <Box at={[1.65,.95,-.63]} size={[2.32,.1,2.02]} color="#cc9b64"/>
    <Box at={[1.65,1.004,-.63]} size={[2.28,.009,1.98]} color="#e7e9de"/>
    <Box at={[.68,1.03,-.05]} size={[.39,.05,.81]} color={graphite}/>
    {[.56,.64,.72,.8].map(x=><Box key={x} at={[x,1.062,-.05]} size={[.055,.018,.72]} color={silver}/>)}
    {/* Motion display */}
    <group position={[1.48,1,-1.36]} rotation-y={.19}>
      <Box at={[0,.026,0]} size={[.63,.05,.32]} color={graphite}/>
      <Box at={[0,.27,0]} size={[.12,.49,.09]} color={silver}/>
      <group position={[0,.99,0]} rotation-x={-.18}>
        <Box at={[0,0,0]} size={[1.82,1.09,.105]} color={graphite}/>
        <mesh position-z={.054}>
          <planeGeometry args={[1.72,.968]}/><meshBasicMaterial map={texture} toneMapped={false}/>
        </mesh>
      </group>
    </group>
    {/* Camera looks down the table towards a ball on a linear stage */}
    <Box at={[1.8,1.055,-.66]} size={[1.43,.09,.2]} color={graphite}/>
    <Box at={[1.8,1.107,-.66]} size={[1.32,.027,.06]} color={silver}/>
    <group ref={target} position={[1.8,1.13,-.66]}>
      <Box at={[0,.01,0]} size={[.19,.057,.16]} color={mint}/>
      <Box at={[0,.11,0]} size={[.04,.17,.04]} color={graphite}/>
      <mesh position-y={.27} castShadow>
        <sphereGeometry args={[.139,16,12]}/><meshStandardMaterial color="#ff4224"/>
      </mesh>
    </group>
    <Box at={[1.8,1.05,.23]} size={[.44,.08,.26]} color={graphite}/>
    <Box at={[1.8,1.23,.23]} size={[.06,.36,.06]} color={silver}/>
    <Box at={[1.8,1.4,.23]} size={[.36,.24,.1]} color={mint}/>
    <Box at={[1.8,1.4,.29]} size={[.17,.16,.03]} color={graphite}/>
    <mesh position={[1.8,1.4,.09]} rotation-x={Math.PI/2}>
      <cylinderGeometry args={[.084,.084,.2,16]}/><meshStandardMaterial color={graphite}/>
    </mesh>
    <Box at={[2.41,1.04,.06]} size={[.47,.05,.5]} color="#08736e"/>
    <Box at={[2.41,1.09,.06]} size={[.27,.06,.26]} color={graphite}/>
    {[-1,1].map(s=><Box key={s} at={[2.41+s*.19,1.09,.06]} size={[.04,.066,.45]} color="#f5be49"/>)}
  </group>
}
