# Decision log

Preserve numbered entries; supersede explicitly rather than rewriting history. Record concise engineering rationale, not private reasoning or chat transcripts.

## ADR-001 — Adopt documentation-first development
- Status: Implemented in this documentation branch.
- Context: Contributors need shared requirements before dashboard work.
- Decision: PRD, architecture summary/detail, design guide, research notes and shared agent instructions, followed by focused implementation PRs.
- Rationale: Keeps current state, requirements and unresolved choices distinguishable.
- Alternatives: Begin feature implementation without a shared specification.
- Consequences: Maintain docs with material changes; main stays unchanged until reviewed merge.
- Evidence: Baseline repository and trading-agent workflow inspected; this PR is documentation only.
- Revisit when: Documentation boundaries become duplicated or unclear.

## ADR-002 — Centralize definitions and prohibit TypeScript any
- Status: Confirmed contributor rule; code modules/lint enforcement not implemented.
- Context: Shared definitions must not be scattered across components.
- Decision: Separate lib/constants.ts, lib/types.ts and lib/data.ts; import definitions where used. No explicit/implicit any or assertion/suppression workarounds.
- Rationale: Consistent reuse and type checking.
- Alternatives: Inline duplicate configuration; one mixed central file.
- Consequences: Keep runtime/derived state separate; prevent circular imports.
- Evidence: Recorded in AGENTS.md and architecture; no application checks run.
- Revisit when: Central modules require a reviewed organization change.

## ADR-003 — Shared UI system with bilingual responsive design
- Status: Confirmed direction; implementation pending.
- Context: Dashboard UI comes before agent behavior.
- Decision: shadcn/ui, central semantic tokens, Apple design guidance, provisional green/light, English/Urdu RTL, equal mobile/desktop priority.
- Rationale: Reuse primitives and provide a consistent accessible experience.
- Alternatives: Custom primitive HTML implementation; desktop-only or English-only UI.
- Consequences: Requires localization, RTL and mobile verification; final visual values remain open.
- Evidence: DESIGN.md defines the contract; no shadcn dependencies added.
- Revisit when: Design review identifies needed changes.

## ADR-004 — Admin-provisioned single-shop owner access
- Status: Confirmed requirement; implementation pending.
- Context: Platform serves multiple independent shop owners.
- Decision: Super admin creates logins; owners complete setup and may later change login details. One shop/owner, no staff. Required WhatsApp connection gates owner workspace; disconnect returns to connection setup.
- Rationale: Matches agreed initial access flow.
- Alternatives: Public owner signup; multiple shops/staff; disconnected workspace access.
- Consequences: Secure provisioning/reset details remain open. Super admin support access is separate from owner connection gating.
- Evidence: Captured in PRD.md; no real login or authorization exists.
- Revisit when: Client changes account or connectivity requirements.

## New entry template
- Status: Proposed / Confirmed requirement / Implemented / Superseded.
- Context:
- Decision:
- Rationale:
- Alternatives:
- Consequences:
- Evidence:
- Revisit when:

## ADR-005 — Central next-intl locale and shadcn direction
- Status: Selected implementation approach; not installed or implemented.
- Context: English/Urdu need shared translations and consistent RTL rather than scattered client state.
- Decision: next-intl hooks/server helpers with NextIntlClientProvider; one validated server locale sets document lang/dir and shadcn DirectionProvider. Persist preference using a locale cookie without requiring localized route prefixes.
- Rationale: Reuse a Next.js translation layer while treating direction as a layout and primitive concern, not a translation side effect.
- Alternatives: Handwritten translation hook with duplicated locale state; client-only dir toggles; immediate locale-prefixed route migration.
- Consequences: Central locale definitions and typed message keys; logical CSS, bidi isolation and portal verification remain necessary. Switching must preserve route and unsaved work. Dependency compatibility still requires implementation checks.
- Evidence: Official next-intl server/client configuration guidance and shadcn RTL/Next.js guidance reviewed on 2026-10-28; see DESIGN.md references. Runtime behavior is unverified.
- Revisit when: Public localized URLs or another preference persistence requirement is introduced.


## ADR-006 — Deliver an explicitly simulated dashboard before service integrations
- Status: UI implemented; browser acceptance pending.
- Context: Dashboard/UI comes before agent integration and real accounts.
- Decision: Build shadcn/Radix UI with typed central definitions, in-memory preview records, owner connection gating and admin support; keep order automation deferred. Add next-intl locale cookie and shared document/primitive direction.
- Rationale: Review actual components and flows without inventing service access or business behavior.
- Alternatives: Extend standalone custom HTML; silently connect services; present fake authentication as production.
- Consequences: Reload resets preview records; no production isolation or notifications. Import limits (500 rows/2 MB; 6 photos/5 MB each) are explicit provisional preview choices. Final import policies remain unresolved.
- Evidence: See PR verification. Six focused import-validation cases were added. Managed browser preview failed; no successful browser acceptance claimed.
- Revisit when: UI review is complete and backend/auth/integration requirements are ready.

## ADR-007 — Standard dynamic locale rendering and official shadcn source fallback
- Status: Implemented.
- Context: Request-time locale requires dynamic rendering; starter experimental cache/agent flags are unnecessary. shadcn CLI registry access failed in the build environment.
- Decision: Remove experimental starter flags, use Tailwind PostCSS and standard Next.js dynamic route rendering. Retrieve Radix shadcn source from its official registry repository and preserve its MIT license.
- Rationale: Keep the chosen framework/component system with verified build compatibility.
- Alternatives: Rebuild primitives; change hosting/framework; retain experimental root cache behavior.
- Consequences: No dependency on the CLI registry at runtime. Revisit source components with future shadcn updates. Real device/RTL checks still required.
- Evidence: Production compilation and type checks succeeded during implementation; final outcomes recorded in PR.
- Revisit when: Framework caching or component generation requirements change.

## ADR-008 — Replace vulnerable spreadsheet parser and repair preview state
- Status: Implemented; browser acceptance pending.
- Context: Review found xlsx advisories, policy success without retained state, stale import previews, incomplete RTL styles and unfiltered shop support navigation.
- Decision: Use lazy Papa Parse/ExcelJS readers, override ExcelJS uuid to patched 11.x, reject complex/formula cells, retain policies in workspace state, filter support by selected shop, and reset/invalidate import reads on dismissal. Make primitive directional styles explicit and raise shared button targets to 44px minimum.
- Rationale: Fix concrete review failures while keeping the UI-only scope and central definitions.
- Alternatives: Keep vulnerable xlsx; label non-persisted policy edits as saved; assume direction context rewrites CSS.
- Consequences: Spreadsheet dependencies are larger but lazy-loaded. Production import policy/security remains separate. Next config uses native ESM (.mjs) to avoid TS-config runtime transpilation failure observed in preview.
- Evidence: 10 tests, strict type checking, lint and production build pass; audit reports zero vulnerabilities. FRONTEND-REVIEW.md distinguishes source checks from unverified browser/device checks.
- Revisit when: Real import processing or backend services are integrated; dependency advisories or bundle measurements change.


## ADR-009 — Isolated Supabase database foundation before integrations
- Status: SQL implemented; hosted deployment and UI integration pending.
- Context: Build the data structure before AI or WhatsApp and keep migrations ordered in one folder.
- Decision: Three CLI-generated forward migrations in supabase/migrations, with explicit order in supabase/README.md. Use one shop per owner, composite shop-scoped foreign keys, RLS plus narrow column grants, private admin membership and private product storage. Admin has directory/support access, not general owner catalogue/customer data access. Store draft orders only; do not mutate stock through orders.
- Rationale: Establish tenant boundaries and validation without inventing agent or fulfilment rules.
- Alternatives: Client-only filtering, JWT user_metadata roles, public image bucket, premature order automation.
- Consequences: Provisioning and upload cleanup need trusted server flows; SQL does not itself wire UI/Auth APIs. PKR/photo limits remain provisional. Reply insertion atomically reopens owner tickets or marks admin replies waiting.
- Evidence: Embedded PostgreSQL migration/security tests and official Supabase RLS/Storage guidance; exact limitations and commands in supabase/README.md. No hosted project was modified.
- Revisit when: Credential lifecycle, final currency/image requirements, staff/multi-shop needs or order confirmation rules are approved.

## ADR-010 — Development owner provisioning with explicit partial-failure handling
- Status: Implemented for development; hosted acceptance and credential-delivery workflow pending.
- Context: An administrator needs to create an owner and shop, but Supabase Auth creation and the database transaction cannot be committed together.
- Decision: Verify administrator membership on each server action, create the Auth identity with a manually supplied initial password, and create application records through the service-only RPC. If either result is uncertain, stop retries and require manual inspection; do not automatically delete an identity after a potentially committed transaction. The administrator verifies email ownership and delivers credentials securely outside the app.
- Rationale: Prevent role spoofing and avoid making an uncertain cross-service failure worse by retrying or deleting records blindly.
- Alternatives: Public signup; automatic identity deletion; email invitation without a complete invitation acceptance flow.
- Consequences: Requires a server-only Supabase secret and manual recovery for partial failures. Password rotation, secure automated delivery, distributed rate limiting and hosted Auth testing remain outstanding. This is not production-ready.
- Evidence: Input and orchestration tests cover successful creation and ambiguous failures; embedded database tests cover RPC privileges. Hosted Auth and real browser testing are pending.
- Revisit when: A verified invitation/credential-delivery flow and idempotent reconciliation are implemented.

## ADR-011 — Development product photo upload
- Status: Implemented for development; hosted and browser acceptance pending.
- Context: Owners need photos, while the existing private bucket and metadata table are separate services without a shared transaction.
- Decision: Upload with the owner's session to an owner/product-scoped private path, then insert metadata. Display via five-minute signed URLs. Clean up the uploaded object only for a definite metadata rejection; stop and request inspection on ambiguous results. The existing six-image cap is a UI limit only.
- Rationale: Preserve existing RLS boundaries and avoid deleting a file if metadata may have committed after a lost response.
- Alternatives: Public image bucket; service-role uploads; automatic retry or deletion after uncertain failures.
- Consequences: Upload may leave an orphan after an uncertain outcome; delete, reconciliation, enforced quotas, full file scanning and hosted verification remain pending. Signed URLs remain valid until expiry.
- Evidence: File signature and size tests; existing database policy tests. Browser, Storage API and cross-tenant checks still need hosted tests.
- Revisit when: Image deletion, orphan reconciliation and server-enforced quotas are implemented.

## ADR-012 — Restore the split sign-in screen on the real auth page
- Status: Implemented; browser, mobile, RTL and live-credential acceptance pending.
- Context: Routing sent the real account flow to /entry and /auth-check, which left the polished preview entry design orphaned inside the unused Workspace preview component. The bare replacement lost the brand header, language placement and split layout. Sign-in also threw NEXT_REDIRECT inside a Formik submit, producing a misleading unhandled-submit warning.
- Decision: Rebuild /auth-check with the shared Brand header, language selector and two-column card layout; keep Supabase password sign-in and the existing access check. The sign-in action returns a typed result and the client navigates to /entry. Remove sample prefills, demo notices and role switching; the role is read from current_access.
- Rationale: One real authentication path with the approved visual direction, inline errors and predictable feedback without redirect-through-Formik noise.
- Alternatives: Keep the bare form; restore the preview Workspace screen; keep redirect() in the action and ignore the warning; keep a role switcher in production authentication.
- Consequences: /auth-check stays the unauthenticated URL and root still routes through /entry. Successful sign-in still requires an admin-provisioned account.
- Evidence: Type checking passes; lint is clean, including the formerly in-progress lib/supabase/services.ts after its untyped rows were narrowed.
- Revisit when: Sign-in moves to a dedicated route, adds password reset or MFA, or the auth screen is redesigned.

## ADR-013 — Replace the preview dashboards with real role-scoped workspaces
- Status: Implemented; signed-in visual, mobile and Urdu acceptance pending credentials.
- Context: `/live` and `/admin` had become bare utility pages, while the polished split dashboards existed only in the unrouted `components/workspace.tsx` sample-data workspace. The product needs the approved shell with real data and actions behind the existing Supabase auth and `current_access` RBAC.
- Decision: Build one shared `components/dashboard-shell.tsx` and route the real pages behind it: owner `/live`, `/live/catalogue`, `/live/support`, `/live/settings`; admin `/admin`, `/admin/owners`, `/admin/support`. Overview cards and lists use RLS-scoped counts and records from `lib/supabase/overview.ts`. Unimplemented AI sessions, draft orders and follow-ups are removed from navigation. Add real shop-details saving and owner password change in settings. Add a security-definer `public.set_shop_active(uuid, boolean)` RPC so admins can suspend/reactivate shops while keeping catalogue data under RLS.
- Rationale: Preserve the approved visual direction without simulating metrics, and keep one authorization path. Suspension needs elevated access because `authenticated` has no update grant on `shops`; the function checks `private.is_admin()` and exposes no shop data.
- Alternatives: Keep the preview workspace and label it; keep the bare pages; show cards for unimplemented conversation/AI metrics; allow admin direct updates to `shops`.
- Consequences: Dashboard figures cover only implemented records, so the overview differs from the old sample layout. Low stock uses the provisional `LOW_STOCK_THRESHOLD = 5`. Admins can suspend shops, but cannot read catalogue/order data. The new RPC is callable by any authenticated user and rejects non-admins inside the function, which appears as an expected security-advisor warning. Signed-in acceptance still requires provisioned owner and admin test accounts.
- Evidence: `npm run typecheck`, `npm run lint`, `npm test` (39 passing), `npm run test:db` (93 checks), and `npm run build` pass. Unauthenticated HTTP checks redirect every dashboard route to `/auth-check`; `/auth-check` renders `lang="en" dir="ltr"` and `lang="ur" dir="rtl"` from the locale cookie. The migration was applied to the hosted development project and the function verified as security definer with execute limited to authenticated.
- Revisit when: AI/session/order screens get real backends, low-stock policy is approved, admin needs more shop-lifecycle powers, or suspension needs audit history and owner notification.

## ADR-014 — Accept and normalize Pakistani phone numbers only
- Status: Implemented; hosted existing record still needs a reviewed normalization before a database constraint.
- Context: Phone and business-phone used a generic `^\+?[0-9]{7,15}$` check. It rejected letters but accepted arbitrary international numbers and did not control storage, so one shop could be saved in several shapes and the hosted development shop already holds a non-canonical value. The product serves Pakistani shops, and the owner and super-admin forms need clear, consistent feedback.
- Decision: Add `lib/phone.ts` as the single normalizer. It accepts Pakistani mobile (`03xx…`, `3xx…`, `+923xx…`) and landline (`0xx…`, `+92xx…`) numbers with spaces, dashes, dots, brackets or a `0092` prefix, and returns the canonical `+92…` form. `lib/validation.ts` applies it to `ownerProvisionSchema` and `shopDetailsSchema`; server actions normalize again before writing. Provision and shop-details forms use `inputMode="tel"`, a Pakistani example placeholder, a bilingual hint and translated field errors. Letters, wrong lengths and non-Pakistani country codes are rejected.
- Rationale: One validated shape for storage while keeping local typing habits, with no new dependency. Client and server share the same rules, so bypassing the form does not bypass validation.
- Alternatives: Keep the generic 7–15 digit rule; add `libphonenumber-js` for multi-country support; add an immediate database `CHECK`; force users to type the strict `+92` form.
- Consequences: Only Pakistani numbers can be saved through the app. The hosted shop's existing phone may show as invalid until the owner enters a valid number; saves are blocked until then, which is intentional. No database constraint is added yet because it would block admin shop updates that do not touch the phone. `previewOwnerSchema`, used only by the legacy unrouted workspace, still omits the phone field.
- Evidence: `npm run typecheck`, `npm run lint`, `npm test` (44 passing, including new `tests/phone.test.mjs`), `npm run test:db` (93 checks) and `npm run build` pass.
- Revisit when: Existing rows are normalized and a database `CHECK` is safe, stores outside Pakistan are supported, or phone numbers need E.164 plus a display form.

## ADR-015 — Give support tickets stable sequential numbers
- Status: Implemented and applied to the hosted development project.
- Context: The admin inbox showed a reference built from the first six characters of the ticket UUID (for example `#DB0E9C`). It changed per ticket, looked randomly assigned and did not match the preview's short numeric references (`#100`, `#101`). It was also not useful for sorting or quoting to an owner.
- Decision: Add `support_tickets.ticket_number`, a unique, non-null `bigint` assigned from a dedicated owned sequence. Existing rows are backfilled by `created_at, id`; new rows take the next sequence value. Admin and owner support queries select the number, both parsers require it, and the UI renders `#N`. Authenticated and service roles receive sequence `USAGE` so direct owner inserts that omit the number still succeed.
- Rationale: A stable, human-readable reference that is real database state rather than a derived random-looking string. Global numbering also gives a deterministic creation order.
- Alternatives: Keep the UUID-prefix display; derive a reference from the timestamp; use client-side row numbers that change with filters; show no reference at all; use per-shop numbering.
- Consequences: Numbers are global across shops, are not reused, and can have gaps when an insert fails because sequence values are non-transactional. The hosted existing ticket became `#1` and the next ticket will be `#2`. Any future ticket-creation path must omit `ticket_number` or use the default.
- Evidence: `supabase/migrations/20261031100000_support_ticket_number.sql` applied successfully; `npm run test:db` now passes 96 checks, including sequential numbers and uniqueness; `npm run typecheck`, `npm run lint`, `npm test` (44 passing) and `npm run build` pass. The hosted verification returned ticket `#1` for “Pre Engineering” with the owned sequence and authenticated `USAGE`.
- Revisit when: Support needs per-shop numbering, prefixed references, numbers exposed in notifications, or ticket migration across environments.

## ADR-016 — Development-only owner design login shortcut
- Status: Implemented as a local design-review aid; not production authentication.
- Context: The owner dashboard needs visual and workflow review, but signing in requires an admin-provisioned account. The WhatsApp connection is not implemented, and the existing hosted development owner already has real shop data. A fake UI preview would not exercise RLS, shop scoping or owner actions, and a hardcoded password would be unsafe.
- Decision: Add an optional `/auth-check` button, visible only when `ENABLE_DEV_OWNER_LOGIN=true`, `DEV_OWNER_EMAIL` is set, required Supabase variables exist, and `NODE_ENV` is exactly `development`. A server action uses the service-role key to generate a Supabase magic-link token for that email, verifies it with the normal SSR client, and returns the browser to the real `/entry` flow. The service key, email and token stay server-side; no password is stored or changed.
- Rationale: The shortcut creates a real session, so the owner sees the real shop, real RLS rules and working actions. It is isolated to local development and fails closed when the flag or environment is missing.
- Alternatives: Hardcoded or shared owner password; fake `getAccountAccess` and sample data; routing the unrouted `components/workspace.tsx` preview; environment email/password with `signInWithPassword`; a separate seeded dev shop.
- Consequences: Anyone with access to a running instance where the flag is enabled could enter as the configured owner. Edits and support replies during review write to the hosted development shop. The flag must never be enabled in a shared deployment, and `NODE_ENV=production` (or any value other than `development`) hard-disables it. A separate dev shop remains the safer option for destructive testing.
- Evidence: `lib/dev-owner-login.ts`, `app/auth-check/actions.ts`, `app/auth-check/dev-owner-login.tsx` and the conditional in `app/auth-check/page.tsx`; `npm run typecheck`, `npm run lint`, `npm test` and `npm run build` pass.
- Revisit when: A dedicated staging test owner/shop exists, authenticated design review is no longer needed, or this shortcut must be removed before production release.

## ADR-017 — Owner support uses a filterable master–detail inbox
- Status: Implemented in the owner workspace.
- Context: The real owner support page rendered an inline create form followed by every ticket with its own reply form. The preview keeps one New-query action, status filters and a list/detail split, which is easier to scan and keeps one reply composer visible at a time.
- Decision: Replace the stacked page with the preview layout: a header New-query dialog, View all / Open / Waiting for owner / Resolved filters, a `chat-grid` ticket list and a single conversation pane with a read-only status pill and one single-line reply composer. View all includes every status, unlike the admin inbox. The list omits the shop name because an owner has one shop. Mobile shows one pane at a time with a back button. `create_support_ticket` already returns the new ticket id, so the create action now returns it and the new query is selected immediately.
- Rationale: Matches the agreed preview workflow without weakening real data, RLS or validation. Keeping resolved tickets under View all gives the owner a complete history; the Resolved tab remains available for focused review. The single composer removes duplicated forms and makes the selected conversation unambiguous.
- Alternatives: Keep the stacked forms; exclude resolved from View all like the admin inbox; keep the shop-name line for literal preview parity; allow the owner to change status (not permitted by the current database rules).
- Consequences: Filters run client-side over the current 50-ticket query. A reply changes the ticket to `open` through the existing trigger, so a ticket may leave the Waiting tab while its conversation stays open. Selecting a newly created query depends on the server refresh completing; until then the pane shows the empty prompt.
- Evidence: `app/live/support/page.tsx`, `owner-support.tsx`, `new-support-query-dialog.tsx`, `support-reply-composer.tsx`, `app/live/actions.ts` and `lib/supabase/support.ts`; signed-in HTML checks returned ticket `#1`, the filter labels and the empty prompt in English and Urdu RTL; `npm run typecheck`, `npm run lint`, `npm test` (45 passing) and `npm run build` pass.
- Revisit when: Owners need a longer ticket history or server-side filters, owners should resolve their own tickets, or tickets gain per-shop names in a multi-shop owner view.

## ADR-018 — Keep the real owner settings sections in the preview card layout
- Status: Implemented in the owner workspace.
- Context: The old preview settings screen showed a simulated login form and a simulated WhatsApp connection. The real settings page already had shop details, policies and password with working validation and actions, but the cards were stacked with inconsistent widths and the password heading sat outside its card.
- Decision: Keep the three real sections. On large screens, place shop details and password side by side, make policies full width below them and show a read-only WhatsApp “Coming soon” card last. Policies stay editable in both Settings and Catalogue through the same form and action. The password card keeps the real current/new/confirm form with a card heading and helper line. Do not add editable email or any connect/disconnect control.
- Rationale: Owners keep working controls while the page follows the preview’s card language. A read-only WhatsApp card states the limitation without implying a connection exists. Keeping policies in both places avoids hiding a working setting without inventing a new restriction.
- Alternatives: Copy the preview’s login and WhatsApp cards; use three stacked cards; use tabs; remove policies from one location; hide WhatsApp entirely.
- Consequences: The same policy record has two edit entry points, so both forms must stay in sync if the schema changes. The WhatsApp card is informational only and must not be mistaken for implemented messaging. The password card is taller than shop details, so the grid may leave blank space in the shorter card.
- Evidence: `app/live/settings/page.tsx`, `app/live/policy-form.tsx`, `app/account/password-form.tsx`, `messages/en.ts` and `messages/ur.ts`; signed-in HTML checks found the shop-detail, password and policy fields, the WhatsApp card and the two-column classes, with no preview-only buttons, in English and Urdu RTL; `npm run typecheck`, `npm run lint`, `npm test` (45 passing) and `npm run build` pass.
- Revisit when: WhatsApp connection or owner email changes are implemented, the settings page gains more sections, or policies should be managed from one place only.

## ADR-019 — Owner overview follows the preview while keeping real metrics
- Status: Implemented in the owner workspace. The sample conversation areas were replaced by real records in ADR-021; the disabled Orders item was replaced by ADR-023.
- Context: The preview overview leads with conversation/AI metrics, a conversation chart and recent conversations. The real shop has no WhatsApp or session records yet, so those values cannot be real. The page also used a Catalogue status card and recent products instead of the preview structure, and “Add product” stopped on the Catalogue page without opening the form.
- Decision: Keep four real metric cards: Active products, Hidden products, Low-stock variants and Open queries, each with a short caption derived from the database. Use the preview’s Conversation activity card and Recent conversations list as visibly labelled sample placeholders, with “Sample” badges and explanatory notes, until WhatsApp and sessions are implemented. Keep the real Needs-your-attention rows. Point the overview Add-product action to `/live/catalogue?add=1`, where Catalogue opens the Add-product dialog and clears the query when the dialog closes. Show AI sessions, Draft orders and Follow-ups in the owner navigation as disabled “Coming soon” items with no routes; keep the role switcher, preview banner and Exit preview out.
- Rationale: Owners see the intended information hierarchy without simulated numbers being mistaken for live data. Existing database-backed metrics and support/catalogue actions remain authoritative. A deep link removes an extra click while leaving Catalogue as the single place that owns product creation.
- Alternatives: Build real conversation metrics from support tickets; remove the conversation cards; keep recent products; make the overview button navigate without opening the dialog; omit deferred navigation entirely; keep the old Catalogue status card.
- Consequences: The overview intentionally contains sample conversation content, so it must stay clearly labelled and documented until replaced. The disabled navigation items need labels and must never become clickable before their routes exist. Closing the Add-product dialog rewrites the URL, which removes `add=1` but preserves page, search and status.
- Evidence: `app/live/page.tsx`, `app/live/catalogue/page.tsx`, `app/live/catalogue/catalogue-actions.tsx`, `components/dashboard-shell.tsx`, `lib/data.ts`, `lib/types.ts`, `messages/en.ts` and `messages/ur.ts`; `npm run typecheck`, `npm run lint`, `npm test` and `npm run build` pass; signed-in HTML checks cover English and Urdu RTL.
- Revisit when: WhatsApp or session records exist, real conversation analytics replace the sample areas, deferred routes are implemented, or product creation moves out of the Catalogue dialog.

## ADR-020 — Store customer conversations as append-only threads fed by a service-role ingestion contract
- Status: Implemented and applied to the hosted development project. No WhatsApp connector and no AI reply generation.
- Context: Milestone 1 needs real conversation data before AI, draft orders or follow-ups can be built. The dashboard previously showed labelled sample conversation content because no store existed. Owners must not invent customer messages, and WhatsApp is the eventual source, so the write path must be callable by a server integration rather than the browser.
- Decision: Add `conversations` (one thread per shop and canonical customer phone, with status, handling, intent and last-message time) and `conversation_messages` (append-only customer, AI, seller and system rows). Authenticated owners receive `SELECT` on their active shop's rows, seller-only `INSERT` on messages, and `UPDATE` limited to `handling` and `status`; all other client grants stay revoked. A trigger requires a seller message author to equal `auth.uid()`, marks the thread seller-handled and reopens it. Customer messages and AI/system messages can only be written through `public.ingest_conversation_message`, a security-definer RPC granted to `service_role` alone. It is idempotent on `(shop_id, external_message_id)`, upserts the thread, and reopens it with the incoming intent. `POST /api/ingest/conversation` is the only caller: it compares a bearer `CONVERSATION_INGEST_SECRET` in constant time, caps the body at 16 KiB, validates canonical `+92` phone, intent, name, message and external id, and returns `201`/`200 duplicate`/`400`/`401`/`413`/`503`. Owners can take over an AI thread; “Resume AI” is not rendered because no AI worker exists.
- Rationale: One write path keeps RLS simple, makes replay safe for webhook retries, and prevents the UI from fabricating conversations. Append-only messages match the support-ticket pattern and avoid edit history questions. Owner-only table writes would make a future WhatsApp webhook impossible without a service bypass.
- Alternatives: Owner-created conversations; a single denormalized message table without a thread; storing raw WhatsApp payloads; letting the route write tables directly with the service key; a separate AI session table now; a cron job to recompute metrics.
- Consequences: A thread is keyed by phone, so two buyers sharing a number share a thread. Each inbound message overwrites `intent` and reopens the thread; seller replies set handling to `seller` permanently until a future AI resume path exists. Phone canonicalization is enforced in the route and RPC length only, not by a database format constraint. The endpoint is unavailable (`503`) until the secret is configured, and rotating the secret breaks existing callers. There are no attachments, delivery statuses, outbound sends, retention or redaction, and test rows must be deleted because no seed data is kept.
- Evidence: `supabase/migrations/20261103090000_conversations.sql`, `app/api/ingest/conversation/route.ts`, `lib/supabase/conversations.ts`, `lib/validation.ts`, `tests/conversation-validation.test.mjs` and `scripts/test-database.mjs`; the migration was applied to the hosted project and its tables, trigger and both functions were verified. A hosted ingestion call returned `201` then `200` with the same conversation and message ids; with a simulated authenticated owner JWT the owner read the thread, appended a seller reply (author set from `auth.uid()`) and took over the thread, while the same queries returned nothing without the owner claim; cross-shop denial is covered by the database tests. The temporary rows were deleted afterwards. `npm run test:db` passes 130 checks; `npm run typecheck`, `npm run lint`, `npm test` (49 passing) and `npm run build` pass. No browser automation is installed, so signed-in visual review remains manual.
- Revisit when: The WhatsApp Cloud API connector is connected, an AI provider generates replies or needs a resume path, multiple channels or attachments are supported, retention/redaction is required, or webhook volume needs server-side paging and rate limiting.

## ADR-021 — Owner sessions uses a master–detail inbox and the overview shows real conversation activity
- Status: Implemented; signed-in desktop, mobile and Urdu visual acceptance pending.
- Context: ADR-019 kept the overview's Conversation activity and Recent conversations as labelled samples and disabled the Sessions navigation because no conversation records existed. After ADR-020 the same page can show real data, but the overview must stay honest for a shop with no messages.
- Decision: Enable `/live/sessions` with a list/detail split: status tabs, a customer name/phone search, a handling filter, message bubbles by sender, one reply composer and a Take-over action only when handling is `ai`. Mobile shows one pane with a back button. Replace the overview sample chart with a seven-day message count from `owner_conversation_activity`, and the recent list with the five most recent threads; show a translated empty state when there are no threads. Keep the four existing metric cards unchanged.
- Rationale: Reuses the support inbox pattern owners already know, keeps real data as the only source, and avoids adding conversation metrics to the top cards before AI or order outcomes exist. Explicit empty states prevent the old sample content from being mistaken for activity.
- Alternatives: Keep the samples until WhatsApp exists; add conversation counts to the metric cards; build a separate analytics page; server-side filters and paging; render a disabled Resume AI control.
- Consequences: Sessions loads the 50 most recent threads and filters client-side, so older threads are unreachable. The chart buckets messages by UTC day, which differs from the local Pakistan day near midnight. Recent conversations link only to the overview list, not to a selected thread. The empty chart renders a two-pixel baseline bar so the frame stays visible.
- Evidence: `app/live/sessions/page.tsx`, `owner-sessions.tsx`, `conversation-reply-composer.tsx`, `app/live/page.tsx`, `lib/supabase/overview.ts`, `lib/conversation-format.ts`, `lib/data.ts`, `messages/en.ts` and `messages/ur.ts`; authenticated-session SQL checks returned the ingested thread and one activity point, `201`/`200` idempotency was verified on the hosted endpoint, and the temporary records were removed. `npm run test:db` passes 130 checks, `npm test` 49, and typecheck, lint and build pass. Browser/device review is still manual.
- Revisit when: Conversation volume needs paging or server filters, unread counts or realtime updates are added, AI replies make early-day bucketing matter, or the overview should deep-link into a specific thread.

## ADR-022 — Confirm orders through transactional RPCs and make confirmation the only stock gate
- Status: Implemented locally, applied to the hosted development project after review, and covered by database tests.
- Context: The old `order_drafts`/`order_draft_items` tables were owner-writable scratch records with no totals, status or confirmation lifecycle, and the README described draft stock and price rules as deferred. Milestone 2 needs real draft orders that cannot be fabricated or tampered with from the browser, plus a single safe point where stock moves. The owner also asked for no reservation and no payments.
- Decision: Extend both order tables rather than replace them. Add a global owned `order_number_seq` starting at `1001`, `draft`/`confirmed`/`cancelled` status, an optional same-shop `conversation_id`, subtotal/delivery-charge/total decimal snapshots, confirmation and cancellation timestamps, and a unique `(draft_id, variant_id)` line. Revoke direct `INSERT`, `UPDATE` and `DELETE` from `authenticated` and drop the owner write policies. Expose three security-definer functions: `create_order_draft` derives item snapshots and prices from the catalogue and recomputes totals; `confirm_order_draft` locks the draft, deducts each line with a conditional stock update ordered by variant id, and raises `insufficient_stock` to roll back everything if any line is short; `cancel_order_draft` accepts drafts only. Draft creation intentionally allows quantities above stock, and there is no reservation. The UI validates with the shared `orderCreateSchema`, and the server revalidates and normalizes the phone before calling the RPC.
- Rationale: One trusted write path prevents a client from setting prices, totals, order numbers, status or stock. Making confirmation the only stock gate matches the agreed “no reservation” rule and keeps failures atomic. Reusing the existing tables preserves foreign keys that already protect catalogue variants.
- Alternatives: Keep direct owner inserts and compute totals in the app; reserve stock at draft creation; deduct stock when the draft is created; store totals only in React state; let the client send price snapshots; add a new order schema and migrate rows; make cancellation of confirmed orders restock automatically.
- Consequences: Order numbers are global and may have gaps. A draft can become unconfirmable if another order consumes stock first; the owner must adjust it or stock. Only drafts can be cancelled, and there is no restock, refund, editing, payment or shipping. Direct table writes are gone, so any future order feature must add a new function. The order tables stay empty until a real order is created; the hosted read path and all three RPCs were verified with a rolled-back transaction, so no test rows remain.
- Evidence: `supabase/migrations/20261103174917_order_drafts.sql`, `lib/supabase/orders.ts`, `lib/validation.ts`, `lib/types.ts`, `tests/order-validation.test.mjs` and `scripts/test-database.mjs`. `npm run test:db` passes 184 checks, including order-number allocation from 1001, catalogue price snapshots, totals, duplicate variant rejection, cross-shop denial, atomic stock deduction, failed-confirmation rollback, cancellation without stock movement and tenant isolation. `npm run typecheck`, `npm run lint`, `npm test` (56 passing) and `npm run build` pass. The migration was applied to hosted Supabase as version `20261103174917`; verification found the new columns, constraints, sequence at 1001, owner `SELECT` only, the three authenticated RPCs and empty order tables. No signed-in order flow has been exercised against hosted data yet.
- Revisit when: Confirmed-order cancellation/restocking is specified, reservations or expiry are introduced, order editing or payment/shipping is added, or concurrent confirmation load needs retry/backoff handling.

## ADR-023 — Owner orders uses one master–detail page with explicit lifecycle actions
- Status: Implemented; signed-in desktop, mobile and Urdu visual acceptance pending.
- Context: The Orders navigation was disabled because no routed workflow existed. The owner needs a reviewable list of real orders, an understandable draft state and a clear warning before stock changes. Existing patterns are the Sessions and Support master–detail inboxes and the Formik dialog used for support queries.
- Decision: Enable `/live/orders` with the same list/detail structure: View all / Draft / Confirmed / Cancelled filters, customer/phone/order-number search, order cards with number, customer and total, and a detail pane with item snapshots, created/confirmed/cancelled dates, conversation link, subtotal, delivery charge and total. New orders open in a Formik dialog with customer fields, delivery charge prefilled from shop policy, an optional conversation select, repeatable variant/quantity rows and live estimated totals; the dialog accepts up to 50 lines and 99 units per line and warns when quantity exceeds current stock without blocking the draft. Drafts show Cancel and Confirm actions behind confirmation dialogs. Confirmation errors distinguish `insufficient_stock` from unknown failures. Mobile shows one pane with a back button.
- Rationale: Reuses the inbox interaction owners already know, keeps a single creation path, and makes the irreversible stock change explicit. Showing the estimated total before saving and the stored total afterwards separates draft input from the authoritative database result.
- Alternatives: A stacked page with an always-visible create form; server-side filters and paging; inline editing of drafts; confirming directly from the list; hiding stock warnings until confirmation; adding checkout or payment steps.
- Consequences: Orders loads the 50 most recent records and filters client-side, so older orders are unreachable. Search includes the numeric order number as text. The dialog can save a draft that cannot be confirmed if stock changes in between; the translated error explains the shortage. There is no order detail route, printing, invoice export or follow-up automation. A failed server refresh can leave the selected card stale until the next refresh.
- Evidence: `app/live/orders/page.tsx`, `owner-orders.tsx`, `new-order-dialog.tsx`, `order-status-actions.tsx`, `app/live/actions.ts`, `lib/supabase/orders.ts`, `lib/data.ts`, `messages/en.ts` and `messages/ur.ts`; `npm run typecheck`, `npm run lint`, `npm test` (56 passing), `npm run test:db` (184 checks) and `npm run build` pass. No browser automation is installed, so signed-in desktop, mobile and Urdu RTL review is still manual.
- Revisit when: Order volume needs paging or server filters, drafts become editable, confirmed orders need cancellation/restocking, order detail links or printing are added, or the conversation link should open a specific thread.

## ADR-024 — Deliver the milestone branches as pull requests against `main` and retire the superseded draft stack
- Status: Recorded process decision (2026-12-03) at the maintainer's request; no application code change.
- Context: `origin/main` only contains the first documentation PR (`12d9217`), so production has none of the runtime work. `origin/dev` held the merged account, dashboard, catalogue, import, photo, support and admin work through PR #21 (`928d2cd`), and `dev` adds two commits (`9cfbd26`, `f6e39e4`). Milestones 1 and 2 are stacked on top: `feat/real-conversations` (`a0026a4`) and `feat/draft-orders` (`395c153`). Three draft PRs (#4, #5, #6) from 2026-10-28 were closed unmerged on 2026-12-02 because PRs #15–#21 superseded them. The maintainer asked to raise the delivery PRs against `main`.
- Decision: Deliver the milestones as two pull requests targeting `main`, reviewed in order: `feat/real-conversations` first, then `feat/draft-orders`. Until the first merges, the second is opened against `feat/real-conversations` (or kept as a draft) so the diff stays scoped, then retargeted to `main`. Close PRs #4–#6 as superseded. `dev` stays the integration branch and future work returns to `dev`-targeted PRs; targeting `main` here is a recorded exception for this delivery, not a permanent change of base.
- Rationale: `main` is the branch that represents the product, and leaving it at the documentation-only state means no deployable runtime. Reviewing in order keeps each PR understandable. Closing the old stack avoids merging duplicate or conflicting histories.
- Alternatives: Merge `dev` into `main` first and then deliver the milestones through `dev` (cleaner history but slower, and the owner asked for `main` now); force-push `main` to `dev` (destroys history, bypasses review); merge PRs #4–#6 into `main` (superseded code with predictable conflicts); open both milestone PRs against `main` simultaneously (PR B repeats PR A's commits until PR A merges).
- Consequences: The first PR is large because it carries everything merged into `dev` since `main`. Reviewers must check by area rather than per commit, and the Vercel production deployment changes substantially on merge. PR B is only independently reviewable while it is based on PR A. If PR A is abandoned, PR B must be rebased. Future delivery must not repeat this divergence.
- Evidence: GitHub PRs #4–#6 (closed unmerged 2026-12-02); `origin/main` at `12d9217`; `origin/dev` at `f6e39e4`; `feat/real-conversations` at `a0026a4`; `feat/draft-orders` at `395c153`; `main...feat/real-conversations` is 64 commits and 170 files ahead and merges without conflicts. Verification and the review checklist are in `STATUS.md`.
- Revisit when: PR A merges (retarget PR B, resume `dev`-based flow), `main` and `dev` are reconciled, or a release-branch model replaces this arrangement.
