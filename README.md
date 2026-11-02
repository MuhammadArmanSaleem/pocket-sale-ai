# PocketSales AI

A bilingual seller and super admin dashboard UI built with Next.js, TypeScript, shadcn/ui (Radix), Tailwind tokens and next-intl.

## Current implementation
- Real Supabase email/password sign-in and server-verified RBAC. No public sign-up; a super admin provisions owner accounts.
- Owner workspace at `/live` with overview, catalogue, support and settings pages in a shared responsive shell.
- Admin workspace at `/admin` with overview, owner directory/provisioning and support inbox; admins can suspend and reactivate shops.
- Database-backed metrics and actions throughout the dashboards. Overview metric cards and attention rows read the signed-in account's real records. The owner overview's Conversation activity and Recent conversations areas are labelled sample placeholders until WhatsApp and session data are implemented.
- Catalogue variants, prices, stock, visibility, CSV/XLSX import and shop policies. Import limits are provisional, not approved production policy.
- Overview “Add product” opens Catalogue with the Add-product dialog already open.
- English/Urdu translations, server-set document direction, Radix direction context and locale cookie.
- Deferred and not implemented: AI sessions/conversations, draft orders, follow-ups and WhatsApp connection state. AI sessions, draft orders and follow-ups appear as disabled “Coming soon” items in the owner navigation with no routes; WhatsApp appears only as a read-only “Coming soon” card in Settings. `/demo` redirects to the real account flow; the former sample workspace is not exposed as a route.

The root route opens the real account flow. `/auth-check` checks the session, `/entry` routes by `current_access`, and `/live` or `/admin` enforces the owner or admin role on the server. The catalogue can import up to 25 validated products per file as hidden products; imports stop on the first uncertain result and require inspection before retry. A development photo upload flow uses private storage, with removal, quota enforcement and orphan reconciliation pending. Language preference persists in a cookie.

### Validation currently enforced
Every form field that reaches the database has a client-side schema and a matching server-side schema; forms use `noValidate` and show translated field errors instead of browser bubbles. Email length, names, passwords, prices, stock, variants, support messages, ticket status, UUIDs and booleans are bounded and type-checked. Phone and business-phone fields accept Pakistani mobile and landline numbers only, in local or `+92` form with spaces, dashes, dots or brackets, and store the canonical `+923001234567` shape. Letters, wrong lengths and non-Pakistani country codes are rejected in `lib/phone.ts` and `lib/validation.ts`.

## Pending and not wired
These items are deliberately not implemented yet. Deferred owner navigation entries are disabled “Coming soon” items with no routes, and the Settings WhatsApp card is read-only; no simulated workflow stands in for them. The owner overview’s Conversation activity and Recent conversations areas are labelled sample placeholders.
- **WhatsApp:** no connection, sending, webhook or message history.
- **AI sessions and conversations:** no session records, prompts, replies or AI-derived metrics.
- **Orders:** no draft-order creation, checkout, status transitions or order-follow-up automation. Order tables may exist in the schema but there is no routed workflow.
- **Follow-ups and notifications:** no scheduled follow-ups, in-app notifications or outbound email. Provisioning does not send the initial password.
- **Account lifecycle:** password reset, email verification and MFA are not implemented in the app; provisioning still relies on a super admin sharing an initial password securely.
- **Product photos:** upload and private storage work, but photo removal, per-shop quota enforcement, orphan reconciliation and a production storage review remain open.
- **Admin suspension audit:** suspend/reactivate changes shop state through `public.set_shop_active`, but there is no audit trail or reason capture yet.
- **Phone constraint:** new saves are validated and normalized, but `shops.business_phone` has no database `CHECK` constraint because an existing hosted record is not canonical. Add the constraint only after a safe, reviewed normalization of existing rows.
- **Hosted acceptance:** signed-in desktop, mobile and Urdu RTL flows still need manual acceptance with provisioned owner and admin test credentials. Automated checks cover types, lint, unit tests, database tests and the production build.
- **Production import policy:** CSV/XLSX limits (25 products per file) and untrusted-file hardening are provisional, not approved production policy.

## Run
```sh
npm ci
npm run dev
npm run typecheck
npm run lint
npm test
npm run build
```

Open localhost:3000 for the real account flow after configuring Supabase. Account roles are determined by server-verified database records.

## Project guide
[PRD](PRD.md) · [Architecture](ARCHITECTURE.md) · [Essentials](ARCHITECTURE-ESSENTIALS.md) · [Design](DESIGN.md) · [Decisions](DECISIONS.md) · [Frontend review](FRONTEND-REVIEW.md) · [Research](RESEARCH.md) · [Agent rules](AGENTS.md) · [Claude entry](CLAUDE.md)

## Dependencies and attribution
shadcn primitives were retrieved from the official shadcn-ui/ui new-york-v4 registry after the CLI registry endpoint failed in the build environment. Source imports were adapted locally; see SHADCN-LICENSE.md. Components use Radix direction context. Spreadsheet parsing uses lazy-loaded Papa Parse and ExcelJS (with a patched uuid override), is client-only, and rejects formula cells; production import security/limits and parser maintenance must be reviewed before accepting untrusted production files.

Deployment target remains Vercel. No deployment or merge is performed by this UI change.


## Database foundation (2026-10-28)
Supabase SQL architecture lives in `supabase/migrations/`; see [database guide](supabase/README.md) for exact run order, table relationships, security, provisioning and verification. The schema is applied to the hosted development project and the account, catalogue, support, shop-policy and admin shop-status flows read and write it through RLS-scoped server clients. WhatsApp, AI, sessions, draft-order automation and operational order rules remain deferred. Deferred navigation items are disabled, and the owner overview labels its conversation activity and recent conversations as sample data.

## Development branch

`dev` is the shared integration and testing branch. Create focused branches from `dev` and target new pull requests to `dev`; changes to `main` follow a separate review. Existing stacked PRs retain their original bases for history.

For local testing:

```sh
git fetch origin
git switch dev
git pull --ff-only
npm ci
```

Copy `.env.example` to `.env.local` and fill in the Supabase project URL and publishable key. Never commit `.env.local` or put a secret/service-role key in a `NEXT_PUBLIC_` variable. Start with `npm run dev`. Dashboards require an admin-provisioned account; `/auth-check` verifies the session and routes by role. See `supabase/README.md` for migration order and hosted setup prerequisites.

### Local owner design shortcut

For local UI review only, set `ENABLE_DEV_OWNER_LOGIN=true` and `DEV_OWNER_EMAIL` to the existing hosted development owner in `.env.local`. `/auth-check` then shows a clearly labelled **Development only** button that creates a real Supabase session for that owner. It is hidden and the server action refuses to run unless `NODE_ENV=development`. Because the session is real, RLS, the shop data and owner actions behave normally — edits write to the hosted development shop. Never enable this on a shared or production deployment.
