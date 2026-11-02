# Architecture essentials

- Next.js App Router, React, strict TypeScript, Tailwind/PostCSS, shadcn/ui with Radix, next-intl.
- Real Supabase email/password authentication and server-checked RBAC. Owner workspace `/live`; admin workspace `/admin`; unimplemented WhatsApp/AI/session screens are not routed.
- One shop per owner. A suspended shop cannot read or write its records and sees a suspension notice. Admin can suspend/reactivate through `set_shop_active`.
- Shared constants: lib/constants.ts; all application types: lib/types.ts; static arrays: lib/data.ts. No TypeScript any; lint enforces explicit-any prohibition and strict TS rejects implicit any.
- shadcn primitives in components/ui; dashboard shell in components/dashboard-shell.tsx; feature forms in app/live and app/admin; server-only Supabase access in lib/supabase.
- Design tokens: app/globals.css. Translation dictionaries: messages/en.ts and messages/ur.ts with typed keys.
- Server-resolved locale cookie sets html lang/dir, next-intl provider and Radix DirectionProvider. Switching refreshes server context while keeping route and drafts.
- Import parsing is browser-only and lazy-loaded, validated by lib/import.ts; production validation and reconciliation are future work.
- Vercel remains target hosting. Nothing is deployed by this change.
- Commands: npm run typecheck, npm run lint, npm test, npm run test:db, npm run build.
- Browser/device/portal RTL acceptance is pending. Build success does not replace interaction testing.
- Read the installed Next.js docs before code changes per AGENTS.md.


## Database foundation (2026-10-28)
Supabase SQL architecture lives in `supabase/migrations/`; see [database guide](supabase/README.md) for exact run order, table relationships, security, provisioning and verification. The hosted development project has the schema, and account, catalogue, support, policy and admin shop-status flows use RLS-scoped server clients. WhatsApp, AI, sessions, draft-order automation and operational order rules remain deferred; the owner overview labels its conversation activity and recent conversations as sample data, and deferred navigation items are disabled.
