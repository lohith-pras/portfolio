import * as T from 'three'

// All cues are functions of the journey position, so scrubbing backwards undoes a test.
export function makeStations(scene:T.Scene){
  const group=new T.Group()
  scene.add(group)
  const casing=new T.MeshStandardMaterial({color:0x1b1b22,roughness:.42})
  const glass=new T.MeshBasicMaterial({color:0x0a101a})
  const receiver=new T.MeshBasicMaterial({color:0xffdeb0})
  const led=()=>new T.MeshBasicMaterial({color:0xff8556})
  const unit=new T.BoxGeometry()
  function box(x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material){
    const mesh=new T.Mesh(unit,m)
    mesh.position.set(x,y,z);mesh.scale.set(w,h,d);group.add(mesh)
    return mesh
  }
  // The lab stays closed until the second visit.
  const facade=new T.Group()
  group.add(facade)
  facade.add(box(8.45,1.97,-3.46,12.36,3,.09,glass),
    box(9,2,-3.39,3.6,2.5,.06,receiver),
    box(9,2,-3.33,.09,2.5,.09,casing),
    box(9,2.83,-3.33,3.6,.09,.09,casing),
    box(9,1.04,-3.32,3.6,.62,.08,casing),
    box(8.28,1.68,-3.31,.94,.62,.08,casing),
    box(8.28,1.39,-3.31,.09,.4,.08,casing),
    box(9.83,1.77,-3.31,.055,.92,.05,casing),
    box(9.83,2.14,-3.31,1.24,.045,.05,casing))
  for(let i=0;i<5;i++)facade.add(box(9.32+i*.25,2.14,-3.31,.04,.69-.1*i,.05,casing))
  // Top-down slats retract into the lintel as the walker approaches.
  const shutter=new T.InstancedMesh(new T.BoxGeometry(7.05,.097,.08),
    new T.MeshStandardMaterial({color:0x474548,metalness:.38}),34)
  for(let i=0;i<34;i++)shutter.setMatrixAt(i,new T.Matrix4().makeTranslation(-15.65,3.8-i*.104,14.26))
  group.add(shutter)
  // The pivot sits on the near sill. The toe swings down to the lift.
  const stand=new T.Group()
  stand.position.set(-15.26,1.43,12.25)
  group.add(stand)
  const support=new T.MeshStandardMaterial({color:0xe6dbce,metalness:.24})
  const safety=new T.MeshBasicMaterial({color:0xff842e})
  stand.add(box(0,0,0,.16,.16,.13,casing),box(0,-.38,0,.09,.76,.08,support),
    box(0,-.59,0,.1,.2,.09,safety),box(0,-.76,0,.25,.067,.15,casing))
  const reader=led(),status=led(),switchLight=led()
  // Thumb reader and the scooter's headlight.
  box(-14.03,1.69,12.47,.33,.67,.15,casing)
  box(-14.03,1.86,12.55,.265,.276,.04,glass)
  for(const radius of [.035,.068,.101]){
    const ridge=new T.Mesh(new T.TorusGeometry(radius,.009,5,22,Math.PI*1.62),reader)
    ridge.position.set(-14.03,1.86,12.58)
    ridge.rotation.z=-.78
    group.add(ridge)
  }
  const lens=new T.Mesh(new T.SphereGeometry(.13,20,14),new T.MeshBasicMaterial())
  lens.scale.set(.69,1,1.17)
  lens.position.set(-14.46,2.67,12.01)
  group.add(lens)
  const lamp=new T.PointLight(0xffe8b0,0,4.2)
  lamp.position.set(-14.05,2.6,12.28);group.add(lamp)
  // RF instrument with a sweep cursor and rows of test records.
  box(-16.64,1.99,-6.65,3.4,2.19,.18,casing)
  box(-16.64,1.99,-6.54,3.24,2.03,.06,glass)
  box(-16.64,.62,-6.72,.24,.61,.28,casing)
  // A synthetic waveform repeated on five small displays. No employer records.
  const wave=new T.BufferGeometry().setFromPoints(Array.from({length:128},(_,i)=>{
    const sample=.03*Math.cos(i*1.64)+.015*Math.sin(i*2.6)
    return new T.Vector3(i*.023,sample+.54*Math.exp(-((i-83)**2)/7)+.23*Math.exp(-((i-32)**2)/4),0)
  }))
  const trace=new T.Line(wave,new T.LineBasicMaterial({color:0xffe4bd}))
  trace.position.set(-18.1,2.28,-6.48)
  group.add(trace)
  const cursor=box(-18,2.55,-6.465,.025,.81,.01,status)
  const alert=new T.Group()
  const marker=new T.Mesh(new T.RingGeometry(.081,.096,36),status)
  marker.position.set(-16.19,2.814,-6.43)
  alert.add(marker)
  group.add(alert)
  const grid=new T.MeshBasicMaterial({color:0x243144})
  for(let i=0;i<=8;i++)box(-18.11+i*.37,2.54,-6.497,.009,.82,.009,grid)
  for(let i=0;i<=4;i++)box(-16.63,2.15+i*.20,-6.497,2.96,.009,.009,grid)
  const past=new T.LineBasicMaterial({color:0x68717d})
  for(let i=0;i<5;i++){
    const x=-17.89+i*.625
    box(x,1.55,-6.48,.58,.67,.02,casing)
    const display=new T.Line(wave,past)
    display.scale.set(.165,.68,1)
    display.position.set(x-.245,1.408,-6.452)
    group.add(display)
    alert.add(box(x,1.29,-6.45,.32,.026,.01,status))
  }
  // FAU bench model. One transmitter illuminates the target. Its return
  // travels to either the closest receiver or all three listening stations.
  box(11.79,1.01,-5.84,.38,1.35,.42,casing)
  box(11.79,1.72,-5.84,.51,.25,.52,casing)
  box(11.82,1.85,-5.83,.37,.04,.35,switchLight)
  const warm=new T.Color(0xfff4cb)
  const tx=new T.MeshBasicMaterial({color:0xff8135})
  const deck=new T.MeshStandardMaterial({color:0x32333b})
  box(8.75,1.22,-6.75,5.2,.14,2.4,deck)
  box(8.75,1.12,-6.75,5,.09,2.15,casing)
  for(const x of [6.45,11.05])for(const z of [-7.55,-5.95])box(x,.72,z,.14,.8,.14,support)
  box(8.75,1.31,-6.66,4,.05,.18,support)
  for(let i=0;i<=30;i++)box(6.5+i*.15,1.31,-5.68,.016,.022,i%5?.08:.18,support)
  for(const x of [6.2,11.3])box(x,1.26,-6.75,.056,.095,2.39,support)
  const target=new T.Group()
  group.add(target)
  target.position.set(8.75,1.56,-6.66)
  target.add(box(0,-.17,0,.51,.11,.48,casing),box(0,0,0,.055,.31,.06,support))
  const reflector=new T.Mesh(new T.OctahedronGeometry(.167),tx)
  reflector.position.y=.1
  target.add(reflector)
  const nodes=[[6.56,-7.46],[7.4,-5.87],[10.1,-7.46],[10.98,-5.87]].map(([x,z],i)=>{
    const material=led()
    box(x,1.43,z,.38,.28,.36,casing)
    box(x,1.96,z,.069,.78,.069,support)
    box(x,2.4,z,.26,.49,.24,deck)
    box(x,2.4,z+.124,.17,.37,.019,material)
    box(x,2.71,z,.022,.17,.022,support)
    for(let i=0;i<4;i++)box(x,1.355+.045*i,z+.184,.28,.021,.014,support)
    const origin=new T.Vector3(x,2.4,z)
    const g=new T.BufferGeometry().setFromPoints([origin,target.position])
    const line=new T.Line(g,new T.LineBasicMaterial({color:i?receiver.color:tx.color,transparent:true,opacity:.85}))
    line.frustumCulled=false
    const pulse=new T.Mesh(new T.SphereGeometry(.085,10,8),i?receiver:tx)
    group.add(line,pulse)
    return {origin,material,line,pulse}
  })
  const off=new T.Color(0xf07f44)
  return (t:number,time:number,down:boolean,matches:boolean,more:boolean)=>{
    const open=T.MathUtils.smoothstep(t,.855,.9)*(1-T.MathUtils.smoothstep(t,1.04,1.1))
    facade.visible=open<1
    facade.scale.y=1-open
    facade.position.y=3.48*open
    shutter.count=Math.round(34*(1-T.MathUtils.smoothstep(t,.147,.209)))
    const raised=down?0:T.MathUtils.smoothstep(t,.246,.263)
    stand.rotation.z=T.MathUtils.lerp(-.33,-1.36,raised)
    const unlock=down?0:T.MathUtils.smoothstep(t,.267,.272)
    reader.color.copy(off).lerp(warm,unlock)
    lens.material.color.setHex(0x333646).lerp(warm,unlock)
    lamp.intensity=unlock*.42
    const lookup=matches?T.MathUtils.smoothstep(t,.6,.625):0
    cursor.position.x=T.MathUtils.lerp(-18.06,-16.19,lookup)
    alert.visible=lookup>.96
    past.color.setHex(0x68717d).lerp(off,lookup)
    const active=T.MathUtils.smoothstep(t,.949,.957)
    switchLight.color.copy(deck.color).lerp(tx.color,active)
    target.position.x=8.75+1.72*Math.sin(time*.93)
    const nearest=[1,2,3].reduce((a,b)=>nodes[a].origin.distanceToSquared(target.position)<
      nodes[b].origin.distanceToSquared(target.position)?a:b)
    nodes.forEach(({origin,material,line,pulse},i)=>{
      const on=active>.01&&(i===0||more||i===nearest)
      material.color.copy(on?(i?receiver.color:tx.color):deck.color)
      pulse.visible=line.visible=on
      if(!on)return
      const pos=line.geometry.attributes.position
      pos.setXYZ(1,target.position.x,target.position.y,target.position.z)
      pos.needsUpdate=true
      // First send a pulse, then show the echo returning to the selected receivers.
      const phase=T.MathUtils.clamp((time%1.4)/.7-(i?1:0),0,1)
      pulse.position.copy(origin).lerp(target.position,i?1-phase:phase)
      pulse.scale.setScalar(Math.sin(phase*Math.PI))
    })
    return unlock
  }
}
