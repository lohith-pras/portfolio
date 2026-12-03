'use client'

import { useEffect } from 'react'

// `next dev` only: start public/motion.js after React hydrates, because the script moves DOM that hydration checks.
// The static export ships a plain module script instead (page.tsx) and no React at all (scripts/postbuild.mjs).
export default function Motion() {
  useEffect(() => {
    const s = Object.assign(document.createElement('script'), { type: 'module', src: '/motion.js' })
    document.body.append(s) // a module runs once per page, so Strict Mode's second effect is a no-op
  }, [])
  return null
}
