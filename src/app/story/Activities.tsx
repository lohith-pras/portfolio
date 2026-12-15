import {useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import {Group} from 'three'
import {Block} from '@/components/BlrStreet'

export function Desk({stage,action}:{stage:number; action:{current:number}}){
  const display=useRef<Group>(null!)
  const height=[.69,.86,1,1,1,1][stage]
  useFrame(({clock})=>{
    const t=clock.elapsedTime
    display.current.children.forEach((part,i)=>{
      if(stage===0) part.scale.x=.2+.8*((t*.35+i*.17)%1)
      if(stage===1) part.position.y=.12+.07*Math.sin(t*3+i)
      if(stage===4) part.position.x=.98+.48*Math.sin(t*1.8)
      if(stage===5) part.scale.y=.5+action.current*(.65+.47*Math.sin(t*4+i))
    })
  })
  return <group position-y={height}>
    <Block at={[1,-.06,0]} size={[1.34,.12,1.45]} color={stage<2?'#d88a45':'#f7efe0'}/>
    {[.45,1.55].flatMap(x=>[-.56,.56].map(z=><Block key={x+':'+z} at={[x,-height/2,z]} size={[.1,height,.1]} color="#324858"/>))}
    {stage===0 && <>
      <Block at={[.83,.024,0]} size={[.82,.04,1.05]} color="#fffde6"/>
      <group ref={display}>{[0,1,2,3].map(i=><group key={i} position={[.58,.05,-.33+i*.18]}><Block at={[.27,0,0]} size={[.54,.015,.045]} color="#326e93"/></group>)}</group>
      <Block at={[.61,.09,.3]} size={[.42,.06,.06]} color="#ffb20b"/>
    </>}
    {stage===1 && <>
      <Block at={[.86,.04,0]} size={[.82,.08,1]} color="#186455"/>
      <group ref={display}>{[0,1,2,3].map(i=><group key={i} position={[.95,.14,-.35+i*.22]}><Block at={[0,0,0]} size={[.18,.18,.13]} color={['#ff704b','#ffc21c','#32ddd7','#ffa91c'][i]}/></group>)}</group>
      <Block at={[1.4,.32,-.15]} size={[.23,.64,.67]} color="#28425a"/>
      <Block at={[1.27,.4,-.15]} size={[.02,.31,.52]} color="#85fbed"/>
    </>}
    {stage===4 && <>
      <Block at={[1,.03,0]} size={[1.25,.05,.39]} color="#415374"/>
      {[-.52,.52].flatMap(z=>[.55,1.46].map(x=><group key={x+':'+z} position={[x,0,z]}>
        <Block at={[0,.21,0]} size={[.055,.42,.055]} color="#344f70"/>
        <Block at={[0,.45,0]} size={[.11,.15,.11]} color="#f75c33"/>
      </group>))}
      <group ref={display}><group><Block at={[0,.13,0]} size={[.31,.16,.2]} color="#f45a37"/><Block at={[0,.23,0]} size={[.17,.07,.16]} color="#234467"/></group></group>
    </>}
    {stage===5 && <>
      <Block at={[1,.55,-.47]} size={[1.36,1.08,.15]} color="#12334d"/>
      <Block at={[.78,.04,.24]} size={[.81,.07,.4]} color="#344762"/>
      <group ref={display}>{Array.from({length:13},(_,i)=><group key={i} position={[.47+i*.087,.51,-.37]}><Block at={[0,0,0]} size={[.052,.43,.04]} color={i===8?'#ff6233':'#60e2b5'}/></group>)}</group>
    </>}
  </group>
}
