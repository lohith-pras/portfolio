import * as T from 'three'
import {build,chapters,end,leave} from './story'
import {makeGlide,makePace} from './scroll'
import {makeProjects} from './Projects'
import {makeStations} from './Stations'
import {makeLab} from './Lab'
import {isOpen,makeLock} from './Lock'
import {lockSpot,onBike} from './Kix'
import {beside,makeRide,sensor} from './Ride'
import {makeLife} from './Life'
import type {ActName,Scene} from './Life'
import {benchAt,makeBench,playing} from './Bench'
import {opening,tip} from './Opening'
import {makeAvatar} from './Avatar'
import {gait} from './Model'
import {makeTraffic} from './Traffic'
import {makeBuildings} from './Buildings'
import {makeCampus} from './Campus'
import {makeLook,weather} from './look'
import {makeKey} from './key'
import {batch,streets,projectRooms} from './Streets'

// Small luminous details are generated in world space so they stay locked to their fixtures.
function lights(scene:T.Scene){
  const geometry=new T.PlaneGeometry()
  function glow(x:number,y:number,z:number,r:number,color:number){
    const m=new T.ShaderMaterial({
      uniforms:{tint:{value:new T.Color(color)},strength:{value:.8}},
      transparent:true,blending:T.AdditiveBlending,depthWrite:false,
      vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*(modelViewMatrix*vec4(0.,0.,0.,1.)+vec4(position.xy*'+r.toFixed(2)+',0.,0.));}',
      fragmentShader:'uniform vec3 tint;uniform float strength;varying vec2 v;void main(){float d=length(v-.5)*2.;gl_FragColor=vec4(tint,strength*pow(max(0.,1.-d),3.));}'
    })
    const plane=new T.Mesh(geometry,m)
    plane.position.set(x,y,z)
    scene.add(plane)
    return plane
  }
  const headlamp=glow(...onBike(196,349).toArray(),1.7,0xffeab4)
  for(const [x,z] of [[-23,16],[-17,16],[-7,16],[-5,8],[-9,-2.4],[-18,-2.45],[-24,-2.4],[1,-5],[6,3],[16,3],[22,3],[27,4],[-25.3,19.65],[-14,19],[5,-16],[12,-16],[-18,-16],[9,-24],[21,-24],[-22,-24]])glow(x,2.9,z,2.25,0xffa85c)
  return (unlock:number)=>{
    headlamp.material.uniforms.strength.value=.02+unlock*.16
  }
}
const {lerp,smoothstep}=T.MathUtils
const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z)
const path=(points:number[][])=>new T.CatmullRomCurve3(points.map(([x,z])=>v(x,.06,z)))
const campusPath=[[-6,-3.5],[.1,-3.45],[2,-1.5],[10.6,-1.1],[12.1,-1.5]]
const seat=[[12.3,-3.4],[12.35,-5.2],[12.35,-7.1]]
const routes=[
  path([[-22.45,18.8],[-20,18.5],[-18,15.5],[-14,15.35],[-13.4,14.35],[-13.17,12.9]]),
  path([[beside.x,beside.z],[-15.2,14.6],[-12.8,15.3],[-6,15.25],[-6.5,9],[-6,3],...campusPath]),
  path([[12.1,-1.5],...seat]),
  path([...seat.slice().reverse(),...campusPath.slice().reverse(),[-13.9,-3.6],[-14.42,-5.1],[-14.42,-6.04]]),
  path([[-14.42,-6.04],[-14.42,-5.1],[-13.9,-3.6],...campusPath]),
  path([[12.1,-1.5],[12.3,-3.4],[12.5,-6.8]]),
  // Home: out of the lab, up the avenue and over the rear crossing.
  path([[12.5,-6.8],[12.3,-3.4],[12.1,-1.5],[10,-1.1],[2.6,-1.4],[.45,-4],[.35,-10],[.6,-16],[1.1,-20.4],[1.8,-23],[4.1,-23.5],[4.7,-24.3]])
]
// The tour's clock stops twice in the workshop, once for the bench and once for the ride, then runs on.
const pause={at:.2,length:.54,stop:.8}
// On the scooter he sits down, fits the lock (`fit`), then unlocks it.
const ride={at:.262,length:.29,stop:.862}
const fitting={at:.06,length:.09}
const total=end+pause.length+ride.length
function clock(scroll:number){
  const bench=T.MathUtils.clamp((scroll-pause.at)/pause.length,0,1)
  const rest=scroll-bench*pause.length
  const spent=T.MathUtils.clamp(rest-ride.at,0,ride.length)
  const fit=T.MathUtils.clamp((spent-fitting.at)/fitting.length,0,1)
  return {t:rest-spent,bench,fit,mount:(spent-fit*fitting.length)/(ride.length-fitting.length)}
}
const toScroll=(stop:number)=>stop+(stop>pause.at?pause.length:0)+(stop>ride.at?ride.length:0)
const toBench=path([[-13.98,15.35],[-12.8,14.6],[-12.65,12.4],[-12.1,10.75],[benchAt.x-.5,10.62]])
const toScooter=path([[benchAt.x-.5,10.62],[-11.95,10.75],[-12.6,12],[-13.3,13.15],[beside.x,beside.z]])
const headings=[-1.31,-2.9,-2.65,-.87,-2.9,-1.51,Math.PI]
const scenes=[.27,.61,.95]
// The walk into the city and each stop get extra scrolling, in the tour's scroll units.
const pace=makePace(total,[
  [.015,.06,.5],
  [pause.at+pause.length*.7,pause.at+pause.length*.92,.8],
  [pause.length+ride.at+ride.length*.78,toScroll(chapters[0].fade[2]),.8],
  ...chapters.slice(1).map(({fade:[,from,to]})=>[toScroll(from),toScroll(to),1.1] as const)
])
// What he does on his own while nothing else happens.
type Place='letter'|'air'|'street'|'bench'|'saddle'|'lecture'|'lab'|'table'|'studio'|'crease'
const habits:Record<Place,Scene['habits']>={
  letter:['glance','nod'],air:[],street:['glance'],bench:['glance','nod'],saddle:['glance'],
  lecture:['glance','think','glasses'],lab:['glance','nod'],table:['glance','think','glasses'],
  studio:['glance','glasses','stretch','think'],crease:['glance']
}
// How he takes each ball, and how long after the call.
const verdicts:Record<string,[ActName,number]>={'SIX!':['cheer',.8],'FOUR!':['pump',.8],ONE:['nod',.8],BOWLED:['slump',.2]}
export function mount(host:HTMLDivElement){
  const stage=host.querySelector('main')!
  const canvas=host.querySelector('canvas')!
  let here=false
  const renderer=new T.WebGLRenderer({canvas,alpha:true,powerPreference:'high-performance'})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,350)
  const picture=makeLook(renderer,scene)
  const avatar=makeAvatar(()=>{here=true;refresh()}),traffic=makeTraffic()
  const {root:buildings,...rooms}=makeBuildings()
  const city=batch(buildings)
  const landscape=batch(streets())
  const sun=new T.DirectionalLight(0xb9ccff,1.15)
  sun.position.set(-28,48,24)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-56,right:56,top:55,bottom:-55,near:1,far:130})
  sun.shadow.mapSize.set(2048,2048)
  sun.shadow.normalBias=.032
  sun.shadow.autoUpdate=false
  sun.shadow.needsUpdate=true
  sun.shadow.bias=-.00024
  const rim=new T.DirectionalLight(0xc2d0ff,.95)
  rim.position.set(12,15,-24)
  scene.add(sun,rim,new T.HemisphereLight(0xb8c4ff,0x8a6a55,.42),city,landscape,traffic.circuit,traffic.fleet,traffic.root,avatar.root)
  avatar.root.traverse(o=>o.castShadow=false)
  for(const [x,y,z] of [[-15,4.55,11.5],[-17,2.75,-6],[-17,6.35,-6.6],[11,3.1,-2],[3,2,4]]){
    const light=new T.PointLight(0xffbc7e,30,10)
    light.position.set(x,y,z)
    scene.add(light)
  }
  // On the letter he is far from the street lamps, so he brings a light of his own.
  const lamp=new T.PointLight(0xffe2c4,0,1,0)
  scene.add(lamp)
  const route=new T.Mesh(new T.TubeGeometry(routes[0],72,.043,6),new T.MeshBasicMaterial({color:0xff792d}))
  scene.add(route)
  const illuminate=lights(scene),key=makeKey(scene,renderer)
  const stations=makeStations(scene),lock=makeLock(scene),bench=makeBench(scene),saddle=makeRide(avatar.root,avatar.rig),life=makeLife(avatar)
  const campusDoor=makeCampus(scene,rooms)
  const shadow=new T.Mesh(new T.PlaneGeometry(2.2,1.3),new T.ShaderMaterial({
    transparent:true,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.015,.01,.01,.72*(1.-smoothstep(.05,.49,length(v-.5))));}'
  }))
  shadow.rotation.x=-Math.PI/2
  scene.add(shadow)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  for(const part of [city,landscape,traffic.circuit])weather(part)
  const intro=stage.querySelectorAll<HTMLElement>('header,.hello h1,.hello p,.routes a')
  const nav=stage.querySelector<HTMLElement>('.tour-links')!
  const ticks=stage.querySelectorAll<HTMLElement>('.tour-controls a')
  const articles=stage.querySelectorAll<HTMLElement>('.chapter:not(.bench)')
  const benchCopy=stage.querySelector<HTMLElement>('.bench')!
  const steps=benchCopy.querySelectorAll<HTMLElement>('.build li')
  const battery=benchCopy.querySelector<HTMLOutputElement>('#battery')!
  const unlocker=benchCopy.querySelector<HTMLButtonElement>('#unlock')!
  const unlockText=unlocker.firstElementChild!
  // Hold the button, or the sensor in the picture. A keyboard or a screen reader needs only one press.
  let held=false,canPlay=false,listed=-1
  const spot=new T.Vector3(),crown=new T.Vector3()
  // Whether the pointer is on mini-me, with room for a fingertip.
  function onHim(event:MouseEvent){
    if(reduced.matches||(event.target as Element).closest('a,button,summary,label,input'))return false
    const {left,top}=stage.getBoundingClientRect(),x=event.clientX-left,y=event.clientY-top
    avatar.rig.hips.getWorldPosition(spot).project(camera)
    avatar.rig.head.getWorldPosition(crown).project(camera)
    const ax=(spot.x+1)*w/2,ay=(1-spot.y)*h/2,bx=(crown.x+1)*w/2,by=(1-crown.y)*h/2
    // From the knees to the hair, along the line of his back.
    const reach=Math.hypot(bx-ax,by-ay),k=T.MathUtils.clamp(((x-ax)*(bx-ax)+(y-ay)*(by-ay))/(reach*reach||1),-.7,1.45)
    return Math.hypot(ax+(bx-ax)*k-x,ay+(by-ay)*k-y)<Math.max(22,reach*.42)
  }
  function onSensor(event:MouseEvent){
    if(!canPlay||(event.target as Element).closest('a,button,summary,label'))return false
    spot.copy(bench.press).project(camera)
    const {left,top}=stage.getBoundingClientRect()
    return Math.hypot(event.clientX-left-(spot.x+1)*w/2,event.clientY-top-(1-spot.y)*h/2)<Math.max(44,w*.035)
  }
  function hold(event:PointerEvent){
    if(event.button||!(unlocker.contains(event.target as Node)||onSensor(event)))return
    const still=reduced.matches
    // Without motion there is nothing to hold for, and the button's own click does the work.
    if(still&&unlocker.contains(event.target as Node))return
    if(still||isRunning)bench.toggle()
    else held=true
    refresh()
  }
  function release(){held=false}
  function tap(event:MouseEvent){
    if(event.detail&&!reduced.matches)return
    bench.toggle();refresh()
  }
  const quiet=(event:Event)=>event.preventDefault()
  let isRunning=false
  stage.addEventListener('pointerdown',hold)
  for(const type of ['pointerup','pointercancel','blur'])addEventListener(type,release)
  unlocker.addEventListener('click',tap)
  unlocker.addEventListener('contextmenu',quiet)
  const perch=stage.querySelector<HTMLElement>('.perch')!
  const atlas=stage.querySelector<HTMLElement>('.atlas')!
  const skip=nav.querySelector<HTMLAnchorElement>(':scope > a:last-child')!
  const work=stage.querySelector<HTMLElement>('.work')!
  const serve=stage.querySelector<HTMLInputElement>('[name=serve]')!
  const motor=stage.querySelector<HTMLOutputElement>('#motor')!
  const stand=stage.querySelector<HTMLInputElement>('[name=stand]')!
  const workings=stage.querySelector<HTMLDetailsElement>('.how')!
  let shown=-1,dirty=true,raf=0,last=-1
  const openRoofs=projectRooms(scene)
  const lab=makeLab(stage,scene,refresh)
  const projects=makeProjects(stage,scene,refresh)
  // Native anchors belong to the articles until the sticky canvas takes over.
  const stops=[pause.at+pause.length*pause.stop,...chapters.map((c,i)=>i?toScroll(c.stop):pause.length+ride.at+ride.length*ride.stop),total]
  const anchors=[benchCopy,...articles,work].map(el=>{
    const mark=document.createElement('div')
    mark.id=el.id
    el.removeAttribute('id')
    mark.style.position='absolute'
    mark.tabIndex=el.tabIndex=-1
    mark.onfocus=()=>{shown=-1;refresh()}
    host.append(mark)
    return {mark,el}
  })
  host.dataset.ready=scrollY<innerHeight*.1&&location.hash.length<2?'top':''
  let onCampus=false
  // Things in the studio open their project. The buttons do the same for keyboards.
  function hovered(event:MouseEvent){
    if(work.inert||(event.target as Element).closest('a,button,label,input'))return -1
    // The stage scrolls up once the footer comes into view.
    const {left,top}=stage.getBoundingClientRect()
    return projects.pick(camera,event.clientX-left,event.clientY-top,w,h)
  }
  // At the name he waves when the pointer reaches him. If it stays, or he is tapped, he then walks into the city.
  let leansNow=false,overHim=false,invited=0,setOff:{from:number,began:number}|undefined
  function invite(tapped:boolean){
    if(!life.busy())life.play('wave')
    invited=tapped?2:Math.max(invited,1)
  }
  const stay=()=>{setOff=undefined;invited=0}
  for(const type of ['wheel','touchstart','keydown','pointerdown'])addEventListener(type,stay,{passive:true})
  const point=(event:PointerEvent)=>{
    const over=onHim(event)
    if(over&&!overHim&&leansNow&&event.pointerType!=='touch')invite(false)
    overHim=over
    const {left,top}=stage.getBoundingClientRect()
    life.point((event.clientX-left)/w*2-1,1-(event.clientY-top)/h*2,over)
    // A touch screen has no cursor, and would flash the whole stage on the next tap.
    stage.style.cursor=event.pointerType!=='touch'&&(over||onSensor(event)||hovered(event)>=0)?'pointer':''
  }
  // Things in the studio come first where he stands in front of them.
  const choose=(event:MouseEvent)=>{
    const object=hovered(event)
    if(object>=0)projects.select(object)
    else if(onHim(event)&&!onSensor(event)){
      if(leansNow)invite(true)
      else life.tap()
    }
  }
  stage.addEventListener('pointermove',point)
  stage.addEventListener('click',choose)
  function refresh(){dirty=true}
  let w=0,h=0,range=0,desk=true
  let name:DOMRect,slot:DOMRect
  const glide=makeGlide()
  // The extra 1.42 screens match the range below.
  host.style.height=(pace.length+1.42)*100+'svh'
  function resize(){
    const oldRange=range,oldHeight=h
    w=stage.clientWidth;h=stage.clientHeight;desk=w>800
    // Leave a little room after the last camera keyframe. Focusing a control
    // can scroll its centre upwards without sending the camera back to FAU.
    range=host.offsetHeight-1.42*h
    anchors.forEach(({mark},i)=>mark.style.top=range*pace.toPage(stops[i])/pace.length+'px')
    if(oldRange&&range!==oldRange){
      // A shorter page may already have clamped scrollY to the new bottom.
      if(scrollY>oldRange+.42*oldHeight||scrollY+innerHeight>=document.documentElement.scrollHeight-1){
        document.getElementById('contact')?.scrollIntoView()
      }else window.scrollTo(0,scrollY/oldRange*range)
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio,desk?1.45:1.65,Math.sqrt(2300000/(w*h))))
    renderer.setSize(w,h,false)
    picture.resize()
    host.style.setProperty('--off','0')
    name=perch.getBoundingClientRect();slot=atlas.getBoundingClientRect()
    glide.snap();shown=-1;dirty=true
  }
  const observer=new ResizeObserver(resize)
  observer.observe(stage);observer.observe(perch);observer.observe(atlas)
  resize()
  // The static document and sticky scene have different heights.
  if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView()
  function updateUI(t:number,weights:number[],focus:number,atBench:number){
    const fade=1-smoothstep(t,.007,.019)
    host.style.setProperty('--intro',String(fade))
    host.style.setProperty('--off',String(smoothstep(t,.01,.05)))
    host.style.setProperty('--tour',String(smoothstep(t,.094,.125)))
    host.style.setProperty('--focus',String(focus))
    intro.forEach(el=>el.inert=fade===0)
    nav.inert=t<.11
    const reveal=smoothstep(t,leave+.39,leave+.435)
    work.style.opacity=String(reveal)
    work.inert=reveal<.6
    const atWork=reveal>.5
    const chapter=chapters.findIndex(chapter=>t<chapter.until)
    const active=chapter<0?chapters.length:chapter
    ticks.forEach((tick,i)=>{
      if(i===active)tick.setAttribute('aria-current','step')
      else tick.removeAttribute('aria-current')
    })
    if(skip.hash!==(atWork?'#top':'#home')){
      skip.href=atWork?'#top':'#home'
      skip.textContent=atWork?'Back to top ↑':'Skip to home ↓'
    }
    ;[benchCopy,...articles].forEach((el,i)=>{
      const opacity=i?weights[i-1]:atBench
      el.style.opacity=String(opacity)
      el.style.transform='translateY('+((desk?-50:0)+6*(1-opacity))+'%)'
      el.inert=opacity<.5
    })
    // Native fragment navigation lands after the sticky main. Resume Tab inside the visible chapter.
    const target=anchors.find(({mark})=>mark===document.activeElement)
    if(target&&!target.el.inert)target.el.focus({preventScroll:true})
  }
  // What he does when something happens around him.
  const watched=new T.Vector3()
  let wasOpen=false,wasCall='',greeted=false,welcomed=false,parted=false
  function react(place:Place,open:boolean,call:string,t:number){
    if(reduced.matches)return
    // The relay and the motor follow the finger, so he waits for the wheel to turn.
    if(open!==wasOpen){wasOpen=open;if(open&&place==='bench')life.play('pump',1)}
    if(call!==wasCall){
      const said=call.split('|')[1]
      const verdict=verdicts[said]
      if(wasCall&&place==='crease'&&verdict)life.play(...verdict)
      wasCall=call
    }
    if(!greeted&&t===0&&here){greeted=true;life.play('wave',.9)}
    if(!welcomed&&place==='studio'&&t>=end-.004){welcomed=true;life.play('wave',.5)}
    // Say goodbye once the contact details are on screen.
    const leaving=scrollY>range+.2*h
    if(leaving!==parted){parted=leaving;if(leaving&&place!=='crease')life.play('wave',.25)}
  }
  function answer(event:Event){
    if(reduced.matches)return
    if(event.target===stand)life.play(stand.checked?'no':'nod',.25)
    else if(event.target===serve)life.play(serve.checked?'nod':'think',.2)
  }
  stage.addEventListener('change',answer)
  function draw(scroll:number,time:number){
    const {t,bench:progress,fit,mount}=clock(scroll)
    const ease=(a:number,b:number)=>smoothstep(t,a,b)
    const exit=ease(leave,leave+.104),show=ease(leave+.31,end)
    const homeward=ease(leave+.05,leave+.13)
    if((t>=leave)!==onCampus){
      onCampus=t>=leave
      projects.select(0)
    }
    const home=projects.update(time,reduced.matches,onCampus)
    openRoofs(0,show)
    const weights=scenes.map((p,i)=>ease(p-(i ? .135 : .105),p-.014)*(i===2?1-exit:1-ease(p+.042,p+.184)))
    const [garage,radio,campus]=weights
    const focus=garage+radio+campus
    const captions=chapters.map(({fade:[a,b,c,d]})=>ease(a,b)*(1-ease(c,d)))
    // Both visits settle on the same ground-floor window before the lab opens.
    const exterior=captions[1]+ease(.72,.794)*(1-ease(.855,.94))
    const shot=opening(t,desk,w,h,name)
    const enter=shot.enter
    const segment=t<.31?0:t<.408?1:t<.49?2:t<.65?3:t<.855?4:t<leave+.06?5:6
    const hall=ease(.415,.446)*(1-ease(.5,.531))
    const curve=routes[segment]
    const u=[.34*ease(.06,.186)+.66*ease(.14,.253),ease(.31,.406),ease(.408,.45),ease(.49,.592),ease(.65,.795),ease(.855,.94),.12*ease(leave+.06,leave+.12)+.88*ease(leave+.09,leave+.33)][segment]
    route.visible=t<.25&&progress===0
    const foot=curve.getPointAt(u)
    const tangent=curve.getTangentAt(u)
    // The bench borrows the walk between the workshop door and the scooter.
    const stay=T.MathUtils.smoothstep(progress,0,.15),depart=ease(pause.at,ride.at)
    const away=progress>0&&t<=ride.at
    const hold=ease(.208,ride.at)
    // The shot swings straight from the bench to the bike, so the bench keeps its hold until the bike has it.
    const riding=hold*(1-ease(.302,.352))
    const staged=t<ride.at?T.MathUtils.smoothstep(progress,.02,.15):0
    const demo=bench.update(time,progress,fit===1,held,staged*(1-hold))
    traffic.update(time+4.7,serve.checked,Math.max(focus,exterior,hall,staged,show)<.98,reduced.matches)
    canPlay=playing(progress);isRunning=demo.open
    const settled=T.MathUtils.smoothstep(stay,.86,1)*(1-T.MathUtils.smoothstep(depart,0,.16))
    if(away){
      const way=depart?toScooter:toBench,k=depart||stay
      foot.copy(way.getPointAt(k));tangent.copy(way.getTangentAt(k))
      foot.x+=(benchAt.x+demo.x-(benchAt.x-.5))*settled
    }
    // Each entrance has a low threshold. Keep the feet and the contact shadow on the floor.
    if(foot.x<-7 && foot.z>9)foot.y+=.26*(1-smoothstep(foot.z,14.28,14.82))
    if(foot.x<-7 && foot.z<0)foot.y+=.28*(1-smoothstep(foot.z,-5.25,-4.8))
    if(foot.x>2&&foot.z>-16)foot.y+=.32*(1-smoothstep(foot.z,-3.1,-2.1))
    const stroll=away?depart||stay:u
    const walking=Math.max(smoothstep(stroll,0,.08)*(1-smoothstep(stroll,.92,1)),settled*Math.abs(demo.moving))
    const shots=[ease(.215,.261)*(1-ease(.298,.358)),ease(.552,.601)*(1-ease(.637,.704)),ease(.89,.943)*(1-ease(leave,leave+.067))]
    const [bay,probe,track]=shots
    const inside=bay+probe+track
    // Walk up to an establishing view, then push through the open bay to the workbench.
    const targets=[v(-15,2.2,12).lerp(v(-14.86,1.74,12.3),bay),v(-15,2.8,-6).lerp(v(-15.92,1.83,-6.2),probe),v(12,3,3).lerp(v(9.05,1.5,-6.5),track)]
    const center=v(1,4,-5).lerp(foot.clone().add(v(0,2,0)),enter*.4)
    center.multiplyScalar(1-focus)
    targets.forEach((p,i)=>center.addScaledVector(p,weights[i]))
    center.lerp(v(9.4,2.95,-3.4),exterior)
    center.lerp(v(8.95,2.62,-9.4),hall)
    const wide=Math.min(w/96,h/70)
    const detail=Math.min(w/(desk?25:20-8*garage),h/(desk?16:36-14*garage))
    const close=Math.min(w/(desk?11+1.5*track-1.75*probe:6.4+1.7*track-.55*probe),h/(desk?7-probe:11.5))
    // Walk home with mini-me, then rise from the front door to the rooftop studio.
    center.lerp(foot.clone().add(v(0,2,0)),homeward)
    center.lerp(v(4.7,15.63,-30.7),show)
    const heroUnit=Math.min(slot.width/95,slot.height/53)
    const walkUnit=lerp(wide,Math.min(w/(desk?54:28),h/38),ease(.305,.395)*(1-ease(.84,.92)))
    const storyUnit=lerp(heroUnit,lerp(walkUnit,lerp(detail,close,inside),focus),enter)
    const scopeUnit=Math.min(w/(desk?12.8:7.5),h/(desk?9:16))*1.14
    const streetUnit=Math.min(w/(desk?shot.width:shot.width*.6),h/(desk?shot.height:shot.height*1.45))
    const approach=lerp(heroUnit,streetUnit,enter)
    const arrival=ease(desk?.16:.177,.22)
    const openingUnit=lerp(approach,Math.max(approach,storyUnit),arrival)
    const baseUnit=lerp(lerp(lerp(openingUnit,storyUnit,ease(.221,.26)),Math.min(w/(desk?34:19),h/24),homeward),scopeUnit,show)
    const outside=lerp(baseUnit,Math.min(w/(desk?19:12.7),h/13),exterior)
    let unit=lerp(outside,Math.min(w/(desk?14.5:8.6),h/(desk?8.6:13)),hall)
    const framing=lerp(focus,1,exterior)
    let sx=lerp(slot.left+slot.width/2,w*(.5+(desk?.167:0)*framing),enter)+show*w*(desk?.177:0)
    let sy=lerp(lerp(slot.top+slot.height/2,h*(.5-(desk?0:.15)*framing),enter),h*(desk?.46:.28),show)
    const storyYaw=-.34+.63*ease(.09,.20)-.56*ease(.31,.58)+.56*ease(.64,.94)-.06*ease(.94,1)
    // Swing round to the avenue side on the way, so the towers never hide the front door.
    const baseYaw=lerp(lerp(lerp(lerp(-.34,shot.yaw,enter),storyYaw,arrival),-.2-.65*ease(leave+.12,leave+.24),homeward),-.12,show)
    const storyTilt=lerp(lerp(.37,.63,enter)-garage*.43-radio*.043-campus*.18,.105+.29*track,inside)
    const baseTilt=lerp(lerp(lerp(lerp(.37,shot.tilt,enter),lerp(.2,storyTilt,ease(.211,.252)),arrival),.84,homeward),.18,show)
    let yaw=lerp(lerp(baseYaw,.52,exterior),.2,hall)
    let tilt=lerp(lerp(baseTilt,.18,exterior),.2,hall)
    // Keep the full front frame of the entrance in view when passing under the roof.
    const foreground=Math.max(98*smoothstep(radio,.55,.82),102.65*ease(.361,.401)*(1-ease(.499,.53)),102.65*ease(.74,.794)*(1-ease(.923,.943)))
    camera.near=lerp(Math.max(.1,foreground),102.9+1.2*track,smoothstep(inside,.08,.61))
    camera.near=lerp(camera.near,102.3,hall)
    camera.near=lerp(camera.near,101,smoothstep(show,.75,.99))
    const sit=T.MathUtils.smoothstep(mount,0,.3)*(1-ease(.296,.322))
    const touch=T.MathUtils.smoothstep(mount,.42,.68)*(1-ease(.284,.298))
    const {unlock,rise}=lock(time,riding,ease(.246,.262)*(1-ease(.31,.325)),touch,stand.checked,workings.open&&riding>.5)
    // Look down on the bench from the open bay, cutting away the door frame in front of it.
    const over=(from:number,to:number)=>lerp(from,to,staged)
    center.lerp(v(benchAt.x,desk?1.62:1.72,11.25),staged)
    unit=over(unit,Math.min(w/(desk?7.5:4.1),h/(desk?4.7:8.4)))
    sx=over(sx,w*(desk?.68:.5));sy=over(sy,h*(desk?.49:.33))
    yaw=over(yaw,-.1);tilt=over(tilt,.56)
    camera.near=over(camera.near,104)
    // Watch him climb on from the side, then rise in front of the handlebar to look down at the sensor.
    // While the control unit is out, stay at the side, where there is room for it.
    const above=T.MathUtils.smoothstep(mount,.3,.58)*(1-ease(.284,.31))*(1-rise)
    const ridden=(from:number,side:number,top:number)=>lerp(from,lerp(side,top,above),riding)
    const focusPoint=v(lerp(-15.4,-15.9,rise),2.02,12).lerp(v(sensor.x-.2,desk?2.5:2.45,sensor.z+.08),above)
    // Lean in while he fits the lock under the cap.
    const near=T.MathUtils.smoothstep(fit,0,.25)*(1-T.MathUtils.smoothstep(fit,.8,1))
    focusPoint.lerp(v(lockSpot.x-.25,lockSpot.y+.35,lockSpot.z),.75*near)
    center.lerp(focusPoint,riding)
    unit=ridden(unit,Math.min(w/(desk?6:lerp(3,4.2,rise)),h/(desk?4.1:lerp(7,8.6,rise))),Math.min(w/(desk?3.9:2.1),h/(desk?2.6:4.6)))
    sx=ridden(sx,w*(desk?.69:.5),w*(desk?.7:.5));sy=ridden(sy,h*(desk?.5:.31),h*(desk?.52:.32))
    unit*=1+.32*near
    yaw=ridden(yaw,.12,1.02);tilt=ridden(tilt,.16,.52)
    camera.near=ridden(camera.near,104,104.5)
    camera.position.copy(center).add(v(Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt)).multiplyScalar(106))
    camera.lookAt(center)
    Object.assign(camera,{left:-sx/unit,right:(w-sx)/unit,top:sy/unit,bottom:-(h-sy)/unit})
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    // The lift is quick: once the front door closes, mini-me is upstairs.
    const me=show>.3?home.me():undefined
    if(me)foot.copy(me.foot)
    // His own life goes on top of the scene. It leaves his body alone while his hands are busy.
    // It reads where he stood in the last frame, so it has to run before he is placed again.
    const trip=T.MathUtils.clamp((t-pause.at)/(ride.at-pause.at),0,1)
    const carrying=progress===1&&fit<1?T.MathUtils.smoothstep(trip,0,.14):0
    const landed=ease(.056,.07),leaning=shot.lean===1
    const place:Place=leaning?'letter':landed<1?'air':me?(me.selected===1?'crease':'studio'):staged>.5?'bench':sit>.05?'saddle':
      hall>.5?'lecture':probe>.5?'lab':track>.5?'table':'street'
    react(place,demo.open,home.call(),t)
    leansNow=leaning
    const alive=reduced.matches?undefined:life.update({
      time,camera,walking:me?me.walking:walking,
      body:(leaning?1:landed)*(1-Math.min(1,sit*4))*(1-carrying)*(me?.batting&&me.playing?0:1),
      head:(leaning?1:landed)*(1-.7*touch),
      turns:!leaning&&place!=='bench'&&!(me?.batting&&me.playing),left:leaning,
      focus:place==='bench'?(demo.closed?bench.motor:bench.press):place==='table'?traffic.car.getWorldPosition(watched):me?.focus,
      habits:habits[place]
    })
    const model=avatar.root
    const {left,right,top,bottom}=camera
    model.position.copy(shot.place(camera,foot,unit))
    const own=Math.max(staged,riding)
    if(own>0){
      // The opening shifts the view to follow his walk. The workshop stops keep their own framing.
      camera.left=lerp(camera.left,left,own);camera.right=lerp(camera.right,right,own)
      camera.top=lerp(camera.top,top,own);camera.bottom=lerp(camera.bottom,bottom,own)
      camera.updateProjectionMatrix()
    }
    model.scale.setScalar(shot.size(unit))
    model.quaternion.copy(camera.quaternion)
    const size=model.scale.x
    lamp.position.set(.9,2.1,2.6).multiplyScalar(size).applyQuaternion(camera.quaternion).add(model.position)
    lamp.distance=7*size
    lamp.intensity=2.6*(1-ease(.05,.12))
    model.rotateY(lerp(.3,1.35,shot.turn))
    model.rotateZ(tip*shot.lean)
    const direction=Math.atan2(tangent.x,tangent.z)
    const look=headings[segment]
    const turn=smoothstep(u,.92,1)
    let heading=Math.atan2(lerp(Math.sin(direction),Math.sin(look),turn),lerp(Math.cos(direction),Math.cos(look),turn))
    if(segment>0&&u<.12){const from=headings[segment-1];heading=from+Math.atan2(Math.sin(heading-from),Math.cos(heading-from))*smoothstep(u,0,.12)}
    if(settled>0){
      const facing=demo.moving*Math.PI/2
      heading=heading+Math.atan2(Math.sin(facing-heading),Math.cos(facing-heading))*settled
    }
    if(me)heading=me.heading
    if(alive)heading+=.96*Math.atan2(Math.sin(alive.viewer-heading),Math.cos(alive.viewer-heading))*alive.turn
    model.quaternion.slerp(new T.Quaternion().setFromAxisAngle(v(0,1,0),heading),shot.land)
    shadow.visible=shot.land===1&&sit<.05
    shadow.scale.setScalar(size/1.28);shadow.position.copy(foot);shadow.position.y=foot.y-.004
    const inspect=ease(.588,.606)*(1-ease(.634,.65))
    const test=ease(.932,.949)*(1-ease(.961,.978))
    const step=me?me.stride:(shot.steps+(away?(depart?toScooter:toBench).getLength()*stroll+demo.x*settled:curve.getLength()*u))*gait
    const handle=settled*(1-Math.abs(demo.moving))*.62
    saddle.rest()
    const stepped=step+(alive?.turn??0)*9,strolling=Math.max(me?me.walking:walking,shot.walking,alive?.shuffle??0)
    avatar.pose(time,shot.lean,alive?.air??0,alive?.crouch??0,stepped,strolling,test+handle,inspect,0,0)
    saddle.update(sit,touch,time)
    const box=bench.deliver(trip,fit,saddle.chest(),model.quaternion)
    if(progress===1&&fit<1)saddle.carry(box,T.MathUtils.smoothstep(trip,0,.14)*(1-T.MathUtils.smoothstep(fit,.66,.95)))
    avatar.play(!!me?.batting,me?.swing??0)
    if(alive)life.apply()
    const hands=alive?life.hands():[0,0],both=test+handle
    avatar.model.update(stepped,strolling*(1-carrying),[Math.max(hands[0],both),Math.max(hands[1],both,inspect)])
    stations(t)
    lab.update(t,time)
    campusDoor(t>.62,foot,track>.99,time,ease(.424,.45),Math.max(1.6,unit*renderer.getPixelRatio()/62))
    key([staged,riding,probe,hall,track,show])
    traffic.root.visible=t>.62&&foot.z<-1.8&&foot.z>-16
    const state=isOpen(unlock)?'Motor unlocked':'Motor locked'
    if(motor.value!==state)motor.value=state
    if(demo.step!==listed){
      listed=demo.step
      steps.forEach((item,i)=>item.toggleAttribute('data-shown',i===listed))
    }
    const call=demo.closed?'Unlocked. The motor runs.':build[5].text
    if(steps[5].textContent!==call)steps[5].textContent=call
    const status=!canPlay?'':demo.closed?'Motor running':demo.open?'Finger authorised':demo.charge>0?'Reading finger…':'Locked'
    if(battery.value!==status)battery.value=status
    const action=demo.open?'Lock it again':'Hold to unlock'
    if(unlockText.textContent!==action)unlockText.textContent=action
    unlocker.style.setProperty('--charge',String(demo.open?0:demo.charge))
    unlocker.parentElement!.toggleAttribute('data-ready',canPlay)
    illuminate(unlock)
    if(scroll!==shown){
      const atBench=T.MathUtils.smoothstep(progress,.07,.15)*(1-ease(pause.at,.216))
      updateUI(t,captions,Math.max(framing*(1-staged),show,atBench,staged,riding,...captions),atBench)
      shown=scroll
    }
    picture.draw(camera,time)
  }
  let worldTime=0,previous=0
  function loop(now:number){
    raf=requestAnimationFrame(loop)
    if(document.hidden)return
    const seconds=previous?Math.min(.1,Math.max(0,(now-previous)/1000)):0
    if(invited&&!life.busy()){
      if(leansNow&&(overHim||invited===2))setOff={from:scrollY,began:now}
      invited=0
    }
    if(setOff){
      const k=Math.min(1,(now-setOff.began)/5200)
      scrollTo(0,lerp(setOff.from,range*pace.toPage(.17)/pace.length,smoothstep(k,0,1)))
      if(k===1)setOff=undefined
    }
    const page=T.MathUtils.clamp(scrollY/range,0,1)*pace.length
    const raw=pace.toStory(reduced.matches?page:glide.follow(page,seconds))
    // Reduced motion jumps between the stops.
    const progress=!reduced.matches?raw:raw<.09?0:raw<pause.at+pause.length?stops[0]
      :toScroll(chapters.find(c=>raw<toScroll(c.until))?.stop??end)
    if(reduced.matches&&progress===last&&!dirty)return
    last=progress;dirty=false
    worldTime+=seconds
    previous=now
    draw(progress,reduced.matches?0:worldTime)
  }
  stage.addEventListener('input',refresh)
  workings.addEventListener('toggle',refresh)
  reduced.addEventListener('change',refresh)
  raf=requestAnimationFrame(loop)
  return ()=>{
    cancelAnimationFrame(raf)
    observer.disconnect()
    reduced.removeEventListener('change',refresh)
    stage.removeEventListener('input',refresh)
    stage.removeEventListener('change',answer)
    stage.removeEventListener('pointerdown',hold)
    stage.removeEventListener('pointermove',point)
    for(const type of ['pointerup','pointercancel','blur'])removeEventListener(type,release)
    for(const type of ['wheel','touchstart','keydown','pointerdown'])removeEventListener(type,stay)
    unlocker.removeEventListener('click',tap)
    unlocker.removeEventListener('contextmenu',quiet)
    unlockText.textContent='Hold to unlock'
    steps[5].textContent=build[5].text
    workings.removeEventListener('toggle',refresh)
    stage.removeEventListener('click',choose)
    stage.style.cursor=''
    lab.dispose()
    projects.dispose()
    avatar.model.dispose()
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
    picture.dispose()
    renderer.dispose()
  }
}
