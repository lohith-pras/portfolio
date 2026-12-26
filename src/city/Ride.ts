import * as T from 'three'
import {bikeSize,onBike} from './Kix'
import type {makeAvatar} from './Avatar'

// Seats any figure that has these joints: hips, upper, and for each side shoulder, elbow, hand, thigh, knee
// and ankle. Limbs point down their own -Y and the figure faces +Z. The left side is index 1.
type Rig=ReturnType<typeof makeAvatar>['rig']
export const beside=new T.Vector3(-15.55,.3,13.22)
export const sensor=onBike(332,80,-.235)
// He sits in the dip of the seat, with his weight behind the middle of the floor.
const saddle=onBike(622,291)
const grip=onBike(326,90,.4)
const floor=onBike(500,604).y,toes=onBike(452,604).x
// Heights above the saddle and the floor, on a figure of scale 1.
const seat=.07,sole=.105
const {lerp,smoothstep}=T.MathUtils

const x=new T.Vector3(),y=new T.Vector3(),z=new T.Vector3(),basis=new T.Matrix4(),turn=new T.Quaternion()
// Two-bone reach. `way` is the direction the elbow or knee should point, in the parent's space.
export function reach(first:T.Object3D,second:T.Object3D,end:number,target:T.Vector3,way:T.Vector3,hinge:number,weight:number){
  if(weight<=0)return
  first.parent!.updateWorldMatrix(true,false)
  const goal=first.parent!.worldToLocal(target.clone()).sub(first.position)
  const a=second.position.length(),b=end
  const d=T.MathUtils.clamp(goal.length(),Math.abs(a-b)+.001,a+b-.0005)
  goal.normalize()
  const side=way.clone().addScaledVector(goal,-way.dot(goal)).normalize()
  const angle=Math.acos(T.MathUtils.clamp((a*a+d*d-b*b)/(2*a*d),-1,1))
  const bone=goal.clone().multiplyScalar(Math.cos(angle)).addScaledVector(side,Math.sin(angle))
  // The elbow turns about the normal of the plane of the arm. The upper arm would flip it in a tight fold.
  x.crossVectors(side,goal).normalize().multiplyScalar(hinge)
  const rest=goal.multiplyScalar(d).addScaledVector(bone,-a).normalize()
  y.copy(bone).negate();z.crossVectors(x,y)
  turn.setFromRotationMatrix(basis.makeBasis(x,y,z))
  first.quaternion.slerp(turn,weight)
  rest.applyQuaternion(turn.invert())
  second.quaternion.slerp(turn.setFromAxisAngle(x.set(1,0,0),Math.atan2(-rest.z,-rest.y)),weight)
}

export function makeRide(root:T.Object3D,{hips,upper,head,arms,legs}:Rig){
  // The sculpted hand is a fist, so the ride adds the finger that does the unlocking.
  const finger=new T.Mesh(new T.CapsuleGeometry(.0155,.055,4,10),new T.MeshStandardMaterial({color:'#b9693d',roughness:.72}))
  finger.position.set(0,-.112,.012)
  arms[1].hand.add(finger)
  const tip=.155
  const world=new T.Quaternion(),spare=new T.Quaternion()
  const loose=[...arms.flatMap(({shoulder,elbow,hand})=>[shoulder,elbow,hand]),...legs.flatMap(({thigh,knee,ankle})=>[thigh,knee,ankle])]
  return {
    // The walking pose only turns some axes, so clear what the ride left behind before each pose.
    rest(){for(const joint of loose)joint.rotation.set(0,0,0)},
    /** Where he holds a box, in front of his chest. */
    chest(){
      root.updateWorldMatrix(true,true)
      return root.localToWorld(new T.Vector3(0,hips.position.y+.17,.36))
    },
    /** Puts both hands on the sides of a box. */
    carry(box:T.Object3D,amount:number){
      if(amount<=0)return
      arms.forEach(({shoulder,elbow,hand},i)=>{
        const side=i?1:-1,spot=new T.Vector3(side*.33,0,0).applyQuaternion(root.quaternion).multiplyScalar(box.scale.x).add(box.position)
        reach(shoulder,elbow,hand.position.length()+.04,spot,z.set(side*.5,-1,-.2).clone(),-1,amount)
      })
    },
    // `sit` carries him from the floor to the saddle, `touch` brings the finger to the sensor.
    update(sit:number,touch:number,time:number){
      finger.visible=sit>.02
      if(sit<=0)return
      const settle=smoothstep(sit,.45,1)
      const size=root.scale.y,height=(hips.position.y-seat)*size
      const up=smoothstep(sit,0,.62),over=smoothstep(sit,.12,.95)
      root.position.set(lerp(beside.x,saddle.x,over),
        lerp(beside.y,saddle.y-height,up)+.34*Math.sin(Math.PI*sit),lerp(beside.z,saddle.z,over))
      root.quaternion.slerp(turn.setFromAxisAngle(y.set(0,1,0),Math.PI/2),smoothstep(sit,.05,.6))
      upper.rotation.x+=settle*(.17+.06*touch)
      upper.rotation.y+=settle*-.1*touch
      head.rotation.x=lerp(head.rotation.x,-.1+.27*touch,settle)
      head.rotation.y=lerp(head.rotation.y,.26*touch+.03*Math.sin(time*1.3),settle)
      head.rotation.z=lerp(head.rotation.z,0,settle)
      root.updateWorldMatrix(true,true)
      legs.forEach(({thigh,knee,ankle},i)=>{
        // Feet flat on the floor, straight below the knees.
        const side=i?1:-1,shin=ankle.position.length()
        const spot=thigh.getWorldPosition(new T.Vector3()),ankleY=floor+sole*size
        const drop=spot.y-ankleY-shin*size,span=knee.position.length()*size
        spot.x=Math.min(toes,spot.x+Math.sqrt(Math.max(.02,span*span-drop*drop)))
        spot.y=ankleY;spot.z-=side*.015
        reach(thigh,knee,shin,spot,z.set(side*.1,.4,1).clone(),1,settle)
        knee.updateWorldMatrix(true,false)
        knee.getWorldQuaternion(world);root.getWorldQuaternion(spare)
        ankle.quaternion.slerp(world.invert().multiply(spare),settle)
      })
      const hold=smoothstep(sit,.6,1)
      const rest=onBike(326,90,-.4)
      reach(arms[0].shoulder,arms[0].elbow,arms[0].hand.position.length()+.05,grip,z.set(-.55,-1,-.1).clone(),-1,hold)
      // The finger hovers over the sensor for a moment before it presses.
      const press=sensor.clone().add(x.set(-.02,.13*(1-smoothstep(touch,.55,1)),0))
      reach(arms[1].shoulder,arms[1].elbow,arms[1].hand.position.length()+lerp(.05,tip,touch),rest.lerp(press,smoothstep(touch,0,.6)),z.set(.75,-.7,-.1).clone(),-1,hold)
      for(const arm of arms)arm.hand.quaternion.slerp(turn.identity(),hold)
    }
  }
}
