"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ApiError, systemApiFetch } from "@/lib/api/client";
import { useI18n } from "@/lib/i18n/locale-provider";
import {
  PORTAL_MODULES,
  type PlatformTenantDetail,
  type PortalModuleName,
} from "@/lib/api/platform-types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const TABS = ["overview", "modules", "billing", "data"] as const;
type TabKey = (typeof TABS)[number];

const STATUS_BADGE: Record<
  PlatformTenantDetail["status"],
  { label: string; cls: string }
> = {
  ACTIVE: { label: "ACTIVE", cls: "bg-success-container text-on-success-container" },
  TRIAL: { label: "TRIAL", cls: "bg-warning-container text-on-warning-container" },
  PENDING: { label: "PENDING", cls: "bg-surface-muted text-on-surface-muted" },
  SUSPENDED: { label: "SUSPENDED", cls: "bg-error-container text-on-error-container" },
  ARCHIVED: { label: "ARCHIVED", cls: "bg-surface-muted text-on-surface-muted" },
};

const CURRENCY = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Date(value).toISOString().slice(0, 10);
}

function formatTimestamp(value: string) {
  return new Date(value).toISOString().replace("T", " ").slice(0, 16);
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-border py-2.5">
      <dt className="font-body text-body-sm text-on-surface-muted">{label}</dt>
      <dd className="font-label text-label-md text-on-surface">{value}</dd>
    </div>
  );
}

export function TenantDetailClient({
  initialTenant,
  initialTab,
}: {
  initialTenant: PlatformTenantDetail;
  initialTab: TabKey;
}) {
  const router = useRouter();
  const { t } = useI18n();
  const [tenant, setTenant] = React.useState(initialTenant);
  const [tab, setTab] = React.useState<TabKey>(initialTab);
  const [error, setError] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState<string | null>(null);
  const [isSuperAdmin, setIsSuperAdmin] = React.useState(false);

  React.useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem("sys_roles");
      const roles = raw ? (JSON.parse(raw) as string[]) : [];
      setIsSuperAdmin(roles.includes("SUPER_ADMIN"));
    } catch {
      setIsSuperAdmin(false);
    }
  }, []);

  function selectTab(next: string) {
    const value = (TABS as readonly string[]).includes(next) ? (next as TabKey) : "overview";
    setTab(value);
    const url = `/tenants/${tenant.id}?tab=${value}`;
    window.history.replaceState(null, "", url);
  }

  async function run(key: string, action: () => Promise<void>) {
    setPending(key);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t("tenantDetail.saveError"));
    } finally {
      setPending(null);
    }
  }

  function changeStatus(next: PlatformTenantDetail["status"]) {
    return run("status", async () => {
      const result = await systemApiFetch<{ id: string; status: PlatformTenantDetail["status"] }>(
        `/platform/tenants/${tenant.id}/status`,
        { method: "PATCH", body: JSON.stringify({ status: next }) },
      );
      setTenant((current) => ({ ...current, status: result.status }));
      router.refresh();
    });
  }

  function toggleModule(module: PortalModuleName, enabled: boolean) {
    return run(`module:${module}`, async () => {
      const result = await systemApiFetch<{ module: string; enabled: boolean }>(
        `/platform/tenants/${tenant.id}/modules/${module}`,
        { method: "PATCH", body: JSON.stringify({ enabled }) },
      );
      setTenant((current) => ({
        ...current,
        modules: current.modules.map((row) =>
          row.module === module ? { ...row, enabled: result.enabled } : row,
        ),
      }));
    });
  }

  function toggleFlag(key: string, enabled: boolean) {
    return run(`flag:${key}`, async () => {
      const result = await systemApiFetch<{ key: string; enabled: boolean }>(
        `/platform/tenants/${tenant.id}/flags/${encodeURIComponent(key)}`,
        { method: "PATCH", body: JSON.stringify({ enabled }) },
      );
      setTenant((current) => ({
        ...current,
        featureFlags: current.featureFlags.map((row) =>
          row.key === key ? { ...row, enabled: result.enabled } : row,
        ),
      }));
    });
  }

  function restoreSchool() {
    return run("status", async () => {
      const result = await systemApiFetch<{ id: string; status: string }>(
        `/platform/tenants/${tenant.id}/unarchive`,
        { method: "POST" },
      );
      setTenant((current) => ({ ...current, status: result.status as typeof current.status }));
      router.refresh();
    });
  }

  const badge = STATUS_BADGE[tenant.status];
  const enabledModules = tenant.modules.filter((r) => r.enabled).length;

  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-6">
      {/* School header card */}
      <div className="flex flex-col gap-4 rounded-sm border border-border bg-surface-card p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex size-12 items-center justify-center rounded-sm bg-surface-muted font-headline text-title-md text-on-surface">
              {tenant.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="font-headline text-headline-lg text-on-surface">{tenant.name}</h1>
                <span className={`inline-flex rounded-full px-2.5 py-0.5 font-label text-label-sm ${badge.cls}`}>
                  {badge.label}
                </span>
              </div>
              {tenant.nameAr ? (
                <p className="font-arabic text-arabic-body text-on-surface-muted" dir="rtl">
                  {tenant.nameAr}
                </p>
              ) : null}
              <p className="font-body text-body-sm text-on-surface-muted">
                {tenant.slug} · {tenant.countryCode ?? "—"} · Created {formatDate(tenant.createdAt)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {tenant.status !== "SUSPENDED" && tenant.status !== "ARCHIVED" ? (
              <button
                type="button"
                disabled={pending === "status"}
                onClick={() => void changeStatus("SUSPENDED")}
                className="inline-flex h-[34px] items-center rounded-sm border border-border bg-surface-card px-3 font-label text-label-md text-on-surface hover:bg-surface-subtle disabled:opacity-50"
              >
                Suspend
              </button>
            ) : null}
            {tenant.status === "SUSPENDED" ? (
              <button
                type="button"
                disabled={pending === "status"}
                onClick={() => void changeStatus("ACTIVE")}
                className="inline-flex h-[34px] items-center rounded-sm bg-primary-btn px-3 font-label text-label-md text-on-primary-btn hover:bg-primary disabled:opacity-50"
              >
                Reactivate
              </button>
            ) : null}
            {tenant.status === "ARCHIVED" ? (
              <button
                type="button"
                disabled={pending === "status"}
                onClick={() => void restoreSchool()}
                className="inline-flex h-[34px] items-center rounded-sm bg-primary-btn px-3 font-label text-label-md text-on-primary-btn hover:bg-primary disabled:opacity-50"
              >
                Restore
              </button>
            ) : null}
            {tenant.status !== "ARCHIVED" ? (
              <button
                type="button"
                disabled={pending === "status"}
                onClick={() => void changeStatus("ARCHIVED")}
                className="inline-flex h-[34px] items-center rounded-sm border border-error bg-surface-card px-3 font-label text-label-md text-error hover:bg-error-container disabled:opacity-50"
              >
                Archive
              </button>
            ) : null}
          </div>
        </div>

        {/* Quick stats row */}
        <div className="grid grid-cols-4 gap-4 border-t border-border pt-4">
          <div className="flex flex-col gap-0.5">
            <span className="font-label text-label-sm text-on-surface-muted">Status</span>
            <span className="font-label text-label-lg text-on-surface">{badge.label}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="font-label text-label-sm text-on-surface-muted">Plan</span>
            <span className="font-label text-label-lg text-on-surface">
              {tenant.licenses[0]?.plan.name ?? "—"}
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="font-label text-label-sm text-on-surface-muted">Users</span>
            <span className="font-stat text-stat-lg text-on-surface tabular-nums">{tenant.counts.users}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="font-label text-label-sm text-on-surface-muted">Portals</span>
            <span className="font-stat text-stat-lg text-on-surface tabular-nums">{enabledModules}</span>
          </div>
        </div>
      </div>

      {error ? (
        <div className="rounded-sm border border-error bg-error-container p-4">
          <p className="font-label text-label-md text-on-error-container">{error}</p>
        </div>
      ) : null}

      {/* Tabs */}
      <Tabs value={tab} onValueChange={(value) => selectTab(String(value))}>
        <TabsList className="w-full justify-start rounded-sm border border-border bg-surface-card p-1">
          <TabsTrigger value="overview" className="rounded-sm px-4 py-1.5 font-label text-label-md data-[state=active]:bg-primary data-[state=active]:text-on-primary">
            Overview
          </TabsTrigger>
          <TabsTrigger value="modules" className="rounded-sm px-4 py-1.5 font-label text-label-md data-[state=active]:bg-primary data-[state=active]:text-on-primary">
            Modules
          </TabsTrigger>
          <TabsTrigger value="billing" className="rounded-sm px-4 py-1.5 font-label text-label-md data-[state=active]:bg-primary data-[state=active]:text-on-primary">
            Billing
          </TabsTrigger>
          <TabsTrigger value="data" className="rounded-sm px-4 py-1.5 font-label text-label-md data-[state=active]:bg-primary data-[state=active]:text-on-primary">
            Flags
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4">
          <div className="grid grid-cols-2 gap-6">
            {/* School info */}
            <div className="rounded-sm border border-border bg-surface-card p-6">
              <h2 className="mb-4 font-headline text-title-md text-on-surface">School information</h2>
              <Field label="Email" value={tenant.email ?? "—"} />
              <Field label="Phone" value={tenant.phone ?? "—"} />
              <Field label="Country" value={tenant.countryCode ?? "—"} />
              <Field label="Currency" value={tenant.currencyCode} />
              <Field label="Timezone" value={tenant.timezone} />
              <Field label="Weekend" value={tenant.weekendDays.join(", ")} />
              <Field label="Website" value={tenant.websiteUrl ?? "—"} />
            </div>

            {/* Usage */}
            <div className="rounded-sm border border-border bg-surface-card p-6">
              <h2 className="mb-4 font-headline text-title-md text-on-surface">Usage</h2>
              <Field label="Staff" value={tenant.counts.users} />
              <Field label="Students" value={tenant.counts.students} />
              <Field label="Teachers" value={tenant.counts.teachers} />
              <Field label="Enabled portals" value={enabledModules} />
              <Field label="Enabled modules" value={tenant.modules.filter((r) => r.enabled).length} />
            </div>
          </div>

          {/* Recent activity */}
          <div className="mt-6 rounded-sm border border-border bg-surface-card p-6">
            <h2 className="mb-4 font-headline text-title-md text-on-surface">Recent activity</h2>
            {tenant.recentActivity.length === 0 ? (
              <p className="font-body text-body-sm text-on-surface-muted">No activity recorded yet.</p>
            ) : (
              <ul className="divide-y divide-border">
                {tenant.recentActivity.map((entry) => (
                  <li key={entry.id} className="flex flex-col gap-0.5 py-2.5">
                    <span className="font-label text-label-md text-on-surface">{entry.action}</span>
                    <span className="font-body text-body-sm text-on-surface-muted">
                      {formatTimestamp(entry.createdAt)}
                      {entry.oldValues || entry.newValues
                        ? ` · ${JSON.stringify(entry.newValues ?? entry.oldValues)}`
                        : ""}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </TabsContent>

        <TabsContent value="modules" className="mt-4">
          <div className="rounded-sm border border-border bg-surface-card p-6">
            <p className="mb-4 font-body text-body-sm text-on-surface-muted">
              Toggle portal access for this school. Changes take effect immediately.
            </p>
            <ul className="divide-y divide-border">
              {PORTAL_MODULES.map((module) => {
                const row = tenant.modules.find((entry) => entry.module === module);
                const enabled = row?.enabled ?? false;
                return (
                  <li key={module} className="flex items-center justify-between py-3">
                    <div>
                      <p className="font-label text-label-lg text-on-surface">{module.toLowerCase()}</p>
                      <p className="font-body text-body-sm text-on-surface-muted">
                        {enabled ? "Enabled" : "Disabled"}
                      </p>
                    </div>
                    <Switch
                      checked={enabled}
                      disabled={!isSuperAdmin || pending === `module:${module}`}
                      onCheckedChange={(next: boolean) => void toggleModule(module, next)}
                      aria-label={`Toggle ${module.toLowerCase()} portal`}
                    />
                  </li>
                );
              })}
            </ul>
          </div>
        </TabsContent>

        <TabsContent value="billing" className="mt-4">
          <div className="flex flex-col gap-6">
            <div className="rounded-sm border border-border bg-surface-card p-6">
              <h2 className="mb-4 font-headline text-title-md text-on-surface">Licenses</h2>
              {tenant.licenses.length === 0 ? (
                <p className="font-body text-body-sm text-on-surface-muted">No licenses found.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {tenant.licenses.map((license) => (
                    <li key={license.id} className="flex flex-wrap items-center gap-3 py-3">
                      <span className="font-label text-label-lg text-on-surface">{license.plan.name}</span>
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 font-label text-label-sm ${
                          license.status === "ACTIVE"
                            ? "bg-success-container text-on-success-container"
                            : "bg-surface-muted text-on-surface-muted"
                        }`}
                      >
                        {license.status}
                      </span>
                      <span className="font-body text-body-sm text-on-surface-muted">
                        {license.plan.billingModel === "ANNUAL"
                          ? `${CURRENCY.format(license.plan.price)} / year`
                          : `${CURRENCY.format(license.plan.price)} one-off`}
                      </span>
                      <span className="ml-auto font-body text-body-sm text-on-surface-muted tabular-nums">
                        {formatDate(license.startedAt)} → {formatDate(license.expiresAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-sm border border-border bg-surface-card p-6">
              <h2 className="mb-4 font-headline text-title-md text-on-surface">Invoices</h2>
              {tenant.invoices.length === 0 ? (
                <p className="font-body text-body-sm text-on-surface-muted">No invoices found.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {tenant.invoices.map((invoice) => (
                    <li key={invoice.id} className="flex flex-wrap items-center gap-3 py-3">
                      <span className="font-label text-label-md text-on-surface tabular-nums">{invoice.number}</span>
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 font-label text-label-sm ${
                          invoice.status === "PAID"
                            ? "bg-success-container text-on-success-container"
                            : "bg-warning-container text-on-warning-container"
                        }`}
                      >
                        {invoice.status}
                      </span>
                      <span className="font-body text-body-sm text-on-surface-muted">{invoice.kind}</span>
                      <span className="ml-auto font-stat text-label-lg text-on-surface tabular-nums">
                        {CURRENCY.format(invoice.amount)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="data" className="mt-4">
          <div className="rounded-sm border border-border bg-surface-card p-6">
            <p className="mb-4 font-body text-body-sm text-on-surface-muted">
              Feature flags for this school. Toggle to enable or disable specific features.
            </p>
            {tenant.featureFlags.length === 0 ? (
              <p className="font-body text-body-sm text-on-surface-muted">No feature flags configured.</p>
            ) : (
              <ul className="divide-y divide-border">
                {tenant.featureFlags.map((flag) => (
                  <li key={flag.id} className="flex items-center justify-between py-3">
                    <div>
                      <p className="font-mono text-body-sm text-on-surface">{flag.key}</p>
                      <p className="font-body text-body-sm text-on-surface-muted">
                        {flag.enabled ? "Enabled" : "Disabled"}
                      </p>
                    </div>
                    <Switch
                      checked={flag.enabled}
                      disabled={!isSuperAdmin || pending === `flag:${flag.key}`}
                      onCheckedChange={(next: boolean) => void toggleFlag(flag.key, next)}
                      aria-label={`Toggle ${flag.key}`}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}