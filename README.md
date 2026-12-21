# Family Tambola

A mobile-first React + Vite + TypeScript family Housie game. Phase 1 stores room state in browser LocalStorage; it has no backend, accounts, payments, or paid APIs.

## Run locally

1. Install Node.js 20+ (Node 22 recommended).
2. In this folder run `npm install`.
3. Run `npm run dev` and open the URL Vite prints (normally http://localhost:5173).
4. Click **Create Room - Host**, enter a name and create the room.
5. Copy/share the room URL, then open it in a second tab in the **same browser profile**. Enter a player name and join.
6. Return to the host tab and click **Start Game**. Call numbers manually or turn on Auto Call.

## Important Phase 1 limitation

LocalStorage is scoped to a browser profile and origin. This build syncs tabs on the same browser using shared LocalStorage/polling. A link opened on a different phone or browser cannot see the room or join it. Cross-device real-time play requires Phase 2 (Supabase Realtime or another backend). WhatsApp sharing copies the link; it does not make the local room internet-accessible.

## Build and deploy to Vercel

- `npm run build` creates `dist/`.
- Import the repository into Vercel; framework preset **Vite**, build command `npm run build`, output directory `dist`.
- Add an SPA rewrite so routes such as `/game/TAMBOLA-1234` serve `index.html` (Vercel typically supports a `vercel.json` rewrite; a config is included below).
- PWA manifest is in `public/manifest.json`. Installability also requires HTTPS in production. Add service-worker/offline caching in a later iteration if desired.

## Game rules / notes

- Tickets have 3 rows × 9 columns, 15 numbers, 5 per row, and column-specific number ranges.
- Prizes: Early 5, each line, four corners, Full House.
- Voice uses the browser Web Speech API; available voices vary by device/browser.
- AdMob banner placeholder is intentionally disabled. No real-money or betting features.

## Phase 2

Replace LocalStorage room persistence with Supabase tables and Realtime channels; retain the `Room` and ticket/winner utilities as reusable domain logic.
