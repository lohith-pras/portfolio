import * as T from 'three'
import {makeLoft} from './Loft'
import {makeHome} from './Home'

// Everything at home shares the studio, so the camera stays still.
export function makeProjects(stage:HTMLElement,scene:T.Scene,refresh:()=>void){
  const work=stage.querySelector<HTMLElement>('.work')!
  const options=Array.from(work.querySelectorAll<HTMLButtonElement>('nav button'))
  const experiments=work.querySelectorAll<HTMLElement>('.experiment')
  const input=(key:string)=>work.querySelector<HTMLInputElement>('[name='+key+']')!
  const speed=input('speed'),load=input('load')
  const rate=work.querySelector('output#rate')!
  const translation=work.querySelector('#translation')!
  const flip=work.querySelector<HTMLButtonElement>('[name=flip]')!
  const words=[['der Schlüssel','the key'],['der Motor','the motor'],['das Signal','the signal'],['das Rad','the wheel']]
  let loft:ReturnType<typeof makeLoft>|undefined
  const home=makeHome(scene,work.querySelector<HTMLButtonElement>('[name=bat]')!,work.querySelector('#runs')!)
  let selected=-1,time=0,race=0,word=0,english=false,still=false
  // Only touch text that changed, so screen readers hear one update.
  const write=(element:Element,text:string)=>{if(element.textContent!==text)element.textContent=text}
  function select(next:number){
    if(next<0||selected===next)return
    selected=next
    options.forEach((button,i)=>{
      button.setAttribute('aria-pressed',String(i===next))
      experiments[i].hidden=i!==next
    })
    refresh()
  }
  function updateValues(event?:Event){
    // Without motion, each step of the slider moves the cars along instead.
    if(still&&event?.target===speed)race+=1+speed.valueAsNumber
    write(rate,speed.value+'×')
    refresh()
  }
  function showWord(){
    write(translation,words[word][Number(english)])
    write(flip,english?'Show German':'Show English')
  }
  function click(event:MouseEvent){
    if(!(event.target instanceof Element))return
    const button=event.target.closest('button')
    if(!button)return
    if(button===flip||button.name==='next'){
      if(button===flip)english=!english
      else{word=(word+1)%words.length;english=false}
      showWord()
      refresh()
    }else if(button.name==='bat'){home.bat();refresh()}
    else select(options.indexOf(button))
  }
  // The page may be coming back from the static layout with old state on it.
  select(0)
  showWord()
  updateValues()
  work.addEventListener('click',click)
  work.addEventListener('input',updateValues)
  // near: mini-me is on the way, so the studio has to exist.
  function update(now:number,reduced:boolean,near:boolean){
    if(selected===0)race+=Math.max(0,now-time)*speed.valueAsNumber
    time=now;still=reduced
    if(near){
      loft??=makeLoft(scene)
      const value=[race,home.runs(),0,load.valueAsNumber/100][selected]
      loft(time,selected,value,selected===1?home.call():words[word][Number(english)])
    }
    home.update(time,selected,reduced,near)
    return home
  }
  return {update,select,pick:home.pick,dispose(){
    work.removeEventListener('click',click)
    work.removeEventListener('input',updateValues)
  }}
}
