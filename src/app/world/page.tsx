'use client'
import {useState} from 'react'
import Intro from '../heroes/Intro'
import './world.css'

export default function World(){
  const [mode,setMode]=useState<1|2>(1)
  return <main id="top">
    <Intro mode={mode}/>
    <nav className="world-picker" aria-label="Compare miniatures">
      <button aria-pressed={mode===1} onClick={()=>setMode(1)}>01 · Two cities</button>
      <button aria-pressed={mode===2} onClick={()=>setMode(2)}>02 · Chip island</button>
    </nav>
  </main>
}
