'use client'

import { useEffect } from 'react'

// Must match the inline deck script in app/layout.tsx.
const DECK = '(prefers-reduced-motion: no-preference) and (min-width: 861px) and (min-height: 680px)'

export default function Motion() {
  useEffect(() => {
    const root = document.documentElement
    const cards = [...document.querySelectorAll<HTMLElement>('.project')]
    const frames = cards.map(c => c.querySelector('iframe')!)
    const motion = matchMedia('(prefers-reduced-motion: no-preference)').matches
    const cleanups: (() => void)[] = []

    // streak field behind the cards: drawn once per project, small and pre-blurred, then upscaled by CSS
    const field = document.querySelector('.streaks')!
    const canvases = cards.map((_, n) => {
      const c = document.createElement('canvas'), x = c.getContext('2d')!
      c.width = 260; c.height = 140; x.filter = 'blur(2px)'
      let r = (n + 1) * 9301
      const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647
      for (let px = 0; px < c.width;) {
        const w = 1 + rnd() * 5, red = rnd() < .14, g = x.createLinearGradient(0, 0, 0, c.height)
        for (let k = 0; k <= 4; k++) g.addColorStop(k / 4, `rgb(${red ? '224 96 79' : '236 235 231'} / ${(rnd() ** 2.4 * (red ? .55 : .3)).toFixed(3)})`)
        x.fillStyle = g; x.fillRect(px, 0, w, c.height); px += w
      }
      field.append(c)
      return c
    })
    cleanups.push(() => canvases.forEach(c => c.remove()))

    if (!motion) return () => cleanups.forEach(f => f())
    root.classList.add('armed')
    cleanups.push(() => root.classList.remove('armed'))

    // one-shot reveals: section titles, "Say hello", and (outside the deck) each card's numbers
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target) }
    }), { rootMargin: '0px 0px -20% 0px' })
    document.querySelectorAll('.reveal').forEach(el => io.observe(el))
    const deck = matchMedia(DECK).matches
    if (!deck) cards.forEach(c => io.observe(c))
    cleanups.push(() => io.disconnect())

    // "Say hello" leans toward the pointer; the CSS transition makes each move retarget smoothly
    const big = document.querySelector<HTMLElement>('.contact .big')!
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
      const move = (e: PointerEvent) => {
        const r = big.getBoundingClientRect()
        big.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .08}px, ${(e.clientY - r.top - r.height / 2) * .12}px)`
      }
      const leave = () => { big.style.transform = '' }
      big.addEventListener('pointermove', move); big.addEventListener('pointerleave', leave)
      cleanups.push(() => { big.removeEventListener('pointermove', move); big.removeEventListener('pointerleave', leave); leave() })
    }

    // ── deck: the section pins and fills the screen; scrolling peels the front card off and the stack steps up.
    // ponytail: the deck/stack choice is made once per load; crossing the breakpoint (resize, tablet rotation) reloads.
    const deckMq = matchMedia(DECK), relayout = () => location.reload()
    deckMq.addEventListener('change', relayout)
    cleanups.push(() => deckMq.removeEventListener('change', relayout))
    let killed = false, revert = () => {}
    if (deck) {
      Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([{ gsap }, { ScrollTrigger }]) => {
        if (killed) return
        gsap.registerPlugin(ScrollTrigger)
        const ctx = gsap.context(() => {
          const n = cards.length
          const segs = gsap.utils.toArray<HTMLElement>('.deckbar .segs i'), count = document.querySelector('[data-count]')!
          const slot = (d: number) => ({ y: -Math.min(d, 2) * 22, scale: 1 - Math.min(d, 2) * .045 })
          cards.forEach((c, i) => {
            gsap.set(c, { ...slot(i), zIndex: n - i, transformPerspective: 1600 })
            gsap.set(c.querySelector('.shade'), { opacity: Math.min(i, 2) * .32 })
          })
          gsap.set(canvases, { autoAlpha: (i: number) => +(i === 0) })

          const tl = gsap.timeline({ defaults: { duration: 1 } })
          for (let i = 0; i < n - 1; i++) {
            tl.to(cards[i], { y: () => -innerHeight * 1.05, rotation: -7, x: -40, ease: 'power2.in' }, i)
            cards.slice(i + 1).forEach((c, k) => {
              tl.to(c, { ...slot(k), ease: 'power2.inOut' }, i + .15)
              tl.to(c.querySelector('.shade'), { opacity: Math.min(k, 2) * .32, ease: 'power1.out' }, i + .15)
            })
            tl.fromTo(cards[i + 1].querySelectorAll('.cell'), { y: 26 }, { y: 0, stagger: .07, duration: .55, ease: 'power3.out' }, i + .45)
            tl.to(canvases[i], { autoAlpha: 0, scaleY: 1.5, ease: 'power1.in' }, i)
              .fromTo(canvases[i + 1], { autoAlpha: 0, scaleY: 1.8 }, { autoAlpha: 1, scaleY: 1, ease: 'power2.out' }, i + .2)
              .fromTo(segs[i + 1], { '--f': 0 }, { '--f': 1, ease: 'none' }, i)
          }

          // only the front card's figure runs its loop; the stacked ones still intersect the viewport, so park them
          let active = 0
          const park = () => frames.forEach((f, i) => f.contentWindow?.postMessage({ parked: i !== active }, location.origin))
          frames.forEach(f => f.addEventListener('load', park))
          park() // frames that loaded before this chunk did
          const show = (a: number) => {
            if (a === active) return
            active = a; count.innerHTML = `<b>0${a + 1}</b> / 0${n}`; cards[a].classList.add('seen'); park()
          }
          ScrollTrigger.create({
            animation: tl, trigger: '#work', start: 'top top', end: () => '+=' + innerHeight * (n - 1) * .9,
            pin: true, scrub: .7,
            snap: { snapTo: 1 / (n - 1), inertia: false, duration: { min: .35, max: .9 }, delay: .05, ease: 'power3.inOut' },
            onUpdate: self => show(Math.round(self.progress * (n - 1))),
          })
          ScrollTrigger.create({ trigger: '#work', start: 'top 60%', once: true, onEnter: () => cards[0].classList.add('seen') })
          return () => frames.forEach(f => f.removeEventListener('load', park))
        })
        document.fonts.ready.then(() => !killed && ScrollTrigger.refresh())
        revert = () => ctx.revert()
      }).catch(() => root.classList.remove('deck')) // chunk failed to load: fall back to the plain stack
    }

    return () => { killed = true; revert(); cleanups.forEach(f => f()) }
  }, [])

  return null
}
