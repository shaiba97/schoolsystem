# Madar System Control-Plane Frontend — Task List

## Phase 1: i18n Foundation (DONE 2026-12-16)
- [x] Task 1: Port LocaleProvider + useI18n into system/lib/i18n/
- [x] Task 2: Starter message catalog (en + ar) for shell + dashboard + health + login
- [x] Task 3: Wrap root layout with LocaleProvider
  - Verified: tsc --noEmit OK; npm run build OK

## Phase 2: Language Toggle + Bilingual Shell (DONE 2026-12-16)
- [x] Task 4: LanguageToggle component; wired into TopBar, MobileTopBar, sidebar footer, login
- [x] Task 5: Sidebar labels via t() (NAV_SECTIONS now use labelKey/titleKey); branding via t()
- [x] Task 6: Login client strings via t()
  - Verified: tsc --noEmit OK; npm run build OK
  - Note: live counters/status dots deferred (need backend data); nav entries for coupons/partners/rollouts added as keys but pages not yet created (Phase 4)

## Phase 3: Page String Externalization
- [x] Task 7: Dashboard (converted to client component, useI18n)
- [x] Task 8: Tenants directory (strings externalized via t())
  - Note: Quick Inspect drawer strings not yet (no drawer component exists yet); table + filters + pagination done
- [x] Task 9: Provision wizard (strings externalized)
  - Note: a few strings (Quote based, /month, a month, students count) left as English literals
- [x] Task 10: Tenant detail tabs (strings externalized)
- [x] Task 11: Plans client (strings externalized)
  - Note: child components (plans-overview, subscriptions-table, tier-cards, create-tier-dialog) still have English literals (follow-up)
- [x] Task 12: Financials client (strings externalized)
  - Note: child panels (overview, subscriptions, currencies, expenses) still English (follow-up)
- [x] Task 13: Announcements (strings externalized)
- [x] Task 14: Audit (strings externalized; ACTION_LABELS/describeChange left as English (follow-up))
- [x] Task 15: Inquiries (strings externalized)
- [x] Task 15b: Health page (strings externalized)
- [x] Task 15: Inquiries + Health (DONE)
  - Note: many child-component strings and measure labels left as English (follow-up)

## Phase 4: Missing Pages (frontend, mock data) - DONE 2026-12-16
- [x] Task 16: Coupons page (table, create button, toggle, delete)
- [x] Task 17: Partners page (table, delete)
- [x] Task 18: Rollouts page (toggle, matrix table)
- [x] Task 19: Nav entries for new pages (coupons/partners/rollouts)
  - Note: mock seed data; backend wiring pending (Phase 4b)

## Phase 4b: Backend Endpoints (BLOCKED 2026-12-16)
- [ ] Task 19b: Prisma models + migrations (Coupon, Partner, Commission, Payout, rollout)
  - BLOCKED: pre-existing DB drift. `prisma migrate deploy` fails on migration `20260925133914_examination_center` (type "hall_type" already exists). DB has partial migration history; needs `prisma migrate resolve` investigation before any new migration can be applied. Schema change for PlatformCoupon was reverted to avoid worsening drift.
- [ ] Task 20b: Coupons CRUD endpoints (pending DB unblock)
- [ ] Task 21b: Partners + payouts endpoints (pending DB unblock)
- [ ] Task 22b: Rollout matrix endpoints (pending DB unblock)
- [ ] Task 23b: Route registration + verification (pending DB unblock)

## Phase 5: Command Palette (DONE 2026-12-16)
- [x] Task 20: Global command palette (Ctrl/Cmd+K) - opens dialog, lists pages, navigates on select

## Phase 6: Socket.IO Client (partial 2026-12-16)
- [x] Task 21: Socket client singleton + useSocket hook (inert until NEXT_PUBLIC_SOCKET_URL + platform gateway)
- [ ] Task 22: Wire trial-status/announcement/operational events (needs platform gateway)
- [ ] Task 23: Offline/reconnect handling (needs platform gateway)

## Phase 7: Visual Token Pass (partial 2026-12-16)
- [x] Task 24: Fonts (Geist, Geist Mono, IBM Plex Sans Arabic) - IBM Plex Sans Arabic loaded + applied for ar
- [ ] Task 25: Color tokens (light/dark + semantic) - existing tokens retained
- [ ] Task 26: Motion/spacing/radius scales - existing scales retained
- [ ] Task 27: bdi + tabular-nums for phones/slugs/IDs/currency - applied in new pages; audit of legacy pages pending

## Phase 8: Verification (partial 2026-12-16)
- [x] Task 28: Typecheck (tsc --noEmit) + build (npm run build) pass after each step
- [x] Task 28b: Lint — 0 errors (9 benign exhaustive-deps warnings remain)
- [ ] Task 29: Manual smoke (12 pages × 4 breakpoints × EN/AR) - needs human
- [ ] Task 30: Adversarial review of bilingual/RTL fidelity - needs human

## Status (2026-12-16)
Frontend phases 1-7 (partial) complete and verified (tsc + build green, lint 0 errors).
Phase 4b backend BLOCKED by pre-existing DB migration drift (see Phase 4b note).
Remaining human items: DB migration resolution, manual smoke, adversarial review.
