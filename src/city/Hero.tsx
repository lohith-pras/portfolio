'use client'
import {useEffect,useRef} from 'react'
import './heroes.css'
import './showcase.css'
import './journey.css'

import {chapters} from './story'

const projects=['Radio tracking','Signal classification','Spiking vision','Pit Wall','Vigil','Sprachboot','Nest']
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
      const active=element.querySelector<HTMLElement>('.chapter:not([inert]),.work:not([inert])')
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
            {chapters.map(({id,company,place})=><a key={id} href={'#'+id}>{company} · {place.split(' · ')[0]}</a>)}
          </nav>
        </details>
        <a href="#work">Work</a>
        <a href={github}>GitHub ↗</a>
        <a href="#contact">Contact</a>
      </div>
    </header>
    <section>
      <div className="hello">
        <h1><span className="first"><span>Lohith</span><span className="perch" aria-hidden/></span> <span>Tarikere Prasanna</span></h1>
        <p>I work on wireless systems at Fraunhofer IIS while pursuing a master’s in electromobility at FAU.</p>
        <div className="routes"><a href="#bengaluru">My story ↓</a><a href="#work">Selected work ↓</a></div>
      </div>
      <div className="atlas" aria-hidden/>
    </section>
    <canvas className="world" aria-label="Mini Lohith jumps from the L, lands by My story and walks through the workshop, test lab and university."/>
    <div className="tour-links" inert><a href="#top">ltp.</a><div className="tour-controls">
      <ol aria-label="Story progress">{chapters.map(({id,company,place})=><li key={id}>
        <a href={'#'+id} aria-label={company+' · '+place} title={company+' · '+place}/>
      </li>)}</ol>
    </div><a href="#work">Skip to work ↓</a></div>
    {chapters.map(({id,company,place,title,text,proof},i)=><article id={id} className="chapter" key={id}>
      <div className="company">{company}</div><small>{place}</small>
      <h2>{title}</h2><p>{text}</p><small className="proof">{proof}</small>
      {i===0&&<div className="interlock">
        <label><input type="checkbox" name="stand"/> Lower the side stand</label>
        <output id="motor"/>
      </div>}
      {i===2&&<div className="interlock">
        <label><input type="checkbox" name="matches" defaultChecked/> Highlight similar failures</label>
        <small>Illustrative signals</small>
      </div>}
      {i===3&&<div className="interlock">
        <label><input type="checkbox" name="receivers"/> Use more receivers</label>
        <small>Illustrative model</small>
      </div>}
    </article>)}
    <div className="work" id="work">
      <div className="work-copy">
        <div className="collection" role="group" aria-label="Project location">
          <button type="button" aria-pressed="true">Selected work</button>
          <button type="button" aria-pressed="false">Built for fun</button>
        </div>
        <div aria-live="polite">
          <div className="experiment">
            <h2>One signal, <br/>two jobs</h2>
            <p>Four antennas track a moving car while carrying data to two phones. <span className="instruction">Orange paths follow the car. Cream paths connect the phones.</span></p>
            <small className="proof">ISAC · FAU project thesis · 2026</small>
            <label><input type="checkbox" defaultChecked name="serve"/> Connect both phones</label>
          </div>
          <div className="experiment" hidden>
            <h2>Name that <br/>signal</h2>
            <p>I trained a model to recognise 11 types of radio modulation. <span className="instruction">Turn up the noise and watch the four clusters start to merge.</span></p>
            <small className="proof">83.6% on clean signals · 51.3% across all noise levels · 9% by chance</small>
            <label>Noise <input type="range" name="noise" min="0" max="100" defaultValue="18"/></label>
            <Source repo="modulation-classifier"/>
          </div>
          <div className="experiment" hidden>
            <h2>Frames <br/>into spikes</h2>
            <p>I’m adapting vision models for a tiny chip that reacts to changes. <span className="instruction">Switch views to see which pixels change as the car passes the camera.</span></p>
            <label><input type="checkbox" name="events"/> Show changes only</label>
          </div>
          <div className="experiment" hidden>
            <h2>My pit wall</h2>
            <p>I built a dashboard to follow Formula 1 standings and replay races. <span className="instruction">Try changing the speed of this miniature race.</span></p>
            <label>Replay speed <input type="range" name="speed" min="0" max="3" step=".25" defaultValue="1"/><output id="rate">1×</output></label>
            <Source repo="f1-dashboard"/>
          </div>
          <div className="experiment" hidden>
            <h2>Vigil</h2>
            <p>I wanted to check CPU use, network speed and battery health from the Windows tray. <span className="instruction">Try a heavier workload on this simulated PC.</span></p>
            <label>Load <input type="range" name="load" min="0" max="100" defaultValue="35"/></label>
            <Source repo="vigil"/>
          </div>
          <div className="experiment" hidden>
            <h2>Sprachboot</h2>
            <p>I built Sprachboot to practise German. <span className="instruction">Try a few words from the workshop.</span></p>
            <div className="flash-actions"><button type="button" name="flip">Show English</button><button type="button" name="next">Next word →</button></div>
            <output id="translation" aria-live="polite">der Schlüssel</output>
          </div>
          <div className="experiment" hidden>
            <h2>Nest</h2>
            <p>I built Nest to share bills, groceries and chores with roommates. <span className="instruction">Split a €90 bill three ways and see who owes what.</span></p>
            <label>You paid <input type="range" name="paid" min="0" max="90" step="2" defaultValue="60"/><output id="paid">€60</output></label>
            <small className="proof" id="balance">Each roommate owes you €15.</small>
            <Source repo="nest"/>
          </div>
        </div>
      </div>
      <nav aria-label="Projects">
        {projects.map((title,i)=><button key={title} type="button" hidden={i>=3} aria-pressed={i===0}><span>0{i<3?i+1:i-2}</span>{title}</button>)}
      </nav>
    </div>
  </main></div>
  <footer className="showcase-contact" id="contact">
    <h2>Get in touch</h2>
    <a href={'mailto:'+email}>{email} ↗</a>
    <a href="https://www.linkedin.com/in/loh-pras">LinkedIn ↗</a>
    <a href={github}>GitHub ↗</a>
    <a href="#top">Top ↑</a>
  </footer></>
}
