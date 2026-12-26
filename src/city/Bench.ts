import * as T from 'three'
import {batch} from './Streets'
import {cap,onBike,lockSpot} from './Kix'
import {build} from './story'
import {flowing} from './look'
import {makePrint} from './Print'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

// The lock as it was wired up before it went onto the scooter. Scrolling adds one group of parts at a time.
// The low-voltage (LV) side powers the small parts. The relay and the solid-state relay (SSR) then let the
// high-voltage (HV) battery run the motor. At the end the control parts fold into a box, which mini me carries to the scooter and puts under its white cap.
export const benchAt=new T.Vector3(-9.7,1.27,11.6)
// Where mini me stands for each step.
const stands=[-.6,-1.2,-.15,.6,1.2,-.7,-.5]
const {clamp,smoothstep,damp}=T.MathUtils
/** The unlock can be used between these two points of the bench stop. */
export const playing=(progress:number)=>progress>build[5].at&&progress<build[6].at

export function makeBench(scene:T.Scene){
  const bench=new T.Group()
  bench.position.copy(benchAt)
  scene.add(bench)
  const unit=new RoundedBoxGeometry(1,1,1,2,.07),round=new T.CylinderGeometry(1,1,1,24)
  const solid=(color:number,metalness=.1)=>new T.MeshStandardMaterial({color,metalness,roughness:.55})
  const glow=(color=0x465061)=>new T.MeshBasicMaterial({color})
  const mat=solid(0x24424d),board=solid(0xeee9df),black=solid(0x17171b),pcb=solid(0x1c2230),metal=solid(0xb9bac0,.7)
  const blue=solid(0x2f6fc4),grey=solid(0x5d5d66,.3),yellow=solid(0xf5a21b),red=solid(0xd6362c),groove=solid(0xa9a59c)
  const cream=solid(0xd8d2c4),copper=solid(0xc77b45,.5)
  let into=new T.Group()
  function add(geometry:T.BufferGeometry,m:T.Material,x:number,y:number,z:number,w=1,h=1,d=1){
    const mesh=new T.Mesh(geometry,m)
    mesh.position.set(x,y,z);mesh.scale.set(w,h,d);into.add(mesh)
    return mesh
  }
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material)=>add(unit,m,x,y,z,w,h,d)
  const disc=(x:number,y:number,z:number,r:number,h:number,m:T.Material)=>add(round,m,x,y,z,r,h,r)
  const family=getComputedStyle(document.body).getPropertyValue('--font-mono')+',monospace'
  function screen(width:number,height:number){
    const canvas=document.createElement('canvas')
    canvas.width=width;canvas.height=height
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
    return {map,c:canvas.getContext('2d')!}
  }
  const print=glow(),stand=glow(),lights=glow(),drive=glow(),feed=glow(),middle=glow(),output=glow(),supply=glow(),ground=glow(0x5a5a66)
  const relayLight=glow(),ssrLight=glow()
  type Wire={mesh:T.Mesh,ends:T.Mesh[],step:number,curve:T.Curve<T.Vector3>}
  const wires:Wire[]=[]
  function wire(step:number,m:T.MeshBasicMaterial,...points:number[][]){
    const curve=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)))
    const mesh=new T.Mesh(new T.TubeGeometry(curve,28,.013,6),flowing(m.color,{speed:.9,glow:6}))
    // The black housings on the ends of a jumper wire.
    const ends=[points[0],points[points.length-1]].map(([x,y,z])=>{
      const plug=new T.Mesh(unit,black)
      plug.position.set(x,y-.005,z);plug.scale.set(.034,.085,.034)
      return plug
    })
    bench.add(mesh,...ends)
    wires.push({mesh,ends,step,curve})
    return curve
  }

  // The bench itself: a mat, and the tools that stay on it.
  box(0,.015,.03,3.42,.03,1.2,mat)
  // Oscilloscope.
  box(-1.24,.33,-.47,.86,.46,.2,cream)
  box(-1.24,.07,-.42,.8,.06,.3,black)
  box(-1.4,.35,-.366,.48,.36,.012,black)
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){
    const knob=disc(-1.02+j*.12,.46-i*.105,-.35,.032-.006*j,.05,i===2?grey:black)
    knob.rotation.x=Math.PI/2
  }
  for(const [x,m] of [[-1.02,yellow],[-.9,blue]] as const){const jack=disc(x,.155,-.35,.024,.06,m);jack.rotation.x=Math.PI/2}
  bend(black,.012,[-1.02,.155,-.32],[-1,.1,-.2],[-1.06,.05,-.12],[-1.12,.05,.02])
  bend(black,.012,[-.9,.155,-.32],[-.86,.08,-.24],[-.8,.05,-.3],[-.72,.05,-.36])
  // Bench supply with its two leads.
  box(-.43,.19,-.5,.46,.3,.22,grey);box(-.5,.24,-.386,.26,.14,.01,black)
  disc(-.29,.25,-.38,.026,.03,metal).rotation.x=Math.PI/2
  disc(-.5,.1,-.38,.02,.04,red).rotation.x=Math.PI/2
  disc(-.38,.1,-.38,.02,.04,black).rotation.x=Math.PI/2
  // Multimeter.
  const meter=box(-.02,.09,-.45,.17,.06,.26,yellow);meter.rotation.x=.45
  const glass=box(-.02,.145,-.485,.125,.012,.085,black);glass.rotation.x=.45
  const dial=disc(-.02,.112,-.405,.036,.03,black);dial.rotation.x=.45
  bend(red,.01,[.01,.08,-.33],[.08,.05,-.22],[.12,.05,-.05],[.09,.05,.1])
  bend(black,.01,[-.05,.08,-.33],[.03,.05,-.26],[.2,.05,-.1],[.17,.05,.12])
  // Soldering station: the iron rests in its spring.
  box(.31,.1,-.5,.24,.14,.2,blue);disc(.27,.12,-.395,.022,.02,black).rotation.x=Math.PI/2
  box(.56,.05,-.5,.2,.04,.16,black)
  for(let i=0;i<7;i++){const ring=add(new T.TorusGeometry(.036+i*.0025,.006,6,16),metal,.53+i*.018,.12+i*.02,-.5);ring.rotation.set(0,Math.PI/2,.84,'ZYX')}
  const iron=add(round,red,.72,.33,-.5,.022,.2,.022);iron.rotation.z=-.73
  bend(black,.009,[.79,.41,-.5],[.86,.4,-.52],[.8,.1,-.56],[.44,.06,-.58])
  // Solder and a pot of hand tools.
  const spool=add(new T.TorusGeometry(.05,.026,8,20),metal,.98,.07,-.5);spool.rotation.x=1.3
  // Desk lamp, clamped to the corner.
  box(1.66,.05,-.52,.12,.07,.12,black)
  tube(black,.014,[1.66,.08,-.52],[1.7,.62,-.54]);tube(black,.014,[1.7,.62,-.54],[1.36,1.06,-.42])
  const shade=add(new T.CylinderGeometry(.05,.14,.15,24,1,true),black,1.32,1.02,-.4);shade.rotation.z=-.35
  const bulb=add(new T.SphereGeometry(.06,14,10),glow(0xffe9bd),1.31,.985,-.4)
  bulb.scale.y=.7
  function tube(m:T.Material,r:number,from:number[],to:number[]){
    const a=new T.Vector3(...from),line=new T.Vector3(...to).sub(a),mesh=add(round,m,0,0,0,r,line.length(),r)
    mesh.position.copy(a).addScaledVector(line,.5)
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),line.normalize())
  }
  function bend(m:T.Material,r:number,...points:number[][]){
    add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z))),18,r,6),m,0,0,0)
  }
  bench.add(batch(into))
  const scope=screen(480,352),trace=add(new T.PlaneGeometry(.45,.33),new T.MeshBasicMaterial({map:scope.map}),-1.4,.35,-.358)
  const volts=screen(256,128),digits=new T.MeshBasicMaterial({map:volts.map})
  volts.c.fillStyle='#0a0d12';volts.c.fillRect(0,0,256,128)
  volts.c.fillStyle='#fff';volts.c.font='78px '+family;volts.c.textAlign='center';volts.c.textBaseline='middle';volts.c.fillText('5.0V',128,68)
  bench.add(trace,add(new T.PlaneGeometry(.24,.12),digits,-.5,.24,-.378))

  // The plan drawn on the mat shows where each part goes.
  const plan=screen(1536,540),c=plan.c
  const px=(x:number)=>768+x*449,pz=(z:number)=>270+(z-.03)*449
  const write=(text:string,x:number,z:number,size:number,color='#f3efe6')=>{
    c.font=size+'px '+family;c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.fillText(text,px(x),pz(z))
  }
  c.strokeStyle='#ffffff2c';c.lineWidth=2
  for(let i=1;i<14;i++){c.beginPath();c.moveTo(i*112,0);c.lineTo(i*112,540);c.stroke()}
  for(let i=1;i<5;i++){c.beginPath();c.moveTo(0,i*112);c.lineTo(1536,i*112);c.stroke()}
  c.strokeStyle='#ffffff90';c.lineWidth=4;c.setLineDash([14,10])
  for(const [x,z,w,d] of [[-1.36,.27,.46,.46],[-.42,.06,1.06,.72],[.62,-.18,.54,.38],[.62,.3,.54,.4],[1.38,.3,.48,.42]])c.strokeRect(px(x-w/2),pz(z-d/2),w*449,d*449)
  c.strokeStyle='#ff995e';c.lineWidth=5;c.setLineDash([22,14])
  c.beginPath();c.moveTo(px(.24),14);c.lineTo(px(.24),526);c.stroke()
  write('LV',.14,.56,44,'#ff995e');write('HV',.35,.56,44,'#ff995e')
  write('SENSOR',-1.36,.57,38);write('ESP32',-.5,.52,38);write('SSR',.66,.565,38);write('MOTOR',1.38,.57,38)
  const names=new T.Mesh(new T.PlaneGeometry(3.42,1.2),new T.MeshBasicMaterial({map:plan.map,transparent:true,depthWrite:false}))
  names.position.set(0,.034,.03);names.rotation.x=-Math.PI/2
  bench.add(names)

  // Every group is modelled in place, then dropped in from above when its step comes.
  const groups:T.Group[]=[]
  function group(make:()=>void){
    into=new T.Group();make()
    const result=batch(into)
    bench.add(result);groups.push(result)
  }
  group(()=>{
    // Breadboard and ESP32.
    box(-.42,.08,.06,1.02,.1,.68,board)
    box(-.42,.131,.06,.98,.004,.035,groove)
    for(const [z,m] of [[-.255,red],[.375,blue]] as const)box(-.42,.131,z,.96,.004,.008,m)
    for(let i=0;i<24;i++)for(const z of [-.23,-.2,.23,.27,.31,.345])box(-.89+i*.041,.131,z,.013,.004,.013,groove)
    box(-.6,.17,.06,.54,.035,.27,pcb)
    box(-.72,.2,.06,.24,.04,.18,metal);box(-.72,.223,.06,.15,.004,.1,grey)
    box(-.345,.195,.06,.07,.035,.09,metal)
    for(const z of [-.03,.15])box(-.43,.195,z,.035,.02,.035,black)
    for(let i=0;i<9;i++)for(const z of [-.06,.18])box(-.83+i*.056,.196,z,.02,.03,.02,yellow)
    for(const [x,z] of [[-.2,.26],[-.12,.3]])for(const [dx,m] of [[-.03,red],[0,black],[.03,copper]] as const){
      const band=disc(x+dx,.16,z,.016,.028,dx?cream:m);band.rotation.z=Math.PI/2
    }
  })
  group(()=>{
    // Fingerprint sensor, and the switch that knows whether the side stand is up.
    box(-1.36,.07,.27,.42,.08,.42,pcb)
    disc(-1.36,.15,.27,.17,.1,metal)
    disc(-1.36,.205,.27,.14,.012,black)
    for(const r of [.035,.07,.105]){
      const ridge=add(new T.TorusGeometry(r,.009,6,24,Math.PI*1.6),print,-1.36,.215,.27)
      ridge.rotation.set(-Math.PI/2,0,-.8)
    }
    box(-1.5,.09,-.13,.24,.12,.16,black)
  })
  group(()=>{
    // Three status LEDs, each with its resistor.
    for(let i=0;i<3;i++){
      const z=-.14+i*.14
      disc(-.04,.18,z,.034,.07,lights)
      add(new T.SphereGeometry(.034,14,8),lights,-.04,.215,z)
      const resistor=disc(-.16,.15,z,.014,.08,copper);resistor.rotation.z=Math.PI/2
    }
  })
  group(()=>{
    // Relay module and solid-state relay.
    box(.62,.06,-.18,.5,.05,.34,pcb)
    box(.57,.18,-.19,.28,.19,.22,blue)
    box(.8,.12,-.18,.1,.09,.28,grey)
    for(const z of [-.27,-.18,-.09])disc(.8,.17,z,.022,.02,metal)
    disc(.43,.1,-.06,.022,.04,relayLight)
    box(.62,.1,.32,.5,.15,.34,black)
    box(.62,.18,.32,.3,.012,.18,board)
    for(const x of [.42,.82])for(const z of [.21,.43])disc(x,.18,z,.032,.03,metal)
    disc(.62,.19,.19,.022,.02,ssrLight)
  })
  const wheel:[number,number,number]=[1.38,.31,.32]
  group(()=>{
    // The removable battery pack stands behind the hub motor it runs.
    box(1.3,.24,-.34,.44,.42,.32,grey)
    box(1.3,.46,-.34,.34,.05,.24,black)
    box(1.3,.52,-.41,.05,.08,.04,black);box(1.3,.52,-.27,.05,.08,.04,black);box(1.3,.56,-.34,.05,.035,.19,black)
    box(1.3,.27,-.175,.46,.08,.012,yellow)
    for(let i=0;i<4;i++)box(1.165+i*.09,.15,-.175,.06,.03,.012,feed)
    box(1.38,.05,.32,.4,.04,.26,black)
    for(const z of [.22,.42])box(1.38,.18,z,.06,.26,.03,metal)
  })
  // The hub motor turns, so it stays out of the merged group.
  into=new T.Group()
  add(new T.TorusGeometry(.215,.045,10,36),black,0,0,0)
  add(new T.CylinderGeometry(.13,.13,.1,28),metal,0,0,0).rotation.x=Math.PI/2
  add(new T.TorusGeometry(.172,.009,6,36),output,0,0,.03)
  for(let i=0;i<5;i++){
    const a=i*Math.PI*.4,spoke=box(Math.cos(a)*.16,Math.sin(a)*.16,0,.08,.03,.05,grey)
    spoke.rotation.z=a
  }
  const rotor=batch(into)
  bench.add(rotor)
  const lever=new T.Group()
  into=lever
  box(0,.13,0,.045,.26,.045,metal);box(0,.26,0,.065,.08,.065,yellow)
  bench.add(lever)

  // Jumper wires share a material with the state they carry.
  wire(1,print,[-1.17,.15,.32],[-1.02,.3,.4],[-.88,.3,.34],[-.83,.23,.18])
  wire(1,supply,[-1.17,.15,.2],[-1.04,.32,.18],[-.92,.3,.1],[-.774,.23,-.06])
  wire(1,stand,[-1.4,.18,-.13],[-1.2,.34,-.18],[-.95,.34,-.16],[-.718,.23,-.06])
  for(let i=0;i<3;i++)wire(2,lights,[-.45+i*.028,.23,i?.18:-.06],[-.36+i*.03,.34,.02+i*.08],[-.27,.3,-.12+i*.14],[-.21,.17,-.14+i*.14])
  wire(2,supply,[-.5,.13,-.36],[-.52,.26,-.31],[-.55,.26,-.27],[-.56,.17,-.23])
  wire(2,ground,[-.38,.13,-.36],[-.36,.28,-.31],[-.38,.26,-.26],[-.4,.17,-.2])
  wire(3,drive,[-.606,.23,-.06],[-.3,.52,-.24],[.14,.44,-.26],[.42,.14,-.13])
  wire(3,drive,[-.55,.23,.18],[-.25,.5,.4],[.14,.44,.4],[.42,.23,.43])
  wire(3,middle,[.8,.2,-.09],[.98,.32,0],[.98,.32,.12],[.82,.23,.21])
  const flow=[wire(4,feed,[1.12,.3,-.24],[1.04,.38,-.3],[.94,.32,-.3],[.8,.2,-.27]),wires[wires.length-2].curve,
    wire(4,output,[.82,.23,.43],[.94,.34,.5],[1.08,.3,.5],[1.24,.33,.42])]
  // Sparks of current that run from the battery to the motor.
  const spark=new T.MeshBasicMaterial({color:new T.Color(0xffe0a8).multiplyScalar(6)}),sparks=flow.flatMap(curve=>[0,.5].map(offset=>{
    const mesh=new T.Mesh(new T.SphereGeometry(.024,10,8),spark)
    bench.add(mesh)
    return {mesh,curve,offset}
  }))

  // A ring around the sensor invites a press, and fills while it is held.
  const press=new T.Vector3(-1.36,.225,.27)
  const flat=(geometry:T.BufferGeometry,color:number,opacity:number)=>{
    const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false}))
    mesh.rotation.x=-Math.PI/2;mesh.position.copy(press)
    bench.add(mesh)
    return mesh
  }
  const pulse=flat(new T.RingGeometry(.9,1,48),0xffc9a3,.7)
  const fill=flat(new T.RingGeometry(.2,.245,64),0x63e27f,1)
  const reading=makePrint(.62)
  reading.mesh.position.set(-1.36,.68,.27)
  bench.add(reading.mesh)

  // The finished unit: a sealed box with one light.
  const parcel=new T.Group()
  scene.add(parcel)
  const seal=glow(0xff9a55)
  into=parcel
  box(0,0,0,.62,.24,.42,yellow);box(0,.125,0,.56,.02,.36,black)
  box(.2,.14,.1,.05,.02,.05,seal);box(.33,0,0,.05,.12,.2,black)
  const start=benchAt.clone().add(new T.Vector3(-.1,.62,.15)),above=onBike(392,296)
  const lid=cap()
  scene.add(lid.mesh)

  const idle=new T.Color(0x465061),bright=(color:number,by:number)=>new T.Color(color).multiplyScalar(by)
  const live=bright(0xff8a3c,1.7),green=bright(0x4fe070,2),stop=bright(0xff3a2c,2.6)
  // The oscilloscope shows the UART talk with the sensor, and the signal that closes the relay.
  let drawn=-1
  function scan(time:number,powered:boolean,talking:number,open:boolean){
    const frame=Math.floor(time*20)*8+Number(powered)*4+Number(talking>0)*2+Number(open)
    if(frame===drawn)return
    drawn=frame
    const {c,map}=scope
    c.fillStyle='#081310';c.fillRect(0,0,480,352)
    c.strokeStyle='#1d3a33';c.lineWidth=2
    c.beginPath()
    for(let i=1;i<8;i++){c.moveTo(i*60,0);c.lineTo(i*60,352)}
    for(let i=1;i<6;i++){c.moveTo(0,i*59);c.lineTo(480,i*59)}
    c.stroke()
    const row=(name:string,base:number,color:string,high:(x:number)=>boolean)=>{
      c.fillStyle=c.strokeStyle=color;c.font='34px '+family;c.textBaseline='alphabetic';c.fillText(name,16,base-74)
      c.lineWidth=6;c.beginPath();c.moveTo(0,base)
      let previous=base
      for(let x=0;x<=480;x+=8){const y=powered&&high(x)?base-56:base;c.lineTo(x,previous);c.lineTo(x,y);previous=y}
      c.stroke()
    }
    const shift=Math.floor(time*20)
    // Short bursts while idle, a steady stream while a finger is on the sensor.
    row('SENSOR',150,'#ffb347',x=>{const n=x/8+shift*2;return (talking>0||n%60<14)&&Math.sin(n*12.9898)*43758.5%1>0})
    row('RELAY',316,'#63e27f',()=>open)
    map.needsUpdate=true
  }

  let walk=stands[0],previous=0,speed=0,charge=0,open=false,since=0,packed=0
  const middlePoint=new T.Vector3(-.1,.3,.15)
  return {
    /** World position of the sensor, so that a press on the picture can find it. */
    press:press.clone().add(benchAt),
    /** World position of the motor's wheel. */
    motor:new T.Vector3(...wheel).add(benchAt),
    toggle(){if(open){open=false;charge=0}else charge=1},
    /**
     * Moves the finished unit from the bench to his chest while he walks (`trip`), then from the saddle into
     * the scooter (`fit`). Returns the unit, for his hands to hold.
     */
    deliver(trip:number,fit:number,chest:T.Vector3,turn:T.Quaternion){
      const taken=smoothstep(trip,0,.14),reach=smoothstep(fit,.1,.42),drop=smoothstep(fit,.42,.66)
      lid.slide(smoothstep(fit,0,.22)*(1-smoothstep(fit,.72,.96)))
      parcel.position.copy(start).lerp(chest,taken).lerp(above,reach).lerp(lockSpot,drop)
      parcel.position.y-=.32*(1-packed)
      parcel.quaternion.identity().slerp(turn,taken)
      parcel.scale.setScalar(smoothstep(packed,.35,1)*(1-.3*taken)*(1-.4*reach)*(1-.5*drop))
      return parcel
    },
    // `progress` is the bench stop from 0 to 1.
    update(time:number,progress:number,arrived:boolean,held:boolean,light:number){
      const wait=clamp(time-previous,0,.1)
      previous=time
      const step=Math.max(0,build.findLastIndex(({at})=>progress>=at))
      const pack=packed=smoothstep(progress,.93,1)
      if(!playing(progress)){open=false;charge=0}
      else if(!open){
        charge=clamp(charge+(charge>=1?0:held?wait/.8:-wait*5),0,1)
        if(charge>=1){open=true;since=time}
      }
      // One thing after another: green, stand up, relay, then the motor. All at once when motion is reduced.
      const after=open?(time?time-since:9):0
      const known=open,up=after>.35,closed=after>.8
      const powered=progress>=build[2].at+.03
      const goal=stands[step],before=walk
      walk=time?walk+clamp(goal-walk,-1.9*wait,1.9*wait):goal
      groups.forEach((part,i)=>{
        const k=smoothstep(progress,build[i].at,build[i].at+.055)
        const packing=i<4?pack:0
        part.visible=k>0&&packing<1
        part.scale.setScalar(Math.max(.001,1-packing))
        part.position.copy(middlePoint).multiplyScalar(packing)
        part.position.y+=1.1*(1-k)**2
      })
      wires.forEach(({mesh,ends,step:i})=>{
        const k=smoothstep(progress,build[i].at+.04,build[i].at+.1)*(1-smoothstep(progress,.92,.95))
        mesh.visible=k>0
        mesh.geometry.setDrawRange(0,Math.ceil(mesh.geometry.index!.count*k/36)*36)
        ends[0].visible=k>0;ends[1].visible=k>.98
      })
      rotor.visible=groups[4].visible
      rotor.position.set(...wheel);rotor.position.y+=groups[4].position.y
      lever.visible=groups[1].visible
      lever.position.set(-1.5,.16,-.13).multiplyScalar(1-pack).add(groups[1].position)
      lever.scale.setScalar(Math.max(.001,1-pack))
      const tilt=up?0:-1.2
      lever.rotation.z=time?damp(lever.rotation.z,tilt,12,wait):tilt
      supply.color.copy(powered?live:idle)
      digits.color.set(powered?0xff9a55:0x2a2f38)
      print.color.copy(known?green:powered?live:idle)
      stand.color.copy(up?green:idle)
      lights.color.copy(known?green:powered?stop:idle)
      drive.color.copy(closed?green:idle)
      relayLight.color.copy(closed?green:idle)
      ssrLight.color.copy(closed?green:idle)
      feed.color.copy(live)
      middle.color.copy(closed?live:idle)
      output.color.copy(closed?live:idle)
      speed=time?damp(speed,closed?11:0,closed?1.8:1.1,wait):0
      rotor.rotation.z-=speed*wait
      sparks.forEach(({mesh,curve,offset})=>{
        mesh.visible=closed&&!!time
        if(mesh.visible)mesh.position.copy(curve.getPointAt((time*1.3+offset)%1))
      })
      const inviting=playing(progress)&&!open
      const beat=time?(time*.8)%1:.5
      pulse.visible=inviting
      pulse.scale.setScalar(.2+.16*beat)
      pulse.material.opacity=.9*(1-beat)
      fill.visible=charge>0
      fill.geometry.setDrawRange(0,Math.round(64*charge)*6)
      reading.update(time,groups[1].visible&&!pack?light*smoothstep(progress,build[2].at,build[2].at+.05):0,open?1:charge,open?green:live)
      if(light>0)scan(time,powered,charge*Number(!open),closed)
      parcel.visible=pack>.35&&!arrived
      return {
        x:walk,moving:Math.abs(goal-walk)>.001?Math.sign(walk-before||goal-walk):0,
        step,open,closed,charge
      }
    }
  }
}
