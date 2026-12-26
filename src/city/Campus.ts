import * as T from 'three'
import {batch} from './Streets'
import {makeLesson} from './Lesson'

// The FAU entrance, its signs and the bench. The rooms behind the door change between visits.
export function makeCampus(scene:T.Scene,rooms:{lecture:T.Group,lab:T.Group}){
  const casing=new T.MeshStandardMaterial({color:0x1b1b22,roughness:.42})
  const frame=new T.MeshStandardMaterial({color:0x857d80,metalness:.6})
  const stone=new T.MeshStandardMaterial({color:0x8c8580})
  const glass=new T.MeshBasicMaterial({color:0x0a101a})
  const lit=new T.MeshBasicMaterial({color:0xffdeb0})
  const pane=new T.MeshBasicMaterial({color:0xffdeb0,transparent:true,opacity:.24,depthWrite:false})
  const deck=new T.MeshStandardMaterial({color:0x14151b,roughness:.32,metalness:.5})
  const support=new T.MeshStandardMaterial({color:0xe6dbce,metalness:.24})
  const cube=new T.BoxGeometry()
  function box(parent:T.Group,x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material){
    const mesh=new T.Mesh(cube,m)
    mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh)
  }
  // Lettering in the site's own typeface.
  function sign(parent:T.Group,text:string,x:number,y:number,z:number,height:number,color='#fff4df'){
    const canvas=document.createElement('canvas'),pen=canvas.getContext('2d')!
    const font='500 128px '+getComputedStyle(document.querySelector('h1')!).fontFamily
    pen.font=font
    canvas.width=Math.ceil(pen.measureText(text).width)+8;canvas.height=160
    pen.font=font;pen.fillStyle=color;pen.textBaseline='middle'
    pen.fillText(text,4,86)
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
    const mesh=new T.Mesh(new T.PlaneGeometry(height*canvas.width/160,height),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
    mesh.position.set(x,y,z);parent.add(mesh)
  }
  const doorX=12.3
  const front=new T.Group()
  box(front,6.69,1.97,-3.46,8.84,3,.09,glass)
  box(front,14.1,1.97,-3.46,1.06,3,.09,glass)
  box(front,doorX,3.28,-3.46,2.4,.4,.12,casing)
  for(let i=0;i<4;i++){
    const x=3.4+i*2.14
    box(front,x,2.05,-3.4,1.9,2.3,.05,lit)
    for(const dx of [-.96,0,.96])box(front,x+dx,2.05,-3.35,.07,2.4,.09,casing)
    for(const y of [.86,2.5,3.22])box(front,x,y,-3.35,1.98,.07,.09,casing)
    // Rows of seats and shelves show behind the glass.
    box(front,x-.4,1.18,-3.36,.8,.56,.04,casing)
    box(front,x+.45,1.06,-3.36,.7,.33,.04,casing)
  }
  for(const side of [-1,1]){
    box(front,doorX+side*1.17,1.86,-3.4,.14,3,.24,frame)
    box(front,doorX+side*1.55,1.76,-1.95,.13,2.9,.13,frame)
  }
  box(front,doorX,3.3,-2.6,3.5,.2,1.75,stone)
  box(front,doorX,3.19,-2.6,3.1,.03,1.3,lit)
  // Two shallow steps lead up to the threshold.
  box(front,doorX,.11,-2.62,3,.16,.95,stone)
  box(front,doorX,.24,-2.83,2.7,.14,.55,stone)
  const facade=new T.Group()
  facade.add(batch(front))
  const signs=new T.Group()
  // The university logo stands on the canopy, in white because the front is dark.
  const logo=new T.Mesh(new T.PlaneGeometry(2.8,1.078),new T.MeshBasicMaterial({map:new T.TextureLoader().load('/fau.svg'),transparent:true,depthWrite:false}))
  logo.position.set(doorX,3.95,-2.65)
  signs.add(logo)
  facade.add(signs)
  scene.add(facade)
  const leaves=[-1,1].map(side=>{
    const leaf=new T.Group()
    box(leaf,0,1.7,0,1.06,2.62,.03,pane)
    for(const dx of [-.5,.5])box(leaf,dx,1.7,0,.07,2.66,.08,frame)
    for(const y of [.42,3])box(leaf,0,y,0,1.06,.08,.08,frame)
    box(leaf,-side*.38,1.6,.07,.04,.7,.05,frame)
    leaf.position.z=-3.4
    scene.add(leaf)
    return {leaf,side}
  })
  // The thesis scene plays on this bench. Traffic.ts drives it.
  const bench=rooms.lab,hall=new T.Group(),lesson=makeLesson(hall)
  const at=bench.position
  function fit(x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material){
    box(bench,x-at.x,y,z-at.z,w,h,d,m)
  }
  fit(8.75,1.22,-6.75,5.2,.14,2.6,deck)
  fit(8.75,1.03,-5.5,5.2,.36,.1,casing)
  for(const x of [6.45,11.05])for(const z of [-7.65,-5.85])fit(x,.72,z,.14,.8,.14,support)
  for(const x of [6.2,11.3])fit(x,1.27,-6.75,.056,.095,2.6,support)
  const show=[rooms.lecture,bench].map((room,i)=>{
    const mesh=batch(room)
    // The hologram moves, so it joins the finished room.
    if(!i){hall.position.copy(rooms.lecture.position);mesh.add(hall)}
    mesh.traverse(o=>{o.castShadow=false})
    scene.add(mesh)
    return mesh
  })
  const labSign=new T.Group()
  sign(labSign,'IDC  Institute for Digital Communications',8.75,1.02,-5.42,.3)
  show[1].add(labSign)
  // The camera cuts through the ceiling. A veil on the cut lets the room fade out there instead of ending in a line.
  const veil=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{top:{value:at.y+3.975},page:{value:new T.Color(0x0d0d10)}},transparent:true,depthTest:false,depthWrite:false,
    vertexShader:'varying float height;void main(){height=(inverse(projectionMatrix*viewMatrix)*vec4(position.xy,-1.,1.)).y;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'varying float height;uniform float top;uniform vec3 page;void main(){gl_FragColor=vec4(page,smoothstep(top-1.1,top-.05,height)*step(height,top+.01));}'
  }))
  veil.frustumCulled=false;veil.renderOrder=9
  show[1].add(veil)
  return (second:boolean,foot:T.Vector3,closeup:boolean,time:number,form:number,dot:number)=>{
    const inside=foot.x>9&&foot.z<-1.8
    show[0].visible=inside&&!second
    if(show[0].visible)lesson(time,form,dot)
    show[1].visible=inside&&second
    // The front wall is behind the camera once the shot settles on the bench.
    facade.visible=!closeup
    veil.visible=closeup
    // The doors slide apart whenever someone comes close.
    const near=foot.x>9?1-T.MathUtils.smoothstep(Math.abs(foot.z+3.4),.7,1.7):0
    for(const {leaf,side} of leaves)leaf.position.x=doorX+side*(.55+near*1.02)
  }
}
