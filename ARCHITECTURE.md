# Architecture

## Verified current state
The repository contains a working Next.js App Router application with real Supabase authentication, owner/admin dashboards, catalogue, support, policy and account flows. The legacy preview workspace component remains in the tree but is not routed. Sections below labelled proposed or future are historical design notes; later update sections describe what is implemented.

## Proposed UI boundaries
| Area | Responsibility |
|---|---|
| app/ | Routes, role layouts and route composition |
| components/ui/ | shadcn/ui components |
| components/dashboard-shell.tsx | Responsive owner/admin shell and navigation |
| app/live/ | Owner overview, forms and server actions |
| app/admin/ | Admin overview, provisioning, support and shop controls |
| lib/supabase/ | Server-only RLS-scoped data access |
| lib/constants.ts | Shared constants/configuration |
| lib/types.ts | Shared TypeScript types and interfaces |
| lib/data.ts | Typed static arrays; legacy preview fixtures are not routed |
| messages/en.ts, messages/ur.ts | Interface translations |

These are proposed paths, not existing files. Avoid circular dependencies and duplicate sources of truth. Runtime API results and state stay in their appropriate data/state layer, rather than becoming static exports.

## Design system
Use semantic tokens in app/globals.css and a shared shadcn-based component layer. Feature components consume tokens and variants; DESIGN.md specifies visual and accessibility rules.

## Owner flow
Admin-provisioned login → `current_access` role resolution → owner dashboard (`/live`).
Suspended shops cannot read catalogue data and see a suspension notice. Exact setup fields and credential lifecycle still need agreement. WhatsApp connection is not implemented and is not part of the current owner flow. Admin routes have their own server-checked access flow.

## Service boundaries
Supabase provides identity, shop-scoped data and images. Owner/admin roles are checked on the server and tenant separation is enforced by database policies. Signed-in owners query only their active shop; admins can read the shop directory and support tickets but not another shop's catalogue or orders.
Vercel is the deployment target. Official Meta Cloud API receives/sends WhatsApp events. AI calls and privileged tools stay server-side. A later design must cover webhook verification, durable processing, idempotency, failure recovery and credential storage.
No external integration or hosting change is authorized by the presence of these architecture notes.

## UI state and persistence
Dashboards read and write database records through the signed-in session; there are no mock records in `/live` or `/admin`. Unimplemented conversation/order screens are not routed, so no placeholder counts are shown. Loading, empty, validation, suspended and permission-denied states are handled in the shared layouts and pages.
Future real import processing must validate files on the server; browser checks alone are not ingestion security.

## Verification
Documentation: check links, requirements and implemented/proposed labels.
Implementation: type checks, relevant automated checks, production build, keyboard flows, mobile/desktop layouts and both language directions. Record what actually ran; document missing access or environment limitations.

## Locale boundary
Adopt next-intl with a validated server-resolved locale and a locale cookie preference (no locale-prefixed routes required initially). The same locale supplies html lang/dir, request translations and NextIntlClientProvider. shadcn DirectionProvider receives the matching direction so primitive and portal behavior agrees with document layout.
Use useTranslations/useLocale in appropriate components and getTranslations in async server components. Keep locale constants/mapping, types, option arrays and translation dictionaries in the separate central files identified in AGENTS.md and DESIGN.md. Any request configuration modules should consume those definitions, not copy them.
Validate locale against en/ur and fall back to the central default. Persist switches via a validated server mechanism and refresh translation context while retaining route/query and owner draft state. Exact adapter/version compatibility must be checked against installed Next.js and next-intl docs during implementation.
Method and version compatibility follow the installed Next.js and next-intl docs. The locale layer is implemented; see the update section below.


## UI implementation update (supersedes starter-only statements above)
The application now uses real Supabase accounts. components/dashboard-shell.tsx renders the owner/admin shell and navigation; app/live and app/admin contain the routed pages and forms; lib/supabase contains server-only data access. components/workspace.tsx is a legacy preview component and is not routed. Follow-ups remains a disabled "Coming soon" navigation entry with no route; AI sessions and orders are routed.
Central lib/constants.ts, lib/types.ts and lib/data.ts are implemented, along with semantic CSS tokens. Locale is validated in i18n/request.ts from an httpOnly cookie. i18n/actions.ts changes only validated language preference; app/layout.tsx renders lang/dir and next-intl/Radix providers from that locale. global.d.ts checks translation keys.
Next cacheComponents/partialPrefetching and agent-feedback experimental starter flags were removed: request-time locale rendering uses the standard dynamic route path rather than requiring a root Suspense workaround. Tailwind runs through its PostCSS plugin. No hosting platform changed.
Imports parse CSV/XLSX in the browser via a lazy-loaded spreadsheet parser, validate rows in lib/import.ts, and group variants. Imported products are written to Supabase as hidden; photos remain a development flow. Provisional limits are central constants. Duplicate checks currently cover combinations within the uploaded file, not reconciliation with existing catalogue records; production semantics remain open.
No browser automation acceptance was completed in the environment used for this change. Type, lint, unit, embedded-database and production-build verification were run; signed-in visual and mobile checks require provisioned owner/admin credentials.

## Review fixes
Shop policies are stored in `shop_policies` and edited from owner settings. Admin owner rows pass a shop filter into Support and offer a clear-filter control. Import dismissal clears preview/error/loading state and invalidates asynchronous reads using a generation ref.
Papa Parse handles CSV, ExcelJS handles XLSX; readers are dynamically loaded. xlsx is removed. Formula/object cells are rejected before product validation. A patched uuid 11.x override resolves the transitive ExcelJS advisory for this lockfile. Config is native next.config.mjs after a TS-config transpiler panic in the managed production preview.
See FRONTEND-REVIEW.md for the explicit review rubric and remaining browser acceptance work.


## Database foundation (2026-10-28; account wiring updated 2026-10-31)
Supabase SQL architecture lives in `supabase/migrations/`; see [database guide](supabase/README.md) for exact run order, table relationships, security, provisioning and verification. The hosted development project has the account, catalogue, support, policy, admin shop-status and conversation schema, and those flows use RLS-scoped server clients. Orders have transactional create/confirm/cancel functions, and their migration is applied to hosted Supabase. WhatsApp, AI reply generation, follow-ups, notifications and operational order rules beyond draft/confirm/cancel remain deferred; dashboards do not simulate their metrics.
