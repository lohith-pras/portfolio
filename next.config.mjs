/** @type {import('next').NextConfig} */
const nextConfig = {
  // Static export for Cloudflare Pages: `bun run build` writes plain files to out/.
  // Old /en and /de links are redirected by public/_redirects (Pages reads it at the edge).
  output: 'export',
}

export default nextConfig
