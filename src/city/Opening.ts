import {MathUtils,OrthographicCamera,Vector3} from 'three'

const {lerp,smoothstep}=MathUtils
// How far he tips over to rest his shoulder on the name.
export const tip=.17
/** He leans on the end of the name, then walks off while the city grows and slides in under his feet. */
export function opening(t:number,desk:boolean,w:number,h:number,name:DOMRect){
  const ease=(start:number,end:number)=>smoothstep(t,start,end)
  const move=.62*ease(.014,.075)+.38*ease(.05,.161)
  const land=ease(.012,.03)
  const lean=1-ease(.004,.016)
  // Pixels per metre of him, and where his feet are: the shoulder touches the last letter.
  const pixels=name.height*.6
  const x=name.left+pixels*.44,y=name.bottom
  const pinX=lerp(x,w*.42,ease(.03,.166))
  const pinY=lerp(y,h*(desk?.65:.57),ease(.02,.15))
  const blend=ease(.006,.027)*(1-ease(.166,.222))

  function place(camera:OrthographicCamera,foot:Vector3,unit:number){
    const projected=foot.clone().project(camera)
    // Slide the real sidewalk under his feet, and keep it there until he is on his way to the door.
    const safety=ease(.12,.16)*(1-ease(.222,.252))
    if(blend>0||safety>0){
      const startX=(projected.x+1)*w/2
      const targetX=lerp(startX,pinX,blend)
      const margin=w*(desk?.29:.31)
      const dx=targetX-startX+safety*Math.max(0,margin-targetX)
      const dy=(pinY-(1-projected.y)*h/2)*blend
      camera.left-=dx/unit;camera.right-=dx/unit
      camera.top+=dy/unit;camera.bottom+=dy/unit
      camera.updateProjectionMatrix()
      projected.copy(foot).project(camera)
    }
    if(land===1)return foot
    // Until then he walks in front of the city, on the line of the name.
    const px=lerp(pinX,(projected.x+1)*w/2,land),py=lerp(pinY,(1-projected.y)*h/2,land)
    return new Vector3(px/w*2-1,1-py/h*2,projected.z).unproject(camera)
      .addScaledVector(camera.getWorldDirection(new Vector3()),-60*(1-land))
  }
  return {
    place,land,lean,
    /** Turns from the reader to the city. */
    turn:ease(.01,.022),
    /** Walking before the route itself moves him, and the metres he covers. */
    walking:ease(.014,.024)*(1-ease(.1,.125)),steps:7*Math.min(1,Math.max(0,(t-.014)/.1)),
    enter:move,
    yaw:-.18,tilt:.33,width:desk?26:20,height:17,
    // He keeps his size on screen while the city catches up with him.
    size:(unit:number)=>lerp(pixels/unit,Math.max(1.28,(desk?25:23)/unit),ease(.045,.12))
  }
}
