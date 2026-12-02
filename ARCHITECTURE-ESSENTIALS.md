# Architecture essentials

- Next.js App Router, React, strict TypeScript, Tailwind/PostCSS, shadcn/ui with Radix, next-intl.
- Real Supabase email/password authentication and server-checked RBAC. Owner workspace `/live`; admin workspace `/admin`. Sessions at `/live/sessions` and orders at `/live/orders` are real; follow-ups remain unimplemented and unrouted.
- Customer conversations arrive only through `POST /api/ingest/conversation`, a bearer-secret server route that calls the service-role `ingest_conversation_message` RPC. Owners read their own shop's threads and append seller replies; the tables are not manually writable by owners.
- Orders are created from real catalogue variants through security-definer RPCs. Draft creation snapshots prices and totals without reserving stock; confirmation deducts stock atomically and cancellation leaves stock unchanged. Authenticated users have no direct order writes.
- One shop per owner. A suspended shop cannot read or write its records and sees a suspension notice. Admin can suspend/reactivate through `set_shop_active`.
- Shared constants: lib/constants.ts; all application types: lib/types.ts; static arrays: lib/data.ts. No TypeScript any; lint enforces explicit-any prohibition and strict TS rejects implicit any.
- shadcn primitives in components/ui; dashboard shell in components/dashboard-shell.tsx; feature forms in app/live and app/admin; server-only Supabase access in lib/supabase.
- Design tokens: app/globals.css. Translation dictionaries: messages/en.ts and messages/ur.ts with typed keys.
- Server-resolved locale cookie sets html lang/dir, next-intl provider and Radix DirectionProvider. Switching refreshes server context while keeping route and drafts.
- Import parsing is browser-only and lazy-loaded, validated by lib/import.ts; production validation and reconciliation are future work.
- Vercel remains target hosting. Nothing is deployed by this change.
- Commands: npm run typecheck, npm run lint, npm test, npm run test:db, npm run build.
- Delivery status, verification evidence and the pull-request sequence targeting `main` are recorded in STATUS.md.
- Browser/device/portal RTL acceptance is pending. Build success does not replace interaction testing.
- Read the installed Next.js docs before code changes per AGENTS.md.


## Database foundation (2026-10-28)
Supabase SQL architecture lives in `supabase/migrations/`; see [database guide](supabase/README.md) for exact run order, table relationships, security, provisioning and verification. The hosted development project has the account, catalogue, support, policy, admin shop-status and conversation schema, and those flows use RLS-scoped server clients. Conversation threads and their append-only messages are real records; the overview chart and recent list read them. Orders use transactional create/confirm/cancel functions, with the migration applied to the hosted project. AI reply generation, outbound WhatsApp, follow-ups and notifications remain deferred, and Follow-ups navigation stays disabled.
