"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ApiError, systemApiFetch } from "@/lib/api/client";
import { useI18n } from "@/lib/i18n/locale-provider";
import type {
  PlatformPaymentRow,
  PlatformSubscriptionFinancial,
} from "@/lib/api/platform-types";

const USD = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const LOCAL = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Date(value).toISOString().slice(0, 10);
}

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  PAID: { label: "PAID", cls: "bg-success-container text-on-success-container" },
  PARTIAL: { label: "PARTIAL", cls: "bg-warning-container text-on-warning-container" },
  OVERDUE: { label: "OVERDUE", cls: "bg-error-container text-on-error-container" },
  UNPRICED: { label: "UNPRICED", cls: "bg-surface-muted text-on-surface-muted" },
};

export function SubscriptionDetailClient() {
  const params = useParams();
  const tenantId = params?.tenantId as string;
  const { t } = useI18n();
  const [subscription, setSubscription] = React.useState<PlatformSubscriptionFinancial | null>(null);
  const [payments, setPayments] = React.useState<PlatformPaymentRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [subs, pays] = await Promise.all([
          systemApiFetch<PlatformSubscriptionFinancial[]>("/platform/financials/subscriptions"),
          systemApiFetch<PlatformPaymentRow[]>("/platform/financials/payments"),
        ]);
        if (cancelled) return;
        const found = subs.find((s) => s.tenantId === tenantId) ?? null;
        setSubscription(found);
        setPayments(pays.filter((p) => p.tenantId === tenantId));
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof ApiError ? err.message : "Failed to load subscription.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [tenantId]);

  if (loading) {
    return (
      <div className="mx-auto flex max-w-[1440px] flex-col gap-4">
        <div className="h-8 w-48 animate-pulse rounded-sm bg-surface-muted" />
        <div className="h-40 animate-pulse rounded-sm bg-surface-muted" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto flex max-w-[1440px] flex-col gap-4">
        <div className="rounded-sm border border-error bg-error-container p-4">
          <p className="font-label text-label-md text-on-error-container">{error}</p>
        </div>
      </div>
    );
  }

  if (!subscription) {
    return (
      <div className="mx-auto flex max-w-[1440px] flex-col gap-4">
        <Link
          href="/financials?tab=subscriptions"
          className="inline-flex items-center gap-1 font-label text-label-md text-on-surface-muted hover:text-on-surface"
        >
          <ChevronLeftIcon />
          Back to subscriptions
        </Link>
        <div className="rounded-sm border border-border bg-surface-card p-6">
          <p className="font-body text-body-sm text-on-surface-muted">Subscription not found.</p>
        </div>
      </div>
    );
  }

  const badge = STATUS_BADGE[subscription.status] ?? STATUS_BADGE.UNPRICED;
  const paidPct =
    subscription.termTotal && subscription.termTotal > 0
      ? Math.round(((subscription.paidAmount ?? 0) / subscription.termTotal) * 100)
      : 0;

  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-6">
      {/* Back link */}
      <div>
        <Link
          href="/financials?tab=subscriptions"
          className="inline-flex items-center gap-1 font-label text-label-md text-on-surface-muted hover:text-on-surface"
        >
          <ChevronLeftIcon />
          Back to subscriptions
        </Link>
      </div>

      {/* Header card */}
      <div className="flex flex-col gap-4 rounded-sm border border-border bg-surface-card p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex size-12 items-center justify-center rounded-sm bg-surface-muted font-headline text-title-md text-on-surface">
              {subscription.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="font-headline text-headline-lg text-on-surface">{subscription.name}</h1>
                <span className={`inline-flex rounded-full px-2.5 py-0.5 font-label text-label-sm ${badge.cls}`}>
                  {badge.label}
                </span>
              </div>
              <p className="font-body text-body-sm text-on-surface-muted">
                {subscription.slug} · {subscription.countryCode ?? "—"} · {subscription.currency}
              </p>
            </div>
          </div>
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-4 gap-4 border-t border-border pt-4">
          <div className="flex flex-col gap-0.5">
            <span className="font-label text-label-sm text-on-surface-muted">Plan</span>
            <span className="font-label text-label-lg text-on-surface">{subscription.tierName ?? "—"}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="font-label text-label-sm text-on-surface-muted">Monthly</span>
            <span className="font-stat text-stat-lg text-on-surface tabular-nums">
              {subscription.localPrice === null
                ? "—"
                : `${LOCAL.format(subscription.localPrice)} ${subscription.currency}`}
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="font-label text-label-sm text-on-surface-muted">Term total</span>
            <span className="font-stat text-stat-lg text-on-surface tabular-nums">
              {USD.format(subscription.termTotal)}
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="font-label text-label-sm text-on-surface-muted">Paid</span>
            <span className="font-stat text-stat-lg text-on-surface tabular-nums">
              {USD.format(subscription.paidAmount ?? 0)}
            </span>
          </div>
        </div>
      </div>

      {/* Two-column details */}
      <div className="grid grid-cols-2 gap-6">
        {/* Subscription info */}
        <div className="rounded-sm border border-border bg-surface-card p-6">
          <h2 className="mb-4 font-headline text-title-md text-on-surface">Subscription details</h2>
          <Field label="Tier" value={subscription.tierName ?? "—"} />
          <Field label="License ID" value={subscription.licenseId ?? "—"} />
          <Field label="Started" value={formatDate(subscription.startedAt)} />
          <Field label="Expires" value={formatDate(subscription.expiresAt)} />
          <Field label="Term (years)" value={subscription.termYears ?? "—"} />
          <Field label="Currency" value={subscription.currency} />
          <Field label="Rate to USD" value={subscription.rateToUsd ?? "—"} />
        </div>

        {/* Payment summary */}
        <div className="rounded-sm border border-border bg-surface-card p-6">
          <h2 className="mb-4 font-headline text-title-md text-on-surface">Payment summary</h2>
          <Field label="Yearly price" value={USD.format(subscription.yearlyPrice)} />
          <Field label="Term total" value={USD.format(subscription.termTotal)} />
          <Field label="Paid amount" value={USD.format(subscription.paidAmount ?? 0)} />
          <Field
            label="Outstanding"
            value={subscription.outstanding === null ? "—" : USD.format(subscription.outstanding)}
          />
          <Field label="Status" value={subscription.status} />
          <div className="mt-3">
            <div className="mb-1 flex justify-between font-body text-body-sm text-on-surface-muted">
              <span>Payment progress</span>
              <span className="tabular-nums">{paidPct}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-sm bg-surface-muted">
              <div
                className={`h-full ${paidPct >= 100 ? "bg-success" : "bg-primary"}`}
                style={{ width: `${Math.min(100, paidPct)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Payment history */}
      <div className="rounded-sm border border-border bg-surface-card p-6">
        <h2 className="mb-4 font-headline text-title-md text-on-surface">Payment history</h2>
        {payments.length === 0 ? (
          <p className="font-body text-body-sm text-on-surface-muted">No payments recorded yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {payments.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 py-2.5">
                <span className="font-stat text-label-lg text-on-surface tabular-nums">
                  {LOCAL.format(p.amount)} {p.currency}
                </span>
                <span className="font-body text-body-sm text-on-surface-muted">
                  {p.method.replace(/_/g, " ").toLowerCase()}
                </span>
                <span className="font-body text-body-sm text-on-surface-muted tabular-nums">
                  {formatDate(p.paidAt)}
                </span>
                {p.reference ? (
                  <span className="font-mono text-body-sm text-on-surface-muted">{p.reference}</span>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-border py-2.5">
      <dt className="font-body text-body-sm text-on-surface-muted">{label}</dt>
      <dd className="font-label text-label-md text-on-surface">{value}</dd>
    </div>
  );
}

function ChevronLeftIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="15 18 9 12 15 6" />
    </svg>
  );
}