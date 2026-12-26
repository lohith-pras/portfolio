import {MathUtils,OrthographicCamera,Vector3} from 'three'

const {lerp,smoothstep,clamp}=MathUtils
export function opening(t:number,desk:boolean,w:number,h:number,button:DOMRect,letter:DOMRect){
  const ease=(start:number,end:number)=>smoothstep(t,start,end)
  const move=.46*ease(.009,.05)+.54*ease(.05,.161)
  const flight=clamp((t-.009)/.036,0,1)
  const land=ease(.009,.045)
  const arc=Math.sin(flight*Math.PI)
  const rise=1-ease(.004,.021)
  const brace=.92*(ease(.043,.049)-ease(.049,.06))
  const lead=button.left-(desk?35:24),floor=button.bottom-4
  const x=letter.left+letter.width/2,y=letter.top+letter.height*.68
  const pinX=lerp(lead,w*.42,ease(.06,.166))
  const pinY=lerp(floor,h*(desk?.65:.57),ease(.06,.166))
  const pixels=letter.height*(desk?.75:.87)
  const blend=ease(.008,.045)*(1-ease(.166,.222))

  function place(camera:OrthographicCamera,foot:Vector3,unit:number){
    const projected=foot.clone().project(camera)
    // Project the real sidewalk onto the landing mark beside the button.
    // Keep it there until both feet are down, then track the walk to the door.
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
    const px=lerp(x,lead,flight)+Math.min(w*.046,56)*arc
    const py=lerp(y,floor,flight*flight)-Math.min(74,h*.085)*4*flight*(1-flight)
    return new Vector3(px/w*2-1,1-py/h*2,projected.z).unproject(camera)
      .addScaledVector(camera.getWorldDirection(new Vector3()),-60*(1-land)-16*arc)
  }
  return {
    place,land,arc,rise,brace,
    enter:move,
    yaw:-.18,tilt:.33,width:desk?26:20,height:17,
    size(unit:number){
      const scale=Math.max(1.28,(desk?25:23)/unit)
      return lerp(pixels/unit,scale,land)*(1+.08*arc)
    }
  }
}
