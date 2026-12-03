# CLAUDE.md

Personal portfolio. Next.js static export, hosted on Cloudflare Pages.

- `src/` — the site (pages, styles, fonts)
- `public/` — files served as-is (motion.js, figures, resume, images)
- `scripts/` — postbuild step and figure generators

Commands: `bun run dev`, `bun run build`, `bun run type-check`.

## Rules

- Smallest change that works. No features or abstractions nobody asked for.
- Touch only what the task needs. Match existing style.
- Verify before calling it done: build passes, page looks right.
