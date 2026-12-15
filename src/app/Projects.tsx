'use client'
import {Children,useState,type ReactNode} from 'react'

const titles=['Delta X','NI','Modulation','FAU','Fraunhofer']
export default function Projects({children}:{children:ReactNode}){
  const [selected,setSelected]=useState(0)
  return <>
    <nav className="project-picker" aria-label="Select a project">
      {titles.map((name,i)=><button key={name} aria-pressed={i===selected} onClick={()=>setSelected(i)}>{name}</button>)}
    </nav>
    <div aria-live="polite">{Children.toArray(children)[selected]}</div>
  </>
}
