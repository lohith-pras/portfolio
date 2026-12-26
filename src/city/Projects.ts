import * as T from 'three'
import {makeLoft} from './Loft'

// Keep controls and camera destinations separate. All four personal projects
// share the studio desk, so switching apps there leaves the camera still.
export function makeProjects(stage:HTMLElement,scene:T.Scene,refresh:()=>void){
  const work=stage.querySelector<HTMLElement>('.work')!
  const groups=Array.from(work.querySelectorAll<HTMLButtonElement>('.collection button'))
  const options=Array.from(work.querySelectorAll<HTMLButtonElement>('nav button'))
  const experiments=work.querySelectorAll<HTMLElement>('.experiment')
  const input=(key:string)=>work.querySelector<HTMLInputElement>('[name='+key+']')!
  const speed=input('speed'),load=input('load'),paid=input('paid')
  const rate=work.querySelector('output#rate')!,amount=work.querySelector('output#paid')!
  const balance=work.querySelector('#balance')!,translation=work.querySelector('#translation')!
  const flip=work.querySelector<HTMLButtonElement>('[name=flip]')!
  const words=[['der Schlüssel','the key'],['der Motor','the motor'],['das Signal','the signal'],['das Rad','the wheel']]
  let loft:ReturnType<typeof makeLoft>|undefined
  const mix=[1,0,0,0],from=mix.slice()
  let selected=0,slot=0,changeTime=-3,time=0,race=0,word=0,english=false
  let previousWork=0,previousFun=3
  function select(next:number,immediate=false){
    if(next<0||selected===next)return
    selected=next
    const fun=selected>=3
    if(fun)previousFun=selected
    else previousWork=selected
    const destination=Math.min(3,next)
    if(slot!==destination){
      slot=destination
      from.splice(0,4,...mix)
      changeTime=immediate?-3:time
    }
    groups.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===Number(fun))))
    options.forEach((button,i)=>{
      button.hidden=(i>=3)!==fun
      button.setAttribute('aria-pressed',String(i===next))
      experiments[i].hidden=i!==next
    })
    refresh()
  }
  function updateValues(){
    rate.textContent=speed.value+'×'
    amount.textContent='€'+paid.value
    const share=(paid.valueAsNumber-30)/2
    balance.textContent=share===0?'Everyone paid €30.':share>0?'Each roommate owes you €'+share+'.':'You owe each roommate €'+(-share)+'.'
    refresh()
  }
  function click(event:MouseEvent){
    if(!(event.target instanceof Element))return
    const button=event.target.closest('button')
    if(!button)return
    if(button===flip||button.name==='next'){
      if(button===flip)english=!english
      else{word=(word+1)%words.length;english=false}
      translation.textContent=words[word][Number(english)]
      flip.textContent=english?'Show German':'Show English'
      refresh()
    }else if(groups.includes(button))select(button===groups[1]?previousFun:previousWork)
    else select(options.indexOf(button))
  }
  work.addEventListener('click',click)
  work.addEventListener('input',updateValues)
  function update(now:number,reduced:boolean){
    if(selected===3)race+=Math.max(0,now-time)*speed.valueAsNumber
    time=now
    const far=from[0]>.01||slot===0||from[3]>.01||slot===3
    const progress=reduced?1:T.MathUtils.smoothstep(time-changeTime,0,far?2.15:1.15)
    mix.forEach((_,i)=>mix[i]=T.MathUtils.lerp(from[i],i===slot?1:0,progress))
    if(selected>=3){
      loft??=makeLoft(scene)
      loft(time,selected-3,selected===3?race:selected===4?load.valueAsNumber/100:paid.valueAsNumber/90,words[word][Number(english)])
    }
    return {mix,far,overhead:Math.sin(Math.PI*progress)}
  }
  return {update,select,dispose(){
    work.removeEventListener('click',click)
    work.removeEventListener('input',updateValues)
  }}
}
