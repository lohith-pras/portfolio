import type { Metadata } from 'next'
import { Space_Grotesk, Geist_Mono } from 'next/font/google'
import localFont from 'next/font/local'
import './globals.css'
import { BASE } from '@/site'

// Space Grotesk for headings, Satoshi (Fontshare, self-hosted from src/fonts) for body, Geist Mono for labels.
const display = Space_Grotesk({ weight: ['500'], subsets: ['latin'], variable: '--font-display', display: 'swap' })
const mono = Geist_Mono({ weight: ['400'], subsets: ['latin'], variable: '--font-mono', display: 'swap' })
const sans = localFont({
  // ponytail: the page only sets Satoshi at 300; add 400/500 from Fontshare if a heavier weight comes back
  src: '../fonts/Satoshi-300.woff2', weight: '300',
  variable: '--font-sans', display: 'swap',
})

const title = 'Lohith Tarikere Prasanna'
const description =
  'I research intelligent sensing at the boundary of 6G communications and autonomous driving. M.Sc. student at FAU; built production AI tools at NI Dresden and worked on embedded systems at Delta X Automotive.'

export const metadata: Metadata = {
  metadataBase: new URL(BASE),
  title,
  description,
  openGraph: {
    title,
    description,
    url: BASE,
    siteName: title,
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: title }],
    locale: 'en_US',
    type: 'website',
  },
  twitter: { card: 'summary_large_image', title, description, images: ['/og-image.png'] },
  alternates: { canonical: BASE },
}

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: title,
  url: BASE,
  jobTitle: 'M.Sc. student researching intelligent sensing for 6G and autonomous driving',
  sameAs: ['https://github.com/lohith-pras', 'https://www.linkedin.com/in/loh-pras'],
}

// Decided before first paint so the page height doesn't jump when the deck script arrives.
// Must match DECK in public/motion.js.
const deckScript = `if(matchMedia('(prefers-reduced-motion: no-preference) and (min-width: 861px) and (min-height: 680px)').matches)document.documentElement.classList.add('deck')`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${mono.variable} ${sans.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: deckScript }} />
      </head>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        {children}
      </body>
    </html>
  )
}
