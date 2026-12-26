import * as T from 'three'

// The Delta X KIX+, traced from its side view and left in plain white and black.
// Coordinates are pixels in that view, with the nose to the left.
type P=[number,number]
const scale=.0037,axle=1.125,size=.6
const base=new T.Vector3(-15.2,.35,11.91)
const at=([x,y]:P)=>new T.Vector2(-.5+(500-x)*scale,axle+(642-y)*scale)
/** World position of a point on the bike, so that lights, hands and feet can find it. */
export function onBike(x:number,y:number,z=0){
  const p=at([x,y])
  return new T.Vector3(p.x,p.y,z).multiplyScalar(size).add(base)
}
export const bikeSize=size
function shape(points:T.Vector2[],depth:number,bevel:number){
  // Pull the outline in by the bevel, so that rounding an edge does not make the panel bigger.
  const middle=points.reduce((a,b)=>a.add(b),new T.Vector2()).divideScalar(points.length)
  const reach=Math.max(...points.map(p=>p.distanceTo(middle)))
  const inner=points.map(p=>p.clone().sub(middle).multiplyScalar(1-bevel/reach).add(middle))
  const geometry=new T.ExtrudeGeometry(new T.Shape(inner),{depth:depth-2*bevel,bevelSize:bevel,bevelThickness:bevel,bevelSegments:4})
  return geometry.translate(0,0,bevel-depth/2)
}
const paint=(color:number,metalness:number,roughness:number)=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide})
const cream=()=>paint(0xf4f2ee,.02,.34)
/** The white cap at the foot of the column slides up, because the lock goes in below it. */
export const lockSpot=onBike(322,374)
export function cap(){
  const mesh=new T.Mesh(shape(([[292,308],[344,310],[366,342],[270,342]] as P[]).map(at),.3,.03),cream())
  mesh.scale.setScalar(size)
  const up=onBike(322,72).sub(onBike(288,270)).normalize().multiplyScalar(.34)
  /** `open` runs from 0 to 1. */
  return {mesh,slide(open:number){mesh.position.copy(base).addScaledVector(up,open)}}
}

export function kix(){
  const bike=new T.Group()
  bike.position.copy(base)
  bike.scale.setScalar(size)
  const frame=paint(0x36363e,.3,.42),plastic=paint(0x1f1f24,.05,.62),rubber=paint(0x17171a,0,.92),leather=paint(0x26262b,0,.7)
  const white=cream(),alloy=paint(0x5a5a64,.45,.4),silver=paint(0xcfcfd4,.75,.3),red=paint(0xcf3a30,.05,.5)
  const tread=paint(0x3c3c42,0,.95),lamp=new T.MeshBasicMaterial({color:0xb8241c})
  function add(geometry:T.BufferGeometry,material:T.Material,p:P=[0,0],z=0){
    const mesh=new T.Mesh(geometry,material),{x,y}=at(p)
    mesh.position.set(x,y,z)
    bike.add(mesh)
    return mesh
  }
  function panel(material:T.Material,depth:number,points:P[],bevel=.03,smooth=false){
    const outline=smooth?new T.SplineCurve([...points,points[0]].map(at)).getPoints(points.length*6).slice(0,-1):points.map(at)
    bike.add(new T.Mesh(shape(outline,depth,bevel),material))
  }
  function tube(material:T.Material,r:number,from:P,to:P,z:number,z2=z,r2=r){
    const a=at(from),b=at(to)
    const start=new T.Vector3(a.x,a.y,z),line=new T.Vector3(b.x,b.y,z2).sub(start)
    const mesh=new T.Mesh(new T.CylinderGeometry(r2,r,line.length(),14),material)
    mesh.position.copy(start).addScaledVector(line,.5)
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),line.normalize())
    bike.add(mesh)
  }
  const pair=(material:T.Material,r:number,from:P,to:P,z:number,r2=r)=>{tube(material,r,from,to,z,z,r2);tube(material,r,from,to,-z,-z,r2)}
  function bend(material:T.Material,r:number,points:[number,number,number][]){
    const curve=new T.CatmullRomCurve3(points.map(([x,y,z])=>{const p=at([x,y]);return new T.Vector3(p.x,p.y,z)}))
    bike.add(new T.Mesh(new T.TubeGeometry(curve,points.length*8,r,8),material))
  }
  // A mudguard is an open half tube that follows the tyre.
  function guard(hub:P,from:number,to:number){
    const r=.53,wide=.145,tall=.075,n=30,m=10
    const position:number[]=[],index:number[]=[]
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const a=T.MathUtils.degToRad(T.MathUtils.lerp(from,to,i/n)),b=(j/m-.5)*Math.PI*1.12
      const radius=r+tall*Math.cos(b)-(Math.abs(b)>1.5?.05:0)
      position.push(Math.cos(a)*radius,Math.sin(a)*radius,wide*Math.sin(b))
      const k=i*(m+1)+j
      if(i&&j)index.push(k-m-2,k-1,k-m-1,k-m-1,k-1,k)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(position,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(position.length/3*2),2))
    g.setIndex(index);g.computeVertexNormals()
    add(g,plastic,hub)
  }
  const block=new T.BoxGeometry(1,1,1)
  const front:P=[180,642],rear:P=[820,642]
  for(const hub of [front,rear]){
    add(new T.TorusGeometry(.432,.085,16,56),rubber,hub).scale.z=1.15
    for(let i=0;i<44;i++)for(const [z,lift] of [[-.055,-.012],[0,0],[.055,-.012]]){
      const a=(i+(z?.5:0))/44*Math.PI*2,r=.514+lift
      const knob=add(block,tread,hub,z)
      knob.scale.set(.018,.043,.042);knob.position.x+=Math.cos(a)*r;knob.position.y+=Math.sin(a)*r;knob.rotation.z=a
    }
    const band=add(new T.CylinderGeometry(.362,.362,.12,48,1,true),alloy,hub);band.rotation.x=Math.PI/2
    for(const z of [-.06,.06])add(new T.TorusGeometry(.355,.014,8,48),alloy,hub,z)
    // Five split spokes.
    for(let i=0;i<5;i++)for(const s of [-1,1]){
      const a=i*Math.PI*.4+.3,spoke=add(block,alloy,hub)
      const inner=new T.Vector2(Math.cos(a+s*.3),Math.sin(a+s*.3)).multiplyScalar(.07)
      const outer=new T.Vector2(Math.cos(a+s*.17),Math.sin(a+s*.17)).multiplyScalar(.355)
      const line=outer.clone().sub(inner)
      spoke.scale.set(line.length(),.03,.05)
      spoke.position.x+=(inner.x+outer.x)/2;spoke.position.y+=(inner.y+outer.y)/2
      spoke.rotation.z=line.angle()
    }
    // Vented brake discs on both sides, seen from either pavement.
    for(const z of [-.085,.085]){
      add(new T.RingGeometry(.125,.19,40),silver,hub,z)
      for(let i=0;i<6;i++){
        const a=i*Math.PI/3,arm=add(block,silver,hub,z)
        arm.scale.set(.1,.02,.008);arm.position.x+=Math.cos(a)*.09;arm.position.y+=Math.sin(a)*.09;arm.rotation.z=a+.35
      }
    }
    add(new T.CylinderGeometry(hub===rear?.085:.05,hub===rear?.085:.05,.17,24),alloy,hub).rotation.x=Math.PI/2
    add(new T.CylinderGeometry(.022,.022,.36,12),silver,hub).rotation.x=Math.PI/2
  }
  guard(front,38,197);guard(rear,82,188)
  // Fork: thick upper legs, a short bright slider, then the lowers.
  for(const z of [-.17,.17]){
    tube(frame,.047,[246,376],[204,532],z)
    tube(silver,.03,[204,532],[195,566],z)
    tube(frame,.04,[196,562],[177,640],z,z,.046)
    add(new T.CylinderGeometry(.052,.052,.07,16),frame,front,z).rotation.x=Math.PI/2
  }
  panel(frame,.44,[[232,360],[268,366],[262,392],[226,386]],.015)
  panel(frame,.09,[[165,592],[196,592],[204,622],[174,626]],.012)
  // Headlight in its white bezel.
  panel(plastic,.27,[[222,330],[262,332],[268,372],[218,366]],.03)
  panel(white,.25,[[207,333],[222,330],[219,368],[203,364]],.028)
  // Steering column with a collar, a white cap and the display.
  panel(frame,.15,[[270,335],[288,270],[322,72],[372,84],[352,200],[326,335]],.035)
  panel(plastic,.2,[[276,268],[318,274],[304,338],[260,336]],.03)
  panel(white,.16,[[312,60],[384,80],[378,96],[306,78]],.012)
  panel(plastic,.13,[[318,54],[380,72],[377,82],[314,64]],.008)
  // Handlebar, grips, brake levers and their cables.
  tube(frame,.026,[320,92],[320,92.01],-.5,.5)
  for(const s of [-1,1]){
    tube(rubber,.042,[320,92],[322,93],s*.3,s*.52)
    for(let i=0;i<5;i++)tube(plastic,.046,[320,92],[320,92.01],s*(.33+i*.04),s*(.342+i*.04))
    tube(plastic,.05,[320,92],[320,92.01],s*.29,s*.303)
    tube(frame,.034,[318,92],[318,92.01],s*.225,s*.275)
    bend(plastic,.014,[[314,92,s*.24],[300,96,s*.27],[292,100,s*.33]])
    bend(red,.016,[[292,100,s*.33],[290,102,s*.4],[296,103,s*.46]])
    add(new T.SphereGeometry(.022,12,8),plastic,[297,103],s*.475)
    bend(plastic,.008,[[312,94,s*.23],[262,112,s*.19],[238,230,s*.15],[250,350,s*.2],[232,470,s*.2],[196,590,s*.16]])
  }
  // Leg shield: a faceted white shell. Its raised cap is a part of its own.
  panel(white,.36,[[240,344],[352,344],[374,384],[406,536],[388,542],[296,436],[258,380]],.035)
  panel(plastic,.31,[[248,336],[356,336],[374,376],[362,384],[290,356]],.012)
  panel(white,.27,[[352,470],[398,520],[420,604],[388,622],[362,560]],.03)
  panel(plastic,.25,[[302,440],[354,470],[388,640],[338,652]],.02)
  panel(white,.2,[[316,566],[342,560],[352,640],[372,664],[352,672],[326,640]],.03)
  pair(frame,.032,[300,420],[372,655],.16)
  // Floor with its grip pattern, on two frame rails.
  panel(plastic,.46,[[384,610],[606,600],[640,584],[646,600],[626,624],[384,634]],.012)
  for(let i=0;i<9;i++)for(let j=0;j<6;j++){
    const mark=add(block,alloy,[404+i*22,606-i*.95],(j-2.5)*.068)
    mark.scale.set(.034,.008,.011);mark.rotation.y=(i+j)%2?.75:-.75
  }
  pair(frame,.036,[352,656],[630,640],.21)
  panel(frame,.4,[[356,640],[620,628],[612,664],[372,680]],.02)
  // White tail, storage box and the seat.
  panel(plastic,.33,[[616,470],[690,402],[790,352],[800,440],[764,502],[634,514]],.035)
  panel(white,.37,[[544,376],[650,346],[690,316],[800,300],[834,316],[800,346],[782,362],[692,410],[630,456],[594,526],[572,526],[550,430]],.035)
  panel(leather,.4,[[532,352],[552,318],[578,296],[640,286],[720,274],[790,262],[812,276],[806,296],[730,312],[684,322],[650,350],[560,372]],.07,true)
  bend(frame,.02,[[772,276,.17],[792,244,.16],[812,246,.15],[814,250,0],[812,246,-.15],[792,244,-.16],[772,276,-.17]])
  panel(lamp,.12,[[826,312],[838,314],[832,324],[820,326]],.008)
  // Rear frame, spring and swingarm.
  pair(frame,.032,[802,356],[626,630],.17)
  pair(frame,.026,[640,512],[716,466],.17)
  pair(frame,.028,[588,516],[566,618],.15)
  bend(frame,.013,[[588,516,.15],[640,512,.17],[700,506,.17]])
  tube(silver,.017,[612,528],[686,598],0)
  const coil=Array.from({length:49},(_,i)=>{
    const a=i/48*Math.PI*14,x=618+i/48*58,y=534+i/48*54
    return [x+Math.cos(a)*9.6,y-Math.cos(a)*10,Math.sin(a)*.052] as [number,number,number]
  })
  bend(plastic,.012,coil)
  for(const z of [-.16,.16])panel2(z)
  function panel2(z:number){
    const g=new T.ExtrudeGeometry(new T.Shape(([[628,612],[700,612],[832,626],[842,642],[832,656],[690,646],[628,642]] as P[]).map(at)),{depth:.035,bevelSize:.01,bevelThickness:.01,bevelSegments:2})
    g.translate(0,0,z-.0175)
    bike.add(new T.Mesh(g,frame))
  }
  panel(alloy,.26,[[768,600],[806,596],[812,626],[776,630]],.015)
  pair(frame,.02,[834,630],[912,556],.15)
  return bike
}
