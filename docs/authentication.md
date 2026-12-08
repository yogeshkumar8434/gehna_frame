# Authentication & database

GehnaFrame uses **Better Auth** (email/password + Google) with **MongoDB Atlas**
through the official MongoDB Node.js driver and Better Auth's MongoDB adapter.

## What is protected

| Surface | Check |
| --- | --- |
| `/create`, `/account` | `src/proxy.ts` redirects requests without a session cookie (fast, optimistic), then the page validates the session against MongoDB on the server (`requireSession`). |
| `POST /api/generate` | Validates the session server-side before reading the upload. `401 {"errorCode":"unauthorized"}` when signed out. |
| `/api/auth/*` | Better Auth: CSRF/origin checks, rate limiting in production (stored in MongoDB), scrypt password hashing. |

## Files

```
src/lib/env.ts                  validated server-only env (never NEXT_PUBLIC_)
src/lib/db/mongodb.ts           one pooled MongoClient per process
src/lib/db/collections.ts       generations + credit model, indexes
src/lib/db/generations.ts       generation lifecycle writes, history query
src/lib/auth/auth.ts            Better Auth config
src/lib/auth/session.ts         getSession / requireSession (server)
src/lib/auth/client.ts          browser auth client
src/lib/auth/email.ts           Resend over HTTP (console in development)
src/app/api/auth/[...all]/      Better Auth route handler
src/app/api/generate/handler.ts generation API (auth, S3 storage, records; agent unchanged)
src/proxy.ts                    optimistic redirect for protected pages
src/app/{sign-in,sign-up,forgot-password,reset-password,verify-email,account}
```

## Collections

Better Auth owns `user`, `session`, `account`, `verification`, `rateLimit` and
creates their indexes itself. The app owns:

- **`generations`**: `userId`, `status` (`processing | succeeded | rejected | failed | cancelled`),
  `jewelleryType`, `models` (`vision`, `image`), `input` (display file name, MIME type, size),
  `originalImageKey` / `generatedImageKey` (private S3 keys; see [s3-storage.md](./s3-storage.md)),
  `output` (generated MIME type, size), `metadata` (quality status, failed checks, timings),
  `error`, `createdAt`, `updatedAt` and `completedAt`. No image bytes or base64 data are stored.
  Indexes: `{userId, createdAt:-1}`, plus partial indexes on in-progress runs.
- **`credit_ledger`** and **`credit_accounts`**: the data model for future billing only. Nothing grants, charges or checks credits yet.
  The ledger is append-only, with a unique `{userId, idempotencyKey}` index.
  `credit_accounts.balance` is a cached sum, and must be updated in the same transaction as each ledger insert.

The app's own indexes are created automatically on the first generation request (the call is idempotent).

## Setup

### 1. MongoDB Atlas

1. Create a cluster at <https://cloud.mongodb.com> (the free M0 tier is fine for development).
2. **Database Access** → add a database user with *Read and write to any database*,
   or scope the user to the `gehnaframe` database. Use a generated password.
3. **Network Access** → add your IP address. For Vercel or other serverless hosts, either allow
   `0.0.0.0/0` together with a strong password, or use the host's Atlas integration or private networking.
4. **Connect → Drivers** → copy the `mongodb+srv://…` string into `MONGODB_URI`.
   URL-encode any special characters in the password.
5. The database name defaults to `gehnaframe`. Set `MONGODB_DB` to use another name.

### 2. Better Auth variables

```bash
BETTER_AUTH_SECRET=$(openssl rand -base64 32)   # ≥ 32 chars; different per environment
BETTER_AUTH_URL=http://localhost:3000            # production: https://your-domain.com
```

Changing `BETTER_AUTH_SECRET` signs everyone out.

### 3. Google OAuth (optional)

The Google button stays hidden until both variables are set.

1. Google Cloud Console → **APIs & Services → OAuth consent screen**:
   - choose *External*;
   - enter the app name, support email and authorised domain;
   - add the scopes `openid`, `email` and `profile`.
2. **Credentials → Create credentials → OAuth client ID → Web application**:
   - **Authorised JavaScript origins**: `http://localhost:3000` and your production origin.
   - **Authorised redirect URIs**: `http://localhost:3000/api/auth/callback/google` and
     `https://your-domain.com/api/auth/callback/google`.
3. Copy the values into `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, then restart the server.
4. While the consent screen is in *Testing*, only listed test users can sign in. Publish it before you launch.

If a Google account uses the same email as an existing email/password account, Better Auth links them,
because Google verifies the email address.

### 4. Email provider (Resend)

Verification and password-reset emails go through Resend's HTTP API. No SDK is installed.

1. Create an account at <https://resend.com>, verify your sending domain, and create an API key.
2. Set `RESEND_API_KEY` and `EMAIL_FROM="GehnaFrame <no-reply@your-domain.com>"`.

**Development without Resend:** each email, including its link, is printed in the `npm run dev` terminal under `[email:dev]`.
**Production without Resend:** sending fails and the error is logged. Configure Resend before you deploy.

To use another provider, replace the `fetch` call in `src/lib/auth/email.ts`.

## Testing locally

```bash
npm run dev
```

1. **Sign up:** open `/sign-up` and create an account. The verification link appears in the terminal (or your inbox).
2. **Before verifying:** signing in at `/sign-in` shows *Please verify your email first* and sends a fresh link.
3. **Verify:** open the link. You are signed in and land on `/verify-email`. `/create` and `/account` now work.
4. **Protected API:** generate an image at `/create`. The run appears under *Recent photoshoots* on `/account`
   and in the `generations` collection.
   Without a session, `curl -X POST localhost:3000/api/generate` returns `401`.
5. **Password reset:** go to `/forgot-password`, open the link, and set a new password.
   All other sessions are revoked, and the old password stops working.
6. **Sign out:** use `/account` → *Sign out*, or *Sign out of other devices*.
7. **Google:** with the credentials set, use *Continue with Google* on `/sign-in`.

Automated checks:

```bash
npm run typecheck && npm run lint && npm test && npm run build
```

`src/app/api/generate/route.test.ts` covers 401/503 handling and upload validation, with an injected fake session and recorder.

## Production checklist

- Set the variables in your host's environment, not in a committed file. `.env*` is git-ignored except `.env.example`.
- Set `BETTER_AUTH_URL` to the exact public `https://` origin, and add the matching Google redirect URI.
- Rate limiting runs in production only, with counters stored in the MongoDB `rateLimit` collection.
  If you sit behind a proxy, check that `x-forwarded-for` is set by your proxy, or configure `advanced.ipAddress`.
- Runs left in `processing` (for example after a server crash) can be found with the partial index:
  `{status: "processing", updatedAt: {$lt: <cutoff>}}`.
