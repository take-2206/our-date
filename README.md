# LoveSync

LoveSync is a private, installable web app for two people. It combines a shared planner, notes, albums, realtime pet messages, feelings, reminders, and small games. The frontend is a static app backed by Supabase.

## Local development

Requirements: Node.js 20+ and a Supabase project.

```powershell
npm.cmd install
npm.cmd test
npx.cmd http-server . -p 4173 -c-1
```

Open `http://127.0.0.1:4173`. On PowerShell installations that allow script shims, the ordinary `npm` and `npx` commands also work.

The Supabase URL and publishable browser key are configured in `js/core.js`. A publishable key is expected to be public; data privacy is enforced by the database row-level security policies.

## Database setup

Install the Supabase CLI, link the intended project, review the migrations, and run:

```sh
supabase db push
supabase functions deploy reset-password --no-verify-jwt
supabase functions deploy send-push --no-verify-jwt
```

The ordered migrations in `supabase/migrations` create the core schema, couple-scoped RLS policies, private photo storage, recycle bin, push subscriptions, online Tic Tac Toe, pet messages, and presence functions. Do not deploy only one migration.

Configure these Edge Function secrets before enabling push notifications:

- `PUSH_SECRET`
- `VAPID_SUBJECT`
- `VAPID_PUBLIC_KEY`
- `VAPID_PRIVATE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

Keep email confirmation disabled if username-based registration is retained, because LoveSync maps usernames to internal `@lovesync.app` addresses.

## Quality checks

```sh
npm run check
npm test
```

The structural check verifies version consistency and every offline-shell file. Playwright covers mobile, tablet, desktop, and landscape layouts, including navigation overlap, horizontal overflow, and modal keyboard behavior.

## Assets and offline releases

Large source PNGs remain available for editing. The app serves generated WebP versions for major backgrounds and artwork.

```sh
npm run assets:optimize
npm run sw:generate
```

Run `sw:generate` whenever the version or core asset list changes. Large optional artwork is cached on first use instead of during service-worker installation, keeping installation reliable and lightweight.

## Release checklist

1. Update the version in `package.json` and `js/core.js`.
2. Run `npm run assets:optimize` when source artwork changed.
3. Run `npm run sw:generate`.
4. Run `npm test` and `npm audit --audit-level=high`.
5. Apply migrations and deploy Edge Functions.
6. Deploy the static files and optionally send the app-update push described in [ARCHITECTURE.md](./ARCHITECTURE.md).

Never commit Supabase service-role keys, VAPID private keys, or `PUSH_SECRET`.
