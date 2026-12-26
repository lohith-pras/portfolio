import * as T from 'three'
import {chapters,end} from './story'
import {makeProjects} from './Projects'
import {makeStations} from './Stations'
import {opening} from './Opening'
import {makeAvatar} from './Avatar'
import {makeInstruments} from './Instruments'
import {makeTraffic} from './Traffic'
import {makeBuildings} from './Buildings'
import {batch,streets,projectRooms} from './Streets'

// Small luminous details are generated in world space so they stay locked to their fixtures.
function lights(scene:T.Scene){
  const geometry=new T.PlaneGeometry()
  function glow(x:number,y:number,z:number,r:number,color:number){
    const m=new T.ShaderMaterial({
      uniforms:{tint:{value:new T.Color(color)},strength:{value:.55}},
      transparent:true,blending:T.AdditiveBlending,depthWrite:false,
      vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*(modelViewMatrix*vec4(0.,0.,0.,1.)+vec4(position.xy*'+r.toFixed(2)+',0.,0.));}',
      fragmentShader:'uniform vec3 tint;uniform float strength;varying vec2 v;void main(){float d=length(v-.5)*2.;gl_FragColor=vec4(tint,strength*pow(max(0.,1.-d),3.));}'
    })
    const plane=new T.Mesh(geometry,m)
    plane.position.set(x,y,z)
    scene.add(plane)
    return plane
  }
  const headlamp=glow(-14.50,2.67,12.04,2.6,0xffeab4)
  for(const [x,z] of [[-23,16],[-17,16],[-7,16],[-5,8],[-9,-2.4],[-18,-2.45],[-24,-2.4],[1,-5],[6,3],[16,3],[22,3],[27,4],[-25.3,19.65],[-14,19],[5,-16],[12,-16],[-18,-16],[9,-24],[21,-24],[-22,-24]])glow(x,2.9,z,2.25,0xffbe7b)
  return (unlock:number)=>{
    headlamp.material.uniforms.strength.value=.025+unlock*.38
  }
}
const {lerp,smoothstep}=T.MathUtils
const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z)
const path=(points:number[][])=>new T.CatmullRomCurve3(points.map(([x,z])=>v(x,.06,z)))
const campusPath=[[-6,-3.5],[.1,-3.45],[2,-1.5],[10,-1.1],[11.87,-1.85]]
const routes=[
  path([[-22.45,18.8],[-20,18.5],[-18,15.5],[-14,15.35],[-13.4,14.35],[-13.17,12.9]]),
  path([[-13.17,12.9],[-13.4,14.45],[-12.8,15.3],[-6,15.25],[-6.5,9],[-6,3],...campusPath]),
  path([...campusPath.slice().reverse(),[-13.9,-3.6],[-14.42,-5.1],[-14.42,-6.04]]),
  path([[-14.42,-6.04],[-14.42,-5.1],[-13.9,-3.6],...campusPath]),
  path([[11.87,-1.85],[12.45,-3.4],[12.45,-5.7]])
]
const headings=[-1.31,-2.36,-.87,-2.36,-1.51]
const scenes=[.27,.61,.95]
export function mount(host:HTMLDivElement){
  const stage=host.querySelector('main')!
  const canvas=host.querySelector('canvas')!
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.needsUpdate=true
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,350)
  const avatar=makeAvatar(),traffic=makeTraffic()
  const city=batch(makeBuildings())
  const landscape=batch(streets())
  const sun=new T.DirectionalLight(0xffecdb,2.25)
  sun.position.set(-28,48,24)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-56,right:56,top:55,bottom:-55,near:1,far:130})
  sun.shadow.mapSize.set(2048,2048)
  sun.shadow.normalBias=.032
  sun.shadow.bias=-.00024
  const rim=new T.DirectionalLight(0xd2dbff,1.05)
  rim.position.set(12,15,-24)
  scene.add(sun,rim,new T.HemisphereLight(0xe1e4ff,0xa68871,1.05),city,landscape,traffic.root,avatar.root)
  avatar.root.traverse(o=>o.castShadow=false)
  for(const [x,y,z] of [[-15,4.55,11.5],[-17,2.75,-6],[-17,6.35,-6.6],[11,3.1,-2],[3,2,4]]){
    const light=new T.PointLight(0xffbc7e,46,10)
    light.position.set(x,y,z)
    scene.add(light)
  }
  const route=new T.Mesh(new T.TubeGeometry(routes[0],72,.043,6),new T.MeshBasicMaterial({color:0xff792d}))
  scene.add(route)
  const illuminate=lights(scene)
  const stations=makeStations(scene)
  let instruments:ReturnType<typeof makeInstruments>|undefined
  const shadow=new T.Mesh(new T.PlaneGeometry(2.2,1.3),new T.ShaderMaterial({
    transparent:true,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.015,.01,.01,.72*(1.-smoothstep(.05,.49,length(v-.5))));}'
  }))
  shadow.rotation.x=-Math.PI/2
  scene.add(shadow)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const link=stage.querySelector<HTMLAnchorElement>('.routes a')!
  const intro=stage.querySelectorAll<HTMLElement>('header,.hello')
  const nav=stage.querySelector<HTMLElement>('.tour-links')!
  const ticks=stage.querySelectorAll<HTMLElement>('.tour-controls a')
  const articles=stage.querySelectorAll<HTMLElement>('.chapter')
  const perch=stage.querySelector<HTMLElement>('.perch')!
  const atlas=stage.querySelector<HTMLElement>('.atlas')!
  const skip=nav.querySelector<HTMLAnchorElement>(':scope > a:last-child')!
  const work=stage.querySelector<HTMLElement>('.work')!
  const serve=work.querySelector<HTMLInputElement>('[name=serve]')!
  const noise=work.querySelector<HTMLInputElement>('[name=noise]')!
  const events=work.querySelector<HTMLInputElement>('[name=events]')!
  const motor=stage.querySelector<HTMLOutputElement>('#motor')!
  const stand=stage.querySelector<HTMLInputElement>('[name=stand]')!
  const matches=stage.querySelector<HTMLInputElement>('[name=matches]')!
  const receivers=stage.querySelector<HTMLInputElement>('[name=receivers]')!
  const openRoofs=projectRooms(scene)
  const projects=makeProjects(stage,scene,refresh)
  // Native anchors belong to the articles until the sticky canvas takes over.
  const anchors=[...articles,work].map(el=>{
    const mark=document.createElement('div')
    mark.id=el.id
    el.removeAttribute('id')
    mark.style.position='absolute'
    mark.tabIndex=el.tabIndex=-1
    mark.onfocus=()=>{shown=-1;refresh()}
    host.append(mark)
    return {mark,el}
  })
  host.dataset.ready=''
  let onCampus=false
  function refresh(){dirty=true}
  let w=0,h=0,range=0,desk=true
  let a:DOMRect,b:DOMRect,slot:DOMRect
  let shown=-1,dirty=true,raf=0,last=-1
  function resize(){
    w=stage.clientWidth;h=stage.clientHeight;desk=w>800
    // Leave a little room after the last camera keyframe. Focusing a control
    // can scroll its centre upwards without sending the camera back to FAU.
    range=host.offsetHeight-1.42*h
    anchors.forEach(({mark},i)=>mark.style.top=range*(chapters[i]?.stop??end)/end+'px')
    renderer.setPixelRatio(Math.min(devicePixelRatio,desk?1.45:1.65,Math.sqrt(2300000/(w*h))))
    renderer.setSize(w,h,false)
    a=perch.getBoundingClientRect();b=link.getBoundingClientRect();slot=atlas.getBoundingClientRect()
    shown=-1;dirty=true
  }
  const observer=new ResizeObserver(resize)
  observer.observe(stage);observer.observe(perch);observer.observe(atlas)
  resize()
  // The static document and sticky scene have different heights.
  if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView()
  function updateUI(t:number,weights:number[],focus:number){
    const fade=1-smoothstep(t,.009,.019)
    host.style.setProperty('--intro',String(fade))
    const farewell=smoothstep(t,.056,.068)
    host.style.setProperty('--button',String(1-farewell))
    host.style.setProperty('--tour',String(smoothstep(t,.094,.125)))
    host.style.setProperty('--focus',String(focus))
    intro.forEach(el=>el.inert=t>.019)
    nav.inert=t<.11
    const reveal=smoothstep(t,1.141,1.186)
    work.style.opacity=String(reveal)
    work.inert=reveal<.6
    const atWork=reveal>.5
    const active=chapters.findIndex(chapter=>t<chapter.until)
    ticks.forEach((tick,i)=>{
      if(i===active)tick.setAttribute('aria-current','step')
      else tick.removeAttribute('aria-current')
    })
    if(skip.hash!==(atWork?'#top':'#work')){
      skip.href=atWork?'#top':'#work'
      skip.textContent=atWork?'Back to top ↑':'Skip to work ↓'
    }
    articles.forEach((el,i)=>{
      const opacity=weights[i]
      el.style.opacity=String(opacity)
      el.style.transform='translateY('+((desk?-50:0)+6*(1-opacity))+'%)'
      el.inert=opacity<.5
    })
    // Native fragment navigation lands after the sticky main. Resume Tab inside the visible chapter.
    const target=anchors.find(({mark})=>mark===document.activeElement)
    if(target&&!target.el.inert)target.el.focus({preventScroll:true})
  }
  function draw(t:number,time:number){
    const ease=(a:number,b:number)=>smoothstep(t,a,b)
    const exit=ease(1,1.104),show=ease(1.076,end)
    traffic.update(time+4.7,serve.checked)
    if((t>=1)!==onCampus){
      onCampus=t>=1
      projects.select(0,true)
    }
    const {mix,far,overhead}=projects.update(time,reduced.matches)
    if(mix[1] || mix[2]){
      instruments??=makeInstruments(scene)
      instruments(time,noise.valueAsNumber/100,events.checked)
    }
    openRoofs(show*(mix[1]+mix[2]),show*mix[3])
    const weights=scenes.map((p,i)=>ease(p-(i ? .135 : .105),p-.014)*(i===2?1-exit:1-ease(p+.042,p+.184)))
    const [garage,radio,campus]=weights
    const focus=garage+radio+campus
    const captions=chapters.map(({fade:[a,b,c,d]})=>ease(a,b)*(1-ease(c,d)))
    // Both visits settle on the same ground-floor window before the lab opens.
    const exterior=captions[1]+ease(.72,.794)*(1-ease(.855,.94))
    const shot=opening(t,desk,w,h,b,a)
    const enter=shot.enter
    const segment=t<.31?0:t<.49?1:t<.65?2:t<.855?3:4
    const curve=routes[segment]
    const u=[.34*ease(.06,.186)+.66*ease(.14,.253),ease(.31,.42),ease(.49,.592),ease(.65,.795),ease(.855,.94)][segment]
    route.visible=t<.25
    const foot=curve.getPointAt(u)
    const tangent=curve.getTangentAt(u)
    // Each entrance has a low threshold. Keep the feet and the contact shadow on the floor.
    if(foot.x<-7 && foot.z>9)foot.y+=.26*(1-smoothstep(foot.z,14.28,14.82))
    if(foot.x<-7 && foot.z<0)foot.y+=.28*(1-smoothstep(foot.z,-5.25,-4.8))
    if(foot.x>2)foot.y+=.32*(1-smoothstep(foot.z,-3.35,-2.8))
    const walking=smoothstep(u,0,.08)*(1-smoothstep(u,.92,1))
    const shots=[ease(.215,.261)*(1-ease(.298,.358)),ease(.552,.601)*(1-ease(.637,.704)),ease(.89,.943)*(1-ease(1,1.067))]
    const [bay,lab,track]=shots
    const inside=bay+lab+track
    // Walk up to an establishing view, then push through the open bay to the workbench.
    const targets=[v(-15,2.2,12).lerp(v(-14.86,1.74,12.3),bay),v(-15,2.8,-6).lerp(v(-15.92,1.83,-6.2),lab),v(12,3,3).lerp(v(9.38,1.65,-6.23),track)]
    const center=v(1,4,-5).lerp(foot.clone().add(v(0,2,0)),enter*.4)
    center.multiplyScalar(1-focus)
    targets.forEach((p,i)=>center.addScaledVector(p,weights[i]))
    center.lerp(v(9,2.75,-3.4),exterior)
    const wide=Math.min(w/96,h/70)
    const detail=Math.min(w/(desk?25:20-8*garage),h/(desk?16:36-14*garage))
    const close=Math.min(w/(desk?11+1.4*track-1.75*lab:6.4+1.7*track-.55*lab),h/(desk?7-lab:11.5))
    // Pull up through the lab frontage, then settle beside the test track.
    // The other two instruments are one storey above the rear boulevard.
    const follow=v(14.5,2.45,12).lerp(traffic.position,desk?.24:.34)
    const destinationCenter=follow.multiplyScalar(mix[0])
      .addScaledVector(v(-17,7.35,-26.6),mix[1]).addScaledVector(v(-8,7.35,-26.6),mix[2])
      .addScaledVector(v(4.7,15.63,-30.7),mix[3])
    center.lerp(destinationCenter,show)
    const heroUnit=Math.min(slot.width/95,slot.height/53)
    const walkUnit=lerp(wide,Math.min(w/(desk?54:28),h/38),ease(.305,.395)*(1-ease(.84,.92)))
    const storyUnit=lerp(heroUnit,lerp(walkUnit,lerp(detail,close,inside),focus),enter)
    const circuitUnit=Math.min(w/(desk?46:29),h/(desk?29:53))
    const scopeUnit=Math.min(w/(desk?12.8:7.5),h/(desk?9:16))*(1+.14*mix[3])
    const flyover=far?wide*1.25:scopeUnit*.62
    const workUnit=lerp(lerp(scopeUnit,circuitUnit,mix[0]),flyover,overhead)
    const streetUnit=Math.min(w/(desk?shot.width:shot.width*.6),h/(desk?shot.height:shot.height*1.45))
    const approach=lerp(heroUnit,streetUnit,enter)
    const arrival=ease(desk?.16:.177,.22)
    const openingUnit=lerp(approach,Math.max(approach,storyUnit),arrival)
    const baseUnit=lerp(lerp(openingUnit,storyUnit,ease(.221,.26)),workUnit,show)
    const unit=lerp(baseUnit,Math.min(w/(desk?19:12.7),h/13),exterior)
    const framing=lerp(focus,1,exterior)
    const sx=lerp(slot.left+slot.width/2,w*(.5+(desk?.167:0)*framing),enter)+show*w*(desk?.177:0)
    const sy=lerp(lerp(slot.top+slot.height/2,h*(.5-(desk?0:.15)*framing),enter),h*(desk?.46:.28),show)
    const storyYaw=-.34+.63*ease(.09,.20)-.56*ease(.31,.58)+.56*ease(.64,.94)-.06*ease(.94,1)
    const baseYaw=lerp(lerp(lerp(-.34,shot.yaw,enter),storyYaw,arrival),.15-.46*mix[0]-.27*mix[3],show)
    const storyTilt=lerp(lerp(.37,.63,enter)-garage*.43-radio*.043-campus*.18,.105+.105*track,inside)
    const baseTilt=lerp(lerp(lerp(.37,shot.tilt,enter),lerp(.2,storyTilt,ease(.211,.252)),arrival),lerp(.20+.43*mix[0]-.02*mix[3],.89,overhead),show)
    const yaw=lerp(baseYaw,.52,exterior)
    const tilt=lerp(baseTilt,.18,exterior)
    // Keep the full front frame of the entrance in view when passing under the roof.
    const foreground=Math.max(98*smoothstep(radio,.55,.82),102.65*ease(.361,.401)*(1-ease(.499,.53)),102.65*ease(.74,.794)*(1-ease(.923,.943)))
    camera.near=lerp(Math.max(.1,foreground),102.9+1.2*track,smoothstep(inside,.08,.61))
    camera.near=lerp(camera.near,101,show*smoothstep(1-mix[0],.75,.99)*(1-smoothstep(overhead,.01,.53)))
    camera.position.copy(center).add(v(Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt)).multiplyScalar(106))
    camera.lookAt(center)
    Object.assign(camera,{left:-sx/unit,right:(w-sx)/unit,top:sy/unit,bottom:-(h-sy)/unit})
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    const model=avatar.root
    model.position.copy(shot.place(camera,foot,unit))
    model.scale.setScalar(shot.size(unit))
    model.quaternion.copy(camera.quaternion)
    model.rotateY(.52)
    const direction=Math.atan2(tangent.x,tangent.z)
    const look=headings[segment]
    const turn=smoothstep(u,.92,1)
    let heading=Math.atan2(lerp(Math.sin(direction),Math.sin(look),turn),lerp(Math.cos(direction),Math.cos(look),turn))
    if(segment>0&&u<.12){const from=headings[segment-1];heading=from+Math.atan2(Math.sin(heading-from),Math.cos(heading-from))*smoothstep(u,0,.12)}
    model.quaternion.slerp(new T.Quaternion().setFromAxisAngle(v(0,1,0),heading),shot.land)
    shadow.visible=shot.land===1
    shadow.position.copy(foot);shadow.position.y=foot.y-.004
    const tap=ease(.249,.266)*(1-ease(.298,.31))
    const inspect=ease(.588,.606)*(1-ease(.634,.65))
    const test=ease(.932,.949)*(1-ease(.961,.978))
    const step=curve.getLength()*u*3.1
    avatar.pose(time,shot.rise,shot.arc,shot.brace,step,walking,tap+test,inspect,bay,ease(.267,.282))
    const unlock=stations(t,time,stand.checked,matches.checked,receivers.checked)
    const state=unlock===1?'Motor unlocked':'Motor locked'
    if(motor.value!==state)motor.value=state
    illuminate(unlock)
    if(t!==shown){updateUI(t,captions,Math.max(framing,show,...captions));shown=t}
    renderer.render(scene,camera)
  }
  let worldTime=0,previous=0
  function loop(now:number){
    raf=requestAnimationFrame(loop)
    if(document.hidden)return
    const raw=T.MathUtils.clamp(scrollY/range,0,1)*end
    const progress=reduced.matches?(raw<.09?0:chapters.find(c=>raw<c.until)?.stop??end):raw
    if(reduced.matches&&progress===last&&!dirty)return
    last=progress;dirty=false
    if(previous)worldTime+=Math.min(.1,Math.max(0,(now-previous)/1000))
    previous=now
    draw(progress,reduced.matches?0:worldTime)
  }
  stage.addEventListener('input',refresh)
  reduced.addEventListener('change',refresh)
  raf=requestAnimationFrame(loop)
  return ()=>{
    cancelAnimationFrame(raf)
    observer.disconnect()
    reduced.removeEventListener('change',refresh)
    stage.removeEventListener('input',refresh)
    projects.dispose()
    delete host.dataset.ready
    host.removeAttribute('style')
    nav.inert=true
    intro.forEach(el=>el.inert=false)
    anchors.forEach(({mark,el})=>{
      el.removeAttribute('tabindex')
      el.id=mark.id
      el.inert=false
      el.removeAttribute('style')
      mark.remove()
    })
    scene.traverse(o=>{
      if(o instanceof T.Mesh||o instanceof T.Line){
        if(o instanceof T.InstancedMesh)o.dispose()
        o.geometry.dispose()
        for(const m of [o.material].flat()){
          if(m.map instanceof T.CanvasTexture)m.map.dispose()
          m.dispose()
        }
      }
    })
    sun.shadow.dispose()
    renderer.dispose()
  }
}
