

type Point = [number, number, number]
export function Block({at, size, color}: {at: Point; size: Point; color: string}) {
  return <mesh position={at} castShadow receiveShadow>
    <boxGeometry args={size}/><meshStandardMaterial color={color}/>
  </mesh>
}

const cream = '#e1ca9e', clay = '#a35539', metal = '#304143', dark = '#292c30'
function Tree({x,z}: {x:number; z:number}) {
  return <group position={[x,0,z]}>
    <mesh position-y={1.4} castShadow><cylinderGeometry args={[.11,.2,2.8,7]}/><meshStandardMaterial color="#5d4333"/></mesh>
    {[-1,0,1].map(i=><mesh key={i} position={[i*.72,3.4-Math.abs(i)*.55,i*.28]} castShadow>
      <dodecahedronGeometry args={[i===0?1.35:1,0]}/><meshStandardMaterial flatShading color={['#586a40','#879651','#697e46'][i+1]}/>
    </mesh>)}
  </group>
}

function Auto(){
  return <group position={[-3.5,0,3.4]}>
    <Block at={[0,.61,0]} size={[2.1,.69,1.25]} color="#19754e"/>
    <Block at={[-.67,1.24,0]} size={[.78,.83,1.28]} color="#dfa51d"/>
    <Block at={[-.66,1.23,.65]} size={[.48,.4,.03]} color={metal}/>
    <Block at={[.94,1.24,0]} size={[.08,.63,1.24]} color={metal}/>
    <Block at={[0,1.63,0]} size={[2.17,.17,1.31]} color="#ffbc27"/>
    <Block at={[1,.97,0]} size={[.19,.14,1.26]} color="#ffbc27"/>
    <Block at={[1.14,.57,0]} size={[.32,.18,.36]} color={cream}/>
    {[-.45,.45].map(z=><Block key={z} at={[1.06,.73,z]} size={[.05,.15,.24]} color="#fff5d5"/>)}
    {([[-.69,.25,.58],[-.69,.25,-.58],[.94,.25,0]] as Point[]).map((p,i)=>
      <mesh key={i} position={p} rotation-x={Math.PI/2}><cylinderGeometry args={[.26,.26,.19,12]}/><meshStandardMaterial color={dark}/></mesh>)}
  </group>
}

export default function BlrStreet(){
  return <group>
    <group scale-x={.54}>
    <Block at={[0,2.72,-6]} size={[21,5.5,5]} color={cream}/>
    <Block at={[0,5.53,-6]} size={[21.4,.23,5.35]} color={clay}/>
    <Block at={[0,2.77,-6]} size={[21.4,.17,5.35]} color={clay}/>
    {[-9,-6,-3,0,3,6,9].map(x=><group key={x} position-x={x}>
      <Block at={[-1.32,2.75,-3.31]} size={[.24,5.48,.4]} color="#f3dcb2"/>
      {[1.58,4.2].map(y=><group key={y} position-y={y}>
        <Block at={[0,0,-3.46]} size={[1.6,1.35,.14]} color={metal}/>
        <Block at={[0,.78,-3.27]} size={[1.93,.12,.57]} color={clay}/>
        <Block at={[0,0,-3.36]} size={[.065,1.35,.08]} color={cream}/>
        <Block at={[0,.24,-3.36]} size={[1.6,.06,.08]} color={cream}/>
      </group>)}
    </group>)}
    {[-6,3].map(x=><group key={x} position={[x,6.45,-5]}>
      <mesh castShadow><cylinderGeometry args={[.87,.87,1.66,16]}/><meshStandardMaterial color={dark}/></mesh>
      {[-.68,-.28,.12,.52].map(y=><mesh key={y} position-y={y}><cylinderGeometry args={[.91,.91,.07,16]}/><meshStandardMaterial color="#44464b"/></mesh>)}
    </group>)}
    {[-1,1].map(s=><group key={s} position={[s*6.5,0,-1.64]}>
      <Block at={[0,.49,0]} size={[10,.98,.28]} color={clay}/>
      <Block at={[0,1,0]} size={[10.1,.09,.35]} color={cream}/>
      <Block at={[-s*5,1.2,0]} size={[.58,2.4,.58]} color={cream}/>
      <Block at={[-s*5,2.41,0]} size={[.72,.15,.72]} color={clay}/>
    </group>)}
    <Block at={[0,1.11,-3.24]} size={[2.18,2.22,.44]} color="#364c49"/>
    <Block at={[0,2.39,-3.11]} size={[2.73,.18,.95]} color={clay}/>
    {[-9,-4,4.8,9].map(x=><Tree key={x} x={x} z={-2.29}/>)}
    </group>
    <Auto/>
  </group>
}
