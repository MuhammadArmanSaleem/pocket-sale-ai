# Database foundation

This folder defines the database structure. The root route opens the Supabase account flow; `/admin` and `/live` provide development admin and owner features with server-verified roles. `/demo` redirects to account entry. Conversation records and the owner sessions page are implemented through a service-role ingestion contract, but no WhatsApp connector or AI reply generation exists. Orders use real transactional draft/confirm/cancel functions; their migration is applied to the hosted project, and signed-in order-flow acceptance testing is pending.

## Exact migration order

Run from repository root. Supabase CLI runs timestamped filenames in this order automatically:

1. `migrations/20261029105713_core_schema.sql` — tables, constraints, indexes, timestamps; application tables start with RLS enabled and client grants revoked.
2. `migrations/20261029105743_tenant_security.sql` — narrow client grants, owner isolation, admin directory/support access and support reply state updates.
3. `migrations/20261029105752_product_storage.sql` — private product-image bucket and object access policies.
4. `migrations/20261029105801_current_access.sql` — authenticated access lookup using trusted admin membership and shop status.
5. `migrations/20261029105817_atomic_product_create.sql` — atomic owner product and variant creation.
6. `migrations/20261029105826_atomic_support_ticket.sql` — atomic owner ticket and first-message creation.
7. `migrations/20261029105834_provision_owner_records.sql` — trusted-only owner profile, shop and initial policy transaction.
8. `migrations/20261029105917_remove_variant_safely.sql` — guarded variant removal RPC.
9. `migrations/20261029105950_enforce_variant_removal.sql` — removes direct owner DELETE and restricts removal to the checked function.
10. `migrations/20261029105959_add_variant_safely.sql` — owner-scoped variant creation with a per-product limit through the RPC.
11. `migrations/20261029110014_enforce_variant_limit.sql` — applies the limit to direct inserts as well.
12. `migrations/20261029110025_require_product_variant.sql` — rejects newly created products without variants at transaction end.
13. `migrations/20261030193450_admin_shop_status.sql` — admin-only security-definer RPC to suspend or reactivate a shop without granting table updates.
14. `migrations/20261031100000_support_ticket_number.sql` — immutable sequential support-ticket numbers, backfilled by creation order, plus sequence access for direct owner inserts.
15. `migrations/20261103090000_conversations.sql` — WhatsApp conversation threads and append-only messages, owner read/reply/handling policies, the service-role ingestion RPC and a seven-day owner activity function.
16. `migrations/20261103174917_order_drafts.sql` — order numbers, draft/confirmed/cancelled states, immutable item snapshots and totals, conversation link, revoked direct writes, and transactional create/confirm/cancel functions with atomic stock deduction.

Do not run a later file first. These are one-time forward migrations, not repeatedly executable scripts. Create changes with `npx supabase migration new descriptive_name`; never edit applied migration history. These versions match the hosted migration history after connector-based deployment on 2026-10-29, the admin shop-status migration on 2026-10-31, the support-ticket numbering migration on 2026-10-31 and the conversations migration on 2026-11-03; the SQL contents and ordering are unchanged. Migration 16 is applied to the hosted project as version `20261103174917`; local filename and hosted version match. Earlier local databases or other projects with the old timestamps have different migration history and must be reconciled deliberately before any migration push; do not blindly replay or reset them. No seed data or credentials are included.

## Run locally

Requires Docker and Supabase CLI; Node 22 is used by CI.

```sh
npm ci
npm run test:db
npx supabase start
npx supabase migration up --local
```

`start` initializes a fresh local stack using migrations; `migration up --local` applies any remaining local migrations. Check the selected project before using hosted commands. These instructions have not been exercised with Docker in the authoring environment.

For an explicitly selected hosted project, first configure its Auth settings to disable public signup (including email signup), then link and inspect the plan:

```sh
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push --dry-run
```

Review the plan and backup/restore arrangements before deliberately running `npx supabase db push`. All sixteen migrations, including the order migration, have been applied to project qeqfptszpsipnxcjgsxb; verify migration history before applying any future change. Local `config.toml` disables signup; migrations do not change hosted Auth settings. Never expose service-role/secret keys in the browser.

## Records and relationships

| Table | Purpose |
|---|---|
| `profiles` | Display name and en/ur preference, linked to Supabase Auth; no passwords or editable role |
| `shops` | One unique owner per shop, shop name/phone, active state, PKR |
| `shop_policies` | Delivery estimate/charge and returns text |
| `products` | Name, category, description, visibility |
| `product_variants` | Product size/colour, price and exact stock |
| `product_images` | Private object path, ordering and alt text |
| `order_drafts` / `order_draft_items` | Draft, confirmed and cancelled orders with immutable item snapshots, totals and an optional conversation link |
| `conversations` / `conversation_messages` | One thread per shop and customer phone, with append-only customer, AI, seller and system messages |
| `support_tickets` / `support_messages` | Owner requests and admin replies |
| `private.admin_users` | Trusted admin membership, outside exposed API schemas |

Child records carry `shop_id` and composite foreign keys so a variant, photo, order item or reply cannot reference another shop's parent. Variant combinations are unique per product after trimming and case-folding size/colour. Price must be positive; stock is a nonnegative integer. Money uses decimal columns. PKR is the current preview convention, not a finalized multi-currency design.

An owner can manage only their active shop's catalogue, policies, orders and support. They cannot change ownership, active state, author identity or admin membership. A disabled shop retains its own profile/shop directory read but loses catalogue/files/support access. Admin can read the owner directory and all support tickets, reply and change ticket status. Admin can suspend or reactivate a shop through `set_shop_active`, a security-definer function that checks `private.is_admin()` and is the only shop-update path. Admin receives no general customer-order or catalogue access. Trusted server credentials bypass RLS and require separate server authorization.

Owners hide products rather than hard-delete them. Unreferenced variants/images may be removed; variants referenced by an order are protected. Deleting an order is not exposed to owners. No account/shop deletion endpoint is defined. Product creation can use `create_product_with_variants`, which atomically creates a product and its variants and enforces a minimum variant count for that RPC. Direct table inserts are still allowed by existing grants, and edits and imports need their own transactional flows; import reconciliation remains unimplemented. `is_visible` is stored only; there is no buyer/public catalogue access yet.

## Provisioning (trusted backend work still pending)

1. Bootstrap an admin Auth account using Supabase's administrative tools. Insert its profile and `private.admin_users` membership using trusted database administration. Do not store passwords in SQL or create role assignments from `user_metadata`.
2. An authorized server uses the Auth Admin API to create an owner identity. In one database transaction insert its profile, shop and initial shop policies. Owner identity is unique on shops.
3. Handle Auth creation vs database-transaction failure explicitly: retry safely or remove the unused Auth identity. Auth and database writes are not a shared transaction. Never leave a successful-looking partial provisioning response.
4. Secure credential delivery, password reset/change and owner-management endpoints remain to be implemented. No public signup or client-side admin-provisioning access is granted.

## Photos

Private bucket: `product-images`. Object name: `<shop UUID>/<product UUID>/<unique filename>`. Upload using the Storage API, then save metadata. Paths must point into an existing product belonging to the authenticated owner. Reads require authentication or a short-lived signed URL obtained through authorized Storage access. Do not persist signed URLs as image identities.

JPEG/PNG/WebP and 5 MiB per object match provisional UI limits. The six-photo UI cap is **not** enforced by this migration and remains a product decision. Neither MIME allowlists nor path rules inspect file content; validation/scanning belongs in the later upload flow. Metadata does not prove the object exists. Upload/metadata failures need compensating cleanup. Removing metadata does not delete a stored object: use Storage API deletion and reconcile orphans; never delete from `storage.objects` with raw SQL. No public image bucket or admin file access is added.

The development owner page uploads a selected image using the owner's session, checks its first bytes in the browser, writes metadata and displays short-lived signed URLs. The UI limits photo selection to six but this is not a database-enforced or concurrency-safe quota. Browser checks can be bypassed and are not full content inspection or malware scanning. A definite metadata rejection triggers object cleanup; uncertain upload, metadata or cleanup results require manual review. Image removal and orphan reconciliation are not implemented. Hosted upload, tenant-isolation and signed-URL acceptance tests remain pending.

## Orders and support behavior

Order creation runs through `create_order_draft`, which derives product name, size, colour and unit price from the owner's catalogue, stores those snapshots and computes subtotal, delivery charge and total. Drafts do not reserve, deduct or validate available stock, so a quantity may exceed stock; the form warns the owner but still lets the draft be saved. Order numbers come from a global owned sequence starting at `1001`. The optional conversation link must belong to the same shop.

`confirm_order_draft` locks the draft and deducts every line with a conditional `stock_quantity >= quantity` update, ordered by variant id to reduce concurrent deadlocks. If any line is short it raises `insufficient_stock`, which rolls back all deductions and leaves the draft unchanged. `cancel_order_draft` only accepts drafts and leaves stock unchanged. Direct `INSERT`, `UPDATE` and `DELETE` on both order tables are revoked from `authenticated`; owners read them through RLS and write only through these functions. There is no reservation, payment, shipping, order editing, restocking, confirmed-order cancellation or automation, and no owner-facing delete.

Support messages are append-only. A successful admin reply sets the ticket to `waiting`; an owner reply sets it to `open`, including reopening a resolved ticket. Admin can mark a ticket `resolved`. The trigger makes reply and status change atomic and verifies author/role. `create_support_ticket` creates the ticket and first message in one transaction. Every ticket has a unique, immutable `ticket_number` assigned from a sequence; existing rows were numbered by creation order. These semantics follow the preview and can be revised in a new migration.

## Conversations and ingestion

Customer conversations enter only through `public.ingest_conversation_message`, which is executable by `service_role` alone; owners have no insert path for conversations and no customer rows are seeded. `app/api/ingest/conversation/route.ts` is the only caller today: it requires a bearer `CONVERSATION_INGEST_SECRET`, rejects bodies over 16 KiB, validates a canonical `+92` phone number, intent and message length, then calls the RPC with the server-only key. The future WhatsApp connector must use the same contract instead of writing tables directly. Responses are `201` for a new message, `200` with `duplicate: true` for a replayed `externalMessageId`, `400` for invalid payloads, `401` for a bad secret, `413` for oversized bodies, and `503` when the endpoint is not configured.

A thread is unique per `(shop_id, customer_phone)`. An incoming customer message reopens a closed thread, updates the stored name only when a non-empty name is supplied, updates the intent and moves `last_message_at`. Messages are append-only: authenticated users receive `SELECT` and seller-only `INSERT`, with no update or delete grant. A seller reply must carry `author_user_id = auth.uid()`; the trigger sets the thread to `seller` handling and reopens it. Owners may update only `handling` and `status`. `owner_conversation_activity(uuid)` returns message counts per UTC day for the last seven days and requires an active owned shop.

No AI reply generation, outbound WhatsApp send, AI handover-back action or payment exists. “Resume AI” is not rendered because no AI worker is connected; a thread stays seller-handled once taken over. There is no message retention, redaction or attachment support.

## Verification and limits

`npm run test:db` applies every SQL file, in order, to fresh embedded PostgreSQL (PGlite) with minimal Auth/Storage test tables. It checks RLS, privileges, constraints, cross-shop access, role spoofing, support transitions, storage paths, suspended shops, admin shop-status authorization, conversation idempotency and tenant isolation, seller reply authorship, append-only messages, order number allocation, price/total snapshots, confirmation stock deduction and rollback, cancellation, duplicate-line rejection and order tenant isolation. CI runs it alongside existing application checks. Test identities are generated fixtures, never production records.

This is not a hosted Supabase acceptance test: Auth issuance, PostgREST column grants, signed URLs, Storage uploads/content limits, Docker startup and concurrent writes still need end-to-end testing against a disposable Supabase project. The hosted schema covers the account, catalogue, support, policy, conversation and order flows, but real signed-in browser/device acceptance remains pending.

References reviewed: [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [Storage access](https://supabase.com/docs/guides/storage/security/access-control), [local migrations](https://supabase.com/docs/guides/local-development/overview), [changelog](https://supabase.com/changelog). Schema avoids optional extensions and user-editable JWT role claims.

## SSR authentication foundation (development only)

Copy `.env.example` to `.env.local` and set the project's public URL and publishable key. Do not commit `.env.local` or put secret/service-role keys in public variables. `/auth-check` signs in via Supabase Auth; `/entry` verifies roles before routing to `/live` (owner) or `/admin` (admin). Next.js proxy refreshes session cookies. Each dashboard layout and page independently checks access before loading data.

Before production: disable hosted public signup, provision trusted users, add rate limits, MFA and reset flows, test real authenticated sessions and tenant isolation across browsers/devices, and review the security advisor warnings. The current role and shop-status checks are server-verified and RLS-scoped, but no browser/device acceptance has been recorded for the dashboards.

## Password change (work in progress)

The authenticated account page checks the current password with a separate, non-persisted Auth client and revokes that verification session before updating the current session. The application currently requires a minimum of 12 characters and maximum 72 UTF-8 bytes for new passwords; hosted Auth policy may be stricter. Configure hosted current-password and secure-password-change settings deliberately. Email nonce reauthentication, password reset, distributed rate limiting and MFA are not implemented by this path. Actual Auth behaviour has not been integration-tested.

The `provision_owner_records` RPC is service-role-only and creates profile, shop and initial policy atomically. The development admin form first verifies the caller's server-side admin membership, then creates a confirmed Auth identity and calls this RPC using `SUPABASE_SECRET_KEY` on the server. No invitation is sent: the administrator must verify the email and deliver the initial password securely. The owner can change their password on the account page. Do not expose the secret key or use this flow before configuring server secrets, disabling public signup, and testing against a disposable project.

Auth and database writes are not one transaction. If the operation cannot be confirmed, the form stops retries and asks for manual review. An administrator must inspect the Auth user and shop records (using the displayed user ID when available) before recovery; do not blindly delete or retry because a lost response could hide a successful transaction. No automatic reconciliation, password reset, forced password rotation or distributed rate limit is implemented. Hosted acceptance tests are still required.

The `remove_product_variant` RPC checks owner scope, locks the parent product, prevents deleting the last variant through the RPC and checks the variant version. Draft-referenced variants remain protected by foreign keys. Authenticated direct table DELETE is revoked by migration 9; a checked security-definer function in the private schema performs removal after verifying the authenticated owner and active shop. Migration 12 adds a deferred check for newly inserted products, allowing the first variants to be inserted in the same transaction. Existing products are not retroactively checked. Concurrent requests and hosted security advisors have not yet been tested.

The `add_product_variant` RPC locks the product and enforces a 100-variant limit for calls through that RPC. A trigger also checks direct inserts and locks the parent product. Hosted and concurrent behaviour remain unverified.

The work-in-progress owner catalogue uses offset pagination of 20 products, bounded to 10,000 pages. Ordering is by creation time and ID; concurrent inserts can shift items between pages. Name search is case-insensitive and retains its query when paging; SQL pattern characters can act as wildcards. Keyset pagination and hosted performance verification remain pending.
