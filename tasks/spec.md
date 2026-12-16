# Spec: Madar System Control-Plane Frontend (Completion)

## Objective

Complete the Madar (مدار) system control-plane frontend so it matches the 12-page
product spec: bilingual EN/AR with RTL/LTR, socket.io real-time updates, and the
three missing pages (Coupons, Partners, Rollouts). The existing system portal
already implements 9 of 12 pages (Dashboard, Tenants, Tenants/New, Tenants/Detail,
Login, Plans, Financials, Announcements, Audit) plus Inquiries and Health.
This spec covers the gap to full spec compliance, not a rewrite.

Primary user: platform operators with role `SUPER_ADMIN` (full) or `SUPPORT`
(read-scoped). Multi-tenant: operators switch context by tenant; data is scoped
by `tenant_id`.

## Tech Stack (existing, do not change without approval)

- Framework: Next.js 16 (App Router) + TypeScript (`system/package.json`)
- Styling/UI: Tailwind CSS 4 + shadcn/ui + Lucide React 1.47 + Material Symbols
  Outlined where specified
- Real-time: socket.io-client 4.8 (dependency present, not yet used)
- Data: `systemApiFetch` in `system/lib/api/client.ts` (cookie/proxy based,
  no JWT in JS)
- Auth: httpOnly `sys_token` cookie, roles in `sessionStorage.sys_roles`
- i18n: NONE today. Reuse the academic portal pattern
  (`academic/lib/i18n/locale-provider.tsx`, `academic/lib/i18n/messages.ts`) as
  the template, adapted for the system portal.

## Commands

- Dev: `npm run dev` (port per `system/package.json`; system uses 5800 per
  earlier study)
- Build: `npm run build`
- Lint: `npm run lint`
- Typecheck: `npx tsc --noEmit`

## Project Structure (existing)

```
system/
  app/(auth)/login/page.tsx
  app/(portal)/{dashboard,tenants,tenants/new,tenants/[schoolId],
                plans,financials,announcements,audit,inquiries,health}/page.tsx
  app/api/backend/[...path]/route.ts   # proxy
  app/api/session/{login,logout}/route.ts
  components/{announcements,audit,auth,financials,health,inquiries,plans,
             portal,tenants,ui}/
  lib/api/{client,health-types,markets,plan-types,platform-types,
           provision-types,session,support-types}.ts
  lib/{auth-flag,highlighter,utils}.ts
  hooks/{use-highlighted-code,use-mobile}.ts
```

New code for this spec lands in the same folders plus `system/lib/i18n/`,
`system/lib/socket/` (or `hooks/use-socket.ts`), and three new page folders.

## Code Style

Follow the existing system portal conventions: client components marked
`"use client"`; server components for RSC data fetch via `systemApiFetch`;
Tailwind utility classes; shadcn/ui primitives from `components/ui`;
`cn()` from `lib/utils`. i18n keys follow `section.key` dotted form (see
academic `messages.ts`). Quote EN and AR strings side by side in any UI work.

## Testing Strategy

- Typecheck (`tsc --noEmit`) and `npm run build` after each task.
- Manual smoke of each route at 320/768/1024/1440px.
- No automated tests exist today; do not invent a test framework mid-stream.
  Add tests only if the repo already supports them (it does not).

## Boundaries

- Always: keep code inspection read-only until a task is approved; cite file
  paths; use logical CSS (border-e, ms-, me-) for RTL; use `<bdi dir="ltr">`
  for phone numbers, slugs, IDs, currency/metrics; use Geist Mono tabular-nums.
- Ask first: new dependencies, backend changes, DB/schema changes, changes to
  auth transport, deleting pages.
- Never: commit secrets, put JWT in localStorage/browser, bypass tenant/role
  guards, claim a feature works without running it, force-push or rewrite
  history.

## Success Criteria (full spec compliance)

1. All 12 pages exist and are reachable from the sidebar per role.
2. Language toggle EN·LTR / AR·RTL switches `lang` and `dir` on `<html>` and
   persists choice; every UI string has EN and AR.
3. Coupons page (Page 7), Partners page (Page 8), Rollouts page (Page 10)
   exist with the spec's described KPIs, filters, tables, and drawers.
4. socket.io-client connects, joins a tenant-scoped room, and handles
   trial-status, announcement, and operational notification events with
   graceful offline/reconnect handling.
5. Command palette (Ctrl/Cmd+K, Esc close) exists in the topbar.
6. Visual tokens match the spec (light/dark, Geist/Geist Mono/IBM Plex Sans
   Arabic, motion/spacing scales).
7. `npm run build` and `tsc --noEmit` pass.

## Assumptions (surface now)

1. Backend endpoints for coupons/partners/rollouts do NOT exist yet (verified:
   backend grep returned 0 matches). They WILL be built as part of this plan
   (new Phase 4b) so the 3 new pages are live, not mocked.
2. The existing system portal is the base; we enhance it rather than rebuild.
3. i18n follows the academic portal's proven pattern.
4. socket.io server lives in the backend (NestJS presumably); the frontend
   only wires the client. Server URL comes from env (ask if missing).
5. shadcn/ui Vega preset: the repo already uses shadcn; preset alignment is
   a styling pass, not a re-init.

## Open Questions (need human input before implementation)

- Backend: do coupon/partner/rollout endpoints exist or need building? If they
  need building, scope them as a separate backend task.
- socket.io: what is the server URL and the event names/rooms? Not
  determinable from frontend code.
- shadcn Vega preset: is `components.json` already on Vega, or do we re-init?
  (Ask before changing `components.json`.)
- Should the system portal adopt IBM Plex Sans Arabic + Geist fonts now, or is
  that a later polish task?
