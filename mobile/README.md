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
- `EXPO_PUBLIC_API_URL` = Next.js website reachable from the device. Use the same environment as Supabase.

My Learning opens the native course outline. Lessons display their text and play supported direct HTTPS MP4 and HLS video in the app. Marking a manual lesson complete saves progress to the same account the website uses. Quizzes, embedded videos, full lesson formatting, and lessons with automatic completion requirements are available through the web player, which prompts for browser sign-in if needed.

Restart Expo after changing `.env` (`npx expo start -c`).

## Google sign-in (Supabase)

Expo Go supports email/password testing. To test Google sign-in, install a native AIGS build, which registers the app's `aigs` URL scheme.

1. In the Supabase project configured in `mobile/.env`, add `aigs://auth/callback` under **Authentication → URL Configuration → Redirect URLs**.
2. In Google Cloud, keep the Supabase callback `https://<project-ref>.supabase.co/auth/v1/callback` as the Google OAuth client's authorized redirect URI.
3. From `mobile/`, run `npx expo run:android --device` with Android Studio and a connected phone or emulator. For iOS, use `npx expo run:ios --device` on a Mac with Xcode.
4. Open the installed AIGS Student app and select **Continue with Google**. After you choose an account, the browser should return to the app and show **My Learning**.

For the Expo web target, add its own origin and path to the same Supabase redirect allow-list. For API calls from a physical phone, keep `EXPO_PUBLIC_API_URL` set to a website URL the phone can reach.

## Folder layout

```
src/
  screens/     # Login, My Learning, outline, lesson, quiz
  lib/         # Supabase client + future API client
  types/       # Shared DTO shapes for the mobile API
  components/  # Reusable UI
```

## Backend dependency

The app uses the website's authenticated JSON endpoints under `app/api/mobile/` for the outline, lesson content, and manual lesson completion. Set `EXPO_PUBLIC_API_URL` to the matching website deployment.
