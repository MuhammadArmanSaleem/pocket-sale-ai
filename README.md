# PocketSales AI

A bilingual seller and super admin dashboard UI built with Next.js, TypeScript, shadcn/ui (Radix), Tailwind tokens and next-intl.

## Current implementation
- Real Supabase email/password sign-in and server-verified RBAC. No public sign-up; a super admin provisions owner accounts.
- Owner workspace at `/live` with overview, catalogue, sessions, orders, support and settings pages in a shared responsive shell.
- Admin workspace at `/admin` with overview, owner directory/provisioning and support inbox; admins can suspend and reactivate shops.
- Database-backed metrics and actions throughout the dashboards. Overview metric cards and attention rows read the signed-in account's real records. The owner overview's Conversation activity chart and Recent conversations list now read real conversation records, with a real empty state when no customer has messaged the shop yet.
- Owner Sessions at `/live/sessions` lists conversation threads with status/handling filters, customer search, message history, seller replies and take-over. Conversations can only be created through the secret-protected ingestion endpoint; there is no manual owner entry.
- Owner Orders at `/live/orders` creates drafts from real catalogue variants, snapshots names and prices, and stores subtotal, delivery charge and total. Confirming a draft checks and deducts stock atomically; cancelling a draft leaves stock unchanged. Order writes run only through security-definer RPCs, so customers, prices and totals are never trusted from the browser.
- Catalogue variants, prices, stock, visibility, CSV/XLSX import and shop policies. Import limits are provisional, not approved production policy.
- Overview “Add product” opens Catalogue with the Add-product dialog already open.
- English/Urdu translations, server-set document direction, Radix direction context and locale cookie.
- Deferred and not implemented: AI reply generation, follow-ups/notifications, and the WhatsApp connection and send path. Follow-ups remains a disabled “Coming soon” item in the owner navigation; WhatsApp appears only as a read-only “Coming soon” card in Settings. `/demo` redirects to the real account flow; the former sample workspace is not exposed as a route.

The root route opens the real account flow. `/auth-check` checks the session, `/entry` routes by `current_access`, and `/live` or `/admin` enforces the owner or admin role on the server. The catalogue can import up to 25 validated products per file as hidden products; imports stop on the first uncertain result and require inspection before retry. A development photo upload flow uses private storage, with removal, quota enforcement and orphan reconciliation pending. Language preference persists in a cookie.

For what is complete, what is missing and the current pull-request plan, see [STATUS.md](STATUS.md). For setting the project up on new infrastructure, see [HANDOVER.md](HANDOVER.md).

### Conversation ingestion contract

Conversation records are real, but nothing produces them yet: there is no WhatsApp webhook or connector, and owners cannot create a conversation by hand. The only write path for customer messages is `POST /api/ingest/conversation`, protected by a server-only bearer secret:

```sh
# .env.local — generate a random value; never expose it to the browser
CONVERSATION_INGEST_SECRET=<random secret>

curl -X POST http://localhost:3000/api/ingest/conversation \
  -H "Authorization: Bearer $CONVERSATION_INGEST_SECRET" \
  -H "Content-Type: application/json" \
  -d '{"shopId":"<shop uuid>","customerPhone":"+923001234567","customerName":"Ayesha","message":"Is the black shirt available?","intent":"product","externalMessageId":"wamid.123"}'
```

The phone number must be the canonical `+92` form, `intent` is one of `product`, `delivery`, `order` or `other`, and `externalMessageId` is the caller's stable message id so retries are idempotent (optional, but without it a retry creates a second message). A replay returns `200` with `duplicate: true`; a new message returns `201`. The endpoint returns `401` for a wrong secret, `400` for an invalid payload, `413` above 16 KiB and `503` when the secret or Supabase key is missing. A tested call creates the thread, the first customer message and one activity-chart point; delete such test rows afterwards, since no seed data is kept.

### Orders

`/live/orders` lists real orders for the signed-in owner's shop with status filters and search. A new order is always created as a draft: the owner chooses catalogue variants and quantities, enters the customer name and phone, and may link an existing conversation. The database snapshots the product name, size, colour and unit price, and stores subtotal, delivery charge and total. Drafts do **not** reserve stock; a quantity above current stock is allowed but flagged in the form.

Confirming a draft is the only stock gate. `confirm_order_draft` locks the draft, deducts every line atomically and raises `insufficient_stock` if any line is short, which rolls back all deductions. Only drafts can be cancelled; cancellation leaves stock unchanged. There is no payment, shipping, returns/restocking or editing of confirmed orders. Order numbers start at `1001` and are assigned by the database. Direct table writes are revoked from authenticated users; creation, confirmation and cancellation run only through server-validated security-definer RPCs. The order migration has been applied to the hosted project; signed-in order-flow acceptance is still pending.

### Validation currently enforced
Every form field that reaches the database has a client-side schema and a matching server-side schema; forms use `noValidate` and show translated field errors instead of browser bubbles. Email length, names, passwords, prices, stock, variants, support messages, ticket status, conversation messages, order customer names, delivery charges, quantities, tenant ids and booleans are bounded and type-checked. Phone and business-phone fields accept Pakistani mobile and landline numbers only, in local or `+92` form with spaces, dashes, dots or brackets, and store the canonical `+923001234567` shape. Letters, wrong lengths and non-Pakistani country codes are rejected in `lib/phone.ts` and `lib/validation.ts`.

## Pending and not wired
These items are deliberately not implemented yet. Follow-ups stays a disabled “Coming soon” navigation entry with no route, and the Settings WhatsApp card is read-only; no simulated workflow stands in for them. The owner overview's conversation areas now show real records and an empty state, so there is no sample conversation content left to label.
- **WhatsApp:** no connection, sending or webhook. The ingestion endpoint can accept messages from a future connector, but nothing calls it in production.
- **AI replies:** no AI provider, prompt, reply generation or AI-derived metrics. Conversation and handover records exist, but a taken-over thread cannot be returned to AI.
- **Orders:** draft creation, confirmation, cancellation and stock deduction are implemented. There is no reservation, payment, shipping, returns/restocking, order editing, or order automation; confirmed and cancelled orders are final in this milestone.
- **Follow-ups and notifications:** no scheduled follow-ups, in-app notifications or outbound email. Provisioning does not send the initial password.
- **Conversation limits:** Sessions loads the 50 most recent threads and filters them in the browser. There is no server-side paging, archive, unread count, attachment, template or delivery-status support, no retention/redaction policy, and no outbound WhatsApp send. The customer-facing surface has no reply from the app.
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
[PRD](PRD.md) · [Architecture](ARCHITECTURE.md) · [Essentials](ARCHITECTURE-ESSENTIALS.md) · [Design](DESIGN.md) · [Decisions](DECISIONS.md) · [Status and PR plan](STATUS.md) · [Handover guide](HANDOVER.md) · [Frontend review](FRONTEND-REVIEW.md) · [Research](RESEARCH.md) · [Agent rules](AGENTS.md) · [Claude entry](CLAUDE.md)

## Dependencies and attribution
shadcn primitives were retrieved from the official shadcn-ui/ui new-york-v4 registry after the CLI registry endpoint failed in the build environment. Source imports were adapted locally; see SHADCN-LICENSE.md. Components use Radix direction context. Spreadsheet parsing uses lazy-loaded Papa Parse and ExcelJS (with a patched uuid override), is client-only, and rejects formula cells; production import security/limits and parser maintenance must be reviewed before accepting untrusted production files.

Deployment target remains Vercel. No deployment or merge is performed by this UI change.


## Database foundation (2026-10-28)
Supabase SQL architecture lives in `supabase/migrations/`; see [database guide](supabase/README.md) for exact run order, table relationships, security, provisioning and verification. The schema is applied to the hosted development project for the account, catalogue, support, shop-policy, admin shop-status and conversation flows; the order migration has been applied after review. AI reply generation, follow-ups, notifications and outbound WhatsApp remain deferred; Follow-ups stays a disabled navigation item.

## Development branch

`dev` is the shared integration and testing branch. Create focused branches from `dev`; new pull requests target `dev` by default, and changes to `main` follow a separate review. Existing stacked PRs retain their original bases for history.

For the current delivery push, the two milestone branches (`feat/real-conversations` and `feat/draft-orders`) are explicitly targeted to `main` at the maintainer's request, because `main` has never received the runtime work merged into `dev`. All three branches are pushed; the three superseded draft PRs (#4–#6) were closed unmerged on 2026-12-02. [STATUS.md](STATUS.md) records the branch map, the compare links and the review order.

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
