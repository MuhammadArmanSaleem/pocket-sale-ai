# Delivery status and pull-request plan

Snapshot: 2026-12-03, taken at `feat/draft-orders` `395c153`. All three delivery branches are pushed to `origin`; the working tree is clean apart from the untracked `.gemini/` folder. The last full verification ran on 2026-11-03 (see [Verification](#verification)); the documentation commit on top of `16dd202` changes Markdown only.

This file records what exists, what does not, and how the work should reach `main`. It describes implementation, not proposals: anything listed as not done has no code path behind it. A new maintainer starting from a clone should read [HANDOVER.md](HANDOVER.md) for fresh-infrastructure setup and the continuation plan.

## Where the code lives

| Ref | Commit | State on 2026-12-03 |
| --- | --- | --- |
| `origin/main` | `12d9217` | Only the first documentation PR has ever been merged. No account, catalogue, session, order or admin code. |
| `dev` | `f6e39e4` | Integration branch. Pushed 2026-12-03 with the dashboard restoration (`9cfbd26`) and its documentation (`f6e39e4`). |
| `feat/real-conversations` | `a0026a4` | Milestone 1, stacked on `dev`. Pushed 2026-12-03. |
| `feat/draft-orders` | `395c153` | Milestone 2 plus this documentation. Stacked on Milestone 1. Pushed 2026-12-03; current HEAD. |

`feat/real-conversations` is 64 commits and 170 files ahead of `origin/main`, and one commit behind it: the PR #1 merge commit, whose content is already present. GitHub merges it without conflicts; no rebase or merge from `main` was needed.

### Superseded draft pull requests

PRs [#4](https://github.com/MuhammadArmanSaleem/pocket-sale-ai/pull/4), [#5](https://github.com/MuhammadArmanSaleem/pocket-sale-ai/pull/5) and [#6](https://github.com/MuhammadArmanSaleem/pocket-sale-ai/pull/6) were drafts created on 2026-10-28 and stacked on the old preview branches (`feat/dashboard-ui` → `feat/database-foundation` → `feat/input-validation` → `feat/supabase-auth-foundation`). They were closed unmerged on 2026-12-02, so no action is outstanding. Their contents were superseded by PRs #15–#21, which are already merged into `dev`. Do not reopen or merge them; `main` would otherwise receive two competing histories.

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

## Pull-request plan (target `main`)

`main` is far behind `dev`, so the first runtime PR is large by necessity. Review it by area rather than commit-by-commit.

1. **Open PR A — `feat/real-conversations` → `main`.** Carries everything merged into `dev` since `main` (accounts, catalogue, import, photos, support, admin), the two local dashboard commits and Milestone 1. Compare link: <https://github.com/MuhammadArmanSaleem/pocket-sale-ai/compare/main...feat/real-conversations?expand=1>.
2. **Open PR B — `feat/draft-orders` → `main`.** Compare link: <https://github.com/MuhammadArmanSaleem/pocket-sale-ai/compare/main...feat/draft-orders?expand=1>. Until PR A merges, open it against `feat/real-conversations` (or as a draft) so the diff shows only Milestone 2; retarget to `main` immediately after PR A merges. Opening both against `main` at once also works, but PR B will then repeat PR A's commits and cannot be reviewed independently.
3. **Merge A, then B.** B edits files A creates, so it cannot go first. Do not squash unrelated areas into one commit during review: the milestone commits already separate conversations from orders.
4. **After both merge**, return to `dev`-targeted PRs and reconcile `main` with `dev` so the two histories do not diverge again (ADR-024).

### Reviewer checklist

- `npm ci`, then `npm run typecheck`, `npm run lint`, `npm test` (56), `npm run test:db` (184) and `npm run build`.
- Confirm the hosted project is resumed and migrations through `20261103174917` are listed before accepting.
- Confirm order tables are still empty and the sequence is `1001` uncalled.
- Sign in as the provisioned owner: create a draft, confirm it, confirm stock moved once, then cancel a second draft and confirm stock did not move.
- Repeat at mobile width and in Urdu; check that phone numbers and order numbers stay readable in RTL.
- Verify no sample data, seed rows or simulated connected states were introduced.

## Verification

Last full run, 2026-11-03:

- `npm run typecheck`, `npm run lint`, `npm run build` — pass.
- `npm test` — 56 passing.
- `npm run test:db` — 184 checks passing; every migration applied in filename order to embedded PostgreSQL.
- Hosted migration applied and inspected: columns, state/total constraints, `order_number_seq`, owner `SELECT` policies only, three RPCs executable by `authenticated` (not `anon`), direct `INSERT` denied, empty tables.

Re-run these before opening PR A and again after rebasing PR B.

## Environment note (2026-12-03)

The hosted Supabase project `qeqfptszpsipnxcjgsxb` answers its metadata API, but every SQL call currently fails with “Database is possibly not accessible at the moment”. This matches a free-tier project paused for inactivity (last recorded activity 2026-11-03). Resume it from the Supabase dashboard before acceptance testing; no schema change is expected from resuming. Until then, hosted sign-in and every database-backed page will fail.

## Next milestone: follow-ups and notifications

The agreed Milestone 3 is persisted in-app notifications plus a follow-up queue. It still needs decisions before implementation:

- What triggers a follow-up (no customer reply for N hours, a draft order not confirmed, a low-stock conversation) and whether the owner or the system schedules it.
- Whether follow-ups are tied to a conversation, an order, or both.
- Notification read/unread state, dismissal and retention.
- Whether any notification is ever sent outside the app. Outbound email and WhatsApp are explicitly out of scope for now.

Record the answers as a new ADR before adding tables or routes.
