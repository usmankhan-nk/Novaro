# NOVARO — Premium Footwear E-Commerce & Admin Platform

> **STEP INTO YOUR IDENTITY.**
> Architectural luxury footwear brand engineered in Pakistan. Black, charcoal, and silver define the storefront and admin experience.

## Status

Nothing is configured or tested until real Firebase, Cloudinary, and Meta credentials are provided. Placeholders in `.env.example` are not credentials. This document does not claim a deployment.

## Stack

- Next.js 15 App Router with React 19 and TypeScript
- Firebase Authentication, Firestore, and Storage via Firebase Admin SDK
- Cloudinary signed server-side image uploads
- Meta WhatsApp and Instagram webhooks
- Three.js and React Three Fiber for the 3D hero sculpture
- Tailwind CSS with the NOVARO black, charcoal, and silver palette

## Data modes

The server reports its mode from environment variables:

- `cloud` — Firebase Admin credentials are present. This is the only mode that serves the cloud store API.
- `local-dev` — development without admin credentials. Legacy local JSON storage remains available for local webhook behavior.
- `unconfigured` — production without admin credentials. Cloud routes return `503`.

Check `/api/admin/session` and `/api/store/status` for the current capabilities.

## Setup

1. Install dependencies with `npm install` when dependency changes are required.
2. Copy `.env.example` to `.env.local`.
3. Fill in Firebase web and admin credentials, Cloudinary credentials, and Meta webhook credentials.
4. Create an administrator in Firebase Authentication and add the custom claim `admin: true`.
5. Deploy Firestore rules and indexes plus Storage rules from `firebase/`.
6. Configure Storage CORS and public access for uploaded 3D models.
7. Register the Meta webhook URLs in the Meta app dashboard.
8. Run `npx tsc --noEmit`, `npm run lint`, and `npm run build`.
9. Start with `npm run dev` locally or `npm start` after a successful build.

See [docs/firebase.md](docs/firebase.md), [docs/cloudinary.md](docs/cloudinary.md), and [docs/deployment.md](docs/deployment.md) for details.

## Authentication

Admin login is Firebase ID-token based. The browser signs in with Firebase Authentication, then posts the resulting ID token to `POST /api/admin/login`. The server verifies the token, checks the `admin` custom claim, creates a Firebase session cookie, and sets it as HttpOnly. Email and password are never accepted by the API, and client role flags are never trusted.

`src/middleware.ts` only checks for the presence of the session cookie because Firebase Admin SDK cannot run in edge middleware. Real verification occurs in the server admin layout and every protected API endpoint.

## Multi-device data

Cloud mode stores products, categories, store settings, hero configuration, orders, and incoming messages in Firestore. Incoming webhook messages are saved only when Meta actually delivers them. Orders are priced from the server catalog before being written; client totals that disagree are rejected.

Product and category images are uploaded to Cloudinary through `POST /api/uploads/image`. GLB and GLTF model files are uploaded to Firebase Storage through `POST /api/uploads/model` and returned as public model URLs for the 3D hero.

## Migration

`GET /api/migrate` reads migration status. `POST /api/migrate` copies local snapshots into Firestore when documents do not already exist. Options control products, categories, settings, orders, and hero configuration. Migration never deletes local data and requires an authenticated administrator.

## Webhooks

WhatsApp and Instagram webhooks are exposed at `/api/webhooks/whatsapp` and `/api/webhooks/instagram`. Verification uses `NOVARO_META_WEBHOOK_VERIFY_TOKEN`; event POSTs are verified with `NOVARO_META_APP_SECRET`. Meta app review, permissions, Business account setup, and webhook registration are external requirements.

## Brand system

- Black: `#080808`
- Charcoal: `#171717`
- Dark grey: `#202020`
- Metallic silver: `#C0C0C0`
- Light silver: `#E5E5E5`
- White: `#F5F5F5`
- Currency: PKR (Pakistani Rupee)

## Key routes

Public:

- `/`, `/about`, `/contact`, `/categories`, `/product/[slug]`

Admin:

- `/admin`, `/admin/login`, `/admin/products`, `/admin/categories`
- `/admin/inventory`, `/admin/orders`, `/admin/settings`, `/admin/messages`

Server API:

- `/api/admin/session`, `/api/admin/login`, `/api/admin/logout`
- `/api/store/status`, `/api/store/public`, `/api/store/admin`, `/api/store/orders`
- `/api/admin/products`, `/api/admin/categories`, `/api/admin/settings`
- `/api/admin/hero`, `/api/admin/hero/restore`, `/api/admin/orders`
- `/api/uploads/image`, `/api/uploads/model`, `/api/migrate`
- `/api/webhooks/whatsapp`, `/api/webhooks/instagram`
