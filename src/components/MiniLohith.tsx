'use client'

import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, Group, MathUtils, MeshStandardMaterial } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const soft = new RoundedBoxGeometry(1,1,1,2,.18)
const skin = '#b57249', ink = '#211a19', navy = '#263249'
const school = new Color('#fff9e9'), college = new Color('#6190ae'), engineering = new Color('#334554')

const masters = new Color('#bc8841'), ni = new Color('#415688'), lab = new Color('#e0f4ee')

function Part({ at, size, color }: { at: [number,number,number], size: [number,number,number], color: string }) {
  return <mesh geometry={soft} position={at} scale={size} castShadow>
    <meshStandardMaterial color={color}/>
  </mesh>
}

export default function MiniLohith({progress, action, gait, seated=false}:{gait?:{current:number};seated?:boolean;progress:{current:number}; action?:{current:number}}) {
  const body = useRef<Group>(null)
  const torso = useRef<Group>(null)
  const shirt = useRef<MeshStandardMaterial>(null)
  const badge = useRef<Group>(null)
  const thighs=useRef<Group>(null)
  const limbs = useRef<Group>(null)
  useFrame(({clock})=>{
    if(seated){
      body.current!.scale.setScalar(1)
      badge.current!.visible=false
      shirt.current!.color.copy(lab)
      torso.current!.position.y=0
      const leap=Math.sin(progress.current*Math.PI)
      thighs.current!.scale.x=1-.91*leap
      limbs.current!.position.x=.26*thighs.current!.scale.x
      torso.current!.children[0].children.forEach((arm,i)=>arm.rotation.z=leap*(i?1.16:-.88))
      torso.current!.rotation.z=-.13*leap+.035*Math.sin(clock.elapsedTime*1.8)
      limbs.current!.children.forEach((leg,i)=>{leg.rotation.z=.22*(i?1:-1)*Math.sin(clock.elapsedTime*2)})
      return
    }
    const engaged = MathUtils.smoothstep(action?.current ?? 0,0,1)
    const p = progress.current
    const pu = MathUtils.smoothstep(p,.19,.28)
    const eng = MathUtils.smoothstep(p,.32,.41)
    const work = MathUtils.smoothstep(p,.66,.73)
    badge.current!.scale.setScalar(work)
    const age = (pu+eng)/2
    const swing = Math.sin((gait?.current ?? p)*Math.PI*76)*.49*(1-engaged)
    body.current!.scale.setScalar(1+.23*age)
    shirt.current!.color.copy(school).lerp(college,pu).lerp(engineering,eng)
      .lerp(masters,MathUtils.smoothstep(p,.48,.56)).lerp(ni,work)
      .lerp(lab,MathUtils.smoothstep(p,.81,.89))
    const height = .49+.14*age
    const hip = height * Math.cos(swing) + .095 * Math.abs(Math.sin(swing))
    torso.current!.rotation.z = -.18*engaged
    torso.current!.position.y = hip
    limbs.current!.position.y = hip
    limbs.current!.children.forEach((leg,i)=>{
      leg.scale.y = height/.49
      leg.rotation.z = i ? swing : -swing
    })
    torso.current!.children[0].children.forEach((arm,i)=>{
      const stride = i ? -swing : swing
      const tap = .09*Math.sin(clock.elapsedTime*7)*(i ? 1 : -1)
      arm.rotation.z = MathUtils.lerp(stride,1.42+tap,engaged)
    })
  })
  return <group ref={body}>
    {seated && <group ref={thighs}>{[-1,1].map(s=><Part key={s} at={[.13,.04,s*.105]} size={[.43,.17,.16]} color={navy}/>)}</group>}
    <group ref={limbs} position-x={seated?.26:0}>
      {[-1,1].map(side=><group key={side} position={[0,0,side*.105]}>
        <Part at={[0,-.22,0]} size={[.18,.43,.16]} color={navy}/>
        <Part at={[.036,-.43,0]} size={[.27,.12,.18]} color={ink}/>
        <Part at={[.036,-.48,0]} size={[.27,.025,.18]} color="#ddd7c7"/>
      </group>)}
    </group>
    <group ref={torso} position-y={.49}>
      <group>
        {[-1,1].map(side=><group key={side} position={[0,.36,side*.25]}>
          <Part at={[0,-.235,0]} size={[.107,.29,.11]} color={skin}/>
          <Part at={[0,-.06,0]} size={[.155,.21,.14]} color="#f3eada"/>
        </group>)}
      </group>
      <mesh geometry={soft} position-y={.21} scale={[.32,.45,.42]} castShadow>
        <meshStandardMaterial ref={shirt} color={school}/>
      </mesh>
      <group ref={badge} position={[.17,.22,.063]}>
        <Part at={[0,0,0]} size={[.016,.131,.093]} color="#ffffff"/>
        <Part at={[.01,.04,0]} size={[.01,.033,.094]} color="#09887a"/>
      </group>
      <Part at={[-.24,.2,0]} size={[.26,.49,.51]} color="#ff3022"/>
      <Part at={[-.37,.115,0]} size={[.09,.21,.42]} color="#c81d15"/>
      <Part at={[-.25,.24,.259]} size={[.125,.055,.012]} color="#fff3d3"/>
      <Part at={[.02,.666,0]} size={[.46,.46,.49]} color={skin}/>
      <Part at={[-.01,.861,0]} size={[.53,.19,.545]} color={ink}/>
      <Part at={[-.156,.72,0]} size={[.23,.25,.52]} color={ink}/>
      <Part at={[.213,.796,.115]} size={[.13,.136,.26]} color={ink}/>
      {[-1,1].map(side=><group key={side}>
        <Part at={[.254,.681,side*.123]} size={[.022,.063,.043]} color={ink}/>
        <Part at={[0,.625,side*.242]} size={[.102,.126,.075]} color={skin}/>
        <Part at={[.02,.353,side*.167]} size={[.36,.205,.057]} color="#ce231a"/>
      </group>)}
    </group>
  </group>
}
