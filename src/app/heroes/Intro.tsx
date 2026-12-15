'use client'
import {useEffect,useRef,useState} from 'react'
import dynamic from 'next/dynamic'
import './heroes.css'
const Monument=dynamic(()=>import('./Monument'),{ssr:false})
const Perch=dynamic(()=>import('./Monument').then(m=>m.Perch),{ssr:false})
export default function Intro({mode,integrated=false}:{mode?:1|2;integrated?:boolean}){
  const [visible,setVisible]=useState(true)
  const jump=useRef(0)
  const root=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting),{rootMargin:'150px'})
    const el=root.current!
    observer.observe(el)
    const opening=el.closest('.opening')
    const perch=el.querySelector<HTMLElement>('.perch')!
    const button=el.querySelector<HTMLElement>('.routes a')!
    const anchor=document.getElementById('story')
    const handleScroll=()=>{
      if(!opening || !anchor || !anchor.offsetTop) return
      const t=Math.max(0,Math.min(1,1-anchor.getBoundingClientRect().top/anchor.offsetTop))
      setVisible(window.scrollY < el.offsetHeight+150)
      const v=Math.max(0,Math.min(1,(t-.02)/.18))
      const u=jump.current=v*v*(3-2*v)
      const a=perch.getBoundingClientRect(), b=button.getBoundingClientRect()
      const dx=b.left+12-a.left-a.width/2
      const dy=b.top-a.top-.645*a.height
      perch.style.setProperty('--jump-x',dx*u+'px')
      perch.style.setProperty('--jump-y',(dy*u*u-0.52*a.height*Math.sin(Math.PI*u))+'px')
    }
    handleScroll()
    window.addEventListener('resize',handleScroll)
    window.addEventListener('scroll',handleScroll,{passive:true})
    return ()=>{observer.disconnect();window.removeEventListener('resize',handleScroll);window.removeEventListener('scroll',handleScroll)}
  },[])
  return <div ref={root} className="heroes">
    <header><a href="#top">ltp<span>.</span></a>
      <div><a href="/#work">Work</a><a href="/Lohith_Prasanna_Resume.pdf">CV ↗</a><a href="/#hello">Contact</a></div>
    </header>
    <section>
      <div className="hello">
        <h1><span className="first"><span>Lohith</span><span className="perch" aria-hidden><span>{visible && <Perch jump={jump}/>}</span></span></span> <span>Tarikere Prasanna</span></h1>
        <p>I build embedded systems that sense the world. At Fraunhofer, I’m bringing computer vision to neuromorphic chips.</p>
        <div className="routes"><a href="/#story" onClick={event=>{
          const story=document.getElementById('story')
          if(!story || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
          event.preventDefault()
          history.pushState(null,'','#story')
          story.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
        }}>My story ↓</a><a href="/#flight">Bengaluru → Germany ✈</a></div>
      </div>
      <div className="skyline" aria-hidden>{!integrated && visible && <Monument mode={mode}/>}</div>
    </section>
    <footer><span>Selected work</span><a href="/#scooter">Fingerprint unlock <small>Delta X ↗</small></a><a href="/#vision">Event-based vision <small>Fraunhofer ↗</small></a></footer>
  </div>
}
