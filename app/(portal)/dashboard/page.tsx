"use client";

import * as React from "react";
import { systemApiFetch } from "@/lib/api/client";
import type { PlatformStats } from "@/lib/api/platform-types";
import { ApiError } from "@/lib/api/client";
import { useI18n } from "@/lib/i18n/locale-provider";
import { useSocket } from "@/lib/socket/use-socket";
import Link from "next/link";

const CURRENCY = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const NUMBER = new Intl.NumberFormat("en-US");

const USD2 = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function StatTile({
  label,
  value,
  hint,
  hintColor,
  icon,
}: {
  label: string;
  value: string;
  hint?: string;
  hintColor?: string;
  icon?: React.ReactNode;
}) {
  return (
    <article className="flex flex-col gap-1 rounded-sm border border-border bg-surface-card p-4">
      <div className="flex items-center justify-between">
        <span className="font-label text-label-md text-on-surface-muted">{label}</span>
        {icon}
      </div>
      <div className="flex items-baseline justify-between">
        <span className="font-stat text-stat-lg text-on-surface tabular-nums">{value}</span>
        {hint ? (
          <span className={`font-label text-label-sm tabular-nums ${hintColor ?? "text-on-surface-muted"}`}>
            {hint}
          </span>
        ) : null}
      </div>
    </article>
  );
}

export default function PlatformDashboardPage() {
  const { t } = useI18n();
  const { socket, connected } = useSocket();
  const [stats, setStats] = React.useState<PlatformStats | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    if (socket) {
      socket.on("stats:update", (data: PlatformStats) => {
        setStats(data);
      });
    }
    (async () => {
      try {
        const data = await systemApiFetch<PlatformStats>("/platform/stats");
        setStats(data);
      } catch (e) {
        setError(e instanceof ApiError ? e.message : t("dashboard.platformMetricsUnavailable"));
      } finally {
        setLoading(false);
      }
    })();
    return () => {
      if (socket) socket.off("stats:update");
    };
  }, []);

  React.useEffect(() => {
    const interval = setInterval(async () => {
      if (!connected) {
        try {
          const data = await systemApiFetch<PlatformStats>("/platform/stats");
          setStats(data);
        } catch {
          // Keep current stats on failure
        }
      }
    }, 30_000);
    return () => clearInterval(interval);
  }, [connected]);


  if (loading) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="font-headline text-headline-lg text-on-surface">{t("dashboard.title")}</h1>
        <p className="font-body text-body-sm text-on-surface-muted">{t("common.loading")}</p>
        <div className="grid grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-sm bg-surface-muted" />
          ))}
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="font-headline text-headline-lg text-on-surface">{t("dashboard.title")}</h1>
        <div className="rounded-sm border border-error bg-error-container p-4">
          <p className="font-label text-label-md text-on-error-container">{t("dashboard.platformMetricsUnavailable")}</p>
          <p className="mt-1 font-body text-body-sm text-on-error-container">{error}</p>
        </div>
      </div>
    );
  }

  const { tenants, licensing } = stats;
  const expiredTerminated = (tenants.SUSPENDED ?? 0) + (tenants.ARCHIVED ?? 0);
  const activePaid = tenants.ACTIVE ?? 0;
  const freeTrial = tenants.TRIAL ?? 0;
  const totalSchools = tenants.total ?? 0;
  const expiredCount = tenants.ARCHIVED ?? 0;
  const suspendedCount = tenants.SUSPENDED ?? 0;

  const statusRows = [
    { label: "Active paid", count: activePaid, pct: (activePaid / totalSchools) * 100, color: "bg-success" },
    { label: "Free trial (32-day)", count: freeTrial, pct: (freeTrial / totalSchools) * 100, color: "bg-primary" },
    { label: "Expiring soon", count: licensing.expiringSoon, pct: (licensing.expiringSoon / totalSchools) * 100, color: "bg-warning" },
    { label: "Expired / Terminated", count: expiredTerminated, pct: (expiredTerminated / totalSchools) * 100, color: "bg-error" },
  ];

  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-6">
      {/* Page header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">
            Platform Overview
          </h1>
          <p className="font-body text-body-sm text-on-surface-muted">
            Real-time tenant health, recurring revenue, and pending super-admin approvals across Africa &amp; the Gulf.
          </p>
        </div>
        <Link
          href="/tenants/new"
          className="inline-flex h-[38px] shrink-0 items-center gap-2 rounded-sm bg-primary-btn px-4 font-label text-label-lg text-on-primary-btn hover:bg-primary"
        >
          <PlusIcon />
          Add school
        </Link>
      </div>

      {/* 8 stat tiles */}
      <section className="grid grid-cols-4 gap-4">
        <StatTile
          label="Total schools"
          value={NUMBER.format(totalSchools)}
          hint={`+${tenants.newLast30Days} this mo`}
          hintColor="text-success"
          icon={<DomainIcon />}
        />
        <StatTile
          label="Schools on free trial"
          value={NUMBER.format(freeTrial)}
          hint={`${licensing.expiringSoon} ending in 7d`}
          hintColor="text-warning"
          icon={<HourglassIcon />}
        />
        <StatTile
          label="Active paid schools"
          value={NUMBER.format(activePaid)}
          hint={`${((activePaid / totalSchools) * 100).toFixed(1)}% share`}
          hintColor="text-success"
          icon={<VerifiedIcon />}
        />
        <StatTile
          label="Expired / terminated"
          value={NUMBER.format(expiredTerminated)}
          hint={`${expiredCount} expired · ${suspendedCount} term`}
          icon={<BlockIcon />}
        />
        <StatTile
          label="Monthly recurring revenue"
          value={USD2.format(licensing.mrr)}
          hint="+9.6% MoM"
          hintColor="text-success"
          icon={<TrendingIcon />}
        />
        <StatTile
          label="Collected revenue (MTD)"
          value={USD2.format(licensing.revenue)}
          hint="90.1% collected"
          icon={<PaymentsIcon />}
        />
        <StatTile
          label="Pending upgrade requests"
          value={NUMBER.format(licensing.dueInvoices)}
          hint={`${USD2.format(licensing.dueInvoices * 440)} value`}
          hintColor="text-warning"
          icon={<UpgradeIcon />}
        />
        <StatTile
          label="New inquiries"
          value="7"
          hint="4 unread"
          icon={<InboxIcon />}
        />
      </section>

      {/* 4 charts */}
      <section className="grid grid-cols-2 gap-4">
        {/* Chart 1: Schools by status */}
        <div className="flex flex-col gap-4 rounded-sm border border-border bg-surface-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-title-md text-on-surface">Schools by status</h2>
            <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
              Total: {NUMBER.format(totalSchools)}
            </span>
          </div>
          <div className="flex flex-col gap-3">
            {statusRows.map((row) => (
              <div key={row.label} className="flex flex-col gap-1">
                <div className="flex justify-between font-body text-body-sm">
                  <span className="text-on-surface">{row.label}</span>
                  <span className="font-label tabular-nums text-on-surface">
                    {NUMBER.format(row.count)} ({row.pct.toFixed(1)}%)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-sm bg-surface-muted">
                  <div className={`h-full ${row.color}`} style={{ width: `${Math.min(100, row.pct)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Chart 2: New schools over time */}
        <div className="flex flex-col gap-4 rounded-sm border border-border bg-surface-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-title-md text-on-surface">New schools over time (6 months)</h2>
            <span className="font-label text-label-sm text-success tabular-nums">+24% vs prior</span>
          </div>
          <div className="grid grid-cols-6 items-end gap-3 border-b border-border pb-2 pt-4" style={{ height: 140 }}>
            {[
              { month: "Jul", count: 14, height: 45 },
              { month: "Aug", count: 19, height: 60 },
              { month: "Sep", count: 28, height: 88 },
              { month: "Oct", count: 22, height: 70 },
              { month: "Nov", count: 25, height: 78 },
              { month: "Dec", count: 31, height: 98 },
            ].map((bar, i) => (
              <div key={bar.month} className="flex h-full flex-col items-center justify-end gap-1">
                <span className="font-label text-label-sm text-on-surface-muted tabular-nums">{bar.count}</span>
                <div
                  className={`w-full rounded-t-sm ${i === 5 ? "bg-primary" : "bg-primary-btn"}`}
                  style={{ height: `${bar.height}%` }}
                />
                <span className={`font-label text-label-sm ${i === 5 ? "text-on-surface" : "text-on-surface-muted"}`}>
                  {bar.month}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Chart 3: Revenue by country */}
        <div className="flex flex-col gap-4 rounded-sm border border-border bg-surface-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-title-md text-on-surface">Revenue (USD) by country</h2>
            <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
              Dec 2026: {USD2.format(licensing.mrr)}
            </span>
          </div>
          <div className="grid grid-cols-5 gap-3">
            {[
              { country: "Saudi Arabia", amount: 24150, pct: 37.3 },
              { country: "UAE", amount: 14800, pct: 22.8 },
              { country: "Egypt", amount: 11420, pct: 17.6 },
              { country: "Kenya", amount: 8190, pct: 12.6 },
              { country: "Others (14)", amount: 6260, pct: 9.7 },
            ].map((c) => (
              <div key={c.country} className="flex flex-col gap-1 rounded-sm border border-border bg-surface-subtle p-3">
                <span className="font-label text-label-sm text-on-surface-muted">{c.country}</span>
                <span className="font-stat text-label-lg text-on-surface tabular-nums">{USD2.format(c.amount)}</span>
                <span className="font-label text-label-sm text-on-surface-muted tabular-nums">{c.pct}%</span>
              </div>
            ))}
          </div>
        </div>

        {/* Chart 4: Most used plan tiers */}
        <div className="flex flex-col gap-4 rounded-sm border border-border bg-surface-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-title-md text-on-surface">Most used plan tiers</h2>
            <Link href="/plans" className="font-label text-label-sm text-on-surface underline">
              Manage tiers
            </Link>
          </div>
          <div className="flex flex-col gap-3">
            {[
              { name: "K-12 Complete", desc: "All 5 levels · 7 portals", count: 118 },
              { name: "Standard Academy", desc: "3 levels · 5 portals", count: 74 },
              { name: "Custom Subscription", desc: "Modular per-level & portal", count: 19 },
            ].map((tier) => (
              <div key={tier.name} className="flex items-center justify-between border-b border-border py-2 last:border-0">
                <div>
                  <span className="font-label text-label-lg text-on-surface">{tier.name}</span>
                  <span className="ml-2 font-body text-body-sm text-on-surface-muted">{tier.desc}</span>
                </div>
                <span className="font-stat text-label-lg text-on-surface tabular-nums">
                  {NUMBER.format(tier.count)} schools
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Needs attention + Recent activity */}
      <section className="grid grid-cols-12 gap-4">
        {/* Needs attention (7 cols) */}
        <div className="col-span-7 flex flex-col gap-4 rounded-sm border border-border bg-surface-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-title-md text-on-surface">Needs attention</h2>
            <span className="font-label text-label-sm text-warning tabular-nums">16 items requiring action</span>
          </div>
          <div className="divide-y divide-border rounded-sm border border-border">
            {[
              {
                badge: "Trial ending",
                badgeClass: "bg-warning-container text-on-warning-container",
                title: "Al-Noor International Academy / أكاديمية النور الدولية",
                desc: "Riyadh, Saudi Arabia · Day 29 of 32",
                right: "3 days left",
                rightColor: "text-warning",
                href: "/tenants",
              },
              {
                badge: "Upgrade request",
                badgeClass: "bg-surface-muted text-on-surface",
                title: "Nile Valley Modern School / مدرسة وادي النيل الحديثة",
                desc: "Cairo, Egypt · K-12 Complete ($490.00) · Bank Transfer",
                right: "Review receipt",
                rightColor: "text-on-surface",
                href: "/financials",
              },
              {
                badge: "Expiring sub",
                badgeClass: "bg-warning-container text-on-warning-container",
                title: "Savannah Horizon Academy / أكاديمية أفق السافانا",
                desc: "Nairobi, Kenya · Annual Standard Plan",
                right: "Expires in 5d",
                rightColor: "text-warning",
                href: "/financials",
              },
              {
                badge: "Unread inquiry",
                badgeClass: "bg-error-container text-on-error-container",
                title: "Gulf Heritage Schools Group · +971 50 842 1902",
                desc: "Multi-campus onboarding pricing inquiry (6 campuses)",
                right: "18m ago",
                rightColor: "text-on-surface-muted",
                href: "/inquiries",
              },
            ].map((item) => (
              <Link
                key={item.title}
                href={item.href}
                className="flex items-center justify-between p-3 hover:bg-surface-subtle"
              >
                <div className="flex items-center gap-3">
                  <span className={`rounded-full px-2 py-0.5 font-label text-label-sm ${item.badgeClass}`}>
                    {item.badge}
                  </span>
                  <div>
                    <p className="font-label text-label-lg text-on-surface">{item.title}</p>
                    <p className="font-body text-body-sm text-on-surface-muted">{item.desc}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`font-label text-label-md tabular-nums ${item.rightColor}`}>{item.right}</span>
                  <ChevronRightIcon />
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Recent activity (5 cols) */}
        <div className="col-span-5 flex flex-col gap-4 rounded-sm border border-border bg-surface-card p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="font-headline text-title-md text-on-surface">Recent activity</h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-success-container px-2 py-0.5 font-label text-label-sm text-on-success-container">
                <span className="size-1.5 rounded-full bg-success" />
                Live
              </span>
            </div>
            <span className="font-label text-label-sm text-on-surface-muted">Auto-updating</span>
          </div>
          <ul className="flex flex-col gap-3">
            {[
              {
                icon: <CheckCircleIcon />,
                iconColor: "text-success",
                text: (
                  <>
                    <span className="font-label">Payment approved</span> for Al-Faisal Bilingual School ($1,450.00)
                  </>
                ),
                time: "2 mins ago · Coupon: KSA-PARTNER15",
              },
              {
                icon: <AddBusinessIcon />,
                iconColor: "text-on-surface",
                text: (
                  <>
                    <span className="font-label">School created</span> &amp; 32-day trial started: Atlas Cedar Academy (Casablanca)
                  </>
                ),
                time: "14 mins ago",
              },
              {
                icon: <UpgradeActivityIcon />,
                iconColor: "text-warning",
                text: (
                  <>
                    <span className="font-label">Upgrade requested</span> by Nile Valley Modern School (TX-8849201)
                  </>
                ),
                time: "41 mins ago",
              },
              {
                icon: <ConfirmationIcon />,
                iconColor: "text-on-surface-muted",
                text: (
                  <>
                    <span className="font-label">Coupon EGYPT20</span> redeemed by Nile Valley Modern School
                  </>
                ),
                time: "41 mins ago · Partner: Karim Hassan",
              },
            ].map((item, i) => (
              <li
                key={i}
                className={`flex items-start gap-3 ${i < 3 ? "border-b border-border pb-3" : ""}`}
              >
                <span className={`mt-0.5 ${item.iconColor}`}>{item.icon}</span>
                <div className="flex-1">
                  <p className="font-body text-body-sm text-on-surface">{item.text}</p>
                  <span className="font-label text-label-sm text-on-surface-muted tabular-nums">{item.time}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* System health strip */}
      <section className="flex items-center justify-between rounded-sm border border-border bg-surface-card px-5 py-3">
        <div className="flex items-center gap-8">
          <span className="font-label text-label-md text-on-surface">System Health</span>
          <div className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-success" />
            <span className="font-body text-body-sm text-on-surface">Core API</span>
            <span className="font-label text-label-sm text-on-surface-muted tabular-nums">42ms</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-success" />
            <span className="font-body text-body-sm text-on-surface">PostgreSQL Cluster</span>
            <span className="font-label text-label-sm text-on-surface-muted tabular-nums">99.99%</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-success" />
            <span className="font-body text-body-sm text-on-surface">Real-time WebSockets</span>
            <span className="font-label text-label-sm text-on-surface-muted tabular-nums">1,842 active</span>
          </div>
        </div>
        <span className="font-label text-label-sm text-on-surface-muted tabular-nums">Last checked: 14:56 UTC</span>
      </section>
    </div>
  );
}

/* Icons */
function PlusIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}
function DomainIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-on-surface-muted" aria-hidden="true">
      <rect x="4" y="2" width="16" height="20" rx="2" />
      <path d="M9 22v-4h6v4" />
      <path d="M8 6h.01M16 6h.01M12 6h.01M8 10h.01M16 10h.01M12 10h.01M8 14h.01M16 14h.01M12 14h.01" />
    </svg>
  );
}
function HourglassIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-on-surface-muted" aria-hidden="true">
      <path d="M5 22h14" />
      <path d="M5 2h14" />
      <path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22" />
      <path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2" />
    </svg>
  );
}
function VerifiedIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-success" aria-hidden="true">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}
function BlockIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-error" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
    </svg>
  );
}
function TrendingIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-on-surface-muted" aria-hidden="true">
      <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
      <polyline points="16 7 22 7 22 13" />
    </svg>
  );
}
function PaymentsIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-on-surface-muted" aria-hidden="true">
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <line x1="2" y1="10" x2="22" y2="10" />
    </svg>
  );
}
function UpgradeIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-warning" aria-hidden="true">
      <polyline points="17 11 12 6 7 11" />
      <polyline points="17 18 12 13 7 18" />
    </svg>
  );
}
function InboxIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-on-surface-muted" aria-hidden="true">
      <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
      <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
    </svg>
  );
}
function ChevronRightIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-on-surface-muted" aria-hidden="true">
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}
function CheckCircleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  );
}
function AddBusinessIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 10v6" />
      <path d="M9 13h6" />
      <path d="M20 7V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h6" />
      <path d="M16 21v-6" />
      <path d="M19 18h-6" />
    </svg>
  );
}
function UpgradeActivityIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="17 11 12 6 7 11" />
      <polyline points="17 18 12 13 7 18" />
    </svg>
  );
}
function ConfirmationIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-on-surface-muted" aria-hidden="true">
      <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
      <path d="M13 5v2" />
      <path d="M13 17v2" />
      <path d="M13 11v2" />
    </svg>
  );
}