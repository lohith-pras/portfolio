import {useMemo} from 'react'
import {CanvasTexture, SRGBColorSpace} from 'three'

const ivory='#ffedce', ink='#203746', mango='#ffad27', blue='#167aa0'
function box(x:number,y:number,z:number,w:number,h:number,d:number,color:string){
  return <mesh position={[x,y,z]} castShadow receiveShadow>
    <boxGeometry args={[w,h,d]}/><meshStandardMaterial color={color}/>
  </mesh>
}

function Sign({label}:{label:string}){
  const texture=useMemo(()=>{
    const c=document.createElement('canvas')
    c.width=768
    c.height=128
    const ctx=c.getContext('2d')!
    ctx.fillStyle=ink
    ctx.fillRect(0,0,c.width,c.height)
    ctx.fillStyle=ivory
    ctx.font='bold 68px sans-serif'
    ctx.textAlign='center'
    ctx.fillText(label,384,88)
    const map=new CanvasTexture(c)
    map.colorSpace=SRGBColorSpace
    return map
  },[label])
  return <mesh><planeGeometry args={[4.5,.75]}/><meshBasicMaterial map={texture}/></mesh>
}

function PU(){
  return <>
    {box(0,2.8,-6.5,11.4,5.6,4.4,'#cf644b')}
    {[0,2.8,5.6].map(y=><group key={y} position-y={y}>
      {box(0,.1,-6,11.8,.2,5.7,ivory)}
      {y<5 && [-4.5,-1.5,1.5,4.5].map(x=><group key={x} position-x={x}>
        {box(0,1.35,-4.29,1.85,2.1,.1,'#285665')}
        {box(0,1.35,-4.19,.09,2.1,.1,ivory)}
        {box(0,1.96,-4.19,1.85,.09,.1,ivory)}
        {box(x>0?-.95:.95,1.43,-3.45,.33,2.8,.42,ivory)}
      </group>)}
    </group>)}
    {box(0,3.38,-3.28,11.6,.69,.2,'#d76944')}
    {box(0,3.75,-3.28,11.7,.11,.31,ivory)}
    {box(0,2.85,-2.94,4.8,.9,.53,mango)}
    <group position={[0,2.85,-2.66]}><Sign label="P U   COLLEGE"/></group>
    {[-1,1].map(i=><group key={i} position-x={i*4.1}>
      {box(0,.28,-2.55,3,.56,.85,'#ac5842')}
      {[-.85,0,.85].map(x=><mesh key={x} position={[x,.78,-2.56]} castShadow>
        <dodecahedronGeometry args={[.53]}/><meshStandardMaterial flatShading color={x?'#60884e':'#92b451'}/>
      </mesh>)}
    </group>)}
  </>
}

function Workshop(){
  return <>
    {box(0,3.5,-6.72,11.5,7,4.3,blue)}
    {[4.34,6.12].map(y=><group key={y} position-y={y}>
      {box(0,0,-4.52,11.34,1.38,.14,'#274760')}
      {box(0,.81,-6.51,11.8,.16,4.89,'#c5d8dd')}
      {[-5,-3,-1,1,3,5].map(x=><group key={x}>{box(x,0,-4.4,.12,1.5,.22,'#87b5cf')}</group>)}
    </group>)}
    {box(0,1.54,-4.55,10.6,3.08,.18,ink)}
    {[-5.4,0,5.4].map(x=><group key={x}>{box(x,1.56,-4.09,.45,3.12,1.26,mango)}</group>)}
    {box(0,3.15,-4.14,11.6,.22,2.3,mango)}
    {box(-2.7,1.5,-3.6,4.93,3,.14,'#69818c')}
    {[.5,1,1.5,2,2.5].map(y=><group key={y}>{box(-2.7,y,-3.48,4.9,.053,.11,ink)}</group>)}
    <group position={[-2.7,2.1,-3.39]}><Sign label="ENGINEERING"/></group>
    {box(2.7,2.8,-3.86,3.8,.09,.22,ivory)}
  </>
}

export default function College({stage}:{stage:number}){
  return <group>
    {box(0,-.08,-5.5,12,.15,7,stage===1?'#dec697':'#a4b5bb')}
    {stage===1?<PU/>:<Workshop/>}
  </group>
}
