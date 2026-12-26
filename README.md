# Portfolio v2

My personal portfolio: a 3D city you scroll through, from an electric-scooter workshop in Bengaluru to radio research in Germany.

**Live:** [portfolio-edg.pages.dev](https://portfolio-edg.pages.dev)

## Stack

- **Framework:** Next.js 16 (App Router), static export (`output: 'export'`)
- **3D:** plain Three.js, driven by native scroll (`src/city/Director.ts`)
- **Styling:** plain CSS; Space Grotesk and Geist Mono
- **Fallback:** without JavaScript or WebGL, the same story and links show as a normal page
- **Hosting:** Cloudflare Pages, deployed from `main`

## Run locally

```bash
bun install
bun run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command | Description |
|---|---|
| `bun run dev` | Start dev server |
| `bun run build` | Static build into `out/` |
| `bun run type-check` | TypeScript check |

To preview a production build, serve `out/` with any static server, for example `python3 -m http.server -d out`.

## Deploy

Every push to `main` deploys to Cloudflare Pages (project `portfolio`):

- Build command: `bun run build`
- Build output directory: `out`
- Framework preset: None

Redirects live in `public/_redirects`. The public URL is set once in `src/site.ts`; change it there when a custom domain is attached.

## Browser checks

`scripts/check.cjs` tests the built site: chapter links, controls, keyboard, reduced motion, and the no-JavaScript and no-WebGL fallbacks. It needs `playwright-core` (set `NODE_PATH` if it is installed elsewhere) and Chrome. Serve `out/` on port 4600, then run:

```bash
node scripts/check.cjs
```
