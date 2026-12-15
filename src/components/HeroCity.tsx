'use client'

import dynamic from 'next/dynamic'
import { Component, useEffect, useRef, useState, type ReactNode } from 'react'

const City = dynamic(() => import('./CityScene'), { ssr: false })

class GraphicsFallback extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? null : this.props.children }
}

export default function HeroCity() {
  const el = useRef<HTMLDivElement>(null)
  const [animate, setAnimate] = useState(false)
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let visible = true
    const update = () => setAnimate(visible && !document.hidden && !reduced.matches)
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update() })
    observer.observe(el.current!)
    document.addEventListener('visibilitychange', update)
    reduced.addEventListener('change', update)
    update()
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', update)
      reduced.removeEventListener('change', update)
    }
  }, [])
  return <div ref={el} className="hero-city" aria-hidden="true"><GraphicsFallback><City animate={animate} /></GraphicsFallback></div>
}
