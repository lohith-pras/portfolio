'use client'

import { useEffect, useMemo } from 'react'
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const stone='#d9cdb9', ivory='#ede6d5', brick='#a65c42', glass='#486574', steel='#48545a'
function district(embedded:boolean){
  const pieces:T.BufferGeometry[]=[]
  function put(shape:T.BufferGeometry,c:string,x:number,y:number,z:number){
    const g=shape.index?shape.toNonIndexed():shape
    if(shape!==g) shape.dispose()
    const rgb=new T.Color(c)
    const tint=new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3)
    for(let i=0;i<tint.count;i++) tint.setXYZ(i,rgb.r,rgb.g,rgb.b)
    g.setAttribute('color',tint)
    pieces.push(g.translate(x,y,z))
  }
  function box(c:string,x:number,y:number,z:number,w:number,h:number,d:number){
    put(new T.BoxGeometry(w,h,d),c,x,y,z)
  }
  function disc(c:string,x:number,y:number,z:number,r:number,h:number){
    put(new T.CylinderGeometry(r,r,h,14),c,x,y,z)
  }
  function mast(x:number,y:number,z:number){
    for(const side of [-1,1]){
      put(new T.CylinderGeometry(.014,.025,2.1,6).rotateZ(side*.074),steel,x+side*.107,y+1.05,z)
      box(ivory,x+.15*side,y+1.82,z,.089,.43,.115)
      for(let i=0;i<6;i++){
        put(new T.BoxGeometry(.018,.41-i*.013,.02).rotateZ(side*(.83-i*.094)),steel,x,y+.17+i*.3,z)
      }
    }
    disc(steel,x,y+1.32,z,.023,2.64)
    disc('#ec5f38',x,y+2.64,z,.046,.081)
    disc(stone,x,y+.11,z,.29,.22)
  }
  function office(x:number,z:number,w:number,d:number,floors:number,c:string,vertical=false){
    const h=floors*.49
    box('#b9b5a9',x,.055,z,w+.27,.11,d+.27)
    box(vertical?'#527582':glass,x,h/2,z,w,h,d)
    for(let i=1;i<=floors;i++){
      box(c,x,i*.49,z,w+.095,vertical?.062:.157,d+.095)
    }
    for(const side of [-1,1]){
      for(let j=0;j<=6;j++){
        const face=vertical?c:steel, size=vertical?.058:.026
        box(face,x+w*(j/6-.5),h/2,z+side*d/2,size,h,.124)
        box(face,x+side*w/2,h/2,z+d*(j/6-.5),.124,h,size)
      }
      box(c,x+side*(w/2-.13),h/2,z+d/2,.21,h,.14)
    }
    box(steel,x,h+.056,z,w-.1,.071,d-.1)
    box(c,x,h+.119,z,w-.18,.079,d-.18)
    box(stone,x-.18,h+.304,z-.18,w*.48,.31,d*.46)
    for(let k=0;k<3;k++){
      box(steel,x-.18,h+.465,z-.3+k*.118,w*.37,.025,.067)
    }
    if(vertical){
      for(const s of [-1,1]){
        disc(steel,x+s*.22,h+.275,z+.43,.172,.23)
        disc('#829498',x+s*.22,h+.401,z+.43,.13,.03)
      }
    }else{
      disc('#31383c',x+.32,h+.394,z+.29,.25,.5)
      for(let i=0;i<3;i++) disc(steel,x+.32,h+.218+i*.173,z+.29,.266,.032)
    }
    box(c,x,.58,z+d/2+.15,w*.55,.068,.46)
  }
  function gable(x:number,z:number,h:number,c:string){
    const w=1.18
    box(c,x,h/2,z,w,h,1.47)
    const roof=new T.BoxGeometry(w,.96,1.47).toNonIndexed()
    const pos=roof.attributes.position
    for(let i=0;i<pos.count;i++) if(pos.getY(i)>0) pos.setX(i,0)
    roof.computeVertexNormals()
    put(roof,c,x,h+.48,z)
    for(const s of [-1,1]){
      put(new T.BoxGeometry(.067,1.23,1.59).rotateZ(s*.55),brick,x+s*.308,h+.47,z)
      box('#7a4639',x+s*.549,h/2,z+.74,.055,h,.053)
      for(let j=0;j<4;j++){
        box(glass,x+s*.266,h*(j+.51)/4,z+.746,.199,h*.136,.045)
        box('#86624f',x,h*j/4,z+.741,w,.045,.06)
      }
    }
    box(glass,x,h+.265,z+.749,.162,.24,.041)
    box('#906856',x-.37,h+.76,z-.37,.149,.56,.17)
  }
  function palm(x:number,z:number,h:number){
    disc('#85674b',x,h/2,z,.047,h)
    for(let i=0;i<9;i++){
      const angle=2*Math.PI*i/9
      const leaf=new T.OctahedronGeometry(.5).scale(1.05,.075,.26)
        .rotateZ(i%2?.28:-.24).translate(.41,0,0).rotateY(angle)
      put(leaf,i%2?'#61764a':'#415f49',x,h,z)
    }
  }
  // Uneven heights preserve the gaps between blocks when seen from above.
  office(-5.89,-2.56,1.74,1.84,10,stone)
  office(-3.34,-2.8,2.28,2.04,15,ivory,true)
  office(-.72,-2.63,1.91,2.19,12,brick)
  mast(-.91,6.34,-2.71)
  office(1.87,-2.74,2.09,2.31,17,'#96adb4',true)
  office(4.18,-2.54,1.66,1.91,11,stone,true)
  office(6.31,-2.37,1.59,1.67,13,ivory)
  office(-6.38,.12,1.99,1.87,7,brick,true)
  office(-3.58,.14,2.13,2.19,8,stone)
  office(.48,.06,1.95,1.97,9,ivory,true)
  office(3.41,.01,2.22,1.8,7,brick)
  office(6.26,.27,1.85,1.88,8,stone,true)
  office(-5.69,2.88,2.04,1.59,5,ivory)
  if(!embedded){
  office(-2.9,2.78,1.85,1.63,6,stone,true)
  ;[ivory,'#d9ae83',stone,'#c78365'].forEach((c,i)=>gable(.14+i*1.28,2.68,2.08+[.17,.62,.05,.4][i],c))
  }else{
    gable(3.65,2.68,2.55,ivory)
    gable(4.93,2.68,2.27,brick)
  }
  office(6.37,2.73,1.66,1.55,5,ivory)
  if(!embedded) palm(-1.52,2.06,2.9)
  if(!embedded) palm(-1.11,3.38,2.23)
  palm(-1.68,-.41,3.29)
  for(const x of [-5.07,-4.28,-2.15,1.93,4.98,5.41]){
    if(embedded && Math.abs(x)<4.9) continue
    const z=x===5.41?1.95:3.66
    disc('#75634d',x,.37,z,.052,.74)
    put(new T.DodecahedronGeometry(.37).scale(.91,1.37,.95),x>0?'#768258':'#526b50',x,.94,z)
  }
  const geometry=mergeGeometries(pieces)
  pieces.forEach(g=>g.dispose())
  return geometry
}

export default function Blocks({embedded=false}:{embedded?:boolean}){
  const geometry=useMemo(()=>district(embedded),[embedded])
  useEffect(()=>()=>geometry.dispose(),[geometry])
  return <mesh geometry={geometry} castShadow receiveShadow><meshStandardMaterial vertexColors flatShading roughness={.77}/></mesh>
}
