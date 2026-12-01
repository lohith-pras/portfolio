import type { MetadataRoute } from 'next'
import { BASE } from '@/site'

export const dynamic = 'force-static'

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: BASE, changeFrequency: 'monthly', priority: 1 }]
}
