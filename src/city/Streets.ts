import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {lived} from './look'

// Collapse immobile architecture into one draw per shared surface.
export function batch(source:T.Group){
  const result=new T.Group()
  const batches=new Map<T.Material,T.BufferGeometry[]>()
  source.updateMatrixWorld(true)
  const originals=new Set<T.BufferGeometry>()
  source.traverse(obj=>{
    if(!(obj instanceof T.Mesh))return
    if(Array.isArray(obj.material)||obj instanceof T.InstancedMesh){
      const clone=obj.clone()
      clone.matrix.copy(obj.matrixWorld)
      clone.matrixAutoUpdate=false
      result.add(clone)
      return
    }
    originals.add(obj.geometry)
    const g:T.BufferGeometry=obj.geometry.index?obj.geometry.toNonIndexed():obj.geometry.clone()
    g.applyMatrix4(obj.matrixWorld)
    if(!g.attributes.normal)g.computeVertexNormals()
    if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2))
    const list=batches.get(obj.material)||[]
    list.push(g)
    batches.set(obj.material,list)
  })
  for(const [mat,list] of batches){
    const mesh=new T.Mesh(mergeGeometries(list),mat)
    mesh.castShadow=mesh.receiveShadow=!mat.transparent
    result.add(mesh)
    list.forEach(g=>g.dispose())
  }
  originals.forEach(g=>g.dispose())
  return result
}

export function streets(){
  const group=new T.Group()
  let seed=724
  const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const metal=(color:string)=>new T.MeshStandardMaterial({color,roughness:.72,metalness:.15})
  const pavement=metal('#3d3d45'),curb=metal('#7a7674'),tar=metal('#1d1e26'),line=metal('#c9c5ba')
  tar.roughness=.62
  const black=metal('#1c1c24'),steel=metal('#42434c'),wood=metal('#6e5041')
  const foliage=['#1f2b27','#2c3a30','#3a4334','#54503a'].map(metal)
  for(const m of foliage){m.roughness=.85;m.metalness=0;m.side=T.DoubleSide}
  const light=new T.MeshBasicMaterial({color:new T.Color(0xffc27a).multiplyScalar(4)})
  // A leaf is one bent blade: two triangles folded along the middle.
  const box=new T.BoxGeometry(),leaf=new T.BufferGeometry()
  leaf.setAttribute('position',new T.Float32BufferAttribute([0,0,-1,.5,.22,0,0,0,1,0,0,-1,0,0,1,-.5,.22,0],3))
  leaf.computeVertexNormals()
  function block(m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,g:T.BufferGeometry=box){
    const part=new T.Mesh(g,m)
    part.scale.set(w,h,d);part.position.set(x,y,z);group.add(part)
    return part
  }
  block(black,1,-.8,-6.5,71,1.25,69)
  block(tar,1,-.106,-6.5,70.96,.14,68.96)
  // Continuous sidewalks, curb cuts and the crossing between the garage and lab.
  for(const [x,z,w,d] of [[-15.5,11.75,22,16.5],[-15.5,-9.8,22,15.6],[14.25,1.2,28.5,37.6],[-15.5,-28.3,22,9.6],[14.25,-28.3,28.5,9.6]]){
    block(curb,x,-.02,z,w,.06,d)
    block(pavement,x,0,z,w-.22,.06,d-.22)
    for(let i=1;i<w;i+=1.4)block(steel,x-w/2+i,.032,z,.018,.005,d-.22)
    for(let i=1;i<d;i+=1.4)block(steel,x,.033,z-d/2+i,w-.22,.005,.017)
  }
  // Both through streets terminate at the perimeter lanes. Keep junctions clear.
  for(let i=-25;i<-5;i+=3)block(line,i,-.03,.8,1.3,.012,.08)
  for(let i=-25;i<29;i+=3)if(Math.abs(i+2.25)>3)block(line,i,-.03,-20.55,1.4,.012,.08)
  for(let i=-32;i<20;i+=2.7)if(Math.abs(i+20.55)>3.5&&Math.abs(i-.8)>3)block(line,-2.25,-.03,i,.09,.012,1.4)
  for(let i=0;i<8;i++){
    block(line,-6,-.027,-1.7+i*.65,2,.013,.29)
    block(line,-4.3+i*.55,-.026,-3.5,.26,.013,1.95)
    block(line,-4.3+i*.55,-.026,17.7,.26,.013,1.95)
    block(line,3.8,-.027,-23+i*.7,2,.013,.29)
  }
  const pools=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v;void main(){float a=clamp(1.-length(v-.5)*2.,0.,1.);gl_FragColor=vec4(1.,.61,.28,a*a*.34);}'})
  const plane=new T.PlaneGeometry()
  function lamp(x:number,z:number){
    block(black,x,1.37,z,.085,2.75,.085)
    block(steel,x,.18,z,.17,.36,.17)
    block(light,x,2.88,z,.13,.35,.13)
    block(black,x,3.08,z,.17,.05,.17)
    block(pools,x,.052,z,5,4,1,plane).rotation.x=-Math.PI/2
    block(pools,x,2.88,z,1.3,1.3,1,plane)
  }
  function tree(x:number,z:number,h:number){
    block(steel,x,.19,z,1.55,.36,1.55)
    block(wood,x,h*.36,z,.14,h*.72,.14)
    for(let i=0;i<8;i++){
      const a=i*2.4,b=block(wood,x+.31*Math.cos(a),h*.62,z+.31*Math.sin(a),.065,1.45,.065)
      b.rotation.z=-.5*Math.cos(a);b.rotation.x=.5*Math.sin(a)
      for(let j=0;j<46;j++){
        // Leaves gather around the end of each branch and hang a little.
        const s=.15+rng()*.15,far=.55*Math.cbrt(rng()),up=Math.acos(2*rng()-1),round=rng()*6.283
        const l=block(foliage[Math.floor(rng()*4)],x+Math.cos(a)*.62+far*1.15*Math.sin(up)*Math.cos(round),h*.79+.62+(i%3)*.3+far*1.2*Math.cos(up),z+Math.sin(a)*.62+far*1.15*Math.sin(up)*Math.sin(round),s,s,s,leaf)
        l.rotation.set(rng()*2-1,rng()*6.283,rng()*2-1)
      }
    }
  }
  for(const [x,z] of [[-23,16],[-17,16],[-7,16],[-5,8],[-9,-2.4],[-18,-2.45],[-24,-2.4],[1,-5],[6,3],[16,3],[22,3],[27,4],[-25.3,19.65],[-14,19],[5,-16],[12,-16],[-18,-16],[9,-24],[21,-24],[-22,-24]])lamp(x,z)
  for(const [x,z] of [[-24,-4],[-21,-3.5],[-11,4.5],[-24,6],[-24.5,11],[1,-9],[1,1],[3.7,-1.7],[20,2],[24,-7],[24,-12],[-25,16],[-5.8,18.7],[6,-16],[15,-16],[-12,-16],[-21,-16],[-24,-25],[11,-25],[20,-25],[26,-25]])tree(x,z,2.9+rng()*1.4)
  for(const x of [7,12,17]){
    block(black,x,.21,1,2.8,.36,.7)
    for(let n=0;n<4;n++)block(wood,x,.43,.74+n*.17,2.9,.09,.14)
  }
  // Set the residential skyline behind the service boulevard. The low west
  // building shares its roof terrace with the two demonstration instruments.
  const glass=metal('#1a202c')
  const suites=[0xffc983,0xd08a55,0x5b4940,0x27303f].map(lived)
  function tower(x:number,z:number,w:number,d:number,h:number){
    block(black,x,h/2,z,w,h,d)
    for(let y=1.2;y<h-.35;y+=1.85){
      for(const side of [-1,1]){
        for(let j=1;j<w-.5;j+=1.12){
          block(rng()<.42?suites[Math.floor(rng()*4)]:glass,x-w/2+j,y,z+side*d/2,.93,1.19,.06)
        }
        for(let j=1;j<d-.5;j+=1.12){
          block(rng()<.34?suites[Math.floor(rng()*4)]:glass,x+side*w/2,y,z-d/2+j,.06,1.19,.93)
        }
      }
      block(steel,x,y-.75,z,w+.16,.16,d+.16)
    }
    block(pavement,x,h-.06,z,w+.31,.12,d+.31)
    for(const side of [-1,1]){
      block(steel,x+side*w/2,h+.1,z,.11,.22,d)
      block(steel,x,h+.1,z+side*d/2,w,.22,.11)
    }
    if(x!==4.7)for(let i=0;i<2;i++){
      block(steel,x-1.2+i*2,h+.43,z-d*.28,1.7,.85,1.44)
      for(let j=0;j<6;j++)block(black,x-1.8+i*2+j*.24,h+.86,z-d*.28,.16,.04,1.16)
    }
  }
  tower(-13,-28.35,16,7.8,5)
  tower(-23.7,-29.4,4.1,5.7,11.8)
  tower(4.7,-28.7,7,7.7,13.6)
  tower(11.3,-29.4,5,6,8.3)
  // Mini-me's front door, below the studio.
  block(steel,4.7,1.5,-24.78,2.2,3,.2)
  block(light,4.7,1.4,-24.68,1.7,2.6,.06)
  block(wood,4.7,3.1,-24.3,2.8,.14,1.2)
  block(pools,4.7,.06,-23.6,4,3,1,plane).rotation.x=-Math.PI/2
  tower(17.6,-29.3,6.3,6.7,17.2)
  tower(24.4,-29.4,5.6,6,10.4)
  return group
}

// Open the last floor as the camera arrives. The roof stacks at the back
// of the building, leaving the walls and the street below in the shot.
export function projectRooms(scene:T.Scene){
  const shell=new T.Group()
  const charcoal=new T.MeshStandardMaterial({color:0x282831})
  const aluminum=new T.MeshStandardMaterial({color:0x50515d,metalness:.42})
  const glass=new T.MeshStandardMaterial({color:0x182432,metalness:.32})
  const lamp=new T.MeshBasicMaterial({color:0xffdda3})
  const cube=new T.BoxGeometry()
  function part(group:T.Group,m:T.Material,x:number,y:number,z:number,w:number,h:number,d:number){
    const mesh=new T.Mesh(cube,m)
    mesh.scale.set(w,h,d);mesh.position.set(x,y,z);group.add(mesh)
  }
  function roof(x:number,y:number,z:number,w:number,d:number){
    const kit=new T.Group()
    part(kit,charcoal,0,0,d/2,w,.17,d)
    part(kit,aluminum,0,.06,d,w,.22,.12)
    for(const s of [-1,1])part(kit,aluminum,s*w/2,.09,d/2,.09,.2,d)
    const bays=Math.floor(w/3)
    for(let i=0;i<bays;i++){
      const mid=w*((i+.5)/bays-.5)
      part(kit,glass,mid,.12,d/2,w/bays-.25,.09,d*.66)
      for(let j=0;j<5;j++)part(kit,aluminum,mid,.17,d*(.2+j*.15),w/bays-.25,.016,.022)
    }
    const panel=batch(kit)
    panel.position.set(x,y,z)
    panel.traverse(child=>{child.castShadow=false})
    scene.add(panel)
    return (open:number)=>{panel.scale.z=1-.91*T.MathUtils.smoothstep(open,.57,.99)}
  }
  const lab=roof(-12.6,10.55,-32.26,16.89,7.97)
  const studio=roof(4.7,17.52,-32.21,7.1,7.18)
  // The rooftop walls support the canopy even before the studio is furnished.
  part(shell,charcoal,4.7,15.55,-32.1,6.95,3.9,.14)
  for(const x of [1.29,8.11])part(shell,charcoal,x,15.55,-28.7,.12,3.9,6.84)
  part(shell,charcoal,-12.6,7.78,-32.04,16.65,5.54,.21)
  for(const x of [-20.8,-4.4]){
    part(shell,charcoal,x,7.75,-28.45,.15,5.5,7.28)
    for(let j=0;j<13;j++)part(shell,aluminum,x,7.85,-31.7+j*.55,.23,5.2,.08)
  }
  for(const x of [-17,-8]){
    part(shell,lamp,x,10.21,-30.9,5,.062,.18)
    part(shell,aluminum,x,10.31,-30.9,5.24,.14,.39)
  }
  for(let i=0;i<7;i++)part(shell,aluminum,-13.22+i*.18,7.75,-29,.06,5.45,.15)
  scene.add(batch(shell))
  return (labOpen:number,studioOpen:number)=>{lab(labOpen);studio(studioOpen)}
}
