# MMC-Queue

Interactive **M/M/c queueing** simulator built with [Next.js](https://nextjs.org/) (App Router) and Tailwind CSS. Adjust arrival rate, service time, server count, queue capacity, and simulation speed; charts summarize arrival and system-time distributions.

## Scripts

- `npm run dev` — local dev server (port **9002**, Turbopack)
- `npm run build` — production build (static export to `out/`)
- `npm run start` — serve a production build locally (after `next build` without static export only; this project uses `output: 'export'` for static hosting)

## Deploy

The app is configured for **static export** (`output: 'export'` in `next.config.ts`), which works on **Vercel** and similar hosts without a Node server.
