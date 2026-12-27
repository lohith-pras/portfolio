import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import type {Rig} from './Avatar'

// Dresses the joints of Avatar.ts in the sculpted figure. The joints stay in charge: every frame the
// skeleton copies them, and the recorded walk takes over while he strolls.
const {clamp,lerp}=T.MathUtils
const down=new T.Vector3(0,-1,0)

// One cycle of the recorded walk covers 1.45 m, and he stands 1.28 times life size in the city.
export const gait=2*Math.PI/(1.45*1.28)

export type Face=(shut:number,brow:number,smile:number,gazeX:number,gazeY:number)=>void

export function wearModel(root:T.Group,rig:Rig,ready:()=>void){
  let update:((stride:number,walking:number,hands:number[])=>void)|undefined,face:Face|undefined
  let gone=false,clear=()=>{}
  new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load('/mini-me.glb',({scene,animations})=>{
    const bones=new Map<string,T.Bone>(),meshes:T.Mesh[]=[]
    scene.traverse(o=>{
      if(o instanceof T.Bone)bones.set(o.name.replace(/^mixamorig:?/,''),o)
      // The painted highlight glows, and fills the whole eye when he is small.
      if(o.name==='Glint')o.visible=false
      // He arrives after key.ts has set the shadows of the scene.
      if(o instanceof T.Mesh){o.castShadow=true;o.frustumCulled=false;meshes.push(o)}
    })
    clear=()=>{
      root.remove(scene)
      for(const {geometry,material} of meshes){
        geometry.dispose()
        for(const m of [material].flat() as T.MeshStandardMaterial[]){for(const map of [m.map,m.normalMap,m.roughnessMap])map?.dispose();m.dispose()}
      }
    }
    if(gone)return clear()
    scene.updateMatrixWorld(true)
    const get=(name:string)=>{const bone=bones.get(name);if(!bone)throw new Error('Missing bone '+name);return bone}
    const place=(bone:T.Object3D)=>new T.Vector3().setFromMatrixPosition(bone.matrixWorld)
    // Every bone that moves, from the hips outwards, with how it stood at rest.
    const order=[...bones.values()].map(bone=>({bone,rest:bone.getWorldQuaternion(new T.Quaternion()),pose:new T.Quaternion(),
      clip:new T.Quaternion(),own:0}))
    const depth=(o:T.Object3D):number=>o.parent?1+depth(o.parent):0
    order.sort((a,b)=>depth(a.bone)-depth(b.bone))
    const find=(name:string)=>order.find(({bone})=>bone===get(name))!
    const hips=find('Hips'),spine=['Spine','Spine1','Spine2'].map(find),neck=find('Neck'),head=find('Head')
    const base=place(hips.bone)
    const eyes=order.filter(({bone})=>/Eye$/.test(bone.name))
    // The sculpt's limbs hang at a slight angle. `straight` turns each one to point down, like the joints.
    const limb=(name:string,next:string)=>{
      const part=find(name),along=place(get(next)).sub(place(part.bone))
      return {part,length:along.length(),straight:new T.Quaternion().setFromUnitVectors(along.normalize(),down)}
    }
    const sides=['Right','Left'].map(side=>({
      clavicle:find(side+'Shoulder'),upper:limb(side+'Arm',side+'ForeArm'),fore:limb(side+'ForeArm',side+'Hand'),hand:find(side+'Hand'),
      thigh:limb(side+'UpLeg',side+'Leg'),shin:limb(side+'Leg',side+'Foot'),foot:find(side+'Foot'),toe:find(side+'ToeBase')
    }))
    const mixer=new T.AnimationMixer(scene),walk=animations.find(({name})=>name==='walk')
    const action=walk&&mixer.clipAction(walk).play()
    const lids=meshes.filter(mesh=>mesh.morphTargetDictionary)
    const from=new T.Quaternion(),turn=new T.Quaternion(),mine=new T.Quaternion(),spare=new T.Quaternion()
    // Where a joint points, in the figure's own space.
    const facing=new T.Quaternion(),flip=new T.Matrix4()
    const read=(joint:T.Object3D,into:T.Quaternion)=>joint.getWorldQuaternion(into).premultiply(facing)
    const spot=(joint:T.Object3D)=>new T.Vector3().setFromMatrixPosition(joint.matrixWorld).applyMatrix4(flip)
    const a=new T.Vector3(),b=new T.Vector3(),look=new T.Euler(0,0,0,'YXZ')
    /** Places a bone so that it stands like a joint turned by `by`. */
    function set(part:typeof hips,by:T.Quaternion,straight?:T.Quaternion){
      part.pose.copy(by)
      if(straight)part.pose.multiply(straight)
      part.pose.multiply(part.rest)
    }
    // He looks where he wants to while he walks.
    for(const part of [neck,head,...eyes])part.own=1
    update=(stride,walking,hands)=>{
      root.updateWorldMatrix(true,true)
      root.getWorldQuaternion(facing).invert();flip.copy(root.matrixWorld).invert()
      // The recorded walk follows the ground he covers, so his feet do not slide.
      if(action){
        action.time=((stride/(2*Math.PI))%1+1)%1*walk!.duration
        mixer.update(0)
        for(const part of order)part.clip.copy(part.bone.quaternion)
      }
      const strolling=action?walking:0,stand=a.copy(hips.bone.position).clone()
      const low=read(rig.hips,new T.Quaternion()),high=read(rig.upper,new T.Quaternion()),top=read(rig.head,new T.Quaternion())
      set(hips,low)
      spine.forEach((part,i)=>set(part,from.slerpQuaternions(low,high,(i+1)/3)))
      set(neck,from.slerpQuaternions(high,top,.45));set(head,top)
      // The eyes get to a thing before the head does.
      for(const eye of eyes)set(eye,turn.copy(top).multiply(spare.setFromEuler(look)))
      sides.forEach((side,i)=>{
        const arm=rig.arms[i],leg=rig.legs[i]
        // An arm that holds something or makes a gesture does not swing with the walk.
        for(const part of [side.clavicle,side.upper.part,side.fore.part,side.hand])part.own=clamp(hands[i],0,1)
        read(arm.shoulder,turn)
        // The collarbone helps to lift the arm.
        const lift=clamp((a.copy(down).applyQuaternion(turn).applyQuaternion(spare.copy(high).invert()).y+.1)/1.1,0,1)
        set(side.clavicle,from.copy(high).multiply(spare.setFromAxisAngle(a.set(0,0,1),(i?1:-1)*.38*lift)))
        set(side.upper.part,turn,side.upper.straight)
        set(side.fore.part,read(arm.elbow,turn),side.fore.straight)
        set(side.hand,read(arm.hand,turn),side.fore.straight)
        set(side.thigh.part,read(leg.thigh,turn),side.thigh.straight)
        set(side.shin.part,read(leg.knee,turn),side.shin.straight)
        read(leg.ankle,turn);set(side.foot,turn);set(side.toe,turn)
      })
      const joint=spot(rig.hips)
      hips.bone.position.set(lerp(joint.x+base.x,stand.x,strolling),lerp(joint.y,stand.y,strolling),lerp(joint.z+base.z,stand.z,strolling))
      const settle=()=>{for(const {bone,pose,clip,own} of order){
        bone.parent!.matrixWorld.decompose(a,from,b);from.premultiply(facing)
        bone.quaternion.copy(from.invert().multiply(pose))
        if(strolling>0)bone.quaternion.slerp(clip,strolling*(1-own))
        bone.updateMatrixWorld(true)
      }}
      settle()
      // The bent spine moves the shoulders a little. Reach again, so his hands stay on the things he holds.
      sides.forEach(({upper,fore},i)=>{
        if(strolling*(1-upper.part.own)===1)return
        const {elbow,hand:wrist}=rig.arms[i],shoulder=spot(upper.part.bone),goal=spot(wrist),bend=spot(elbow)
        const line=goal.clone().sub(shoulder),l1=upper.length,l2=fore.length
        const d=clamp(line.length(),Math.abs(l1-l2)+.001,l1+l2-.0005)
        line.normalize()
        const out=bend.sub(shoulder);out.addScaledVector(line,-out.dot(line)).normalize()
        const angle=Math.acos(clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1))
        const middle=line.clone().multiplyScalar(l1*Math.cos(angle)).addScaledVector(out,l1*Math.sin(angle))
        const tip=line.multiplyScalar(d).sub(middle).normalize();middle.normalize()
        for(const [part,to] of [[upper,middle],[fore,tip]] as const){
          // Turn each part from where it points to where it should point.
          mine.copy(part.part.pose).multiply(spare.copy(part.part.rest).invert()).multiply(turn.copy(part.straight).invert())
          a.copy(down).applyQuaternion(mine)
          part.part.pose.premultiply(turn.setFromUnitVectors(a,to))
        }
      })
      settle()
    }
    face=(shut,brow,smile,gazeX,gazeY)=>{look.set(gazeY,gazeX,0);for(const mesh of lids){
      const at=mesh.morphTargetDictionary!,set=(name:string,value:number)=>{if(name in at)mesh.morphTargetInfluences![at[name]]=clamp(value,0,1)}
      // At rest his eyelids are relaxed. A full smile opens his mouth, or it would not read from afar.
      const lid=.16+.84*shut
      set('blink_L',lid);set('blink_R',lid);set('brow_up',brow);set('brow_down',-brow);set('smile',smile);set('mouth_open',.6*smile**4)
    }}
    root.add(scene)
    ready()
  },undefined,error=>console.warn('Mini me could not be loaded',error))
  return {
    /** `hands` says how much each arm keeps its own pose while he walks. */
    update(stride:number,walking:number,hands:number[]){update?.(stride,walking,hands)},
    face:((...now)=>face?.(...now)) as Face,
    dispose(){gone=true;clear()}
  }
}
