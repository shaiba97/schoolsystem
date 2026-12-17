"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ApiError, systemApiFetch } from "@/lib/api/client";
import type {
  PlatformPaymentRow,
  PlatformSubscriptionFinancial,
} from "@/lib/api/platform-types";

const USD2 = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const LOCAL = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Date(value).toISOString().slice(0, 10);
}

function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "S";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

function daysRemaining(expiresAt: string | null, now: number): number | null {
  if (!expiresAt) return null;
  const diff = new Date(expiresAt).getTime() - now;
  if (Number.isNaN(diff)) return null;
  return Math.max(0, Math.ceil(diff / 86_400_000));
}

export function SubscriptionDetailClient() {
  const params = useParams();
  const tenantId = params?.tenantId as string;
  const [subscription, setSubscription] =
    React.useState<PlatformSubscriptionFinancial | null>(null);
  const [payments, setPayments] = React.useState<PlatformPaymentRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [now] = React.useState(() => Date.now());

  React.useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [subs, pays] = await Promise.all([
          systemApiFetch<PlatformSubscriptionFinancial[]>(
            "/platform/financials/subscriptions",
          ),
          systemApiFetch<PlatformPaymentRow[]>("/platform/financials/payments"),
        ]);
        if (cancelled) return;
        const found = subs.find((s) => s.tenantId === tenantId) ?? null;
        setSubscription(found);
        setPayments(pays.filter((p) => p.tenantId === tenantId));
      } catch (err) {
        if (cancelled) return;
        setError(
          err instanceof ApiError
            ? err.message
            : "Failed to load subscription.",
        );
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
      <div className="flex flex-col gap-4" aria-busy="true">
        <div className="h-28 animate-pulse rounded-sm bg-surface-muted" />
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="h-44 animate-pulse rounded-sm bg-surface-muted lg:col-span-8" />
          <div className="h-44 animate-pulse rounded-sm bg-surface-muted lg:col-span-4" />
        </div>
        <div className="h-48 animate-pulse rounded-sm bg-surface-muted" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-sm border border-error bg-error-container p-4">
        <p className="font-label text-label-md text-on-error-container">
          {error}
        </p>
      </div>
    );
  }

  if (!subscription) {
    return (
      <div className="flex flex-col gap-4">
        <Link
          href="/financials?tab=subscriptions"
          className="inline-flex items-center gap-1 font-label text-label-md text-on-surface-muted hover:text-on-surface"
        >
          <ArrowLeft size={16} aria-hidden className="rtl:rotate-180" />
          Back to Financials
        </Link>
        <div className="rounded-sm border border-border bg-surface-card p-6">
          <p className="font-body text-body-sm text-on-surface-muted">
            Subscription not found.
          </p>
        </div>
      </div>
    );
  }

  const remaining = daysRemaining(subscription.expiresAt, now);
  const active = subscription.tenantStatus === "ACTIVE";
  const localTerm =
    subscription.localTermTotal !== null
      ? `${LOCAL.format(subscription.localTermTotal)} ${subscription.currency}`
      : null;

  return (
    <div className="flex flex-col gap-5 md:gap-6">
      <Link
        href="/financials?tab=subscriptions"
        className="inline-flex w-fit items-center gap-1 rounded-sm border border-border bg-surface-card px-3 py-2 font-label text-label-md text-on-surface hover:border-border-strong"
      >
        <ArrowLeft size={16} aria-hidden className="rtl:rotate-180" />
        Back to Financials
      </Link>

      {/* School profile card */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-sm border border-border bg-surface-card p-5">
        <div className="flex items-center gap-4">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-sm bg-primary font-headline text-title-md text-on-primary">
            {initials(subscription.name)}
          </div>
          <div>
            <h1 className="font-headline text-headline-lg-mobile text-on-surface md:text-headline-lg">
              {subscription.name}
            </h1>
            <p className="font-body text-body-sm text-on-surface-muted">
              {subscription.countryCode ?? "—"} · {subscription.slug}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="h-[38px] rounded-sm border border-border bg-surface-card px-3 font-label text-label-md text-on-surface hover:border-border-strong"
          >
            Record payment
          </button>
          <button
            type="button"
            className="h-[38px] rounded-sm border border-border bg-surface-card px-3 font-label text-label-md text-on-surface hover:border-border-strong"
          >
            Upgrade
          </button>
          <button
            type="button"
            className="h-[38px] rounded-sm bg-primary-btn px-3 font-label text-label-md text-on-primary-btn hover:bg-primary"
          >
            Renew
          </button>
          <button
            type="button"
            className="h-[38px] rounded-sm bg-error px-3 font-label text-label-md text-on-error"
          >
            Terminate
          </button>
        </div>
      </section>

      {/* Subscription details & coupon */}
      <section className="grid gap-4 lg:grid-cols-12">
        <div className="flex flex-col gap-4 rounded-sm border border-border bg-surface-card p-5 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <h2 className="font-headline text-title-md text-on-surface">
              Subscription Details
            </h2>
            <span
              className={
                active
                  ? "inline-flex items-center gap-1 rounded-full bg-success-container px-2 py-1"
                  : "inline-flex items-center gap-1 rounded-full bg-error-container px-2 py-1"
              }
            >
              <span
                className={
                  active
                    ? "size-1.5 rounded-full bg-success"
                    : "size-1.5 rounded-full bg-error"
                }
                aria-hidden
              />
              <span
                className={
                  active
                    ? "font-label text-label-sm text-on-success-container"
                    : "font-label text-label-sm text-on-error-container"
                }
              >
                {active ? "Active" : subscription.status}
                {remaining !== null ? ` · ${remaining} days remaining` : ""}
              </span>
            </span>
          </div>
          <dl className="grid gap-4 font-body text-body-sm sm:grid-cols-3">
            <div>
              <dt className="text-on-surface-muted">Plan tier</dt>
              <dd className="mt-1 font-label text-label-lg text-on-surface">
                {subscription.tierName ?? "—"}
              </dd>
            </div>
            <div>
              <dt className="text-on-surface-muted">Billing term</dt>
              <dd className="mt-1 font-label text-label-lg text-on-surface">
                {subscription.termYears
                  ? subscription.termYears > 1
                    ? `${subscription.termYears} Years`
                    : "Annual"
                  : "Annual"}
              </dd>
            </div>
            <div>
              <dt className="text-on-surface-muted">Price (USD / Local)</dt>
              <dd className="mt-1 font-label text-label-lg tabular-nums text-on-surface">
                {USD2.format(subscription.termTotal)}
                {subscription.localTermTotal !== null
                  ? ` / ${LOCAL.format(subscription.localTermTotal)} ${subscription.currency}`
                  : localTerm
                    ? ` / ${localTerm}`
                    : ""}
              </dd>
            </div>
            <div>
              <dt className="text-on-surface-muted">Start date</dt>
              <dd className="mt-1 tabular-nums text-on-surface">
                {formatDate(subscription.startedAt)}
              </dd>
            </div>
            <div>
              <dt className="text-on-surface-muted">End date</dt>
              <dd className="mt-1 tabular-nums text-on-surface">
                {formatDate(subscription.expiresAt)}
              </dd>
            </div>
            <div>
              <dt className="text-on-surface-muted">Included</dt>
              <dd className="mt-1 text-on-surface">
                5 Levels · {subscription.tier ? "7 Portals" : "—"}
              </dd>
            </div>
          </dl>
        </div>

        <div className="flex flex-col gap-3 rounded-sm border border-border bg-surface-card p-5 lg:col-span-4">
          <h2 className="border-b border-border pb-3 font-headline text-title-md text-on-surface">
            Coupon &amp; Partner
          </h2>
          <div className="flex flex-col gap-2 font-body text-body-sm">
            <div>
              <span className="text-on-surface-muted">Payment status:</span>{" "}
              <strong className="font-label text-on-surface">
                {subscription.status}
              </strong>
            </div>
            <div>
              <span className="text-on-surface-muted">Coupon code:</span>{" "}
              <strong className="font-label text-on-surface">—</strong>
            </div>
            <div>
              <span className="text-on-surface-muted">Partner:</span>{" "}
              <strong className="font-label text-on-surface">—</strong>
            </div>
            <div>
              <span className="text-on-surface-muted">Commission earned:</span>{" "}
              <strong className="font-label tabular-nums text-success">
                {USD2.format(0)}
              </strong>
            </div>
          </div>
        </div>
      </section>

      {/* Payment history & upgrade request history */}
      <section className="flex flex-col gap-4 rounded-sm border border-border bg-surface-card p-5">
        <h2 className="font-headline text-title-md text-on-surface">
          Payment History
        </h2>
        <div className="overflow-x-auto rounded-sm border border-border">
          <table className="w-full border-collapse text-start">
            <thead className="border-b border-border bg-surface-subtle">
              <tr>
                <th className="px-3 py-2 text-start font-label text-label-sm text-on-surface-muted">
                  Date
                </th>
                <th className="px-3 py-2 text-end font-label text-label-sm text-on-surface-muted">
                  Amount
                </th>
                <th className="px-3 py-2 text-start font-label text-label-sm text-on-surface-muted">
                  Method
                </th>
                <th className="px-3 py-2 text-start font-label text-label-sm text-on-surface-muted">
                  Transaction ID
                </th>
                <th className="px-3 py-2 text-end font-label text-label-sm text-on-surface-muted">
                  Receipt
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-body-sm tabular-nums">
              {payments.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-3 py-4 text-on-surface-muted"
                  >
                    No payments recorded yet.
                  </td>
                </tr>
              ) : (
                payments.map((p) => (
                  <tr key={p.id}>
                    <td className="px-3 py-2">{formatDate(p.paidAt)}</td>
                    <td className="px-3 py-2 text-end font-label">
                      {LOCAL.format(p.amount)} {p.currency}
                    </td>
                    <td className="px-3 py-2">
                      {p.method.replace(/_/g, " ")}
                    </td>
                    <td className="px-3 py-2">{p.reference ?? "—"}</td>
                    <td className="px-3 py-2 text-end">
                      <span className="font-label text-on-surface-muted">
                        —
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <h2 className="mt-2 font-headline text-title-md text-on-surface">
          Upgrade Request History
        </h2>
        <div className="overflow-x-auto rounded-sm border border-border">
          <table className="w-full border-collapse text-start">
            <thead className="border-b border-border bg-surface-subtle">
              <tr>
                <th className="px-3 py-2 text-start font-label text-label-sm text-on-surface-muted">
                  Requested
                </th>
                <th className="px-3 py-2 text-start font-label text-label-sm text-on-surface-muted">
                  Target Plan
                </th>
                <th className="px-3 py-2 text-start font-label text-label-sm text-on-surface-muted">
                  Reviewed by
                </th>
                <th className="px-3 py-2 text-start font-label text-label-sm text-on-surface-muted">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-body-sm">
              <tr>
                <td className="px-3 py-2 tabular-nums">
                  {formatDate(subscription.startedAt)}
                </td>
                <td className="px-3 py-2">
                  {subscription.tierName ?? "Plan"} ({subscription.termYears ?? 1}y)
                </td>
                <td className="px-3 py-2">System</td>
                <td className="px-3 py-2">
                  <span
                    className={
                      active
                        ? "rounded-full bg-success-container px-2 py-0.5 font-label text-label-sm text-on-success-container"
                        : "rounded-full bg-warning-container px-2 py-0.5 font-label text-label-sm text-on-warning-container"
                    }
                  >
                    {active ? "Approved" : subscription.status}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
