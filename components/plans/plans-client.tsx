"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { ApiError, systemApiFetch } from "@/lib/api/client";
import { useI18n } from "@/lib/i18n/locale-provider";
import type {
  PlatformSubscription,
  PlatformTier,
} from "@/lib/api/plan-types";
import { TierCards } from "@/components/plans/tier-cards";
import { CreateTierDialog } from "@/components/plans/create-tier-dialog";

const USD_INT = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const USD2 = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function PlansClient() {
  const { t } = useI18n();
  const [tiers, setTiers] = React.useState<PlatformTier[]>([]);
  const [subscriptions, setSubscriptions] = React.useState<PlatformSubscription[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [creatingTier, setCreatingTier] = React.useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = React.useState(false);

  // Custom subscription pricing rules (local preview calculator).
  const [levelPrice, setLevelPrice] = React.useState(45);
  const [portalPrice, setPortalPrice] = React.useState(35);
  const [calcLevels, setCalcLevels] = React.useState(3);
  const [calcPortals, setCalcPortals] = React.useState(5);
  const [calcMonths, setCalcMonths] = React.useState(12);
  const [rulesSaved, setRulesSaved] = React.useState(false);

  React.useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem("sys_roles");
      const roles = raw ? (JSON.parse(raw) as string[]) : [];
      setIsSuperAdmin(roles.includes("SUPER_ADMIN"));
    } catch {
      setIsSuperAdmin(false);
    }
  }, []);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [tierRows, subscriptionRows] = await Promise.all([
        systemApiFetch<PlatformTier[]>("/platform/plans"),
        systemApiFetch<PlatformSubscription[]>("/platform/plans/subscriptions"),
      ]);
      setTiers(tierRows);
      setSubscriptions(subscriptionRows);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("plans.loadError"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  React.useEffect(() => {
    void load();
  }, [load]);

  async function run(action: () => Promise<unknown>) {
    setActionError(null);
    try {
      await action();
      await load();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : t("plans.saveError"));
    }
  }

  const counts = React.useMemo(() => {
    const map: Record<string, number> = {};
    for (const tier of tiers) {
      map[tier.id] = subscriptions.filter(
        (sub) => sub.tier === tier.code || sub.tierName === tier.name,
      ).length;
    }
    return map;
  }, [tiers, subscriptions]);

  const mostUsed = React.useMemo(() => {
    if (tiers.length === 0) return null;
    return [...tiers].sort((a, b) => (counts[b.id] ?? 0) - (counts[a.id] ?? 0))[0];
  }, [tiers, counts]);

  const totalTierSchools = React.useMemo(
    () => Object.values(counts).reduce((sum, value) => sum + value, 0),
    [counts],
  );

  const tierMrr = React.useMemo(() => {
    const map: Record<string, number> = {};
    for (const tier of tiers) {
      map[tier.id] = subscriptions
        .filter(
          (sub) => sub.tier === tier.code || sub.tierName === tier.name,
        )
        .reduce((sum, sub) => sum + (sub.monthlyUsd || 0), 0);
    }
    return map;
  }, [tiers, subscriptions]);

  const totalMrr = React.useMemo(
    () => Object.values(tierMrr).reduce((sum, value) => sum + value, 0),
    [tierMrr],
  );

  const mostUsedCount = mostUsed ? counts[mostUsed.id] ?? 0 : 0;
  const mostUsedShare =
    mostUsed && totalMrr > 0
      ? ((tierMrr[mostUsed.id] ?? 0) / totalMrr) * 100
      : 0;
  const maxCount = Math.max(1, ...Object.values(counts));

  const customSubs = React.useMemo(
    () =>
      subscriptions.filter((sub) => {
        const name = `${sub.tierName ?? ""} ${sub.tier ?? ""}`.toLowerCase();
        return name.includes("custom");
      }),
    [subscriptions],
  );

  const estimatedTotal =
    (Math.min(5, Math.max(1, calcLevels)) * levelPrice +
      Math.min(7, Math.max(1, calcPortals)) * portalPrice) *
    Math.max(1, calcMonths);

  return (
    <div className="flex flex-col gap-6">
      {/* Page header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg-mobile text-on-surface md:text-headline-lg">
            Plan Tiers &amp; Custom Subscriptions
          </h1>
          <p className="font-body text-body-sm text-on-surface-muted">
            Configure packaged SaaS tiers, modular educational levels, portal
            access, and custom pricing rules.
          </p>
        </div>
        {isSuperAdmin ? (
          <button
            type="button"
            onClick={() => setCreatingTier(true)}
            className="inline-flex h-[38px] shrink-0 items-center gap-2 rounded-sm bg-primary-btn px-4 font-label text-label-lg text-on-primary-btn hover:bg-primary"
          >
            <Plus size={18} aria-hidden />
            Create plan tier
          </button>
        ) : null}
      </div>

      {actionError ? (
        <div className="rounded-sm border border-error bg-error-container p-3">
          <p className="font-label text-label-md text-on-error-container">
            {actionError}
          </p>
        </div>
      ) : null}

      {error ? (
        <div className="rounded-sm border border-error bg-error-container p-4">
          <p className="font-label text-label-md text-on-error-container">
            {t("plans.unavailable")}
          </p>
          <p className="mt-1 font-body text-body-sm text-on-error-container">
            {error}
          </p>
        </div>
      ) : null}

      {loading && tiers.length === 0 ? (
        <div aria-busy="true" className="flex flex-col gap-3">
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="h-40 animate-pulse rounded-sm bg-surface-muted lg:col-span-5" />
            <div className="h-40 animate-pulse rounded-sm bg-surface-muted lg:col-span-7" />
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="h-56 animate-pulse rounded-sm bg-surface-muted"
              />
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* Highlight card + schools per tier chart */}
          <section className="grid gap-4 lg:grid-cols-12">
            <div className="flex flex-col justify-between gap-4 rounded-sm border border-border bg-surface-card p-5 lg:col-span-5">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-sm uppercase text-on-surface-muted">
                  Most used plan tier
                </span>
                <span className="rounded-full bg-success-container px-2 py-0.5 font-label text-label-sm text-on-success-container">
                  Top performer
                </span>
              </div>
              <div>
                <h2 className="font-headline text-headline-lg text-on-surface">
                  {mostUsed ? mostUsed.name : "—"}
                </h2>
                <p className="mt-1 font-body text-body-sm text-on-surface-muted">
                  {mostUsed
                    ? `${mostUsed.target ?? "All educational levels"} · ${USD_INT.format(mostUsed.price)}/yr`
                    : "No plan tiers defined yet"}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 border-t border-border pt-3">
                <div>
                  <span className="font-label text-label-sm text-on-surface-muted">
                    Active schools
                  </span>
                  <p className="font-stat text-stat-lg tabular-nums text-on-surface">
                    {mostUsedCount}
                  </p>
                </div>
                <div>
                  <span className="font-label text-label-sm text-on-surface-muted">
                    Share of MRR
                  </span>
                  <p className="font-stat text-stat-lg tabular-nums text-success">
                    {mostUsedShare.toFixed(1)}%
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-4 rounded-sm border border-border bg-surface-card p-5 lg:col-span-7">
              <h2 className="font-headline text-title-md text-on-surface">
                Schools per tier
              </h2>
              <div className="flex flex-col gap-3">
                {tiers.length === 0 ? (
                  <p className="font-body text-body-sm text-on-surface-muted">
                    No tiers are defined yet.
                  </p>
                ) : (
                  tiers.map((tier) => {
                    const count = counts[tier.id] ?? 0;
                    const width = Math.round((count / maxCount) * 100);
                    return (
                      <div key={tier.id} className="flex flex-col gap-1">
                        <div className="flex justify-between font-body text-body-sm">
                          <span className="text-on-surface">{tier.name}</span>
                          <span className="font-label tabular-nums text-on-surface">
                            {count} schools
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-sm bg-surface-muted">
                          <div
                            className="h-full bg-primary"
                            style={{ width: `${Math.max(width, count > 0 ? 4 : 0)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
                {totalTierSchools === 0 && tiers.length > 0 ? (
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Subscriptions will appear here once schools upgrade.
                  </p>
                ) : null}
              </div>
            </div>
          </section>

          {/* Tier cards grid */}
          <section>
            <TierCards
              tiers={tiers}
              counts={counts}
              isSuperAdmin={isSuperAdmin}
              onUpdate={(id, input) =>
                run(() =>
                  systemApiFetch(`/platform/plans/${id}`, {
                    method: "PATCH",
                    body: JSON.stringify(input),
                  }),
                )
              }
              onDelete={(id) =>
                run(() =>
                  systemApiFetch(`/platform/plans/${id}`, {
                    method: "DELETE",
                  }),
                )
              }
            />
          </section>

          {/* Custom subscription builder & pricing rules */}
          <section className="flex flex-col gap-5 rounded-sm border border-border bg-surface-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
              <div>
                <h2 className="font-headline text-title-md text-on-surface">
                  Custom Subscription Builder &amp; Pricing Rules
                </h2>
                <p className="font-body text-body-sm text-on-surface-muted">
                  Configure modular pricing per educational level and portal.
                  Minimum duration: 1 month.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRulesSaved(true)}
                className="h-[38px] rounded-sm bg-primary-btn px-4 font-label text-label-md text-on-primary-btn hover:bg-primary"
              >
                {rulesSaved ? "Pricing rules saved" : "Save pricing rules"}
              </button>
            </div>

            <div className="grid gap-5 lg:grid-cols-12">
              <div className="flex flex-col gap-4 lg:col-span-6">
                <div className="grid grid-cols-3 gap-3">
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-on-surface-muted">
                      Price / level (USD)
                    </span>
                    <input
                      type="number"
                      value={levelPrice}
                      onChange={(e) => setLevelPrice(Number(e.target.value) || 0)}
                      className="h-[38px] rounded-sm border border-border px-3 font-label text-body-md tabular-nums focus:border-border-strong focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-on-surface-muted">
                      Price / portal (USD)
                    </span>
                    <input
                      type="number"
                      value={portalPrice}
                      onChange={(e) => setPortalPrice(Number(e.target.value) || 0)}
                      className="h-[38px] rounded-sm border border-border px-3 font-label text-body-md tabular-nums focus:border-border-strong focus:outline-none"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="font-label text-label-sm text-on-surface-muted">
                      Min duration
                    </span>
                    <input
                      type="text"
                      value="1 month"
                      disabled
                      className="h-[38px] rounded-sm border border-border bg-surface-subtle px-3 font-label text-body-md text-on-surface-muted"
                    />
                  </label>
                </div>

                <div className="flex flex-col gap-3 rounded-sm border border-border bg-surface-subtle p-4">
                  <span className="font-label text-label-md text-on-surface">
                    Live Price Calculator Preview
                  </span>
                  <div className="grid grid-cols-3 gap-3">
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-sm text-on-surface-muted">
                        Levels (1–5)
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={5}
                        value={calcLevels}
                        onChange={(e) => setCalcLevels(Number(e.target.value) || 1)}
                        className="h-[38px] rounded-sm border border-border bg-surface-card px-3 font-label text-body-md tabular-nums focus:border-border-strong focus:outline-none"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-sm text-on-surface-muted">
                        Portals (1–7)
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={7}
                        value={calcPortals}
                        onChange={(e) => setCalcPortals(Number(e.target.value) || 1)}
                        className="h-[38px] rounded-sm border border-border bg-surface-card px-3 font-label text-body-md tabular-nums focus:border-border-strong focus:outline-none"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-sm text-on-surface-muted">
                        Months (min 1)
                      </span>
                      <input
                        type="number"
                        min={1}
                        value={calcMonths}
                        onChange={(e) => setCalcMonths(Number(e.target.value) || 1)}
                        className="h-[38px] rounded-sm border border-border bg-surface-card px-3 font-label text-body-md tabular-nums focus:border-border-strong focus:outline-none"
                      />
                    </label>
                  </div>
                  <div className="flex items-center justify-between border-t border-border pt-3">
                    <span className="font-body text-body-sm text-on-surface-muted">
                      Estimated total
                    </span>
                    <span className="font-stat text-headline-lg tabular-nums text-on-surface">
                      {USD2.format(estimatedTotal)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2 lg:col-span-6">
                <span className="font-label text-label-md text-on-surface">
                  Schools currently on custom subscriptions ({customSubs.length})
                </span>
                <div className="overflow-x-auto rounded-sm border border-border">
                  <table className="w-full border-collapse text-start">
                    <thead className="border-b border-border bg-surface-subtle">
                      <tr>
                        <th className="px-3 py-2 text-start font-label text-label-sm text-on-surface-muted">
                          School
                        </th>
                        <th className="px-3 py-2 text-start font-label text-label-sm text-on-surface-muted">
                          Config
                        </th>
                        <th className="px-3 py-2 text-end font-label text-label-sm text-on-surface-muted">
                          Monthly
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border text-body-sm">
                      {customSubs.length === 0 ? (
                        <tr>
                          <td
                            colSpan={3}
                            className="px-3 py-3 text-on-surface-muted"
                          >
                            No schools are on custom subscriptions yet.
                          </td>
                        </tr>
                      ) : (
                        customSubs.slice(0, 8).map((sub) => (
                          <tr key={sub.tenantId}>
                            <td className="px-3 py-2 font-label text-on-surface">
                              {sub.name}
                            </td>
                            <td className="px-3 py-2 text-on-surface-muted">
                              {sub.termYears ? `${sub.termYears}y term` : "Custom"} ·{" "}
                              {sub.studentCount} students
                            </td>
                            <td className="px-3 py-2 text-end tabular-nums">
                              {USD2.format(sub.monthlyUsd)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </section>
        </>
      )}

      {creatingTier ? (
        <CreateTierDialog
          onClose={() => setCreatingTier(false)}
          onSubmit={(input) => {
            setCreatingTier(false);
            void run(() =>
              systemApiFetch("/platform/plans", {
                method: "POST",
                body: JSON.stringify(input),
              }),
            );
          }}
        />
      ) : null}
    </div>
  );
}
