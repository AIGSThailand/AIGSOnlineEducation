# AIGS Student Mobile (beta)

Expo (React Native) student app — **login → learn** first.

## Why React Native (Expo), not Flutter

- Same **TypeScript / React** stack as the Next.js LMS
- Shared domain language with `features/*` on the web
- `@supabase/supabase-js` works the same on mobile (JWT sessions)

## Beta scope (v1)

| In | Out (later) |
|----|-------------|
| Login / logout | Catalog browse & buy |
| My Learning + resume | Stripe / orders |
| Course outline + locks | Certificates download |
| Lesson player (video + content) | Notes / Q&A / bookmarks / tutor |
| Mark progress | Announcements / support |
| Quizzes | Offline / push |

## Node version (required)

Use **Node 22 LTS** (or 24 / 26+). **Node 25 is not supported** and breaks Android bundling with:

`WebAssembly.Module(): Compiling function … invalid local index`

This repo includes `.nvmrc` (`22`). With [fnm](https://github.com/Schniz/fnm):

```powershell
fnm install
fnm use
node -v   # should be v22.x
```

## Run

```bash
cd mobile
npm install
npm start
```

Then open in Expo Go (device) or an emulator.

## Env

Copy `.env.example` → `.env` and set:

- `EXPO_PUBLIC_SUPABASE_URL` = web `NEXT_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_ANON_KEY` = web `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Restart Expo after changing `.env` (`npx expo start -c`).

## Google sign-in (Supabase)

Mobile Google auth uses an **HTTP bridge** on the Next.js app (`/auth/mobile`) so Android does not dump you onto the website Site URL.

1. Run the web app on your LAN (`npm run dev`) — phone must reach it.
2. Set `EXPO_PUBLIC_API_URL` to that LAN URL (e.g. `http://192.168.3.117:3000`), **not** `localhost`.
3. Google Cloud → OAuth **Web** client → Client ID/Secret → Supabase Auth → Providers → Google.
4. Supabase → **Auth → URL Configuration → Redirect URLs** — add **both**:
   - `http://192.168.3.117:3000/auth/mobile`
   - `http://192.168.3.117:3000/auth/mobile**`  
   (Supabase appends `?code=…&state=…`; a single exact URL with `return=` is easy to get wrong.)
5. Google Cloud authorized redirect: `https://<project-ref>.supabase.co/auth/v1/callback`

New Google users get a `profiles` row as **student** via `handle_new_user`.

## Folder layout

```
src/
  screens/     # Login, My Learning, outline, lesson, quiz
  lib/         # Supabase client + future API client
  types/       # Shared DTO shapes for the mobile API
  components/  # Reusable UI
```

## Backend dependency

This app needs a small authenticated **JSON API** (or BFF) for player, progress, and quizzes. Web Server Actions are not used from mobile. See the main repo `app/api/` for existing media/checkout routes; learning endpoints still need to be added.
