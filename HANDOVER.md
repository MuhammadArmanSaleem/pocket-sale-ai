# Handover guide

This is the entry point for a new maintainer who is cloning the repository and standing up their own infrastructure. It assumes no access to the previous Supabase or Vercel projects: everything below creates fresh services under your own accounts.

Last updated: 2026-12-03, on the delivery branch `feat/draft-orders`. For what is implemented, what is not and the verification evidence, read [STATUS.md](STATUS.md). This guide is about getting productive, not about repeating the status document.

## What the product is

PocketSales AI is a multi-tenant, bilingual (English/Urdu, LTR/RTL) seller dashboard for independent clothing shops. It is a Next.js App Router application with strict TypeScript, Tailwind/shadcn and Supabase.

- A super admin provisions shop-owner accounts. There is no public self-sign-up.
- Owners manage a catalogue with variants, prices, stock and visibility, review customer conversations, and create draft orders whose confirmation deducts stock atomically.
- Customer conversations enter only through a secret-protected server route. No WhatsApp connector, AI reply generation, follow-up scheduling or notifications exist yet; see “Not implemented” below.

## State of the repository

- `main` receives the runtime through two stacked pull requests: `feat/real-conversations` (accounts, catalogue, admin, conversations) and `feat/draft-orders` (orders plus the documentation). If they are still open when you start, clone and switch to `feat/draft-orders`; both PRs must merge before `main` contains the application.
- `dev` is the integration branch. New work branches from `dev` and targets `dev`. `main` tracks what is fit to deploy.
- The previous maintainer's hosted Supabase project belongs to them and may be paused. You do not need it. Create your own project as described below; no production data is stored in the old project (its order and conversation tables were left empty).

## Set up from scratch

Prerequisites: Git, Node.js 22, npm, a Supabase account and (for deployment) a Vercel account. Docker is not required.

### 1. Clone and install

```sh
git clone https://github.com/MuhammadArmanSaleem/pocket-sale-ai.git
cd pocket-sale-ai
git switch main        # or feat/draft-orders while the delivery PRs are open
npm ci
```

Run the checks once before changing anything. They use an embedded PostgreSQL instance and do not touch a hosted database:

```sh
npm run typecheck
npm run lint
npm test          # 56 unit tests
npm run test:db   # 184 database and RLS checks
npm run build
```

If any of these fail on a clean clone, stop and inspect before continuing.

### 2. Create the Supabase project

1. Create a project in your own Supabase organisation and note its **project reference**, **API URL** and **publishable key**.
2. Open **Authentication → Sign In / Providers → Email** and turn off **Allow new users to sign up**. Keep email/password sign-in enabled. The app assumes it cannot self-register users.
3. Copy the **secret key** (`sb_secret_...`, or the legacy `service_role` key) from the API settings. This key bypasses row-level security and must never reach the browser, a commit, a screenshot or a chat message.

### 3. Apply the migrations

Use the CLI so hosted migration history matches the files in Git. Do not paste migrations into the SQL editor and do not run `db reset` against a shared project.

```sh
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push --dry-run   # expect all 16 files from supabase/migrations, in filename order
npx supabase db push
npx supabase migration list      # local and remote versions should match
```

The dry run must not list files outside `supabase/migrations/`. If it does, stop: the repository or the project is not in the expected state. The order migration is `20261103174917_order_drafts.sql`; the full order, security model and verification steps are in [supabase/README.md](supabase/README.md).

If the CLI asks for a database password, use the one you set for the Supabase database, not your dashboard password. Never put it in a command that is shared or committed.

### 4. Create the first admin identity

Admins are database rows, not user metadata:

1. In Supabase, open **Authentication → Users → Add user** and create an account you control. Confirm the email if the dashboard offers it.
2. Copy the new user's UUID.
3. Run the SQL in [MANUAL-SETUP.md](MANUAL-SETUP.md#3-create-your-first-admin-identity), replacing the placeholder. It inserts into `public.profiles` and `private.admin_users`; the final `matching_admins` count must be `1`.

Do not create owner accounts by hand: sign in as this admin and use `/admin` provisioning, which creates the Auth user, profile, shop and shop membership together.

### 5. Configure the environment

```sh
cp .env.example .env.local
```

Fill in:

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Your project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Your publishable (`sb_publishable_...`) key |
| `SUPABASE_SECRET_KEY` | Your secret key. Server-only. Enables admin provisioning and conversation ingestion. |
| `CONVERSATION_INGEST_SECRET` | A random value you generate, e.g. `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Shared only with whatever calls the ingest endpoint. |

`ENABLE_DEV_OWNER_LOGIN` and `DEV_OWNER_EMAIL` are optional local-review shortcuts. The button only works when `NODE_ENV=development`, and because the session is real, edits write to your development database. Never enable it on a shared or production deployment.

`.env.local` is git-ignored; `.env.example` is the committed contract. Run `npm run dev` and sign in at `http://localhost:3000` as the admin from step 4.

### 6. Exercise the flows

1. `/admin` → provision a shop owner with a name, shop name and phone. Sign out.
2. Sign in as that owner and complete the shop details and catalogue: add a product with at least one variant, price and stock.
3. Create a draft order, confirm it, and check that stock decreased exactly once. Create a second draft, cancel it, and check stock did not move.
4. Send one conversation through the ingestion endpoint (contract and payload in the [README](README.md#conversation-ingestion-contract)), using the shop UUID from the `shops` table. Confirm the thread appears in `/live/sessions` and on the overview chart.
5. Switch the language to Urdu and repeat the main screens at a mobile width. Direction, dialogs and number formatting are the areas most likely to need attention.

Delete any test records afterwards. There is no seed data and none should be added.

### 7. Deploy

Vercel is the intended host. Add the same four variables to the deployment environment, including **Production** scope for `SUPABASE_SECRET_KEY` — without it, admin provisioning and ingestion return `503` while normal owner pages keep working, which is easy to miss. Keep the secret out of any `NEXT_PUBLIC_` variable.

## Code map

| Path | Purpose |
| --- | --- |
| `app/live/*` | Owner workspace: overview, catalogue, sessions, orders, support, settings |
| `app/admin/*` | Admin workspace: overview, owner directory and provisioning, support inbox |
| `app/api/ingest/conversation/route.ts` | Secret-protected conversation ingestion contract |
| `lib/supabase/*` | Typed data access, RPC calls, access checks |
| `lib/validation.ts`, `lib/phone.ts` | Shared client/server schemas and Pakistani phone normalisation |
| `supabase/migrations/*` | Ordered schema, policies and RPCs; all 16 must be applied in filename order |
| `messages/en.ts`, `messages/ur.ts` | Translations; `i18n/` holds locale and direction setup |
| `tests/`, `scripts/test-database.mjs` | Unit tests and embedded-Postgres database checks used by CI |
| `.github/workflows/checks.yml` | CI: typecheck, lint, unit tests, database checks, build |

Follow [AGENTS.md](AGENTS.md) for structure and typing rules: shared constants, types and static display data live in `lib/constants.ts`, `lib/types.ts` and `lib/data.ts`; no `any`; server-validated input at every write boundary.

## Not implemented

Do not assume these exist because the UI references them:

- WhatsApp connection, sending or webhooks. Conversations can only enter through the ingest route, and nothing calls it in production.
- AI reply generation, prompts, provider integration or AI metrics. A taken-over thread cannot be returned to AI.
- Follow-ups, in-app notifications, email, reminders and scheduled jobs. Follow-ups is a disabled navigation item.
- Order reservations, payment, shipping, returns/restocking, editing and confirmed-order cancellation.
- Password reset, email verification, MFA and automated credential delivery. Provisioning shares initial passwords manually.
- Photo deletion, per-shop quotas, orphan reconciliation and production storage review.
- Distributed rate limiting, import-file limits, admin audit trails and a retention/redaction policy.
- Signed-in desktop, mobile and Urdu acceptance testing, which remains manual. Build and CI success do not replace it.

The [README](README.md#pending-and-not-wired) lists the behavioural limits of shipped screens (client-side filtering, 50-record loads, UTC day bucketing).

## Where to continue

The next planned milestone is persisted in-app notifications plus a follow-up queue. It needs decisions before code:

- What triggers a follow-up: no customer reply for N hours, an unconfirmed draft order, low stock, or something else? Who schedules it, the owner or the system?
- Is a follow-up attached to a conversation, an order, or both?
- Read/unread state, dismissal and retention.
- Whether anything is ever sent outside the app. Email and WhatsApp are currently out of scope.

Record the answers as a new ADR in [DECISIONS.md](DECISIONS.md), add the migration and policies, then the server actions and UI, then tests at both the unit and database level. Do not build notification UI against simulated data.

Two smaller follow-ups that are already specified: password-reset/verification for accounts, and photo deletion with quota enforcement.

## Housekeeping

- The repository is public under the previous maintainer's account. If it is going to be transferred or made private, arrange that before you start so your clone and CI keep working, and ask for admin access rather than working through forks.
- `origin` carries merged leftover branches from the first delivery rounds. Once the two delivery PRs merge, delete the merged `feat/*`, `fix/*` and `docs/*` branches; keep `main` and `dev`. Never delete a branch with unmerged work.
- Rotate away from any credential you were given during handover. The previous Supabase project and its keys are not part of this setup and should not be reused.
- Keep credentials in a password manager. They must not appear in Git history, issues, PR descriptions or chat.

## Reading order

1. [STATUS.md](STATUS.md) — implemented vs missing, verification evidence, delivery state.
2. [ARCHITECTURE-ESSENTIALS.md](ARCHITECTURE-ESSENTIALS.md) — boundaries in one page.
3. [supabase/README.md](supabase/README.md) — migration order, tables, policies and RPCs.
4. [PRD.md](PRD.md) — requirements and confirmed scope.
5. [DECISIONS.md](DECISIONS.md) — why the system looks like this; add new ADRs instead of rewriting old ones.
6. [DESIGN.md](DESIGN.md) and [AGENTS.md](AGENTS.md) — design system and working rules.
