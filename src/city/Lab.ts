import * as T from 'three'
import {makeRidges} from './Ridges'

// Made-up test records, no employer data. Every number on the screen is worked out here, live.
// Values are in units of standard deviation.
const measurements=36,testers=8,rowCount=100_000,total=240
const cream='#ffe4bd',orange='#ff8a4c',amber='#c98f52',quiet='#8d97a5',faint='#5b6675'

function random(seed:number){
  return ()=>{
    seed=seed+0x6d2b79f5|0
    let n=Math.imul(seed^seed>>>15,1|seed)
    n=n+Math.imul(n^n>>>7,61|n)^n
    return ((n^n>>>14)>>>0)/4294967296
  }
}
function source(seed:number){
  const next=random(seed)
  return {next,normal:()=>Math.sqrt(-2*Math.log(1-next()))*Math.cos(2*Math.PI*next())}
}

// 1. The same question asked of records, of columns and of a cache.
type Row={id:number,measurement:number,tester:number,value:number}
function makeTable(){
  const {next,normal}=source(3)
  const measurement=new Uint8Array(rowCount),tester=new Uint8Array(rowCount),value=new Float32Array(rowCount)
  const rows:Row[]=[]
  for(let id=0;id<rowCount;id++){
    measurement[id]=next()*measurements
    tester[id]=next()*testers
    // One tester reads less steadily than the others.
    value[id]=normal()*(tester[id]===5?1.3:1)
    rows.push({id,measurement:measurement[id],tester:tester[id],value:value[id]})
  }
  const summary=(count:number,sum:number,squares:number)=>({count,mean:sum/count,sigma:Math.sqrt(squares/count-(sum/count)**2)})
  function byRow(m:number,at:number){
    let count=0,sum=0,squares=0
    for(const row of rows)if(row.measurement===m&&row.tester===at){
      count++;sum+=row.value;squares+=row.value*row.value
    }
    return summary(count,sum,squares)
  }
  function byColumn(m:number,at:number){
    let count=0,sum=0,squares=0
    for(let i=0;i<rowCount;i++)if(measurement[i]===m&&tester[i]===at){
      count++;sum+=value[i];squares+=value[i]*value[i]
    }
    return summary(count,sum,squares)
  }
  const cache=new Map<string,ReturnType<typeof summary>>()
  function cached(m:number,at:number){
    const key=m+':'+at
    let result=cache.get(key)
    if(!result)cache.set(key,result=byColumn(m,at))
    return result
  }
  function time(query:typeof byRow,m:number,at:number){
    const runs=12
    query(m,at)
    const start=performance.now()
    for(let i=0;i<runs;i++)query(m,at)
    return (performance.now()-start)/runs
  }
  // Share of results beyond three sigma, for each tester.
  const outside=Array.from({length:testers},()=>[0,0])
  value.forEach((x,i)=>{outside[tester[i]][0]++;if(Math.abs(x)>3)outside[tester[i]][1]++})
  return {
    rates:outside.map(([all,out])=>out/all),
    run(m:number,at:number){
      return {times:[byRow,byColumn,cached].map(query=>time(query,m,at))}
    }
  }
}

// 3 and 4. One batch of parts, each tested twice. A few parts are truly out of limits.
const parts=(()=>{
  const {next,normal}=source(11)
  return Array.from({length:600},(_,i)=>({truth:i%50===0?(next()<.5?-1:1)*(3.1+next()*1.6):Math.max(-2.95,Math.min(2.95,normal())),first:normal(),again:normal()}))
})()
function bands(limit:number){
  const size=(from:number,to:number)=>parts.filter(({truth})=>Math.abs(truth)>=from&&Math.abs(truth)<to).length
  return {normal:size(0,1),marginal:size(1,limit),fail:size(limit,Infinity)}
}
function retest(noise:number){
  const tests=parts.map(({truth,first,again})=>({truth,first:truth+noise*first,again:truth+noise*again}))
  const failed=tests.filter(({first})=>Math.abs(first)>3)
  const accepted=failed.filter(({again})=>Math.abs(again)<=3)
  return {tests,failed:failed.length,accepted:accepted.length,missed:accepted.filter(({truth})=>Math.abs(truth)>3).length}
}

// 5. Past failures ranked by Euclidean distance to the new one.
const {history,failures}=(()=>{
  const {next,normal}=source(7)
  // Each kind of fault pushes a few neighbouring measurements out of their usual range.
  const faults=Array.from({length:8},()=>{
    const bumps=Array.from({length:3},()=>({at:next()*measurements,width:.7+next()*1.6,size:(next()<.35?-1:1)*(4+next()*3.5)}))
    return Array.from({length:measurements},(_,i)=>bumps.reduce((sum,{at,width,size})=>sum+size*Math.exp(-(((i-at)/width)**2)),0))
  })
  function record(fault:number){
    const strength=.85+.3*next()
    return faults[fault].map(value=>value*strength+.6*normal())
  }
  const history=Array.from({length:total},()=>record(Math.floor(next()*faults.length)))
  return {history,failures:[6,3,5,0].map(record)}
})()
function match(failure:number,similar:boolean){
  const query=failures[failure%failures.length]
  const tests=history.map(values=>({values,distance:Math.hypot(...values.map((value,i)=>value-query[i]))}))
  const five=similar?tests.sort((a,b)=>a.distance-b.distance).slice(0,5):tests.slice(-5)
  const distances=five.map(({distance})=>distance)
  return {query,five,range:Math.min(...distances).toFixed(1)+' to '+Math.max(...distances).toFixed(1)}
}

const tools=['Query','Sigma bands','Retest check','Failure match']
const ms=(value:number)=>value<.01?'<0.01 ms':value.toFixed(2)+' ms'
const percent=(value:number)=>(value*100).toFixed(1)+'%'

export function makeLab(stage:HTMLElement,scene:T.Scene,refresh:()=>void){
  const root=stage.querySelector<HTMLDetailsElement>('.ni')!
  const tabs=[...root.querySelectorAll<HTMLButtonElement>('[name=step]')]
  const steps=[...root.querySelectorAll<HTMLElement>('.step')]
  const input=(name:string)=>root.querySelector<HTMLInputElement>(`[name=${name}]`)!
  const limit=input('limit'),noise=input('noisy'),similar=input('matches')
  const readout=root.querySelector<HTMLOutputElement>('#lab')!
  const canvas=document.createElement('canvas')
  canvas.width=1536;canvas.height=962
  const ctx=canvas.getContext('2d')!
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=8
  const mesh=new T.Mesh(new T.PlaneGeometry(3.24,2.03),new T.MeshBasicMaterial({map}))
  mesh.position.set(-16.64,1.99,-6.5)
  const ridges=makeRidges(2.96,1.42)
  ridges.mesh.position.set(-16.64,1.83,-5.98)
  scene.add(mesh,ridges.mesh)

  // The closed chapter shows the last view, failure matching, which its text is about.
  let step=4,since=-1,restart=false,drawn=-1
  const turns=[0,0,0,0,0]
  let table:ReturnType<typeof makeTable>|undefined
  let timing:ReturnType<ReturnType<typeof makeTable>['run']>|undefined

  const text=(value:string,x:number,y:number,color=cream,align:CanvasTextAlign='left',size=38)=>{
    ctx.font=`500 ${size}px system-ui, sans-serif`
    ctx.fillStyle=color;ctx.textAlign=align;ctx.fillText(value,x,y)
  }
  const fill=(color:string,x:number,y:number,w:number,h:number)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
  function line(x1:number,y1:number,x2:number,y2:number,dashed=false,color=faint){
    ctx.strokeStyle=color;ctx.lineWidth=3;ctx.setLineDash(dashed?[14,12]:[])
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.setLineDash([])
  }
  function bars(values:number[],x:number,y:number,w:number,scale:number,count:number,color:string){
    const width=w/measurements
    values.slice(0,count).forEach((value,i)=>{
      const height=Math.max(3,Math.abs(value)*scale)
      fill(Math.abs(value)>3?orange:color,x+i*width+width*.18,value>0?y-height:y,width*.64,height)
    })
  }

  function drawQuery(progress:number){
    const {times}=timing!
    text(rowCount.toLocaleString('en')+' results',60,90,cream,'left',50)
    const longest=Math.max(...times)
    ;['Rows','Columns','Cache'].forEach((name,i)=>{
      const y=250+i*230
      text(name,60,y,i?orange:cream,'left',50)
      if(progress===1)text(ms(times[i]),1476,y,i?orange:cream,'right',50)
      fill('#161d28',60,y+30,1416,84)
      // Every bar grows at the same pace, so the slow query visibly finishes last.
      fill(i?orange:cream,60,y+30,Math.max(6,1416*Math.min(progress,times[i]/longest)),84)
    })
  }
  function question(){
    const worst=table!.rates.indexOf(Math.max(...table!.rates))
    const {failed,accepted}=retest(noise.valueAsNumber)
    const closest=match(turns[4],true).five[0].distance.toFixed(1)
    return [
      {ask:'Which tester should we look at?',route:[0,1],answer:`Tester ${worst+1}: ${percent(table!.rates[worst])} of results beyond 3σ`},
      {ask:'Are these failures real?',route:[0,2],answer:`${accepted} of ${failed} passed when tested again`},
      {ask:'Have we seen this failure before?',route:[0,3],answer:`Yes. Closest match at distance ${closest}`}
    ][turns[1]%3]
  }
  function drawAsk(progress:number){
    const {ask,route,answer}=question()
    fill('#2a2320',60,50,1416,130)
    text(ask,96,132,cream,'left',50)
    const node=(name:string,x:number,y:number,w:number,on:boolean,order='')=>{
      fill(on?orange:'#161d28',x,y,w,96)
      text(name,x+28,y+61,on?'#14100d':faint)
      if(order)text(order,x+w-28,y+61,'#14100d','right')
    }
    node('Agent',60,436,250,progress>.15)
    tools.forEach((name,i)=>{
      const order=route.indexOf(i),on=order>=0&&progress>.3+order*.25,y=250+i*124
      line(310,484,470,y+48,false,on?orange:'#2b3442')
      node(name,470,y,440,on,on?String(order+1):'')
      line(910,y+48,1070,484,false,on?orange:'#2b3442')
    })
    node('Answer',1070,436,406,progress>.85)
    if(progress===1)text(answer,60,870,orange,'left',50)
  }
  function drawSigma(progress:number){
    const outer=limit.valueAsNumber,at=(value:number)=>768+value*144
    const bins=Array.from({length:40},(_,i)=>-5+i*.25)
    bins.forEach(from=>{
      const count=parts.filter(({truth})=>truth>=from&&truth<from+.25).length
      const middle=Math.abs(from+.125)
      const height=count*9.5*progress
      if(count)fill(middle>outer?orange:middle>1?amber:cream,at(from)+3,790-Math.max(8,height),30,Math.max(8,height))
    })
    line(48,792,1488,792)
    for(const sign of [-1,1]){
      line(at(sign),190,at(sign),792,true)
      line(at(sign*outer),190,at(sign*outer),792,true,orange)
      if(outer>1.4)text((sign<0?'−':'+')+'1σ',at(sign),170,quiet,'center')
      text((sign<0?'−':'+')+outer.toFixed(1)+'σ',at(sign*outer),outer>1.4?170:120,orange,'center')
    }
    const {normal,marginal,fail}=bands(outer)
    text(`Normal ${normal}`,60,890,cream,'left',46)
    text(`Marginal ${marginal}`,768,890,amber,'center',46)
    text(`Fail ${fail}`,1476,890,orange,'right',46)
  }
  function drawRetest(progress:number){
    const {tests,failed,accepted}=retest(noise.valueAsNumber)
    const x=(value:number)=>510+Math.max(-5.6,Math.min(5.6,value))*76,y=(value:number)=>470-Math.max(-5.6,Math.min(5.6,value))*72
    fill('#161d28',x(-3),y(3),x(3)-x(-3),y(-3)-y(3))
    for(const side of [-3,3]){
      line(x(side),y(5.6),x(side),y(-5.6),true)
      line(x(-5.6),y(side),x(5.6),y(side),true)
    }
    for(const {first,again} of tests){
      const bad=Math.abs(first)>3,fixed=bad&&Math.abs(again)<=3
      if(bad&&progress<.5)continue
      ctx.fillStyle=fixed?amber:bad?orange:'#6d7480'
      ctx.beginPath()
      // A failing part first lands on its first result, then moves to its second.
      ctx.arc(x(first),y(again),bad?11:5,0,Math.PI*2);ctx.fill()
    }
    text('First test →',510,935,quiet,'center')
    ctx.save();ctx.translate(48,470);ctx.rotate(-Math.PI/2);text('Retest →',0,0,quiet,'center');ctx.restore()
    const number=(label:string,value:number,top:number,color:string)=>{
      text(String(value),1020,top,color,'left',96);text(label,1020,top+52,quiet)
    }
    number('failed',failed,200,cream)
    number('passed on retest',accepted,450,amber)
    number('failed again',failed-accepted,700,orange)
  }
  function drawMatch(progress:number){
    const count=Math.round(Math.min(1,progress*1.25)*measurements),done=progress===1
    const {query,five}=match(turns[4],similar.checked)
    text('New failure',60,72)
    text('Demo data',1476,72,quiet,'right')
    line(140,315,1476,315)
    for(const sign of [-1,1]){
      line(140,315-sign*81,1476,315-sign*81,true)
      text((sign>0?'+':'−')+'3σ',60,328-sign*81,quiet)
    }
    bars(query,140,315,1336,27,count,cream)
    if(count<measurements)fill(orange,138+count*1336/measurements,110,5,410)
    text(similar.checked?'Closest five':'Latest five',60,592,done?cream:faint)
    five.forEach(({values,distance},i)=>{
      const x=60+i*288
      fill(done&&similar.checked?'#2a2320':'#161d28',x,622,264,280)
      if(!done)return
      bars(values,x+14,745,236,13,measurements,quiet)
      text(distance.toFixed(1),x+248,884,similar.checked?orange:quiet,'right')
    })
  }
  // The closed chapter: the new failure in front, past ones behind it, and what the search used to cost.
  function drawSearch(progress:number){
    text('Closest five of '+total,60,86,cream,'left',44)
    text('Demo data',1476,86,quiet,'right',40)
    const bar=(name:string,note:string,y:number,share:number,color:string)=>{
      text(name,60,y+13,quiet,'left',40)
      fill('#141a24',270,y-10,900,14)
      fill(color,270,y-10,900*share,14)
      text(note,1476,y+13,color,'right',40)
    }
    bar('By hand','over 10 min',158,Math.min(1,progress*1.15),'#7d879a')
    bar('Now','under 1 min',218,Math.min(.085,progress*1.15),orange)
  }
  function showRidges(){
    const {query,five}=match(turns[4],true),others=history.filter(values=>!five.some(hit=>hit.values===values))
    const rows=Array.from({length:40},(_,i)=>({values:others[i*5],rank:-1}))
    five.forEach(({values},rank)=>rows.splice([5,13,20,29,37][rank],0,{values,rank}))
    ridges.set([{values:query,rank:-1},...rows])
  }
  showRidges()
  const views=[drawQuery,drawAsk,drawSigma,drawRetest,drawMatch]
  const pace=[1.1,1.8,.6,.6,1.6]

  function report(){
    if(step===0){
      const [row,column]=timing!.times
      return `Columns: ${ms(column)} · Rows: ${ms(row)} · on your device`
    }
    if(step===1)return question().answer
    if(step===2){
      const {normal,marginal,fail}=bands(limit.valueAsNumber)
      return `Normal ${normal} · Marginal ${marginal} · Fail ${fail}`
    }
    if(step===3){
      const {accepted,missed}=retest(noise.valueAsNumber)
      return `${accepted} accepted on retest · ${missed} of them truly bad`
    }
    return `${similar.checked?'Closest':'Latest'} 5 of ${total} · distance ${match(turns[4],similar.checked).range}`
  }
  function changed(){
    drawn=-1
    if(table)readout.value=report()
    refresh()
  }
  function measure(){timing=table!.run((11+turns[0]*7)%measurements,(2+turns[0]*3)%testers)}
  function toggle(){
    step=root.open?tabs.findIndex(tab=>tab.getAttribute('aria-pressed')==='true'):4
    restart=true
    if(!root.open)showRidges()
    changed()
  }
  function click(event:Event){
    const button=(event.target as HTMLElement).closest('button')
    if(!button)return
    if(button.name==='step')step=tabs.indexOf(button)
    else{
      turns[step]++
      if(step===0&&table)measure()
    }
    tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(i===step)))
    steps.forEach((el,i)=>el.hidden=i!==step)
    restart=true
    changed()
  }
  root.addEventListener('click',click)
  root.addEventListener('toggle',toggle)
  root.addEventListener('input',changed)
  return {
    update(t:number,time:number){
      if(t<.5||t>.8)return
      if(!table){table=makeTable();measure();changed()}
      if(restart){since=time;restart=false}
      // The first view follows the scroll. After a click, a view plays once wherever the scroll stands.
      // With reduced motion, time stays at zero.
      const played=time?Math.min(1,(time-since)/pace[step]):1
      const progress=since<0?T.MathUtils.smoothstep(t,.555,.61):played
      ridges.mesh.visible=!root.open
      ridges.update(time,progress)
      if(progress===drawn)return
      drawn=progress
      fill('#05080e',0,0,1536,962)
      if(root.open)views[step](progress)
      else drawSearch(progress)
      map.needsUpdate=true
    },
    dispose(){
      root.removeEventListener('click',click)
      root.removeEventListener('toggle',toggle)
      root.removeEventListener('input',changed)
    }
  }
}
