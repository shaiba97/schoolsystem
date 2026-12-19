"use client";

import * as React from "react";
import { ApiError, systemApiFetch } from "@/lib/api/client";
import { useI18n } from "@/lib/i18n/locale-provider";
import { useSocket } from "@/lib/socket/use-socket";
import type {
  PlatformCurrencyRow,
  PlatformCurrencySyncResult,
  PlatformExpenseRow,
  PlatformFinancialsOverview,
  PlatformSubscriptionFinancial,
} from "@/lib/api/platform-types";
import type { PlatformUpgradeRequest } from "@/lib/api/plan-types";
import { OverviewPanel } from "@/components/financials/overview-panel";
import { SubscriptionsPanel } from "@/components/financials/subscriptions-panel";
import { CurrenciesPanel } from "@/components/financials/currencies-panel";
import { ExpensesPanel } from "@/components/financials/expenses-panel";
import { UpgradeRequestsPanel } from "@/components/financials/upgrade-requests-panel";
import { AccountsPanel } from "@/components/financials/accounts-panel";
import { PartnerCouponsClient } from "@/components/partner-coupons/partner-coupons-client";

const TABS = [
  "overview",
  "subscriptions",
  "upgrades",
  "currencies",
  "expenses",
  "partners",
  "accounts",
] as const;
type TabKey = (typeof TABS)[number];

const TAB_LABELS: Record<TabKey, string> = {
  overview: "Overview",
  subscriptions: "Subscribed Tenants",
  upgrades: "Upgrade Requests",
  currencies: "Currencies",
  expenses: "Expenses",
  partners: "Partner Coupons",
  accounts: "Accounts",
};

type Bundle = {
  overview: PlatformFinancialsOverview | null;
  subscriptions: PlatformSubscriptionFinancial[];
  currencies: PlatformCurrencyRow[];
  expenses: PlatformExpenseRow[];
};

const EMPTY: Bundle = {
  overview: null,
  subscriptions: [],
  currencies: [],
  expenses: [],
};

export function FinancialsClient() {
  const { t } = useI18n();
  const [tab, setTab] = React.useState<TabKey>("overview");
  const [data, setData] = React.useState<Bundle>(EMPTY);
  const [upgrades, setUpgrades] = React.useState<PlatformUpgradeRequest[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [isSuperAdmin, setIsSuperAdmin] = React.useState(false);
  const [syncingCurrencies, setSyncingCurrencies] = React.useState(false);
  const [currencySyncNote, setCurrencySyncNote] = React.useState<string | null>(null);
  const { socket } = useSocket();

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
      const [overview, subscriptions, currencies, expenses, upgradeRows] =
        await Promise.all([
          systemApiFetch<PlatformFinancialsOverview>("/platform/financials/overview"),
          systemApiFetch<PlatformSubscriptionFinancial[]>(
            "/platform/financials/subscriptions",
          ),
          systemApiFetch<PlatformCurrencyRow[]>("/platform/financials/currencies"),
          systemApiFetch<PlatformExpenseRow[]>("/platform/financials/expenses"),
          systemApiFetch<PlatformUpgradeRequest[]>(
            "/platform/plans/upgrade-requests",
          ).catch(() => [] as PlatformUpgradeRequest[]),
        ]);
      setData({ overview, subscriptions, currencies, expenses });
      setUpgrades(upgradeRows);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("financials.loadError"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  React.useEffect(() => {
    void load();
  }, [load]);

  // Socket-based live updates: re-fetch financial data when changes occur
  React.useEffect(() => {
    if (!socket) return;
    const handler = () => {
      void load();
    };
    socket.on("financials:update", handler);
    socket.on("payment:new", handler);
    socket.on("expense:new", handler);
    socket.on("currency:sync", handler);
    return () => {
      socket.off("financials:update", handler);
      socket.off("payment:new", handler);
      socket.off("expense:new", handler);
      socket.off("currency:sync", handler);
    };
  }, [socket, load]);

  function selectTab(next: string) {
    const value = (TABS as readonly string[]).includes(next)
      ? (next as TabKey)
      : "overview";
    setTab(value);
    window.history.replaceState(null, "", `/financials?tab=${value}`);
  }

  async function run(action: () => Promise<unknown>) {
    setActionError(null);
    try {
      await action();
      await load();
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : t("financials.saveError"),
      );
    }
  }

  return (
    <div className="flex flex-col gap-5 md:gap-6">
      <div>
        <h1 className="font-headline text-headline-lg-mobile text-on-surface md:text-headline-lg">
          Financials
        </h1>
        <p className="font-body text-body-sm text-on-surface-muted">
          Platform revenue, upgrade review queue, Binance FX rates, expenses,
          partner coupons, and receiving bank accounts.
        </p>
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
            {t("financials.unavailable")}
          </p>
          <p className="mt-1 font-body text-body-sm text-on-error-container">
            {error}
          </p>
        </div>
      ) : null}

      <section className="overflow-hidden rounded-sm border border-border bg-surface-card">
        <div
          role="tablist"
          aria-label="Financials sections"
          className="flex items-center gap-5 overflow-x-auto border-b border-border px-5"
        >
          {TABS.map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => selectTab(key)}
              className={
                tab === key
                  ? "inline-flex items-center gap-1 whitespace-nowrap border-b-2 border-primary py-3 font-label text-label-md text-on-surface"
                  : "inline-flex items-center gap-1 whitespace-nowrap border-b-2 border-transparent py-3 font-label text-label-md text-on-surface-muted hover:text-on-surface"
              }
            >
              {TAB_LABELS[key]}
              {key === "upgrades" && upgrades.length > 0 ? (
                <span className="rounded-full bg-warning px-1.5 py-0.5 font-label text-label-sm text-on-warning tabular-nums">
                  {upgrades.length}
                </span>
              ) : null}
            </button>
          ))}
        </div>

        <div className="p-5">
          {tab === "overview" ? (
            loading && !data.overview ? (
              <div aria-busy="true" className="flex flex-col gap-2">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="h-16 animate-pulse rounded-sm bg-surface-muted" />
                ))}
              </div>
            ) : (
              <OverviewPanel overview={data.overview} />
            )
          ) : null}

          {tab === "subscriptions" ? (
            loading && data.subscriptions.length === 0 ? (
              <div aria-busy="true" className="flex flex-col gap-2">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="h-14 animate-pulse rounded-sm bg-surface-muted" />
                ))}
              </div>
            ) : (
              <SubscriptionsPanel
                rows={data.subscriptions}
                currencies={data.currencies}
                isSuperAdmin={isSuperAdmin}
                onRecordPayment={(input) =>
                  run(() =>
                    systemApiFetch("/platform/financials/payments", {
                      method: "POST",
                      body: JSON.stringify(input),
                    }),
                  )
                }
                onIssueReceipt={(input) =>
                  run(() =>
                    systemApiFetch("/platform/financials/receipts", {
                      method: "POST",
                      body: JSON.stringify(input),
                    }),
                  )
                }
              />
            )
          ) : null}

          {tab === "upgrades" ? (
            <UpgradeRequestsPanel
              requests={upgrades}
              isSuperAdmin={isSuperAdmin}
              onApprove={(id) =>
                void run(() =>
                  systemApiFetch(
                    `/platform/plans/upgrade-requests/${id}/approve`,
                    { method: "POST" },
                  ),
                )
              }
            />
          ) : null}

          {tab === "currencies" ? (
            <CurrenciesPanel
              rows={data.currencies}
              isSuperAdmin={isSuperAdmin}
              syncing={syncingCurrencies}
              syncNote={currencySyncNote}
              onSync={() => {
                setSyncingCurrencies(true);
                setCurrencySyncNote(null);
                void run(async () => {
                  const result = await systemApiFetch<PlatformCurrencySyncResult>(
                    "/platform/financials/currencies/sync",
                    { method: "POST" },
                  );
                  setCurrencySyncNote(
                    result.updated.length === 0
                      ? "No live rates changed. Binance P2P had no quote for the auto-sync currencies."
                      : `Updated ${result.updated.length} live rate(s) from Binance P2P.` +
                          (result.skipped.length > 0
                            ? ` ${result.skipped.length} currency(ies) kept their stored rate.`
                            : ""),
                  );
                }).finally(() => setSyncingCurrencies(false));
              }}
              onUpdate={(code, input) =>
                run(() =>
                  systemApiFetch(`/platform/financials/currencies/${code}`, {
                    method: "PATCH",
                    body: JSON.stringify(input),
                  }),
                )
              }
            />
          ) : null}

          {tab === "expenses" ? (
            <ExpensesPanel
              rows={data.expenses}
              isSuperAdmin={isSuperAdmin}
              onLog={(input) =>
                run(() =>
                  systemApiFetch("/platform/financials/expenses", {
                    method: "POST",
                    body: JSON.stringify(input),
                  }),
                )
              }
            />
          ) : null}

          {tab === "partners" ? <PartnerCouponsClient embedded /> : null}

          {tab === "accounts" ? <AccountsPanel /> : null}
        </div>
      </section>
    </div>
  );
}
