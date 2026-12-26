# CLAUDE.md

Personal portfolio. Next.js static export, hosted on Cloudflare Pages.

- `src/city/` — the 3D city: content in Hero.tsx, scroll and camera in Director.ts, chapters in story.ts
- `src/app/` — page shell, metadata, global styles
- `public/` — files served as-is (resume, images, redirects)
- `scripts/check.cjs` — browser checks against the built site

Commands: `bun run dev`, `bun run build`, `bun run type-check`.

## Rules

- Smallest change that works. No features or abstractions nobody asked for.
- Touch only what the task needs. Match existing style.
- Verify before calling it done: build passes, page looks right.
