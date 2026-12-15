'use client'

import { useEffect, useMemo } from 'react'
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const glass = '#255270', ivory = '#fff1ca', iron = '#30404b'
const campuses = [
  {name:'FAU', color:'#16498b'},
  {name:'NI', color:'#087753'},
  {name:'Fraunhofer', color:'#008579'},
]

// Bake each block into one vertex-coloured mesh, plus its street sign.
function buildCampus(stage:number) {
  const parts:T.BufferGeometry[] = []
  function piece(shape:T.BufferGeometry, color:string, x:number,y:number,z:number) {
    const g = shape.index ? shape.toNonIndexed() : shape
    if(g!==shape) shape.dispose()
    const rgb = new T.Color(color)
    const colors = new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3)
    for(let i=0;i<colors.count;i++) colors.setXYZ(i,rgb.r,rgb.g,rgb.b)
    g.setAttribute('color',colors)
    parts.push(g.translate(x,y,z))
  }
  function box(color:string,x:number,y:number,z:number,w:number,h:number,d:number) {
    piece(new T.BoxGeometry(w,h,d),color,x,y,z)
  }
  function tree(x:number,z:number, foliage:string) {
    box('#684530',x,1,z,.16,2,.16)
    piece(new T.DodecahedronGeometry(.86).scale(.86,1.42,.86),foliage,x,2.05,z)
    box('#968475',x,.21,z,1.05,.42,1.05)
    box('#738744',x,.44,z,.98,.09,.98)
  }
  box('#87a15c',0,.005,-5.5,12,.06,7)
  box('#c7bda8',0,.055,-3,3.6,.08,2)
  if(stage===3) {
    // Warm plaster, shutters, steep red roofs and a little clock turret.
    for(const i of [-1,0,1]){
      const x=i*3.56, height=i===0?5.3:4.65
      box(i===0?'#edb54e':'#e48558',x,height/2,-6.1,3.56,height,4.3)
      box(ivory,x,height,-6.1,3.65,.19,4.55)
      piece(new T.ConeGeometry(1,1,4).rotateY(Math.PI/4).scale(2.58,2,3.25),'#b93f2a',x,height+1,-6.1)
      for(const y of [1.42,3.65]) for(const dx of [-.86,.86]){
        if(!i && y<2) continue
        box(ivory,x+dx,y,-3.91,.92,1.58,.15)
        box(glass,x+dx,y,-3.81,.72,1.36,.08)
        box(ivory,x+dx,y,-3.75,.05,1.36,.05)
        box(ivory,x+dx,y+.22,-3.75,.76,.06,.05)
        for(const side of [-1,1]) box('#306153',x+dx+side*.59,y,-3.88,.24,1.43,.12)
        box(ivory,x+dx,y-.8,-3.79,1.09,.12,.33)
      }
    }
    box('#e8c879',0,6.91,-6.1,1.39,1.91,1.39)
    piece(new T.ConeGeometry(1.23,1.52,4).rotateY(Math.PI/4),'#356e69',0,8.58,-6.1)
    piece(new T.CylinderGeometry(.5,.5,.09,24).rotateX(Math.PI/2),ivory,0,7.18,-5.37)
    box(iron,0,7.36,-5.29,.045,.36,.03)
    box(iron,.14,7.18,-5.29,.32,.05,.03)
  } else {
    const lab=stage===5
    const accent=lab?'#00b0a2':'#79c947'
    for(const i of [-1,0,1]){
      const x=i*3.55, floors=lab?(i===1?4:3):(i===-1?4:2)
      const stone=lab?'#ebeee8':'#a75436'
      box(stone,x,floors*1.16,-6.14,3.54,2.32*floors,4.34)
      for(let j=0;j<floors;j++){
        const y=j*2.32+1.26
        box(lab?'#246a81':glass,x,y,-6.09,3.56,1.45,4.4)
        for(let k=-1;k<=1;k++) box(iron,x+k,y,-3.87,.064,1.45,.09)
        box(lab?'#eff6ef':iron,x,y+.77,-6.13,3.64,.15,4.91)
        if(i===1) for(let k=-1;k<=1;k++) box(iron,5.34,y,-6+k,.1,1.45,.065)
      }
      box(iron,x,floors*2.32+.21,-6,1.98,.5,1.42)
      for(const dx of [-.5,.5]) piece(new T.CylinderGeometry(.39,.39,.12,12),'#789199',x+dx,floors*2.32+.49,-6)
      if(i!==0) for(const dx of [-1.6,1.6]) box(accent,x+dx,floors*1.16,-3.72,.14,floors*2.32,.39)
    }
    if(lab) {
      for(let i=0;i<7;i++) box(i%2?accent:ivory,5.55,4.65,-4.45-i*.61,.48,9.3,.1)
    } else {
      box(iron,-3.55,10.54,-7,.09,2.7,.09)
      for(const y of [10,10.8,11.6]) box('#ffb54a',-3.55,y,-7,1.68,.08,.09)
    }
  }
  box(iron,0,1.23,-3.75,2.3,2.4,.45)
  for(const s of [-1,1]){
    box('#44728b',s*.55,1.2,-3.49,.98,2.13,.1)
    box(ivory,s*.14,1.16,-3.41,.05,.47,.08)
    tree(s*4.98,-2.89,stage===3?'#efa332':stage===4?'#b6442c':'#5e994f')
    box(iron,s*1.58,1.3,-3.22,.11,2.6,.11)
  }
  box(iron,0,2.57,-3.48,3.44,.19,1.35)
  const merged=mergeGeometries(parts)
  parts.forEach(g=>g.dispose())
  return merged
}

function Plaque({stage}:{stage:number}) {
  const texture=useMemo(()=>{
    const {name,color}=campuses[stage-3]
    const canvas=document.createElement('canvas')
    canvas.width=512
    canvas.height=128
    const ctx=canvas.getContext('2d')!
    ctx.fillStyle=color
    ctx.fillRect(0,0,512,128)
    ctx.font='bold 88px Arial'
    ctx.fillStyle='#fff'
    ctx.textAlign='center'
    ctx.fillText(name,256,95,468)
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace
    return map
  },[stage])
  useEffect(()=>()=>texture.dispose(),[texture])
  return <mesh position={[0,2.61,-2.79]}>
    <planeGeometry args={[3.44,.86]}/><meshBasicMaterial map={texture}/>
  </mesh>
}

export default function Germany({stage}:{stage:number}){
  const geometry=useMemo(()=>buildCampus(stage),[stage])
  useEffect(()=>()=>geometry.dispose(),[geometry])
  return <group>
    <mesh geometry={geometry} castShadow receiveShadow><meshStandardMaterial vertexColors flatShading/></mesh>
    <Plaque stage={stage}/>
  </group>
}
