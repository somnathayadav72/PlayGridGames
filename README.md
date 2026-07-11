# Game Arena

One hub for real-time browser games. The root page lists playable titles; each game lives under `/games/[slug]`.

| Route | What |
|-------|------|
| `/` | Hub — game cards from the registry |
| `/games/snake` | **Snake Arena** (live) |
| `/games/ludo` | **Ludo Arena** (live) |
| future `/games/…` | Same pattern |

## Stack

| Package | Role |
|---------|------|
| `packages/web` | Next.js 16 App Router — hub + game UIs |
| `packages/server` | Node + Socket.IO — **one process**, namespace per game (`/snake`, `/ludo`, …) |
| `packages/shared` | Snake pure TS sim + protocol |
| `packages/ludo-shared` | Ludo board map, rules, protocol |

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
- **Server** → Fly / Railway / Render (long-lived Node); set `CORS_ORIGIN` to the web origin  

Do **not** put Socket.IO on Next.js serverless routes.

## Design

Dusk gradient `#3B1F3D` → `#B5502E`, frosted glass cards, Space Grotesk + Inter. Hub uses a slightly darker menu base; Snake keeps the arena palette.
