import * as T from 'three'
import type {makeAvatar} from './Avatar'
import {reach} from './Ride'

// What makes mini-me a character: he looks at things, blinks, shifts his weight and reacts.
// The scenes pose him first. This adds to that pose, so his hands stay on whatever he is holding.
// Angles are radians in his own space. He faces +Z, and his right side is index 0.
const {clamp,lerp,smoothstep}=T.MathUtils
const {sin,PI,random}=Math

type Arm={x:number,z:number,elbow:number,out:number}
type Act={
  nod?:number,shake?:number,roll?:number,lean?:number,sway?:number,crouch?:number,hop?:number
  arms?:[Arm?,Arm?],hand?:T.Vector3,shut?:number,brow?:number,smile?:number,viewer?:boolean
}
// Rises over `a` seconds and falls over the last `b`.
const hold=(t:number,length:number,a=.25,b=.35)=>smoothstep(t,0,a)*(1-smoothstep(t,length-b,length))
const leap=(t:number,from:number,to:number)=>t>from&&t<to?4*(t-from)*(to-t)/(to-from)**2:0
// Arms go up past his front, and swing back first to gather speed.
const up:Arm={x:-2.65,z:.5,elbow:-.2,out:0},back:Arm={x:.6,z:.3,elbow:-.45,out:0}
// Points on his face, measured from the neck joint.
const hinge=new T.Vector3(-.108,.118,.14),chin=new T.Vector3(-.03,-.045,.145)

const acts={
  wave:[2.5,t=>({viewer:true,smile:1,brow:.7,roll:.1,sway:.05,
    arms:[{x:-.35,z:1.85,elbow:-.1,out:1.1+.45*sin(t*12.5)*hold(t,2.5,.35,.5)}]})],
  nod:[.95,t=>({nod:.3*sin(t*13.2)*hold(t,.95,.08,.3),smile:.5})],
  no:[1.15,t=>({shake:.5*sin(t*11.4)*hold(t,1.15,.08,.35),brow:-.6})],
  // Bend, jump, land and bounce once more.
  cheer:[1.75,t=>({viewer:true,smile:1,brow:1,hop:.2*leap(t,.2,.62)+.08*leap(t,.8,1.08),
    crouch:.42*smoothstep(t,0,.12)*(1-smoothstep(t,.17,.22))+.36*leap(t,.6,.84)+.2*leap(t,1.07,1.3),
    arms:t<.17?[back,back]:t<1.4?[up,up]:[]})],
  pump:[1.05,t=>({smile:.8,brow:.4,nod:.12*leap(t,.25,.6),sway:-.06*leap(t,.2,.8),
    arms:[{x:t<.28?-1.25:-.5,z:.3,elbow:-2.1,out:0}]})],
  slump:[1.9,t=>({nod:.34,lean:.17,brow:-1,shake:.16*sin(t*8)*hold(t,1.9,.5,.5),shut:t>.35&&t<.95?1:0,
    arms:[{x:-.22,z:.05,elbow:-.05,out:0},{x:-.22,z:.05,elbow:-.05,out:0}]})],
  glasses:[1.5,t=>({hand:hinge,nod:t>.45&&t<.85?-.07:.06,shut:t>.5&&t<.72?1:0})],
  think:[3.4,()=>({hand:chin,roll:-.1,nod:-.05,brow:.4})],
  stretch:[2.5,t=>({nod:-.24,lean:-.13,sway:.07*sin(t*2.4),shut:t>.5&&t<1.8?1:0,arms:[up,up]})]
} satisfies Record<string,[number,(t:number)=>Act]>
export type ActName=keyof typeof acts

// A damped spring keeps its speed when the target changes, so one reaction can cut into another.
function spring(rate:number,damping:number){
  const s={x:0,v:0,to(goal:number,dt:number){
    const w=2*PI*rate
    for(let left=dt;left>0;left-=1/120){
      const h=Math.min(left,1/120)
      s.v+=(w*w*(goal-s.x)-2*damping*w*s.v)*h
      s.x+=s.v*h
    }
    return s.x
  }}
  return s
}

export type Scene={
  time:number,camera:T.Camera
  /** How free his arms and body are, and his head. 0 leaves the scene's own pose alone. */
  body:number,head:number
  /** 0 to 1, how much he is walking. */
  walking:number
  /** Allows turning on the spot to face the viewer. */
  turns:boolean
  /** Prefers his left hand, where his right one has no room. */
  left:boolean
  /** What he watches while nobody moves the pointer. */
  focus?:T.Vector3
  /** Small things he may do on his own here. */
  habits:readonly (ActName|'glance')[]
}

export function makeLife({root,rig,model}:ReturnType<typeof makeAvatar>){
  const {hips,upper,head,arms,legs,bat}=rig
  const yaw=spring(2.1,.82),pitch=spring(2.3,.85),attention=spring(1.7,1)
  const roll=spring(1.8,.7),nod=spring(4.5,.7),shake=spring(5,.75),lean=spring(2,.42),sway=spring(1.5,.7)
  const crouch=spring(7,.8),shift=spring(.55,1),turn=spring(1.35,1),brow=spring(4,.75),smile=spring(2.6,.9)
  // The elbow trails the shoulder a little.
  const limbs=arms.map(()=>({weight:spring(2.6,1),x:spring(3.1,.72),z:spring(3.1,.72),elbow:spring(2.7,.68),out:spring(3.4,.62)}))
  const touch=spring(2.1,1)
  let act:readonly [number,(t:number)=>Act]|undefined,began=0,queued:ActName|undefined,after=0,lead=0,fresh=false
  let time=0,before=0,strolled=0,quiet=0,hop=0,shut=0,free=0,looks=0
  let blink=2,twice=false,habit=5,glance=0,drift=0,driftX=0,driftY=0,side=1,shifted=4,last:string|undefined,tapped=0
  let pointed=-9,near=false,aimX=0,aimY=0
  const pointer=new T.Vector2(),aim=new T.Vector3(),toward=new T.Vector3(),spot=new T.Vector3(),target=new T.Vector3(),elbowWay=new T.Vector3()

  function play(name:ActName,delay=0){
    if(delay){queued=name;after=time+delay;return}
    act=acts[name];began=time;fresh=true;queued=undefined;habit=time+7+5*random()
  }
  /** The direction from his eyes to a world point, in his own space. */
  function angles(point:T.Vector3){
    root.worldToLocal(aim.copy(point)).sub(spot.set(0,hips.position.y+.73,0))
    return [Math.atan2(aim.x,aim.z),-Math.atan2(aim.y,Math.hypot(aim.x,aim.z))] as const
  }
  return {
    play,
    /** Pointer in normalised device coordinates. */
    point(x:number,y:number,over:boolean){pointer.set(x,y);pointed=time;near=over},
    /** Each tap gets a different answer. */
    tap(){play((['wave','cheer','nod','pump'] as const)[tapped++%4])},
    busy:()=>!!act||!!queued,
    /** Runs before he is posed. Returns what the pose itself has to know. */
    update(scene:Scene){
      const {camera,walking,habits}=scene
      time=scene.time
      const dt=clamp(time-before,0,.1)
      before=time
      const ease=1-Math.exp(-14*dt)
      free+=(scene.body-free)*ease;looks+=(scene.head-looks)*ease
      if(walking>.05)quiet=time
      const settled=time-quiet
      // A little follow-through when he sets off and when he stops.
      lean.v-=(walking-strolled)*.75
      strolled=walking
      if(queued&&time>=after)play(queued)
      if(act&&time-began>act[0])act=undefined
      if(!act&&!queued&&time>habit){
        habit=time+6+6*random()
        const pool=habits.filter(name=>name!==last)
        const pick=pool[Math.floor(random()*pool.length)]
        if(pick&&settled>2.5){
          last=pick
          if(pick==='glance')glance=time+1.9
          else play(pick)
        }
      }
      const now:Act=act?.[1](time-began)??{}
      const env=act?hold(time-began,act[0],.1,.3):0

      // Eyes and head: a reaction for the viewer, then the pointer, then his work.
      const following=time-pointed<2.6
      camera.getWorldDirection(toward).negate()
      // One-handed moves use the hand that the viewer can see.
      if(fresh){
        fresh=false
        const across=root.localToWorld(aim.set(1,0,0)).sub(root.position).dot(toward)/root.scale.x
        lead=scene.left||across>.45&&!(now.viewer&&scene.turns)?1:0
      }
      const reachOut=root.scale.y*2.4
      let watching=0
      if(now.viewer||glance>time||following){
        // The pointer lies on a pane between him and the viewer.
        head.getWorldPosition(spot)
        const depth=spot.clone().project(camera)
        if(following&&!now.viewer&&glance<time)depth.set(pointer.x,pointer.y,depth.z).unproject(camera)
        else depth.copy(spot)
        depth.addScaledVector(toward,reachOut)
        const [a,b]=angles(depth)
        // Past his shoulder it is more natural to ignore it than to twist.
        watching=(now.viewer||glance>time?1:.9)*(1-smoothstep(Math.abs(a),1.75,2.25))
        if(watching>.01){aimX=clamp(a,-1.25,1.25);aimY=clamp(b,-.5,.26)}
      }else if(scene.focus){
        const [a,b]=angles(scene.focus)
        watching=.8*(1-smoothstep(Math.abs(a),1.5,2))
        aimX=clamp(a,-1.1,1.1)+driftX;aimY=clamp(b,-.45,.2)+driftY
      }else{aimX=driftX;aimY=driftY}
      yaw.to(aimX,dt);pitch.to(aimY,dt)
      attention.to(watching*looks,dt)
      if(time>drift){drift=time+.9+2.2*random();driftX=(random()-.5)*.2;driftY=(random()-.5)*.09}

      // Turn round to answer someone behind him.
      const viewer=Math.atan2(toward.x,toward.z)
      const wants=now.viewer&&scene.turns&&walking<.05&&time-began<act![0]-.35
      const turned=turn.x
      turn.to(wants?1:0,dt)
      const shuffle=clamp(Math.abs(turn.x-turned)/Math.max(dt,.001)*.2,0,.5)

      nod.to((now.nod??0)*env,dt);shake.to((now.shake??0)*env,dt)
      roll.to((now.roll??0)*env+(near&&following?.06:0),dt)
      lean.to((now.lean??0)*env,dt);sway.to((now.sway??0)*env,dt)
      crouch.to(now.crouch??0,dt)
      hop=now.hop??0
      brow.to((now.brow??0)*env+(near&&following?.5:0),dt)
      smile.to(Math.max((now.smile??0)*env,near&&following?.7:0),dt)
      limbs.forEach((limb,i)=>{
        const goal=now.arms?.[now.arms.length===1?i-lead:i]
        // At rest the angles follow the next goal at once, so an arm never swings through an old pose.
        if(goal&&limb.weight.x<.02)for(const key of ['x','z','elbow','out'] as const){limb[key].x=goal[key]*.5;limb[key].v=0}
        limb.weight.to(goal&&act&&time-began<act[0]-.35?1:0,dt)
        if(goal)for(const key of ['x','z','elbow','out'] as const)limb[key].to(goal[key],dt)
      })
      if(now.hand)target.copy(now.hand)
      touch.to(now.hand&&act&&time-began<act[0]-.5?1:0,dt)

      // Rest on one leg, then the other.
      if(time>shifted){shifted=time+5+6*random();side=-side}
      shift.to(side*(1-walking),dt)

      // Blink every few seconds, sometimes twice, and close for longer when a reaction asks.
      if(time>blink+.2){twice=!twice&&random()<.18;blink=time+(twice?.12:2.2+3.6*random())}
      const lid=time-blink
      shut=Math.max(lid>0?smoothstep(lid,0,.06)*(1-smoothstep(lid,.09,.19)):0,shut>.01||now.shut?clamp(shut+(now.shut?dt/.09:-dt/.13),0,1):0)
      return {crouch:crouch.x*free,air:hop*3.4*free,turn:turn.x*free,viewer,shuffle:shuffle*free}
    },
    /** How much a gesture uses each arm. */
    hands:()=>limbs.map(({weight},i)=>clamp(Math.max(weight.x,i===lead?touch.x:0),0,1)*free),
    /** Runs after every other pose. */
    apply(){
      const w=attention.x,standing=free*(1-clamp(hop*20,0,1))
      hips.position.y+=hop*free
      // Weight shift: the hips move over one foot and both feet stay where they are.
      const reachLeg=legs[0].knee.position.length()+legs[0].ankle.position.length()
      const over=shift.x*.026*standing,angle=Math.asin(over/reachLeg)
      hips.position.x=over
      legs.forEach(({thigh,ankle})=>{thigh.rotation.z-=angle;ankle.rotation.z+=angle})
      upper.rotation.z+=(sway.x+shift.x*.03)*free
      upper.rotation.x+=lean.x*free
      const body=clamp(yaw.x*.3,-.32,.32)*w*free
      upper.rotation.y+=body
      head.rotation.y=lerp(head.rotation.y,yaw.x,w)-body+shake.x*looks
      head.rotation.x=lerp(head.rotation.x,pitch.x,w*.92)+nod.x*looks-lean.x*free*.6
      head.rotation.z=head.rotation.z*(1-.6*w)+roll.x*looks-(sway.x+shift.x*.03)*free*.7
      limbs.forEach(({weight,x,z,elbow,out},i)=>{
        const k=clamp(weight.x,0,1)*free,sign=i?1:-1,arm=arms[i]
        if(k<.001)return
        arm.shoulder.rotation.set(lerp(arm.shoulder.rotation.x,x.x,k),lerp(arm.shoulder.rotation.y,0,k),lerp(arm.shoulder.rotation.z,sign*z.x,k))
        arm.elbow.rotation.set(lerp(arm.elbow.rotation.x,elbow.x,k),0,sign*out.x*k)
      })
      if(touch.x>.002&&free>0){
        const {shoulder,elbow,hand}=arms[lead],sign=lead?-1:1
        // The point is on his head, so the hand follows when the head moves.
        root.updateWorldMatrix(true,true)
        head.localToWorld(spot.copy(target).setX(target.x*sign))
        reach(shoulder,elbow,hand.position.length()+.13,spot,elbowWay.set(-.7*sign,-1,.15),-1,clamp(touch.x,0,1)*free)
      }
      // He lifts the bat with the arm that holds it.
      bat.rotation.x=lerp(bat.rotation.x,-.15,clamp(limbs[1].weight.x,0,1)*free)
      model.face(shut,brow.x,smile.x,clamp(aimX-yaw.x,-.4,.4)*w,clamp(aimY-pitch.x,-.25,.25)*w)
    }
  }
}
