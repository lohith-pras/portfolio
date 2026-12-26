import * as T from 'three'
import {bikeSize,onBike,lockSpot} from './Kix'
import {sensor} from './Ride'
import {flowing} from './look'
import {makePrint} from './Print'

// The text, the diagram and the lights all switch at the same moment.
export const isOpen=(unlock:number)=>unlock>.5

// The control unit rises out of the scooter's front while "How it works" is open.
// Motor current passes the relay, then the solid-state relay, so both must conduct.
export function makeLock(scene:T.Scene){
  const unit=new T.Group()
  scene.add(unit)
  const block=new T.BoxGeometry()
  const plain=(color:number)=>new T.MeshBasicMaterial({color})
  const casing=new T.MeshStandardMaterial({color:0x32323c,roughness:.5})
  const pcb=plain(0x17212e),chip=plain(0x0a0c11),pin=plain(0x8d8f98)
  const idle=new T.Color(0x465061),live=new T.Color(0xff8a3c).multiplyScalar(1.7),warm=new T.Color(0xfff4cb)
  function box(x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material){
    const mesh=new T.Mesh(block,m)
    mesh.position.set(x,y,z);mesh.scale.set(w,h,d);unit.add(mesh)
  }
  // Traces that share a state share a material.
  const [standing,print,command,supply,middle,output]=Array.from({length:6},()=>plain(0x465061))
  box(0,0,0,2.16,1.26,.1,casing)
  box(0,0,.055,2.06,1.16,.02,pcb)
  for(const x of [-.98,.98])for(const y of [-.53,.53])box(x,y,.07,.05,.05,.02,pin)
  box(-.19,.05,.09,.52,.6,.05,chip)
  for(let i=0;i<7;i++)for(const x of [-.47,.09])box(x,-.17+i*.074,.08,.05,.03,.02,pin)
  for(const y of [.29,-.19])box(.68,y,.1,.52,.32,.09,chip)
  box(-.76,.36,.08,.1,.1,.03,standing)
  box(-.76,-.08,.08,.1,.1,.03,print)
  box(-.6,.2,.07,.3,.028,.01,standing);box(-.76,.28,.07,.028,.18,.01,standing)
  box(-.6,-.08,.07,.3,.028,.01,print)
  box(.2,.05,.07,.2,.028,.01,command);box(.3,.05,.07,.028,.5,.01,command)
  for(const y of [.29,-.19])box(.36,y,.07,.14,.028,.01,command)
  box(.68,.52,.08,.06,.16,.02,supply)
  box(.68,.05,.08,.06,.18,.02,middle)
  box(.68,-.49,.08,.06,.3,.02,output)
  const sheet=document.createElement('canvas')
  sheet.width=1024;sheet.height=576
  const c=sheet.getContext('2d')!
  c.font='92px '+getComputedStyle(document.body).getPropertyValue('--font-mono')+',monospace'
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#f6f5f3'
  const text=(label:string,x:number,y:number,size=1)=>{
    c.save();c.translate(512+x*497,288-y*497);c.scale(size,size);c.fillText(label,0,0);c.restore()
  }
  text('ESP32',-.19,.05,.86)
  text('RELAY',.68,.29,.86);text('SSR',.68,-.19,.86)
  text('STAND',-.72,.48,.66);text('PRINT',-.72,-.22,.66);text('MOTOR',.36,-.5,.66)
  const map=new T.CanvasTexture(sheet)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const labels=new T.Mesh(new T.PlaneGeometry(2.06,1.159),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
  labels.position.z=.15
  unit.add(labels)
  // The rear rim shows whether the motor has power.
  const rim=new T.Mesh(new T.TorusGeometry(.385*bikeSize,.016*bikeSize,8,48),output)
  rim.position.copy(onBike(820,642,.09))
  scene.add(rim)
  // The side stand hangs from the frame rail, down to the lift.
  const stand=new T.Group()
  stand.position.copy(onBike(596,652,.2));stand.scale.setScalar(.88)
  scene.add(stand)
  const steel=new T.MeshStandardMaterial({color:0xe6dbce,metalness:.4,roughness:.4}),tip=plain(0xff842e)
  for(const [y,w,h,m] of [[-.13,.035,.26,steel],[-.27,.042,.07,tip],[-.31,.1,.024,steel]] as const){
    const piece=new T.Mesh(block,m)
    piece.position.y=y;piece.scale.set(w,h,.045);stand.add(piece)
  }
  // The fingerprint sensor is a small round pod beside the left grip, with a ring that lights up.
  const pod=new T.Group()
  pod.position.copy(sensor);pod.rotation.z=.32
  scene.add(pod)
  const ring=plain(0xff9a55)
  function disc(r:number,h:number,y:number,m:T.Material){
    const mesh=new T.Mesh(new T.CylinderGeometry(r,r,h,28),m)
    mesh.position.y=y;pod.add(mesh)
  }
  disc(.05,.07,-.045,casing);disc(.046,.012,-.006,ring);disc(.033,.014,-.004,new T.MeshStandardMaterial({color:0xa9abb2,metalness:.6,roughness:.35}))
  // Headlight.
  const beam=plain(0x333646)
  const lens=new T.Mesh(block,beam)
  lens.position.copy(onBike(203,349));lens.rotation.z=.05;lens.scale.set(.017,.046,.108)
  scene.add(lens)
  const reading=makePrint(.46)
  reading.mesh.position.copy(sensor).add(new T.Vector3(.16,.42,-.12))
  scene.add(reading.mesh)
  // Once the lock opens, current shows through the frame on its way from the sensor to the lock and the rear motor.
  const route=new T.CatmullRomCurve3([sensor.clone(),onBike(318,110,-.05),onBike(292,268),lockSpot.clone(),onBike(352,520),onBike(400,630),onBike(600,634),onBike(720,634,.08),onBike(820,642,.09)],false,'centripetal')
  const power=flowing(new T.Color(0xff8a3c),{speed:1.1,gap:.34,glow:4,through:true})
  const current=new T.Mesh(new T.TubeGeometry(route,120,.011,6),power)
  current.renderOrder=4
  scene.add(current)
  const lamp=new T.PointLight(0xffe8b0,0,4.2)
  lamp.position.copy(onBike(130,340,.2));scene.add(lamp)
  const off=new T.Color(0x333646),green=new T.Color(0x4fe070).multiplyScalar(2),stop=new T.Color(0xff3a2c).multiplyScalar(2.6)
  const {lerp,smoothstep}=T.MathUtils
  let rise=0,previous=0
  // `raised` is the stand, `pressed` the finger on the sensor. Returns how far the lock has opened, and the unit has risen.
  return (time:number,shown:number,raised:number,pressed:number,down:boolean,open:boolean)=>{
    // Time stands still under reduced motion, so the unit is simply there or not.
    rise=time?T.MathUtils.damp(rise,Number(open),7,Math.max(0,time-previous)):Number(open)
    previous=time
    const unlock=down?0:smoothstep(pressed,.75,1)
    reading.update(time,shown*smoothstep(pressed,.1,.5)*(1-rise),smoothstep(pressed,.5,.95),isOpen(unlock)?green:live)
    current.visible=unlock>.01&&shown>.01
    power.uniforms.power.value=unlock*shown*.8
    unit.visible=rise>.01
    // It lifts out from under the cap, passes in front of the rider and settles behind his back.
    unit.position.set(lerp(lockSpot.x,-16.95,rise),lerp(lockSpot.y,2.98,rise),12.1+.6*Math.sin(Math.PI*rise))
    unit.scale.setScalar(Math.max(.01,.8*rise))
    stand.rotation.z=down?-.12:lerp(-.12,-1.5,raised)
    const closed=isOpen(unlock),read=pressed>.75
    ring.color.copy(closed?green:stop)
    beam.color.copy(off).lerp(warm,unlock)
    lamp.intensity=unlock*.16
    standing.color.copy(down?idle:warm)
    print.color.copy(read?warm:idle)
    command.color.copy(closed?warm:idle)
    supply.color.copy(live)
    middle.color.copy(closed?live:idle)
    output.color.copy(closed?live:idle)
    return {unlock,rise}
  }
}
