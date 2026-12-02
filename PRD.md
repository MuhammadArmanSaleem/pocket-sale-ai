# Product requirements

## Product and roles
PocketSales AI serves multiple independent clothing shops. Buyers message a shop through WhatsApp; they do not need a PocketSales account.
- Super admin creates owner logins and gives them to owners, views shop owners and handles their platform support queries.
- Owner can later change login details. Exact editable credentials and secure initial-delivery/reset flow remain unresolved.
- One shop per owner account for now; owner only, no staff accounts.
- Owner completes shop information and WhatsApp setup. No public self-registration.
- WhatsApp connection is required before access to the owner workspace. Disconnection returns the owner to the connection screen.

## Immediate scope: UI/UX
Implement login and owner setup screens; WhatsApp connection states; owner overview; catalogue; sessions interface; draft-order/follow-up screens; support requests; super admin owner directory and support inbox.
Flows without a backend show an explicit “Coming soon”, empty or unavailable state rather than sample data. Conversations, catalogue, orders, support, policies and shop details use real records. An interface control is not evidence of a working external service.
English and Urdu with RTL; mobile and desktop equally important. shadcn/ui, shared design tokens and Apple design guidance. Green/light styling remains provisional.

## Catalogue requirements
- Manual forms and Excel/CSV import.
- Product name, description, category, price, sizes, colours and exact quantity for each variant.
- Same price across variants or separate variant prices.
- Product visibility: owner can hide a saved product from customer-facing AI.
- One or multiple product photos.
- Import product records first; owner uploads photos separately afterward.
- Shop delivery and return policies.
Import templates, duplicate handling, photo limits, currency rules and error handling are still to be specified.

## Later agent scope from the source plan
Official WhatsApp Cloud API; catalogue-grounded Urdu/Roman Urdu/English replies; missing-detail collection; draft orders requiring seller confirmation; human handover; seller-reviewed follow-up queue; usage/cost tracking.
The owner has explicitly deferred agent behavior decisions. Stock reservation/deduction, cancellations, order edit rules, session rules and delivery automation are unresolved. Do not encode proposed answers as approved behavior.
Voice, payments, shipping integrations, multiple messaging channels and complex CRM are outside the initial source-plan scope.

## UI acceptance criteria
- Owner/admin screens are distinct; role comes from server-verified database access, never a client switcher.
- Real session routing sends unauthenticated visitors to `/auth-check`, owners to `/live` and admins to `/admin`; suspended owners see a suspension notice.
- Catalogue supports form states for variants, prices, stock, visibility and photo selection.
- Import flow shows upload, validation, outcome and a separate photo-upload step; accepted format details require agreement.
- Support flow shows owner request, admin reply and status, with empty/loading/error states.
- Unimplemented agent screens stay out of navigation until real data and actions exist.
- Urdu changes interface copy, document language/direction and mirrored layout; identifiers/phone numbers remain readable.
- Primary tasks are reachable on touch devices and desktop with keyboard support.
- No false connected, delivered, saved or AI-success claims.

## Open decisions
Subscription/usage limits, detailed admin account powers, initial credential delivery, password recovery, import conventions, product image constraints and all deferred agent rules.


## Implementation status: real account and dashboard flows
The account flow and two dashboards are real. `/auth-check` signs in through Supabase, `/entry` resolves `current_access`, and `/live` (owner) and `/admin` (admin) redirect unauthenticated or wrong-role visitors. Owner pages cover overview, catalogue, sessions, orders, support and settings; admin pages cover overview, owner provisioning and support, including shop suspend/reactivate. Overview metric cards and attention rows use RLS-scoped database records. Owner Sessions lists real customer threads with seller replies and take-over, and the overview's conversation chart and recent list read the same records; both show a real empty state until a message is ingested. Owner Orders creates real drafts, snapshots catalogue prices and confirms or cancels them; confirmation is the only path that deducts stock.
English/Urdu translations and server document direction are implemented. Mobile styles and navigation are implemented but full device/browser acceptance is not complete. Keyboard/portal behavior uses Radix primitives and still needs end-to-end acceptance.
Conversations are not typed by the owner and are not seeded: they enter only through the secret-protected `POST /api/ingest/conversation` contract, which no WhatsApp connector calls yet. Orders are created only from real catalogue variants; there is no reservation, payment, shipping or order automation, and only drafts can be cancelled. Not implemented: WhatsApp connection/sending, AI reply generation, follow-ups, notifications, password reset and MFA. Follow-ups appears as a disabled “Coming soon” navigation item with no route; no simulated counts stand in for it. The locale cookie is real preference storage; catalogue, support, policies, shop details, conversations and orders persist in Supabase.

Milestone 1 (conversations) and Milestone 2 (draft orders) are implemented on the local branches `feat/real-conversations` and `feat/draft-orders` and await review against `main`. Milestone 3 (follow-ups and persisted notifications) has not started, and WhatsApp transport and AI reply generation have no implementation, so assistant behaviour remains the largest open area. [STATUS.md](STATUS.md) records the branch map, verification evidence and the pull-request sequence; the README lists the behavioural limits of the shipped screens.

Every writable form field is validated on the client with a schema and again on the server before it reaches the database; forms use `noValidate` and translated inline errors rather than browser bubbles. Phone and business-phone accept Pakistani mobile and landline numbers only, in local or `+92` form with spaces, dashes, dots or brackets, and store canonical `+92` values. Letters, wrong lengths and non-Pakistani country codes are rejected. `shops.business_phone` still lacks a database `CHECK` constraint because an existing hosted record is not canonical; new saves are normalized in the application. See the README's "Pending and not wired" section for the remaining list.


## Database foundation (2026-10-28)
Supabase SQL architecture lives in `supabase/migrations/`; see [database guide](supabase/README.md) for exact run order, table relationships, security, provisioning and verification. The hosted development project has the account, catalogue, support, shop-policy, admin shop-status and conversation schema wired through RLS-scoped server clients. Customer messages reach `conversations` and `conversation_messages` only through the service-role ingestion contract; no WhatsApp connector calls it yet. The order migration has been applied to the hosted project after review. AI reply generation, outbound WhatsApp, follow-ups and notifications remain deferred, and Follow-ups stays disabled rather than backed by a simulated route.
