# Implementation Plan: Madar System Control-Plane Frontend (Completion)

## Overview

Enhance the existing system portal to full 12-page spec compliance: add missing
pages (Coupons, Partners, Rollouts), add bilingual EN/AR RTL, wire socket.io,
add the command palette, and align visual tokens. Work is phased so each phase
leaves the app buildable and testable. No backend changes in this plan.

## Architecture Decisions

- Enhance, don't rewrite: keep `systemApiFetch`, proxy, auth, sidebar.
- i18n: port the academic `LocaleProvider` pattern into `system/lib/i18n/`,
  with system-specific message keys. Wrap root layout with `LocaleProvider`.
- socket.io: one client singleton in `system/lib/socket/` (or a hook), joined
  to a tenant-scoped room; reconnect/backoff handled; events update a small
  shared store (React context) or invalidate data.
- New pages follow existing page component pattern (server fetch + client
  island).
- Visual tokens: extend Tailwind theme/CSS variables; do not re-init shadcn
  without approval.

## Dependency Graph

```
i18n foundation (LocaleProvider + messages)
    │
    ├── Sidebar/topbar bilingual strings
    │
    ├── All existing pages: replace hardcoded strings with t()
    │
    └── New pages (Coupons, Partners, Rollouts) built bilingual from start

Socket client foundation
    │
    └── Dashboard/Announcements real-time updates

Command palette (topbar)
    │
    └── Navigation + quick actions

Visual token pass (fonts, colors, motion)
    │
    └── Final polish
```

## Phase 1: i18n Foundation (no UI changes yet)

- [ ] Task 1: Port `LocaleProvider` + `useI18n` into `system/lib/i18n/`.
- [ ] Task 2: Create `system/lib/i18n/messages.ts` with system keys (en + ar)
      for sidebar, topbar, dashboard, tenants, plans, financials,
      announcements, audit, inquiries, health, login.
- [ ] Task 3: Wrap `system/app/layout.tsx` with `LocaleProvider`; verify build.

Checkpoint 1: build + typecheck pass; language toggle not yet wired.

## Phase 2: Language Toggle + Bilingual Shell

- [ ] Task 4: Add EN·LTR / AR·RTL toggle to topbar (and login), persisting
      to localStorage + `<html lang/dir>`.
- [ ] Task 5: Convert sidebar (`system/components/portal/sidebar.tsx`) labels
      to `t()`; add live counters/status dots placeholders.
- [ ] Task 6: Convert login page strings to `t()`.

Checkpoint 2: toggle works end-to-end on shell + login.

## Phase 3: Page String Externalization (existing pages)

- [ ] Task 7: Dashboard strings → t().
- [ ] Task 8: Tenants directory + quick-inspect drawer strings → t().
- [ ] Task 9: Provision wizard strings → t().
- [ ] Task 10: Tenant detail tabs strings → t().
- [ ] Task 11: Plans page strings → t().
- [ ] Task 12: Financials page strings → t().
- [ ] Task 13: Announcements page strings → t().
- [ ] Task 14: Audit page strings → t().
- [ ] Task 15: Inquiries + Health strings → t().

Checkpoint 3: all existing pages bilingual; build green.

## Phase 4: Missing Pages (Coupons, Partners, Rollouts)

- [ ] Task 16: Create `app/(portal)/coupons/page.tsx` + client component:
      KPI strip, status chips, discount type filter, create coupon action,
      rules table (LAUNCH20/MENA15/RENEW500). Built bilingual.
- [ ] Task 17: Create `app/(portal)/partners/page.tsx` + client component:
      KPI strip, onboard partner, attribution/commission table
      (EDUBRIDGE-SA, LEVANT-JO), payout drawer.
- [ ] Task 18: Create `app/(portal)/rollouts/page.tsx` + client component:
      bulk rollout flag action, cross-tenant matrix (guardianPortal,
      whatsappAttendance, busTracking, gccTaxReceipts).
- [ ] Task 19: Add nav entries for the three new pages (SUPER_ADMIN).

Checkpoint 4: 12 pages reachable; build green. Backend gaps surfaced as empty
states (not determinable from code).

## Phase 4b: Backend Endpoints for Coupons / Partners / Rollouts

- [ ] Task 19b: Prisma models + migrations for Coupon, Partner, Commission,
      Payout, FeatureFlag rollout (ask first before migration).
- [ ] Task 20b: NestJS modules/controllers/services for coupons CRUD.
- [ ] Task 21b: NestJS modules/controllers/services for partners + payouts.
- [ ] Task 22b: NestJS module for rollout matrix (bulk flag toggle).
- [ ] Task 23b: Register routes in backend; verify with curl/tests.

Checkpoint 4b: backend endpoints live and reachable via /api/backend.

## Phase 5: Command Palette

- [ ] Task 20: Add global command palette (Ctrl/Cmd+K, Esc close) in topbar
      with navigation + primary actions.

## Phase 6: Socket.IO Client

- [ ] Task 21: Create socket client singleton + `useSocket` hook; env-based
      URL; tenant-scoped room join; reconnect/backoff.
- [ ] Task 22: Wire trial-status + announcement + operational notification
      events to Dashboard and Announcements (and a toast/notification surface).
- [ ] Task 23: Graceful offline handling (status indicator, queued retries).

## Phase 7: Visual Token Pass

- [ ] Task 24: Fonts (Geist, Geist Mono, IBM Plex Sans Arabic) via next/font.
- [ ] Task 25: Color tokens (light/dark surfaces, primary, on-surface,
      outline-variant, semantic success/warning/info/error + containers).
- [ ] Task 26: Motion/spacing/radius scales; apply to sidebar/topbar/cards.
- [ ] Task 27: `<bdi dir="ltr">` + tabular-nums for phones/slugs/IDs/currency.

## Phase 8: Verification

- [ ] Task 28: Typecheck + build + lint.
- [ ] Task 29: Manual smoke all 12 pages at 4 breakpoints in EN and AR.
- [ ] Task 30: Adversarial review (fresh context) of bilingual + RTL fidelity.

## Risks and Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| Backend lacks coupon/partner/rollout endpoints | High | Build UI against proxy; surface empty states; track backend task separately. |
| i18n retrofit touches every page | High | One page per task; build after each. |
| socket.io server contract unknown | High | Gate Phase 6 on confirmed event names/URL; do not guess. |
| Font loading perf (3 families) | Medium | next/font with subsets; measure LCP. |
| RTL regressions in existing logical CSS | Medium | Visual smoke in AR at each checkpoint. |

## Open Questions

- Backend endpoints for coupons/partners/rollouts: exist or to be built?
- socket.io server URL + event names + room naming.
- shadcn Vega preset: re-init or styling pass only?
- Fonts: adopt now or polish later?

## Checkpoints

- After Phase 1-2: bilingual shell works.
- After Phase 3: all existing pages bilingual.
- After Phase 4: 12 pages reachable.
- After Phase 6: real-time wired.
- After Phase 8: ship-ready.
