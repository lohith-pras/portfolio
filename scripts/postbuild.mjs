// After `next build`: the site is static HTML plus public/motion.js, so drop Next's client runtime
// (React, router, RSC payload) from every exported page. GSAP for the deck is vendored in public/vendor.
// ponytail: regex over Next's export markup; the checks below fail the build if a Next upgrade changes its shape.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'

const out = 'out'

for (const f of readdirSync(out).filter(f => f.endsWith('.html'))) {
  const path = `${out}/${f}`
  const html = readFileSync(path, 'utf8')
    .replace(/<script src="\/_next\/[^"]*"[^>]*><\/script>/g, '')
    .replace(/<script>\(?self\.__next_[\s\S]*?<\/script>/g, '')
    .replace(/<link rel="preload" as="script"[^>]*\/>/g, '')
  const fail = msg => { console.error(`postbuild: ${path}: ${msg}`); process.exit(1) }
  if (/_next\/static\/chunks\/[^"]*\.js|__next_f/.test(html)) fail('Next runtime still referenced')
  if (f === 'index.html') {
    if (!html.includes('<script type="module" src="/motion.js">')) fail('motion.js tag missing')
    if (!html.includes('application/ld+json')) fail('JSON-LD missing')
    if (!html.includes("classList.add('deck')")) fail('deck script missing')
  }
  writeFileSync(path, html)
}
console.log('postbuild: stripped Next runtime')
