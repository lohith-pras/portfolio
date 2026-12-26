import * as T from 'three'
import {batch} from './Streets'

// A lap consists of four straights and four tangent quarter circles.
// The mesh, lane markings and wheels all use the same distance coordinate.
function circuit(left:number,right:number,back:number,front:number,r:number,bridge=false){
  const w=right-left-2*r,d=front-back-2*r,bend=Math.PI*r/2
  const length=2*(w+d)+4*bend
  function point(meters:number,offset=0){
    let s=T.MathUtils.euclideanModulo(meters,length)
    const half=length/2,reverse=s>=half
    if(reverse)s-=half
    const a=T.MathUtils.clamp((s-w)/r,0,Math.PI/2)
    const b=Math.max(0,(s-w-bend-d)/r)
    let x=left+r+Math.min(s,w)+(r+offset)*Math.sin(a)-(r+offset)*(1-Math.cos(b))
    let z=front-r+(r+offset)*Math.cos(a)-T.MathUtils.clamp(s-w-bend,0,d)-(r+offset)*Math.sin(b)
    if(reverse){x=left+right-x;z=front+back-z}
    // Only the east viaduct rises. It returns to street level before the junction.
    const y=bridge?2.9*T.MathUtils.smoothstep(x,7,27)*T.MathUtils.smoothstep(z,-17,4):.06
    return new T.Vector3(x,y,z)
  }
  return {length,point}
}

export function roads(){
  const belt=circuit(-30,32,-36.5,23.5,7,true)
  const track=circuit(2.7,26.2,6.5,17.45,5.475)
  const structure=new T.Group()
  const asphalt=new T.MeshStandardMaterial({color:0x1c1d25,roughness:.62})
  const paint=new T.MeshStandardMaterial({color:0xbcb9b1})
  const concrete=new T.MeshStandardMaterial({color:0x555560})
  const steel=new T.MeshStandardMaterial({color:0x898891,metalness:.32})
  const reflector=new T.MeshBasicMaterial({color:new T.Color(0xffc27a).multiplyScalar(2)})
  const cube=new T.BoxGeometry()
  function post(p:T.Vector3,width:number,low:number,height:number,mat:T.Material){
    const m=new T.Mesh(cube,mat)
    m.position.copy(p);m.position.y+=low+height/2
    m.scale.set(width,height,width);structure.add(m)
  }
  for(const lane of [belt,track]){
    const outer=lane===belt,half=outer?3:1.85
    const n=Math.ceil(lane.length*2),step=lane.length/n
    const junction=(p:T.Vector3)=>outer&&(
      (Math.abs(p.x+2.25)<2.4&&(p.z>19||p.z< -33))||
      (Math.abs(p.z+20.55)<3.2&&(p.x< -26||p.x>28))||
      (p.x< -26&&Math.abs(p.z-.8)<2.85))
    function strip(a:number,b:number,y:number,mat:T.Material,skip?:(p:T.Vector3,i:number)=>boolean,otherY=y){
      const vs:number[]=[],indices:number[]=[]
      for(let i=0;i<=n;i++){
        const p=lane.point(i*step,a),q=lane.point(i*step,b)
        vs.push(p.x,p.y+y,p.z,q.x,q.y+otherY,q.z)
        if(i===n||skip?.(p,i))continue
        const j=2*i
        indices.push(j,j+1,j+2,j+2,j+1,j+3)
      }
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(vs,3))
      g.setIndex(indices);g.computeVertexNormals()
      structure.add(new T.Mesh(g,mat))
    }
    strip(-half,half,0,asphalt)
    if(outer)strip(-.048,.048,.012,paint,(p,i)=>i%7>2||junction(p))
    for(const side of [-1,1]){
      const edge=side*half
      const skip=(p:T.Vector3)=>side<0&&junction(p)
      const stripe=edge-side*.27
      strip(stripe-.043,stripe+.043,.014,paint,skip)
      strip(edge-.08,edge+.08,.12,concrete,skip)
      strip(edge,edge,side===1?.12:-.26,concrete,skip,side===1?-.26:.12)
      strip(edge-.036,edge+.036,.52,steel,p=>p.y<.04)
      for(let i=0;i<n;i+=3){
        const p=lane.point(step*i,edge)
        if(skip(p))continue
        if(p.y>.04)post(p,.066,0,.52,steel)
        if(i%12===0)post(p,.115,p.y>.04?.52:.12,.069,reflector)
        if(i%24===0&&side===1&&outer){
          post(p,.085,0,2.8,steel);post(p,.14,2.8,.31,reflector)
        }
      }
    }
    if(outer)for(let i=0;i<n;i+=11){
      const p=lane.point(i*step)
      if(p.y>.25)post(p,.74,-p.y,p.y,concrete)
    }
  }
  return {belt,root:batch(structure)}
}
