import * as T from 'three'

// All cues are functions of the journey position, so scrubbing backwards undoes a test.
export function makeStations(scene:T.Scene){
  const group=new T.Group()
  scene.add(group)
  const casing=new T.MeshStandardMaterial({color:0x1b1b22,roughness:.42})
  const unit=new T.BoxGeometry()
  function box(x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material){
    const mesh=new T.Mesh(unit,m)
    mesh.position.set(x,y,z);mesh.scale.set(w,h,d);group.add(mesh)
    return mesh
  }
  // Top-down slats retract into the lintel as the walker approaches.
  const shutter=new T.InstancedMesh(new T.BoxGeometry(7.05,.097,.08),
    new T.MeshStandardMaterial({color:0x474548,metalness:.38}),34)
  for(let i=0;i<34;i++)shutter.setMatrixAt(i,new T.Matrix4().makeTranslation(-15.65,3.8-i*.104,14.26))
  group.add(shutter)
  // Frame of the RF instrument. Lab.ts draws its screen.
  box(-16.64,1.99,-6.65,3.4,2.19,.18,casing)
  box(-16.64,.62,-6.72,.24,.61,.28,casing)
  return (t:number)=>{
    shutter.count=Math.round(34*(1-T.MathUtils.smoothstep(t,.147,.209)))
  }
}
