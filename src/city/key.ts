import * as T from 'three'

// One spotlight does the work of a set light: it moves to whichever stop is on screen and casts its shadows.
type Spot=[from:number[],to:number[],color:number,power:number,spread:number]
const spots:Spot[]=[
  [[-7.6,5.6,14.6],[-9.8,1.2,11.5],0xffdcb0,2.3,.34],     // the bench
  [[-12.2,6.2,15.6],[-15.1,1.2,12],0xdfe6ff,2.1,.36],     // the scooter
  [[-13.6,3.55,-2.4],[-15.9,1.3,-6.3],0xd6e4ff,1.9,.5],   // the RF lab
  [[8.9,5.2,-14.2],[8.6,.6,-8.6],0x7fb0ff,2.4,.85],       // the lecture hall, lit from the screen
  [[12.6,3.55,-3.9],[9.2,1.1,-7],0xcfdcff,1.3,.62],       // the thesis table
  [[7.6,17.4,-25.6],[4.2,14,-29.6],0xffd2a0,1.7,.5]       // home
]
export function makeKey(scene:T.Scene,renderer:T.WebGLRenderer){
  const light=new T.SpotLight(0xffffff,0,0,.5,.75,0)
  light.castShadow=true
  light.shadow.mapSize.set(1024,1024)
  light.shadow.bias=-.0006;light.shadow.normalBias=.02;light.shadow.radius=3
  light.shadow.camera.near=1.2;light.shadow.camera.far=14
  light.shadow.autoUpdate=false
  scene.add(light,light.target)
  renderer.shadowMap.autoUpdate=true
  let frames=0
  /** `weights` says how far each stop has the stage, in the order above. */
  return (weights:number[])=>{
    // The sun's shadows of the city are drawn once. After that, things that move may cast for this light too.
    if(++frames===3)scene.traverse(o=>{
      if(o instanceof T.Mesh&&!Array.isArray(o.material)&&o.material instanceof T.MeshStandardMaterial&&!o.material.transparent)o.castShadow=o.receiveShadow=true
    })
    const best=weights.indexOf(Math.max(...weights)),weight=weights[best]
    const [from,to,color,power,spread]=spots[best]
    // Two stops never share the light, so it is dark whenever it moves.
    const rest=Math.max(0,...weights.filter((_,i)=>i!==best))
    light.intensity=power*Math.max(0,weight-rest)
    light.position.fromArray(from);light.target.position.fromArray(to)
    light.color.setHex(color);light.angle=spread
    light.shadow.needsUpdate=light.intensity>.01&&frames>3
  }
}
