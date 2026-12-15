'use client'

import { useEffect, useMemo } from 'react'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const timber='#743e2b', cream='#ffe8bd', slate='#28394a', pane='#365869', brick='#bb472e'

// Bake the miniature into a single mesh, including the tiny facade details.
function build(german:boolean,mini=false){
  const parts:T.BufferGeometry[]=[]
  function place(shape:T.BufferGeometry, color:string,x:number,y:number,z:number){
    const g=shape.index ? shape.toNonIndexed() : shape
    if(shape!==g) shape.dispose()
    const tint=new T.Color(color)
    const rgb=new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3)
    for(let i=0;i<rgb.count;i++) rgb.setXYZ(i,tint.r,tint.g,tint.b)
    g.setAttribute('color',rgb)
    parts.push(g.translate(x,y,z))
  }
  function box(color:string,x:number,y:number,z:number,w:number,h:number,d:number,angle=0){
    place(new T.BoxGeometry(w,h,d).rotateZ(angle),color,x,y,z)
  }
  function round(color:string,x:number,y:number,z:number,r:number,h:number){
    place(new T.CylinderGeometry(r,r,h,12),color,x,y,z)
  }
  if(!mini){
  place(new RoundedBoxGeometry(22,.98,11,3,.48),'#ac805b',0,-.64,-.5)
  place(new RoundedBoxGeometry(21.99,.46,10.99,3,.23),german?'#81ac66':'#95b94e',0,-.23,-.5)
  box('#e5c99d',0,.03,1.6,21.45,.06,3.98)
  box('#505863',0,.067,1.6,21.45,.025,3.02)
  for(let x=-10;x<=10;x+=2) box(cream,x,.086,1.6,.91,.013,.07)

  }
  function tree(x:number,z:number,h:number,palm=false){
    round(timber,x,h/2,z,.095,h)
    if(palm){
      for(let i=0;i<8;i++){
        const angle=i*Math.PI/4, dy=i%2?.22:-.09
        const leaf=new T.OctahedronGeometry(1).scale(.81,.14,.26).rotateZ(dy)
          .translate(.65,dy*.6,0).rotateY(angle)
        place(leaf,i%2?'#6bae35':'#228054',x,h,z)
      }
      for(const s of [-1,1]) round('#bf7526',x+s*.14,h-.16,z+.08,.12,.24)
    }else{
      place(new T.DodecahedronGeometry(.68).scale(1,1.32,1),german?(x>0?'#de6731':'#f4ac23'):'#498435',x,h,z)
    }
  }
  function gable(x:number,y:number,z:number,w:number,h:number,d:number,color:string){
    const roof=new T.BoxGeometry(w,h,d).toNonIndexed()
    const p=roof.attributes.position
    for(let i=0;i<p.count;i++) if(p.getY(i)>0) p.setX(i,p.getX(i)*.02)
    roof.computeVertexNormals()
    place(roof,color,x,y+h/2,z)
    for(const s of [-1,1]){
      box(brick,x+s*w/4,y+h/2,z,.13,Math.hypot(w/2,h)+.31,d+.16,s*Math.atan(w/(2*h)))
    }
  }
  function house(x:number,z:number,h:number,color:string){
    const front=z+1.16
    box(color,x,h/2,z,2.34,h,2.32)
    if(german){
      gable(x,h,z,2.4,1.6,2.37,color)
      box(timber,x,h,front+.04,2.4,.12,.12)
      box(pane,x,h+.53,front+.055,.38,.54,.07)
      box(timber,x,h*.51,front+.04,2.4,.11,.12)
      for(const s of [-1,1]){
        box(timber,x+s*1.08,h/2,front+.04,.12,h,.11)
        box(timber,x+s*.92,h+.21,front+.08,.1,.69,.09,s*.64)
        box(timber,x+s*.55,h*.29,front+.04,.09,h*.56,.1,s*.68)
      }
      box('#914d38',x+.73,h+1,z-.65,.27,1.26,.29)
    }else{
      for(const y of [h/2,h]){
        box(cream,x,y,z+.12,2.49,.13,2.78)
        box(cream,x,y+.19,front+.29,2.42,.36,.09)
      }
      round(slate,x+.45,h+.43,z,.47,.8)
      for(const y of [.16,.48,.79]) round('#596471',x+.45,h+y,z,.49,.065)
      box(cream,x-.64,h+.29,z-.19,.85,.55,1.05)
    }
    for(const s of [-1,1]){
      box(pane,x+s*.55,.63,front+.07,.49,.74,.09)
      box(pane,x+s*.52,h*.75,front+.07,.55,.66,.09)
      box(cream,x+s*.52,h*.75,front+.125,.05,.66,.035)
      box(pane,x+1.18,h*.75,z+s*.51,.05,.64,.58)
    }
    box(timber,x,.57,front+.12,.49,1.14,.08)
  }

  if(mini){
    if(german){
      house(-1.3,0,3.45,'#ffe3af')
      house(1.3,0,2.7,'#ffb785')
      tree(2.85,1.3,1.38)
    }else{
      house(-1.3,0,3.2,'#fa986c')
      house(1.3,0,2.55,'#55bcb8')
      tree(-2.55,1.35,3.2,true)
      tree(2.45,1.6,2.55,true)
    }
  }else{
  const colors=german?['#ffdb95','#ffa889','#fff3d9','#e9aa69']:['#f99964','#66c7c3','#f6ca4a','#efa694']
  for(let i=0;i<7;i++){
    const x=(i-3)*2.91
    if(german && i===3){
      box('#d7a171',0,1.51,-3.38,3.08,3.02,3.81)
      gable(0,3,-3.38,2.91,1.53,3.84,'#d7a171')
      for(const s of [-1,1]){
        const tx=s*1.05
        box('#e4b07c',tx,2.06,-1.48,1,4.12,1.24)
        for(const y of [2.65,4.1]) box(cream,tx,y,-1.48,1.14,.13,1.38)
        for(const dx of [-.19,.19]) box(slate,tx+dx,3.41,-.85,.19,.74,.06)
        place(new T.ConeGeometry(.98,1.78,4).rotateY(Math.PI/4),'#297572',tx,5.05,-1.48)
      }
      box(timber,0,.86,-1.43,.78,1.72,.24)
      place(new T.CylinderGeometry(.44,.44,.12,16).rotateX(Math.PI/2),cream,0,2.63,-1.43)
      box(timber,0,2.79,-1.35,.055,.32,.05)
      box(timber,.11,2.63,-1.35,.22,.05,.05)
      continue
    }
    house(x,-4.38,2.83+(i*7%5)*.32,colors[i%4])
    if(i%3!==1) house(x,-1.97,2.42+(i%3)*.32,colors[(i+1)%4])
    else tree(x,-1.5,2.78,!german)
  }
  for(const x of [-9.4,-5.3,3.4,8.4]) tree(x,4.1,1.15)
  for(const x of [-7.29,1.52,7.26]) tree(x,-.84,2.35,!german)

  for(const x of [-6,1,6]){
    const z=x===1?.84:2.29
    const color=german?(x===1?'#5886b6':'#de4834'):'#078553'
    box(color,x,.38,z,1.39,.42,.78)
    box(pane,x-.13,.73,z,1.03,.42,.72)
    box(german?color:'#ffb92a',x-.13,.96,z,1.13,.14,.82)
    box(german?color:'#ffb92a',x-.34,.75,z,.12,.45,.78)
    for(const s of [-1,1]){
      place(new T.CylinderGeometry(.18,.18,.81,10).rotateX(Math.PI/2),slate,x+s*.43,.26,z)
      box(cream,x+.71,.45,z+s*.24,.03,.11,.15)
    }
  }
  }
  const geometry=mergeGeometries(parts)
  parts.forEach(part=>part.dispose())
  return geometry
}

export default function Neighbourhood({german,mini=false}:{german:boolean;mini?:boolean}){
  const geometry=useMemo(()=>build(german,mini),[german,mini])
  useEffect(()=>()=>geometry.dispose(),[geometry])
  return <mesh geometry={geometry} castShadow receiveShadow><meshStandardMaterial vertexColors flatShading/></mesh>
}
