# Play Grid Games

One hub for free real-time multiplayer browser games. The root page lists playable titles; each game lives under `/games/[slug]`.

| Route | What |
|-------|------|
| `/` | Hub — game cards from the registry |
| `/games/snake` | **Snake Arena** (live) |
| `/games/ludo` | **Ludo Arena** (live) |
| `/games/tic-tac-toe` | **Grid Tac Toe** (live) |
| `/games/pong` | **Arena Pong** (live) |
| `/games/wave-dash` | **Wave Dash** (live, offline) |
| future `/games/…` | Same pattern |

## Stack

| Package | Role |
|---------|------|
| `packages/web` | Next.js App Router — hub + game UIs |
| `packages/server` | Node + Socket.IO — **one process**, namespace per game (`/snake`, `/ludo`, …) |
| `packages/shared` | Snake pure TS sim + protocol |
| `packages/ludo-shared` | Ludo board map, rules, protocol |
| `packages/pong-shared` | Pong sim + protocol |
| `packages/ttt-shared` | Tic-tac-toe rules + AI |
| `packages/wave-shared` | Wave Dash levels + collision sim |

## Run locally

```bash
npm install

# Terminal A — realtime server
npm run dev:server

# Terminal B — Next.js
npm run dev:web
```

- Hub: [http://localhost:3000](http://localhost:3000)
- Snake: [http://localhost:3000/games/snake](http://localhost:3000/games/snake)
- Server: `http://localhost:3001` (namespaces `/snake`, `/ludo`)

Optional `packages/web/.env.local`:

```
NEXT_PUBLIC_WS_URL=http://localhost:3001
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

## Adding a game later

1. Add an entry to `packages/web/src/lib/games-registry.ts`
2. Add `packages/web/src/app/games/<slug>/page.tsx` (+ game UI under `src/games/<slug>/`)
3. On the server: `io.of("/<slug>")` + room handlers under `packages/server/src/games/<slug>/`
4. Shared sim (if any) in its own package or extend shared carefully

Hub cards are driven only by the registry — no other hub files need edits for a new listing.

## Snake play notes

1. Open Snake from the hub → **Create room** → share the code  
2. Friends **Join** (max 4)  
3. Host **Start match** → countdown → play  
4. Steer: **← →** / **A D** / swipe / on-screen buttons  
5. Solo practice is offline (same sim)

## Deploy

- **Web** → Vercel (or similar); set `NEXT_PUBLIC_WS_URL` to your `wss://` host  
- **Required for WhatsApp / social link previews:** set `NEXT_PUBLIC_SITE_URL` to your public production origin (e.g. `https://play-grid-games.vercel.app`) on Vercel **before** building. Without it, Open Graph URLs can point at a private per-deploy host and previews fail.  
- **Analytics:** `@vercel/analytics` + `@vercel/speed-insights` are in the root layout. Enable **Web Analytics** and **Speed Insights** in the Vercel project dashboard after deploy.  
- **Server** → Fly / Railway / Render (long-lived Node); set `CORS_ORIGIN` to the web origin  

Do **not** put Socket.IO on Next.js serverless routes.

## Design

Dusk gradient `#3B1F3D` → `#B5502E`, frosted glass cards, Space Grotesk + Inter. Hub uses a slightly darker menu base; games keep the arena palette.

**Full design system + AI context** (for humans and tools):

| File | Purpose |
|------|---------|
| [`DESIGN.md`](./DESIGN.md) | Brand, colors, type, components, motion, UX rules |
| [`CLAUDE.md`](./CLAUDE.md) | Product concept, architecture, key files, conventions |
| [`AGENTS.md`](./AGENTS.md) | Short agent entry pointing at the above |
