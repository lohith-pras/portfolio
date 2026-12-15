'use client'

import { useEffect } from 'react'

// Start DOM-based motion after hydration.
export default function Motion() {
  useEffect(() => {
    const s = Object.assign(document.createElement('script'), { type: 'module', src: '/motion.js' })
    document.body.append(s) // a module runs once per page, so Strict Mode's second effect is a no-op
  }, [])
  return null
}
