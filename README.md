# Family Tambola

A mobile-first React + Vite + TypeScript family Housie game. Phase 2 uses Supabase tables and Realtime channels for cross-device play; it has no accounts, payments, or paid APIs.

## Supabase setup

1. Create a Supabase project.
2. Run `supabase/migrations/20261221000000_create_rooms.sql` in the Supabase SQL Editor.
3. Copy `.env.example` to `.env`.
4. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from the Supabase project API settings.
5. Run `npm install`.

The migration creates a `public.rooms` table, enables anonymous read/write policies, and adds the table to the `supabase_realtime` publication.

## Run locally

1. Install Node.js 20+ (Node 22 recommended).
2. Run `npm install`.
3. Run `npm run dev` and open the URL Vite prints (normally http://localhost:5173).
4. Click **Create Room - Host**, enter a name, and create the room.
5. Share the room link or code. A player on another browser or device can join.
6. Return to the host tab and click **Start Game**.

## Realtime behavior

- The app stores the existing `Room` domain object in the `rooms.state` JSONB column.
- Each room page subscribes to Postgres Changes for its room code.
- Room mutations use optimistic concurrency (`updated_at`) to reduce lost updates.
- The Supabase anon key is safe for browser use, but the migration's public policies intentionally allow anonymous room updates. Add authentication and stricter policies before using this for untrusted/public production traffic.

## Build and deploy to Vercel

- `npm run build` creates `dist/`.
- Import the repository into Vercel; framework preset **Vite**, build command `npm run build`, output directory `dist`.
- Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as Vercel environment variables.
- Add an SPA rewrite so routes such as `/game/TAMBOLA-1234` serve `index.html` (`vercel.json` is included).
- PWA manifest is in `public/manifest.json`. Installability requires HTTPS in production.

## Game rules / notes

- Tickets have 3 rows × 9 columns, 15 numbers, 5 per row, and column-specific number ranges.
- Prizes: Early 5, each line, and Full House.
- The host configures how many Full House winners are allowed. The game ends and publishes results when that limit is reached.
- Voice uses the browser Web Speech API; available voices vary by device/browser.
- AdMob banner placeholder is intentionally disabled. No real-money or betting features.
