import * as T from 'three'
import {gait} from './Model'

// Studio floor in city coordinates. See Loft.ts for the furniture.
const floor=new T.Vector3(4.7,13.77,-28.7)
// Where mini-me stands for each project, and which way he faces.
const spots=[[2.35,.5,-2.2],[-1.3,.6,1.571],[-2.3,-.1,-2.6],[2.35,.1,-2.35]]
// The object each project belongs to: car, stumps, dictionaries, PC.
const objects=[[-1.45,1.62,-1.62],[-2,1.32,.6],[-2.7,3.05,-3],[1.35,1.06,-1.1]]
const flight=1.05

export function makeHome(scene:T.Scene,button:HTMLButtonElement,score:Element){
  const at=new T.Vector3(spots[0][0],0,spots[0][1])
  let heading=spots[0][2],stride=0,walking=0,last=0,time=0,still=false,near=false
  let bowled=-9,hit=-9,ended=-9,reach=0,power=0,live=false,waiting=false,ready=false,runs=0,balls=0,said='READY',turn=0

  button.textContent='Bowl'
  score.textContent='0 runs · 0 balls'
  const ball=new T.Mesh(new T.SphereGeometry(.062,14,10),new T.MeshStandardMaterial({color:0xa81e24,roughness:.5}))
  ball.visible=false
  scene.add(ball)
  const pins=objects.map(([x,y,z])=>{
    const pin=new T.Mesh(new T.OctahedronGeometry(.075),new T.MeshBasicMaterial({color:0xffe2aa}))
    pin.position.set(x,y,z).add(floor)
    pin.visible=false
    scene.add(pin)
    return pin
  })
  function result(gained:number,call:string){
    live=false;ended=time;runs+=gained;balls++;said=call
    button.textContent='Bowl again'
    score.textContent=call+' · '+runs+(runs===1?' run · ':' runs · ')+balls+(balls===1?' ball':' balls')
  }
  function bowl(){
    waiting=false;live=true;bowled=time;hit=-9;power=0;said='...'
    button.textContent='Hit!'
  }
  // The same button bowls and then plays the shot, so it works from the keyboard.
  function bat(){
    if(still){
      const gained=[4,6,1][turn++%3]
      return result(gained,gained===6?'SIX!':gained===4?'FOUR!':'ONE')
    }
    if(!live){
      // A late swing should not bowl the next ball.
      if(time-ended<.5)return
      // Hold the ball until mini-me has walked to the crease.
      if(ready)bowl()
      else{waiting=true;button.textContent='Coming...'}
      return
    }
    if(hit>0)return
    hit=time
    const miss=Math.abs(time-bowled-flight)
    reach=time-bowled
    power=miss<.09?6:miss<.17?4:miss<.28?1:0
    if(power)result(power,power===6?'SIX!':power===4?'FOUR!':'ONE')
  }
  function update(now:number,selected:number,reduced:boolean,visible:boolean){
    const dt=Math.min(.1,Math.max(0,now-time))
    time=now;still=reduced;near=visible
    const [x,z,face]=spots[selected]
    const dx=x-at.x,dz=z-at.z,distance=Math.hypot(dx,dz)
    if(reduced){at.set(x,0,z);heading=face;walking=0}
    else{
      const move=Math.min(distance,dt*2.4)
      if(distance>.001){at.x+=dx/distance*move;at.z+=dz/distance*move}
      stride+=move*gait
      const goal=distance>.12?Math.atan2(dx,dz):face
      heading+=Math.atan2(Math.sin(goal-heading),Math.cos(goal-heading))*Math.min(1,dt*9)
      walking+=(Number(distance>.05)-walking)*Math.min(1,dt*10)
    }
    pins.forEach((pin,i)=>{
      pin.visible=near
      pin.material.color.set(i===selected?0xff792d:0xffe2aa)
      pin.position.y=floor.y+objects[i][1]+(reduced?0:.035*Math.sin(now*2.4+i))
      pin.rotation.y=reduced?0:now
    })
    if((live||waiting)&&selected!==1){live=waiting=false;button.textContent='Bowl'}
    ready=selected===1&&distance<.05&&walking<.1
    if(waiting&&ready)bowl()
    const age=now-bowled
    if(live&&age>flight+.3)result(0,'BOWLED')
    ball.visible=near&&selected===1&&!reduced&&(live||power>0&&now-hit<1.1)
    if(ball.visible){
      const crease=spots[1][0]+.62
      if(power&&hit>bowled){
        const s=now-hit,start=T.MathUtils.lerp(3,crease,Math.min(1,reach/flight))
        ball.position.set(start+s*(2.5+power),.6+s*(1+power*.85)-s*s*1.6,.75+s*power*.5)
      }else{
        // One bounce, just short of the bat.
        const p=age/flight,pitch=.68
        const y=p<pitch?T.MathUtils.lerp(1.7,.23,(p/pitch)**1.7):.23+.5*Math.sin(Math.min(1,(p-pitch)/(1-pitch))*1.4)
        ball.position.set(T.MathUtils.lerp(3,crease,p),y,.75)
      }
      ball.position.add(floor)
    }
    last=selected
  }
  const point=new T.Vector3()
  const watched=new T.Vector3()
  return {
    bat,update,
    runs:()=>runs,call:()=>balls+'|'+said,
    // The object under the pointer, in stage pixels, or -1.
    pick(camera:T.Camera,x:number,y:number,w:number,h:number){
      let best=-1,close=46
      objects.forEach(([a,b,c],i)=>{
        point.set(a,b-.18,c).add(floor).project(camera)
        const d=Math.hypot((point.x+1)*w/2-x,(1-point.y)*h/2-y)
        if(d<close){close=d;best=i}
      })
      return best
    },
    me:()=>({
      foot:at.clone().add(floor),heading,stride,walking,selected:last,
      // His eyes follow the ball, then go back to the thing he stands at.
      focus:ball.visible?ball.position:watched.fromArray(objects[Math.max(0,last)]).add(floor),
      batting:last===1&&walking<.4,playing:live||waiting||time-hit<.9,
      swing:T.MathUtils.smoothstep(time-hit,0,.13)*(1-T.MathUtils.smoothstep(time-hit,.45,.9))
    })
  }
}
