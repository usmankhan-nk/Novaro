# Firebase

NOVARO uses Firebase Admin SDK for all server-side catalog, order, message, session, and model storage operations. Nothing is configured or tested until real credentials are supplied.

## Required environment

Copy `.env.example` to `.env.local` for local work, or set the same variables in the hosting provider.

- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `FIREBASE_PROJECT_ID`
- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY`

The server enters `cloud` mode only when the three `FIREBASE_*` admin variables are present. With no admin credentials, production reports `unconfigured` and local development reports `local-dev`; cloud API routes return `503`.

## Multiline private key

`FIREBASE_PRIVATE_KEY` is a PEM private key from a Firebase service account. In a single-line `.env` file, keep the literal `\n` separators:

```dotenv
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nREPLACE_WITH_KEY_LINE_1\nREPLACE_WITH_KEY_LINE_2\n-----END PRIVATE KEY-----\n"
```

In the Vercel environment variable editor, the original multiline PEM may be pasted directly. Never commit the key or a service account JSON file. `.gitignore` excludes service account JSON files and all `.env*` files except `.env.example`.

## Admin claim bootstrapping

Sign in must happen through Firebase Authentication on the client. The login API accepts `{ idToken, rememberMe }` only; it never accepts email or password. An account is an administrator only when its Firebase user has the custom claim `admin: true`.

Bootstrap the first administrator in the Firebase console:

1. Open Authentication, then Users.
2. Select the intended administrator account.
3. Add the custom claim `{ "admin": true }`.
4. Sign the user out and back in so the ID token contains the claim.

The same operation can be performed with the Admin SDK from a trusted local environment:

```js
const { initializeApp, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');

const app = initializeApp({
  credential: cert({
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
  }),
});

await getAuth(app).setCustomUserClaims(process.env.ADMIN_UID, { admin: true });
```

The API verifies the Firebase session cookie on every protected route. Firestore client rules only apply to direct client SDK access; server routes use the Admin SDK, which bypasses those rules.

## Firestore rules and indexes

`firebase.json` points the CLI at `firebase/firestore.rules` and `firebase/firestore.indexes.json`; `.firebaserc` sets `novaro-b4f68` as the default project.

No client code reads or writes Firestore. Every catalog, order, message and settings operation runs in a server route with the Admin SDK, which bypasses rules. The rules therefore deny all direct client SDK access except for accounts with the `admin: true` custom claim. Direct order creation is always denied so orders can only be written by `POST /api/store/orders`, which re-prices items against the server catalog. Orders have no customer auth UID, so there is no customer self-read rule; order reads are admin-only. No composite indexes are declared because the code only performs full-collection gets and exact document gets.

```bash
firebase deploy --only firestore:rules,firestore:indexes --project novaro-b4f68
```

Collections:

- `products`, `categories` — admin-only client access; the public catalog is served by `/api/store/public`.
- `store/settings`, `store/hero` — admin-only client access; public values are served by `/api/store/public`.
- `orders` — no client create; admin-only read, update and delete.
- `messages`, `meta/migration` — admin-only.

## Firebase Storage for 3D models

Images are uploaded to Cloudinary. GLB/GLTF assets are uploaded by the server to Firebase Storage under `models/<uuid>.<glb|gltf>` with `contentType` and a one-year `Cache-Control` value. The upload endpoint calls `makePublic()` and returns the object's public URL.

Storage public access and CORS must be configured for the bucket before the 3D hero can load a model in the browser. Rules in `firebase/storage.rules` allow public reads of `models/**` and admin-only writes.

Example CORS configuration:

```json
[
  {
    "origin": ["https://YOUR_DOMAIN"],
    "method": ["GET", "HEAD"],
    "responseHeader": ["Content-Type"],
    "maxAgeSeconds": 3600
  }
]
```

Apply it with the Google Cloud CLI or `gsutil` against `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`. Object public access prevention must not block `makePublic()`.
