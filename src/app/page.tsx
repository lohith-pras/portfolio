import Motion from '@/components/Motion'

const EMAIL = 'lnlohith3@gmail.com'
const CV = '/Lohith_Prasanna_Resume.pdf'
const LINKEDIN = 'https://www.linkedin.com/in/loh-pras'
const GITHUB = 'https://github.com/lohith-pras'
const ext = { target: '_blank', rel: 'noopener noreferrer' } as const

type Project = {
  fig: string; figTitle: string; title: string; what: string
  big?: string; bigNote?: string; meter?: number; chips?: string[]; now?: boolean
  meta: [string, React.ReactNode][]
}

const PROJECTS: Project[] = [
  {
    fig: 'always-locked', figTitle: 'Interactive: Hold to unlock', title: 'Always locked',
    what: 'An electric scooter that only wakes for your fingerprint, and goes back to locked on its own.',
    big: '2', bigNote: 'prototype vehicles, on ESP32',
    meta: [['Where', 'Delta X Automotive, Bengaluru'], ['When', '2022–23'], ['On', 'ESP32, 2 prototype vehicles']],
  },
  {
    fig: 'test-records', figTitle: 'Interactive: Two trays race to find the failing record', title: 'Ten minutes to one',
    what: 'RF test data at NI that engineers can just ask questions of, fast enough to stay in the conversation.',
    big: '30×', bigNote: 'one failure lookup, sped up',
    meta: [['Where', 'NI, Dresden'], ['When', 'Oct 2025 – Mar 2026'], ['Did', 'Faster queries, statistics, an AI layer']],
  },
  {
    fig: 'constellation', figTitle: 'Interactive: Noise smears a constellation', title: 'Name that signal',
    what: 'A model that hears a raw waveform and says how it was modulated. Turn the noise up to see why that’s hard.',
    big: '83.6%', bigNote: 'right on clean signals', meter: 83.6,
    meta: [['What', 'Side project, open source'], ['Code', <a key="c" className="ul" href="https://github.com/lohith-pras/modulation-classifier" {...ext}>github.com/lohith-pras</a>]],
  },
  {
    fig: 'isac', figTitle: 'Interactive: Four masts track a car and serve two handsets', title: 'Sense and talk at once',
    what: 'Radio nodes that track a moving target and serve their users with the same signal.',
    big: '4 + 2', bigNote: 'nodes sensing · users served',
    meta: [['Where', 'FAU research project'], ['When', '2026'], ['Next', 'The problem is non-convex, so a deep RL agent']],
  },
  {
    fig: 'spikes', figTitle: 'Interactive: Frames versus spikes on a pin board', title: 'Frames into spikes', now: true,
    what: 'Vision models rebuilt as spiking networks, so a tiny chip only reacts to what changes.',
    chips: ['AKD1500', 'Nicla Vision', 'Brainboard'],
    meta: [['Where', 'Fraunhofer, now'], ['On', 'AKD1500, Nicla Vision, Brainboard']],
  },
]

// Footer link glyphs, 24×24. Outline ones stroke, brand marks fill.
const ICONS = {
  mail: 'M3 6h18v12H3zM3 7l9 6 9-6',
  cv: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5',
  linkedin: 'M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3zM9.5 9.5h3.8v1.6h.06c.53-1 1.83-2.06 3.77-2.06 4.03 0 4.77 2.65 4.77 6.1V21h-4v-5.1c0-1.22-.02-2.78-1.7-2.78-1.7 0-1.96 1.33-1.96 2.7V21h-4z',
  github: 'M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.42-2.7 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5z',
}
const Icon = ({ d, fill }: { d: string; fill?: boolean }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" {...(fill ? { fill: 'currentColor' } : { fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinejoin: 'round' as const })}><path d={d} /></svg>
)

const pad = (n: number) => String(n).padStart(2, '0')
const DIGITS = Array.from({ length: 20 }, (_, k) => k % 10).join('\n') // 0–9 twice, so every digit spins a full turn

// Words split into letters server-side so the rise is a CSS animation (compositor, no JS on the load path).
function Rise({ text, start = 0 }: { text: string; start?: number }) {
  let i = start
  return text.split(' ').map((word, w) => (
    <span key={w}>
      {w > 0 && ' '}
      <span className="mask" aria-hidden="true">{[...word].map((ch, c) => <span key={c} className="ch" style={{ '--i': i++ } as React.CSSProperties}>{ch}</span>)}</span>
    </span>
  ))
}

// Numbers render as their final value; once motion is armed, each digit column spins in when its card is seen.
function Odometer({ value }: { value: string }) {
  let k = 0
  return (
    <b aria-label={value}>
      {[...value].map((ch, i) => /\d/.test(ch)
        ? <span key={i} className="odo" aria-hidden="true"><span style={{ '--d': ch, '--k': k++ } as React.CSSProperties}>{DIGITS}</span></span>
        : <span key={i} aria-hidden="true">{ch}</span>)}
    </b>
  )
}

export default function Home() {
  const n = PROJECTS.length
  return (
    <>
      <header className="bar">
        <div className="wrap">
          <a href="#top">Lohith Tarikere Prasanna</a>
          <nav><a href="#work">Work</a><a href="#next">Next</a><a href="#hello">Contact</a></nav>
        </div>
      </header>

      <main id="top">
        <div className="wrap hero">
          <div className="hero-main">
            <div>
              <p className="label fade">Signal processing · ML · Embedded</p>
              <h1 className="display" aria-label="Lohith Tarikere Prasanna">
                <span className="line"><Rise text="Lohith Tarikere" /></span>
                <em className="line"><Rise text="Prasanna" start={14} /></em>
              </h1>
              <p className="lede in" style={{ '--d': 0 } as React.CSSProperties}>Now at Fraunhofer, putting vision models on neuromorphic chips.</p>
            </div>
          </div>
        </div>

        <section id="work">
          <div className="streaks" aria-hidden="true">{PROJECTS.map(p => <canvas key={p.fig} width={260} height={140} />)}</div>
          <div className="wrap">
            <div className="head">
              <h2 className="display reveal"><span className="mask"><span className="ln">Selected work<span className="dot">.</span></span></span></h2>
              <p>Five things I made signals do.</p>
              <div className="deckbar" aria-hidden="true">
                <span data-count><b>01</b> / {pad(n)}</span>
                <span className="segs">{PROJECTS.map((_, i) => <i key={i} style={i ? undefined : { '--f': 1 } as React.CSSProperties} />)}</span>
              </div>
            </div>
            <div className="stack">
              {PROJECTS.map((p, i) => (
                <article key={p.fig} className="project" style={{ zIndex: n - i }} aria-labelledby={`p${i + 1}`}>
                  <div className="grid">
                    <div className="cell fig">{/* public/motion.js sets src */}<iframe data-src={`/figures/${p.fig}.html`} title={p.figTitle} loading="lazy" /></div>
                    <div className="cell title">
                      <div className="top"><span className="label">{pad(i + 1)} / {pad(n)}</span>{p.now && <span className="label status">now</span>}</div>
                      <div><h3 className="display" id={`p${i + 1}`}>{p.title}</h3><p className="what">{p.what}</p></div>
                    </div>
                    <div className="cell metric">
                      {p.chips
                        ? <div className="chips">{p.chips.map(c => <span key={c}>{c}</span>)}</div>
                        : <div className="big"><Odometer value={p.big!} /><em>{p.bigNote}</em>{p.meter && <div className="meter"><i style={{ width: `${p.meter}%` }} /></div>}</div>}
                    </div>
                    <div className="cell meta"><dl>{p.meta.map(([dt, dd]) => [<dt key={dt}>{dt}</dt>, <dd key={dt + 'd'}>{dd}</dd>])}</dl></div>
                  </div>
                  <i className="shade" aria-hidden="true" />
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="next">
          <div className="wrap next">
            <div><p className="label">Next</p><h2 className="display reveal"><span className="mask"><span className="ln">Radar on neuromorphic chips<span className="dot">.</span></span></span></h2></div>
            <p>Where 04 and 05 meet. If you work on radar, spiking networks or both, I’d like to hear what you’re building.</p>
          </div>
        </section>

        <section id="hello" className="contact">
          <div className="wrap">
            <p className="label">Contact</p>
            <a className="big display reveal" href={`mailto:${EMAIL}`} aria-label={`Say hello: email ${EMAIL}`}><Rise text="Say" /> <em><Rise text="hello" start={3} /></em></a>
          </div>
        </section>
      </main>

      <footer>
        <div className="wrap label">
          <span>© 2026 Lohith Tarikere Prasanna</span>
          <nav>
            <a href={`mailto:${EMAIL}`} aria-label={`Email ${EMAIL}`} title={EMAIL}><Icon d={ICONS.mail} /></a>
            <a href={LINKEDIN} {...ext} aria-label="LinkedIn" title="LinkedIn"><Icon d={ICONS.linkedin} fill /></a>
            <a href={GITHUB} {...ext} aria-label="GitHub" title="GitHub"><Icon d={ICONS.github} fill /></a>
            <a href={CV} aria-label="CV (PDF)" title="CV"><Icon d={ICONS.cv} /></a>
          </nav>
        </div>
      </footer>

      {process.env.NODE_ENV === 'development' ? <Motion /> : <script type="module" src="/motion.js" />}
    </>
  )
}
