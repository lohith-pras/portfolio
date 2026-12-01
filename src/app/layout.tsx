import type { Metadata } from 'next'
import { Space_Grotesk, Geist_Mono } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import './globals.css'

// Space Grotesk for headings, Satoshi (Fontshare, linked below) for body, Geist Mono for labels.
const display = Space_Grotesk({ weight: ['500'], subsets: ['latin'], variable: '--font-display', display: 'swap' })
const mono = Geist_Mono({ weight: ['400'], subsets: ['latin'], variable: '--font-mono', display: 'swap' })

const BASE = 'https://lohith-pras.vercel.app'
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
// Must match DECK in components/Motion.tsx.
const deckScript = `if(matchMedia('(prefers-reduced-motion: no-preference) and (min-width: 861px) and (min-height: 680px)').matches)document.documentElement.classList.add('deck')`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: deckScript }} />
        <link rel="preconnect" href="https://api.fontshare.com" />
        <link rel="preconnect" href="https://cdn.fontshare.com" crossOrigin="" />
        {/* ponytail: Satoshi from Fontshare's CDN; self-host the woff2 files to drop the third-party request */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href="https://api.fontshare.com/v2/css?f[]=satoshi@300,400,500&display=swap" />
      </head>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        {children}
        <Analytics />
      </body>
    </html>
  )
}
