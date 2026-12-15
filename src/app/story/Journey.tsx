'use client'
import dynamic from 'next/dynamic'
import {useEffect,useRef,useState} from 'react'
import './story.css'
const Walk=dynamic(()=>import('./Walk'),{ssr:false})
const Flight=dynamic(()=>import('./Flight'),{ssr:false})
const scenes:[number,string,string][]=[
  [.3,'Bengaluru, India','I grew up in Bengaluru, studied engineering here and got my first internship working on electric scooters.'],
  [.403,'Delta X Automotive','At Delta X, I worked on a lock that knew the rider by their fingerprint.'],
  [.465,'Bengaluru → Nuremberg','I left Bengaluru for a master’s in Germany.'],
  [.606,'Erlangen, Germany','At FAU, I wanted to know if the same radio signal could track a car and carry a conversation.'],
  [.715,'NI · Dresden, Germany','At NI, I helped engineers find a failing RF test in one minute instead of ten.'],
  [.85,'Fraunhofer · Germany','At Fraunhofer, I’m putting vision models on tiny chips. Watch the screen as the ball moves.'],
]
const start=.34
const stops={scooter:.432,flight:.538,vision:.94}
export default function Journey(){
  const [active,setActive]=useState(false)
  const [airborne,setAirborne]=useState(false)
  const progress=useRef(start)
  const entry=useRef({t:1,cx:0,cy:0,unit:1,bx:0,by:0,height:0})
  const frame=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const el=frame.current!
    const viewport=el.parentElement!
    const observer=new IntersectionObserver(([entry])=>setActive(entry.isIntersecting),{rootMargin:'250px'})
    observer.observe(viewport)
    const opening=viewport.closest<HTMLElement>('.opening')
    const hero=opening?.querySelector<HTMLElement>('.heroes')
    const anchor=viewport.querySelector<HTMLElement>('#story')!
    const button=hero?.querySelector<HTMLElement>('.routes a')
    const skyline=hero?.querySelector<HTMLElement>('.skyline')
    const perch=hero?.querySelector<HTMLElement>('.perch')
    function update(){
      const distance=-viewport.getBoundingClientRect().top
      const intro=anchor.offsetTop
      if(opening && hero){
        const t=intro ? Math.min(1,Math.max(0,distance/intro)) : 1
        const ease=(a:number,b:number)=>{
          const u=Math.min(1,Math.max(0,(t-a)/(b-a)))
          return u*u*(3-2*u)
        }
        opening.style.setProperty('--pin',Math.min(0,el.offsetHeight-hero.offsetHeight)+'px')
        const b=button!.getBoundingClientRect(), city=skyline!.getBoundingClientRect()
        const origin=el.getBoundingClientRect()
        entry.current={
          t,cx:city.left+city.width/2-origin.left,cy:city.top+city.height/2-origin.top,
          unit:Math.min(city.width/25,city.height/20),bx:b.left+12-origin.left,
          by:b.top-origin.top,height:perch!.offsetHeight
        }
        opening.style.setProperty('--depart',String(ease(.025,.16)))
        opening.style.setProperty('--button',String(1-ease(.29,.45)))
        opening.style.setProperty('--seated',t<.24?'1':'0')
        opening.style.setProperty('--caption',String(ease(.84,1)))
        hero.inert=intro>0 && t>.32
        el.inert=intro>0 && t<.9
      }
      const fraction=Math.min(1,Math.max(0,(distance-intro)/Math.max(1,viewport.offsetHeight-el.offsetHeight-intro)))
      const p=progress.current=start+fraction*(1-start)
      setAirborne(p>.425 && p<.66)
      const ramp=(a:number,b:number)=>Math.min(1,Math.max(0,(p-a)/(b-a)))
      el.style.setProperty('--air',String(ramp(.462,.48)-ramp(.606,.622)))
      el.querySelectorAll<HTMLElement>('article').forEach((item,i)=>{
        const start=scenes[i][0], end=scenes[i+1]?.[0] ?? 2
        const t=ramp(start,start+.017)-ramp(end-.012,end)
        item.style.transform='translateY('+((1-t)*(p<start+.017?14:-14))+'px)'
        item.style.opacity=String(t)
        item.style.visibility=t?'visible':'hidden'
      })
      el.classList.toggle("ending",p>.89)
      el.style.setProperty('--progress',String(fraction))
    }
    update()
    window.addEventListener('scroll',update,{passive:true})
    window.addEventListener('resize',update)
    return ()=>{observer.disconnect();window.removeEventListener('scroll',update);window.removeEventListener('resize',update)}
  },[])
  return <div className="journey">
    <div className="waypoint" id="story"/>
    {Object.entries(stops).map(([id,time])=><div key={id} id={id} className="waypoint" style={{top:`calc(var(--lead, 0px) + ${(time-start)/(1-start)*680}svh)`}}/>)}
    <div ref={frame} className="scene">
    {active && <Walk progress={progress} entry={entry}/>}
    <div className="air">{active && airborne && <Flight progress={progress}/>}</div>
    <header><a href="/#top">Lohith Tarikere Prasanna</a><a href="/#work">Skip to work ↓</a></header>
    {scenes.map(([time,label,body])=><article key={time}>
      <small>{label}</small><p>{body}</p>
    </article>)}
    <aside><a href="/#work">Explore the projects ↗</a></aside>
  </div></div>
}
