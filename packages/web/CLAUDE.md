# Web package — Claude

Project-wide context lives at the **repo root**:

- **`../../CLAUDE.md`** — architecture, games, env, conventions  
- **`../../DESIGN.md`** — design system  
- **`../../AGENTS.md`** — agent entry  

This package is the Next.js 16 App Router UI (`packages/web`).

## Next.js

This is **not** older Next.js. Check `node_modules/next/dist/docs/` or current docs before inventing APIs.

## Web-specific pointers

| Area | Path |
|------|------|
| Hub | `src/app/page.tsx` |
| Registry | `src/lib/games-registry.ts` |
| Styles | `src/app/globals.css` |
| Snake UI | `src/games/snake/` |
| Ludo UI | `src/games/ludo/` |
| Site pages | `src/app/about|privacy|terms|contact/` |
| Components | `src/components/` |
