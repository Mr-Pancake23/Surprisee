# The Obsidian Athenaeum

A responsive digital library with a book archive, a local-first reading vault,
16 literary cipher and anagram challenges, scholar study tools, and an
alternate concept landing page at `/landing`. The React/TypeScript frontend
uses Tailwind CSS; the Node.js backend provides a JSON API, secure accounts,
server-verified puzzle rewards, and persistent vaults. There is no checkout or
payment interface.

## Run it locally

Use Node.js 20.19 or newer.

```bash
npm install
cp .env.example .env
npm run dev
```

Open <http://localhost:5173>. The development command starts the Vite frontend
and the API server together. The API listens on port 4000 and Vite proxies
`/api` requests to it. Stop both with `Ctrl+C`.

To run the production build locally:

```bash
npm run build
NODE_ENV=production npm start
```

The production server serves the built site and API from the same origin on
port 4000 (or the `PORT` environment variable). Persistent JSON data is stored
in `./data/athenaeum.json` by default. Set `DATA_DIR` to a durable writable
directory when deploying; the `data/` directory is intentionally git-ignored.
This file-backed store is designed for one server instance. Back it up, and
move the store behind a transactional database before running multiple
instances or relying on it for high-volume production traffic.

## Deploy to Render

The repository includes a `render.yaml` Blueprint for a single Node web
service. Push the project to GitHub, then in Render choose **New → Blueprint**
and connect the repository's `main` branch. Render reads the Blueprint,
installs dependencies, runs the API tests, builds the frontend, and starts
the combined website/API server. The `/api/health` endpoint is used as the
service health check.

The Blueprint uses a **Starter** web service and a 1 GB persistent disk
mounted at `/var/data`; Render's paid service and disk charges apply. This is
intentional: the app's JSON account/vault store must live on persistent
storage. Keep the service at one instance because the current JSON store does
not support concurrent instances. The app and API share one origin, so no
CORS or additional origin configuration is needed. Render provides the
service URL after the first deploy; add a custom domain in the service
settings if desired.

For a no-cost preview, create a **Web Service** on Render's Free plan instead
of using the paid Blueprint. Use the Node runtime, the same build and start
commands, `NODE_ENV=production`, and `DATA_DIR=./data`; do not configure a
persistent disk. The service can run this way, but its filesystem is
ephemeral, so account and vault records may be lost after a restart or deploy.

## Accounts and the issued vault

Visitors can browse, save books, and solve puzzles without creating an
account. A secure, HTTP-only session cookie keeps guest progress on that
browser. Registration or sign-in transfers the current guest vault to the
account and rotates the session cookie. Signing out starts an empty guest
vault so one person's account data is not exposed to the next person using
the device. Account passwords are salted and hashed with Node's `scrypt`; raw
passwords and puzzle answers are never written to storage.
Email verification and password-recovery mail are not configured; add a
trusted mail service before making those account-recovery promises to users.

## Project layout

```text
shared/                 Public book and puzzle catalog data
server/
  data/solutions.json   Private puzzle answers and reward tokens
  dev.mjs               Starts the API and frontend together
  index.mjs             Node HTTP server and production static hosting
  routes.mjs            API routes, account and vault workflows
  security.mjs          Passwords, sessions, request checks, rate limits
  store.mjs             Atomic JSON persistence
src/
  api/                  Typed frontend API client
  components/           Book, puzzle, account, reading, tools, and landing UI
  data/                 Typed catalog models
  App.tsx               Page composition and UI state
  index.css             Tailwind import, theme tokens, responsive styles
tests/                  Node built-in API integration tests
```

`shared/puzzles.json` is safe to send to the browser; it contains no answers or
unlock tokens. Keep those values in `server/data/solutions.json` and only
return a reward after the server verifies a submitted answer. Do not place
credentials, gateway secrets, or private keys in `src/`, `shared/`, or any
other file served to the browser.

## Visual assets and sound

Supplied scenic photographs, usable book covers, the favicon, and web manifest
are bundled under `public/`. Book entries without a supplied valid cover retain
their illustrated CSS cover. The floating soundscape control offers two
original Web Audio ambient loops, generated locally when the visitor presses
Play. Scholar notes and goals are browser-local and are not synced to an
account.

## API overview

All write requests require a same-origin `Origin` header and the
`X-Requested-With: Athenaeum` header. The frontend API client adds the latter
automatically.

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Liveness check |
| `GET` | `/api/catalog` | Public book and puzzle metadata |
| `GET` | `/api/me` | Current account; creates a guest session when needed |
| `POST` | `/api/auth/register` | Create an account and transfer guest progress |
| `POST` | `/api/auth/login` | Sign in |
| `POST` | `/api/auth/logout` | Sign out and start a fresh guest session |
| `GET` | `/api/vault` | Read this session's saved books and issued tokens |
| `POST` | `/api/vault/books` | Toggle a book in the vault (`{ "bookId": "..." }`) |
| `DELETE` | `/api/vault/books/:id` | Remove a saved book |
| `POST` | `/api/puzzles/:id/solve` | Verify an answer and issue its token |

Puzzle answers are checked on the server. Failed answers do not reveal the
solution or reward token. Requests are size-limited and rate-limited; session
identifiers are random, HTTP-only, and stored as hashes.

## Checks

```bash
npm run check
npm test
npm run build
npm audit
```

## Adding payment gateways later

Payments are deliberately not implemented: there is no checkout page, payment
SDK, order endpoint, or payment secret in this project. When you are ready to
add a provider (for example Stripe, Razorpay, or PayPal), use this integration
sequence so gateway credentials and payment verification stay on the server:

1. **Choose one provider and its server SDK.** Confirm its current API and
   webhook-signature requirements from the provider's official docs. Check the
   SDK version for known advisories before adding it, then install and lock the
   package in `package.json` / `package-lock.json`.
2. **Keep secrets server-only.** Put the provider's secret API key and webhook
   signing secret in the deployment environment (and a local `.env` file that
   remains untracked). Read them only from `server/`. Never use a `VITE_`
   variable for a secret; Vite embeds `VITE_` values into browser assets.
3. **Add a server-side payment module.** Create a small adapter under
   `server/payments/` for provider-specific checkout-session creation,
   signature verification, and refund/lookup calls. Keep route handlers
   provider-neutral and validate product IDs and prices against server-side
   catalog data; never trust a client-submitted amount or discount.
4. **Add explicit order state and idempotency.** Persist an order before
   redirecting to the hosted provider page. Verify the provider's signed
   webhook on the raw request body, reject invalid signatures, and process
   each event ID only once. Mark an order paid only from a verified provider
   event or a provider API lookup, never from a browser redirect.
5. **Add the UI only after the backend flow works.** Build a checkout screen
   that calls your own API, redirects to the provider-hosted checkout, and
   displays final order status from your server. Do not collect or store raw
   card details in this app.
6. **Test in sandbox mode first.** Cover successful, cancelled, expired,
   duplicate-webhook, invalid-signature, and refund events. Configure the
   provider's production webhook URL and rotate secrets before launch.

Keep provider-specific configuration, webhooks, order persistence, and tests
in the backend. A payment integration should not weaken the existing
same-origin checks, session protections, rate limits, or vault ownership rules.
