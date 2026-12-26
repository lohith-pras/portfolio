import * as T from 'three'
import {batch} from './Streets'
import {vehicle} from './vehicle'
import {flowing} from './look'

// The lecture: a circuit board made of points turns into a car that senses the road and talks to two others.
const count=15000
function random(seed:number){
  return ()=>{seed=seed+0x6d2b79f5|0;let n=Math.imul(seed^seed>>>15,1|seed);n=n+Math.imul(n^n>>>7,61|n)^n;return ((n^n>>>14)>>>0)/4294967296}
}
function board(next:()=>number){
  // Traces leave a chip on four sides, bend by 45 degrees and end in a pad.
  const lines:[number,number,number,number][]=[]
  const pads:[number,number][]=[]
  for(let i=0;i<56;i++){
    const side=i%4,k=(Math.floor(i/4)-6.5)/6.5,out=1.1+next()*1.9,spread=k*(.5+next()*.9)
    const wide=side<2,sign=side%2?1:-1
    const from=wide?[sign*.62,k*.55]:[k*.55,sign*.62],reach=wide?out:.2+next()*.5
    const start=wide?[sign*(.62+.15+Math.abs(k)*.35),from[1]]:[from[0],sign*(.62+.08+Math.abs(k)*.12)]
    const bend=wide?[start[0]+sign*Math.abs(spread),start[1]+spread]:[start[0]+spread,start[1]+sign*Math.min(.45,Math.abs(spread))]
    const end=wide?[bend[0]+sign*reach,bend[1]]:[bend[0]+Math.sign(k||1)*reach*1.8,bend[1]]
    for(const [a,b] of [[from,start],[start,bend],[bend,end]])lines.push([a[0],a[1],b[0],b[1]])
    pads.push([end[0],end[1]])
  }
  for(const r of [.62,.5])for(const [a,b,c,d] of [[-r,-r,r,-r],[r,-r,r,r],[r,r,-r,r],[-r,r,-r,-r]] as const)lines.push([a,b,c,d],[a,b,c,d])
  const lengths=lines.map(([a,b,c,d])=>Math.hypot(c-a,d-b)),all=lengths.reduce((a,b)=>a+b)
  return ()=>{
    if(next()<.16){const [x,y]=pads[Math.floor(next()*pads.length)],a=next()*6.283;return [x+.05*Math.cos(a),y+.05*Math.sin(a)]}
    let at=next()*all,i=0
    while(at>lengths[i]&&i<lines.length-1)at-=lengths[i++]
    const [a,b,c,d]=lines[i],k=at/lengths[i]
    return [a+(c-a)*k,b+(d-b)*k]
  }
}
export function makeLesson(parent:T.Object3D){
  const next=random(5),flat=board(next)
  const car=batch(vehicle()),faces:[T.BufferAttribute,number][]=[],sizes:number[]=[]
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  for(const {geometry} of car.children as T.Mesh[]){
    const p=geometry.attributes.position as T.BufferAttribute
    for(let i=0;i<p.count;i+=3){
      a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1).sub(a);c.fromBufferAttribute(p,i+2).sub(a)
      faces.push([p,i]);sizes.push((sizes[sizes.length-1]??0)+b.cross(c).length())
    }
  }
  const from=new Float32Array(count*3),to=new Float32Array(count*3),own=new Float32Array(count)
  for(let i=0;i<count;i++){
    const [x,y]=flat()
    from.set([x,y,0],i*3);own[i]=next()
    const goal=next()*sizes[sizes.length-1]
    let low=0,high=sizes.length-1
    while(low<high){const mid=(low+high)>>1;if(sizes[mid]<goal)low=mid+1;else high=mid}
    const [p,j]=faces[low]
    let u=next(),v=next();if(u+v>1){u=1-u;v=1-v}
    a.fromBufferAttribute(p,j);b.fromBufferAttribute(p,j+1).sub(a);c.fromBufferAttribute(p,j+2).sub(a)
    a.addScaledVector(b,u).addScaledVector(c,v).multiplyScalar(1/156)
    to.set([a.x,a.y,a.z],i*3)
  }
  car.children.forEach(o=>{(o as T.Mesh).geometry.dispose();((o as T.Mesh).material as T.Material).dispose()})
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(to,3))
  geometry.setAttribute('flat2',new T.BufferAttribute(from,3))
  geometry.setAttribute('own',new T.BufferAttribute(own,1))
  const lesson=new T.Group()
  lesson.position.set(-3.1,2.62,-4.05)
  parent.add(lesson)
  const cloud=(x:number,y:number,z:number,length:number,turn:number,main:boolean)=>{
    const material=new T.ShaderMaterial({
      uniforms:{form:{value:0},time:{value:0},turn:{value:turn},size:{value:length},dot:{value:2},shown:{value:1}},
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,premultipliedAlpha:true,
      vertexShader:`attribute vec3 flat2;attribute float own;uniform float form,time,turn,size,dot,shown;varying vec3 tint;
        void main(){
          float k=smoothstep(own*.45,own*.45+.55,form),r=turn+.22*sin(time*.35);
          vec3 p=position*size;p.xz=mat2(cos(r),-sin(r),sin(r),cos(r))*p.xz;p.y-=size*.14;
          vec3 q=mix(flat2*vec3(1.05,1.05,1.),p,k);
          q+=sin(k*3.1416)*.55*vec3(sin(own*61.),cos(own*47.),sin(own*83.)*.6);
          // A lidar sweep keeps passing over the finished car. On the board, current runs outwards.
          float sweep=exp(-abs(fract(position.x*.9-time*.28)-.5)*22.)*k;
          float current=smoothstep(.8,1.,fract(length(flat2.xy)*.55-time*.5+own*.08))*(1.-k);
          tint=mix(vec3(.16,.5,1.)*(.55+2.6*current),mix(vec3(1.,.45,.16),vec3(1.,.8,.6),own*.6)*(.42+2.4*sweep),k)*shown;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);gl_PointSize=dot*(.7+.7*own);
        }`,
      fragmentShader:'varying vec3 tint;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(tint*(1.-smoothstep(.25,.5,d)),0.);}'
    })
    const points=new T.Points(geometry,material)
    points.position.set(x,y,z);points.frustumCulled=false
    if(!main)geometry.setDrawRange(0,count)
    lesson.add(points)
    return material.uniforms
  }
  const clouds=[cloud(0,.3,0,3.9,-.5,true),cloud(-2.75,1.35,-.5,1.5,.45,false),cloud(2.75,1.35,-.5,1.5,-2.5,false)]
  // Sensing rings under the car.
  const rings=new T.Mesh(new T.PlaneGeometry(7.6,3.4).rotateX(-Math.PI/2),new T.ShaderMaterial({
    uniforms:{time:{value:0},shown:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,premultipliedAlpha:true,side:T.DoubleSide,
    vertexShader:'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 p;uniform float time,shown;void main(){float r=length(p*vec2(1.,1.75))/3.2,w=fract(r*4.-time*.45);
      float line=smoothstep(.86,.97,w)*(1.-smoothstep(.97,1.,w));gl_FragColor=vec4(vec3(1.,.4,.12)*(line*1.5+.05)*max(0.,1.-r)*shown,0.);}`
  }))
  rings.position.y=-.27
  lesson.add(rings)
  const blue=new T.Color(0x3f9bff)
  const links=[-1,1].map(side=>{
    const curve=new T.QuadraticBezierCurve3(new T.Vector3(side*.25,.95,0),new T.Vector3(side*1.5,2.15,-.2),new T.Vector3(side*2.7,1.5,-.5))
    const material=flowing(blue,{speed:.5,gap:.5,glow:5,through:true})
    material.depthTest=true
    const link=new T.Mesh(new T.TubeGeometry(curve,40,.011,6),material)
    lesson.add(link)
    return material.uniforms.power
  })
  const {smoothstep}=T.MathUtils
  /** `form` turns the board into the car, from 0 to 1. */
  return (time:number,form:number,dot:number)=>{
    const joined=smoothstep(form,.8,1)
    clouds.forEach((u,i)=>{u.time.value=time+i*3;u.form.value=i?1:form;u.shown.value=i?joined*.8:1;u.dot.value=dot*(i?.6:1.05)})
    const {uniforms}=rings.material as T.ShaderMaterial
    uniforms.time.value=time;uniforms.shown.value=joined
    for(const power of links)power.value=joined
  }
}
