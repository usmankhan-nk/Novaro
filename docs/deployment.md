# Deployment

Nothing in this repository is tested or configured until real credentials are provided. Do not treat any demo value, placeholder, or local file as production data.

## Cloud requirements

1. Create a Firebase project with Firestore, Authentication, and Storage enabled.
2. Set all client and admin Firebase variables from `.env.example`.
3. Grant the intended administrator the `admin: true` custom claim in Firebase Authentication.
4. Deploy `firebase/firestore.rules`, `firebase/firestore.indexes.json`, and `firebase/storage.rules`.
5. Configure Storage CORS and public access for `models/**`.
6. Set all Cloudinary variables and use the server upload endpoint only.
7. Set the Meta verify token and app secret before exposing webhook URLs.

## Admin verification

`src/middleware.ts` performs a presence-only check for the session cookie. It cannot run Firebase Admin SDK verification because middleware runs at the edge. Real session verification happens in the server admin layout and in every protected API endpoint through `getSessionAdmin()` or `requireAdmin()`. Client-supplied role flags are never trusted.

## Data modes

- `cloud` — Firebase Admin credentials are present. Catalog, orders, messages, sessions, and models use Firebase; images use Cloudinary.
- `local-dev` — no admin credentials in development. Local JSON store behavior is available only for existing local webhook storage; cloud API routes return `503`.
- `unconfigured` — no admin credentials in production. Cloud API routes return `503`.

`NOVARO_SERVER_STORE` only affects the legacy local JSON store. It is not a cloud database switch.

## External Meta webhooks

Configure the WhatsApp Cloud API and Instagram Messaging webhook URLs to point to `/api/webhooks/whatsapp` and `/api/webhooks/instagram`. Meta sends `hub.mode`, `hub.verify_token`, and `hub.challenge` for verification; the app compares the token with `NOVARO_META_WEBHOOK_VERIFY_TOKEN`. Event POSTs must carry a valid `X-Hub-Signature-256` HMAC using `NOVARO_META_APP_SECRET`.

Meta app review, permissions, and Business account setup are external requirements. Incoming messages are persisted only when they are genuinely delivered by Meta webhooks. No messages are fabricated.

## Migration

`GET /api/migrate` returns the last migration run and written counts. `POST /api/migrate` accepts products, categories, settings, and orders plus options for which collections to write. Migration writes to Firestore only when documents do not already exist and never deletes local data. All migration calls require an authenticated administrator.

## Vercel checklist

- Add every `.env.example` variable to the Vercel project with real values.
- Use a multiline private key or literal `\n` separators for `FIREBASE_PRIVATE_KEY`.
- Confirm the server runtime is Node.js for API routes; none of the Firebase Admin or Cloudinary server routes run in edge middleware.
- Add the production domain to Storage CORS rules.
- Add production webhook URLs in the Meta app dashboard.
- Run `npx tsc --noEmit`, `npm run lint`, and `npm run build` before publishing.
- Verify `/api/admin/session` and `/api/store/status` report the expected capabilities.
- Confirm Firestore and Storage rules and indexes are deployed.
