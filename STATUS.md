# Delivery status

Snapshot: 2026-12-03, `main` at `9467033`. Both delivery pull requests (#22 and #23) are merged, `dev` is fast-forwarded to the same commit, and CI on `main` is green. The last full local verification ran on 2026-11-03 (see [Verification](#verification)); the commits after it change documentation only.

This file records what exists, what does not, and how the work reached `main`. It describes implementation, not proposals: anything listed as not done has no code path behind it. A new maintainer starting from a clone should read [HANDOVER.md](HANDOVER.md) for fresh-infrastructure setup and the continuation plan.

## Where the code lives

| Ref | Commit | State |
| --- | --- | --- |
| `main` | `9467033` | Contains the full runtime: accounts, catalogue, admin, conversations, orders and documentation. Merged from PR #23 on 2026-12-02. |
| `dev` | `9467033` | Integration branch, fast-forwarded to `main` after both PRs merged. New work branches from here. |
| `feat/real-conversations` | `a0026a4` | Milestone 1. Merged into `main` as PR #22 (`d79e536`); branch can be deleted. |
| `feat/draft-orders` | `fa7dd17` | Milestone 2 plus documentation. Merged into `main` as PR #23 (`9467033`); branch can be deleted. |

### Delivery history

- PR [#22](https://github.com/MuhammadArmanSaleem/pocket-sale-ai/pull/22) `feat/real-conversations` → `main` — 64 commits, 170 files: accounts and RBAC, owner and admin workspaces, catalogue and import, photos, support, Milestone 1 conversations. Merged as `d79e536`.
- PR [#23](https://github.com/MuhammadArmanSaleem/pocket-sale-ai/pull/23) `feat/draft-orders` → `main` — retargeted from `feat/real-conversations` after #22 merged, so it carried only the order work and documentation (4 commits, 27 files). Merged as `9467033`.
- CI (`Application checks`) passed on the `main` push: typecheck, lint, 56 unit tests, 184 database checks and the production build.
- `dev` was fast-forwarded from `f6e39e4` to `9467033`; `main` and `dev` are now identical and future PRs return to a `dev` base (ADR-024).

### Superseded draft pull requests

PRs [#4](https://github.com/MuhammadArmanSaleem/pocket-sale-ai/pull/4), [#5](https://github.com/MuhammadArmanSaleem/pocket-sale-ai/pull/5) and [#6](https://github.com/MuhammadArmanSaleem/pocket-sale-ai/pull/6) were drafts created on 2026-10-28 and stacked on the old preview branches (`feat/dashboard-ui` → `feat/database-foundation` → `feat/input-validation` → `feat/supabase-auth-foundation`). They were closed unmerged on 2026-12-02, so no action is outstanding. Their contents were superseded by PRs #15–#21, which are already merged into `dev`. Do not reopen or merge them.

## Done

| Area | What works | Evidence |
| --- | --- | --- |
| Accounts and access | Real Supabase email/password sign-in, server-verified RBAC, admin-provisioned owners, no public sign-up, suspended-shop lockout | Route guards in `app/live`, `app/admin`; `lib/supabase/access.ts`; DB tests |
| Owner workspace | Overview metrics and attention rows, catalogue with variants/prices/stock/visibility, CSV/XLSX import, private photo upload, policies, support, settings | `app/live/*`, `lib/supabase/*`; 184 DB checks |
| Admin workspace | Platform overview, owner directory and provisioning, support inbox, suspend/reactivate | `app/admin/*`; DB tests |
| Milestone 1 — conversations | Thread list, message history, seller replies, take-over, status/handling filters, seven-day activity chart, recent list | `app/live/sessions/*`, `app/live/page.tsx`, `app/api/ingest/conversation/route.ts`; ingestion `201`/`200` idempotency verified on the hosted endpoint |
| Milestone 2 — orders | Draft creation from catalogue variants, immutable name/size/colour/price snapshots, subtotal/delivery/total, order numbers, confirm with atomic stock deduction and rollback, cancel drafts, tenant-scoped reads | `app/live/orders/*`, `lib/supabase/orders.ts`, `supabase/migrations/20261103174917_order_drafts.sql`; 184 DB checks |
| Bilingual UI | English/Urdu copy, server-set `lang`/`dir`, Radix direction context, locale cookie, logical spacing | `messages/en.ts`, `messages/ur.ts`, `i18n/*`, `app/layout.tsx` |
| Validation | Client and server schemas for every writable field, Pakistani phone normalization, strict server parsing | `lib/validation.ts`, `lib/phone.ts`; 56 unit tests |

The order migration is applied to the hosted development project as version `20261103174917`. A hosted rollback-isolated check on 2026-11-03 created and confirmed a draft (stock 5 → 3, subtotal 5000, delivery 150, total 5150, snapshot `Cotton Kurta / L / Black / 2500`), then rolled back; tables returned to zero rows and the sequence was restored to `1001` uncalled.

## Not done

| Area | State |
| --- | --- |
| WhatsApp connector | None. `POST /api/ingest/conversation` is a contract a future connector can call; nothing calls it in production. |
| AI replies | None. No provider, prompt, generation or AI-derived metric. Handling state exists, but a taken-over thread cannot be resumed by an AI. |
| Milestone 3 — follow-ups and notifications | Not started. No scheduled follow-up, no in-app notification, no email. |
| Order lifecycle beyond draft/confirm/cancel | No reservation, payment, shipping, returns/restocking, order editing or confirmed-order cancellation. |
| Account lifecycle | No password reset, email verification or MFA; initial passwords are shared manually. |
| Product photos | Upload works; removal, per-shop quota and orphan reconciliation are open. |
| Admin audit | Suspend/reactivate has no audit trail or reason capture. |
| Acceptance | Signed-in desktop, mobile and Urdu RTL review is manual and still pending; no browser automation is installed. |
| Production hardening | Distributed rate limiting, import limits, storage review and retention/redaction policy remain open. |

Known behavioural limits of the shipped screens (client-side filtering, 50-record loads, UTC day bucketing) are listed under “Pending and not wired” in the [README](README.md#pending-and-not-wired).

## Manual acceptance checklist (still pending)

The delivered build has passed automated checks but not a signed-in device review. Run this against a real deployment or local setup before calling the milestone accepted:

- `npm ci`, then `npm run typecheck`, `npm run lint`, `npm test` (56), `npm run test:db` (184) and `npm run build`.
- Confirm the Supabase project is reachable and migrations through `20261103174917` are listed.
- Confirm order tables are empty and the sequence is `1001` uncalled on a fresh setup.
- Sign in as the provisioned owner: create a draft, confirm it, confirm stock moved once, then cancel a second draft and confirm stock did not move.
- Repeat at mobile width and in Urdu; check that phone numbers and order numbers stay readable in RTL.
- Verify no sample data, seed rows or simulated connected states are present.

## Verification

CI runs typecheck, lint, unit tests, database checks and the build on every pull request and every push to `main`. Last `main` run, 2026-12-02 (`9467033`): pass.

Last full local run, 2026-11-03:

- `npm run typecheck`, `npm run lint`, `npm run build` — pass.
- `npm test` — 56 passing.
- `npm run test:db` — 184 checks passing; every migration applied in filename order to embedded PostgreSQL.
- Hosted migration applied and inspected: columns, state/total constraints, `order_number_seq`, owner `SELECT` policies only, three RPCs executable by `authenticated` (not `anon`), direct `INSERT` denied, empty tables.

## Environment note (2026-12-03)

The previous maintainer's hosted Supabase project `qeqfptszpsipnxcjgsxb` answers its metadata API, but every SQL call currently fails with “Database is possibly not accessible at the moment”. This matches a free-tier project paused for inactivity (last recorded activity 2026-11-03). Resuming it does not change schema or data. A new maintainer does not need it: [HANDOVER.md](HANDOVER.md) creates a fresh project and applies all 16 migrations. Until a project is reachable, hosted sign-in and every database-backed page fail.

## Next milestone: follow-ups and notifications

The agreed Milestone 3 is persisted in-app notifications plus a follow-up queue. It still needs decisions before implementation:

- What triggers a follow-up (no customer reply for N hours, a draft order not confirmed, a low-stock conversation) and whether the owner or the system schedules it.
- Whether follow-ups are tied to a conversation, an order, or both.
- Notification read/unread state, dismissal and retention.
- Whether any notification is ever sent outside the app. Outbound email and WhatsApp are explicitly out of scope for now.

Record the answers as a new ADR before adding tables or routes.
