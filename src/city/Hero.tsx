'use client'
import {useEffect,useRef} from 'react'
import './heroes.css'
import './showcase.css'
import './journey.css'
import './isac.css'
import './ni.css'
import './deltax.css'
import './feel.css'

import {build,chapters} from './story'

const projects=['Formula 1','Cricket','Sprachboot','Vigil']
const labSteps=['Query','Ask','Sigma','Retest','Match']
const email='lnlohith3@gmail.com'
const github='https://github.com/lohith-pras/'
function Source({repo}:{repo:string}){
  return <a href={github+repo} target="_blank" rel="noopener noreferrer">View code ↗</a>
}

export default function Hero(){
  const host=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    let cancelled=false,dispose:(()=>void)|undefined
    const element=host.current!
    const canvas=element.querySelector('canvas')!
    // The 30px wordmark grows with text-only zoom, even when the viewport stays fixed.
    const wordmark=element.querySelector<HTMLElement>('header > a')!
    const compact=matchMedia('(max-height: 620px), (max-width: 319px)')
    function fallback(){
      if(!dispose)return
      const contact=document.getElementById('contact')
      const active=contact&&contact.getBoundingClientRect().top<innerHeight?contact:
        element.querySelector<HTMLElement>('.chapter:not([inert]),.work:not([inert])')
      dispose()
      dispose=undefined
      if(!cancelled)active?.scrollIntoView()
    }
    async function sync(){
      const enlarged=wordmark.offsetHeight>55
      element.toggleAttribute('data-enlarged',enlarged)
      if(compact.matches||enlarged)return fallback()
      try{
        const {mount}=await import('./Director')
        if(!cancelled&&!compact.matches&&!element.hasAttribute('data-enlarged')&&!dispose)dispose=mount(element)
      }catch(error){console.warn('Showing the static portfolio',error)}
    }
    canvas.addEventListener('webglcontextlost',fallback)
    compact.addEventListener('change',sync)
    const textSize=new ResizeObserver(sync)
    textSize.observe(wordmark)
    return ()=>{
      cancelled=true
      canvas.removeEventListener('webglcontextlost',fallback)
      compact.removeEventListener('change',sync)
      textSize.disconnect()
      fallback()
    }
  },[])
  return <><div ref={host} className="city-tour" id="top"><main className="heroes showcase">
    <header><a href="#top">ltp<span>.</span></a>
      <div>
        <details><summary>Index</summary>
          <nav aria-label="Index" onClick={e=>e.currentTarget.closest('details')!.open=false}>
            <a href="#bench">First, on the bench <small>Delta X · 2022–23</small></a>
            {chapters.map(({id,company,place,title})=><a key={id} href={'#'+id}>{title} <small>{company.replace(/ (Automotive|Erlangen.*)$/,'')} · {place.split(' · ')[0]}</small></a>)}
            <a href="#home">Home <small>Other projects</small></a>
          </nav>
        </details>
        <a href="#home">Projects</a>
        <a href={github}>GitHub ↗</a>
        <a href="#contact">Contact</a>
      </div>
    </header>
    <section>
      <div className="hello">
        <h1><span className="first"><span>Lohith</span><span className="perch" aria-hidden/></span> <span>Tarikere Prasanna</span></h1>
        <p>I work on wireless systems at Fraunhofer IIS while pursuing a master’s in electromobility at FAU.</p>
        <div className="routes"><a href="#bench">My story ↓</a><a href="#home">Other projects ↓</a></div>
      </div>
      <div className="atlas" aria-hidden/>
    </section>
    <canvas className="world" aria-label="Mini Lohith leans on the name, then walks into the city and through the workshop, test lab and university, then goes home."/>
    <div className="tour-links" inert><a href="#top">ltp.</a><div className="tour-controls">
      <ol aria-label="Story progress">{chapters.map(({id,company,place})=><li key={id}>
        <a href={'#'+id} aria-label={company+' · '+place} title={company+' · '+place}/>
      </li>)}<li><a href="#home" aria-label="Home" title="Home"/></li></ol>
    </div><a href="#home">Skip to home ↓</a></div>
    <article id="bench" className="chapter bench">
      <div className="company">Delta X Automotive</div><small>2022–23 · Bengaluru, India</small>
      <h2>First, on the bench</h2>
      <p>I wired up the lock here before it went onto the scooter.</p>
      <ol className="build">{build.map(({text})=><li key={text}>{text}</li>)}</ol>
      <div className="unlock"><button type="button" id="unlock"><span>Hold to unlock</span></button><output id="battery"/></div>
    </article>
    {chapters.map(({id,company,place,title,text,proof},i)=><article id={id} className="chapter" key={id}>
      <div className="company">{company}</div><small>{place}</small>
      <h2>{title}</h2><p>{text}</p><small className="proof">{proof}</small>
      {i===0&&<div className="interlock">
        <label><input type="checkbox" name="stand"/> Lower the side stand</label>
        <output id="motor"/>
      </div>}
      {i===0&&<details className="how"><summary>How it works</summary><div className="panel">
        <dl>
          <dt>Locked by default</dt><dd>The ESP32 starts locked, and locks itself again.</dd>
          <dt>Two switches</dt><dd>If the relay sticks, a solid-state relay still cuts the motor.</dd>
          <dt>Sealed box</dt><dd>WiFi diagnostics find faults without opening it.</dd>
        </dl>
        <small>Illustrative model</small>
      </div></details>}
      {i===2&&<details className="ni"><summary>Explore the lab</summary><div className="panel">
        <div className="lab-steps" role="group" aria-label="Analysis step">
          {labSteps.map((name,step)=><button key={name} type="button" name="step" aria-pressed={step===0}>{name}</button>)}
        </div>
        <div className="step">
          <p>Polars ran 5 to 10 times faster than pandas.</p>
          <button type="button" name="again">Run again →</button>
        </div>
        <div className="step" hidden>
          <p>An AI agent picks the right tools.</p>
          <button type="button" name="again">Ask another →</button>
        </div>
        <div className="step" hidden>
          <p>Normal, marginal or fail?</p>
          <label>Limit <input type="range" name="limit" min="1.2" max="4" step=".1" defaultValue="3"/></label>
        </div>
        <div className="step" hidden>
          <p>Bad part, or just a noisy test?</p>
          <label>Noise <input type="range" name="noisy" min="0" max="1.2" step=".05" defaultValue=".6"/></label>
        </div>
        <div className="step" hidden>
          <p>Five similar failures, with fixes that worked.</p>
          <label><input type="checkbox" name="matches" defaultChecked/> Find similar</label>
          <button type="button" name="again">Next failure →</button>
        </div>
        <output id="lab" aria-live="polite"/>
        <small className="demo">Demo data</small>
      </div></details>}
      {i===3&&<div className="switches">
        <label><input type="checkbox" defaultChecked name="serve"/> Connect both phones</label>
      </div>}
      {i===3&&<details className="how">
        <summary>How it works</summary><div className="panel">
        <dl>
          <dt>The problem</dt><dd>I model the car as a flat plate. It reflects like a mirror, so its echo changes with every turn.</dd>
          <dt>The agent</dt><dd>A Kalman filter predicts where the car is and how sure it is. My PPO agent then sets the power and beam of each radio. All four listen for the echo.</dd>
          <dt>This scene</dt><dd>An illustration, not data from the thesis. Orange beams look for the car, blue ones serve the phones.</dd>
        </dl>
      </div></details>}
    </article>)}
    <div className="work" id="home">
      <div className="work-copy">
        <div className="company">Home</div>
        <div aria-live="polite">
          <div className="experiment">
            <h2>My pit wall</h2>
            <p>My dashboard for Formula 1 standings and race replays. <span className="instruction">Change the replay speed.</span></p>
            <label>Replay speed <input type="range" name="speed" min="0" max="3" step=".25" defaultValue="1"/><output id="rate">1×</output></label>
            <Source repo="f1-dashboard"/>
          </div>
          <div className="experiment" hidden>
            <h2>One more over</h2>
            <p>RCB, every IPL season. <span className="instruction">Bowl, then hit the ball as it reaches the bat.</span></p>
            <div className="flash-actions"><button type="button" name="bat">Bowl</button></div>
            <output id="runs" aria-live="polite">0 runs · 0 balls</output>
          </div>
          <div className="experiment" hidden>
            <h2>Sprachboot</h2>
            <p>My app for practising German. <span className="instruction">Try a few words.</span></p>
            <div className="flash-actions"><button type="button" name="flip">Show English</button><button type="button" name="next">Next word →</button></div>
            <output id="translation" aria-live="polite">der Schlüssel</output>
          </div>
          <div className="experiment" hidden>
            <h2>Vigil</h2>
            <p>My PC’s health, in the Windows tray. <span className="instruction">Turn up the load.</span></p>
            <label>Load <input type="range" name="load" min="0" max="100" defaultValue="35"/></label>
            <Source repo="vigil"/>
          </div>
        </div>
      </div>
      <nav aria-label="Projects">
        {projects.map((title,i)=><button key={title} type="button" aria-pressed={i===0}>{title}</button>)}
      </nav>
    </div>
  </main></div>
  <footer className="showcase-contact" id="contact">
    <div><h2>Get in touch</h2><p>Today I work on wireless systems at Fraunhofer IIS.</p></div>
    <a href={'mailto:'+email}>{email} ↗</a>
    <a href="https://www.linkedin.com/in/loh-pras">LinkedIn ↗</a>
    <a href={github}>GitHub ↗</a>
    <a href="#top">Top ↑</a>
  </footer></>
}
