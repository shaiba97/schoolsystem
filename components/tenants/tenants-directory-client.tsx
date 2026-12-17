"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, ChevronLeft, ChevronRight, Building2 } from "lucide-react";
import { systemApiFetch, ApiError } from "@/lib/api/client";
import { useI18n } from "@/lib/i18n/locale-provider";
import type { MessageKey } from "@/lib/i18n/messages";
import type {
  PlatformTenantList,
  PlatformTenantListItem,
} from "@/lib/api/platform-types";

const STATUS_FILTERS: Array<{ value: string; label: string }> = [
  { value: "", label: "All statuses" },
  { value: "ACTIVE", label: "Active" },
  { value: "TRIAL", label: "Free trial" },
  { value: "PENDING", label: "Pending" },
  { value: "SUSPENDED", label: "Suspended" },
  { value: "ARCHIVED", label: "Archived" },
];

const STATUS_BADGE: Record<
  PlatformTenantListItem["status"],
  { label: string; cls: string }
> = {
  ACTIVE: { label: "ACTIVE", cls: "bg-success-container text-on-success-container" },
  TRIAL: { label: "TRIAL", cls: "bg-warning-container text-on-warning-container" },
  PENDING: { label: "PENDING", cls: "bg-surface-muted text-on-surface-muted" },
  SUSPENDED: { label: "SUSPENDED", cls: "bg-error-container text-on-error-container" },
  ARCHIVED: { label: "ARCHIVED", cls: "bg-surface-muted text-on-surface-muted" },
};

function formatDate(iso: string): string {
  try {
    return new Date(iso).toISOString().slice(0, 10);
  } catch {
    return iso;
  }
}

export function TenantsDirectoryClient() {
  const router = useRouter();
  const { t } = useI18n();
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [data, setData] = React.useState<PlatformTenantList | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (status) params.set("status", status);
      params.set("page", String(page));
      params.set("limit", "20");

      try {
        const result = await systemApiFetch<PlatformTenantList>(
          `/platform/tenants?${params.toString()}`,
          { signal: controller.signal },
        );
        if (!cancelled) setData(result);
      } catch (err) {
        if (cancelled) return;
        setData(null);
        setError(
          err instanceof ApiError ? err.message : t("tenants.loadError" as MessageKey),
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [search, status, page, t]);

  function applySearch(value: string) {
    setSearch(value);
    setPage(1);
  }

  const totalSchools = data?.total ?? 0;
  const totalPages = data?.pageCount ?? 1;
  const currentPage = data?.page ?? page;

  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-6">
      {/* Page header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Schools</h1>
          <p className="font-body text-body-sm text-on-surface-muted">
            All tenant schools registered on the Edara platform. Manage status, plans, modules and staff access.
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

      {/* Filter bar */}
      <div className="flex items-center gap-3 rounded-sm border border-border bg-surface-card p-3">
        <div className="relative flex-1">
          <Search size={16} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-muted" />
          <input
            type="text"
            value={search}
            onChange={(e) => applySearch(e.target.value)}
            placeholder="Search by name, slug, or country..."
            className="h-[38px] w-full rounded-sm border border-border bg-surface-card pl-9 pr-3 font-body text-body-md text-on-surface placeholder:text-on-surface-muted focus:border-border-strong focus:outline-none focus:ring-0"
          />
        </div>
        <div className="flex items-center gap-2">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value || "all"}
              type="button"
              onClick={() => {
                setStatus(f.value);
                setPage(1);
              }}
              className={
                status === f.value
                  ? "rounded-sm bg-primary px-3 py-1.5 font-label text-label-md text-on-primary"
                  : "rounded-sm border border-border bg-surface-card px-3 py-1.5 font-label text-label-md text-on-surface-muted hover:text-on-surface"
              }
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Error state */}
      {error ? (
        <div className="rounded-sm border border-error bg-error-container p-4">
          <p className="font-label text-label-md text-on-error-container">{error}</p>
        </div>
      ) : null}

      {/* Loading skeleton */}
      {!error && loading && !data ? (
        <div className="flex flex-col gap-2" aria-busy="true">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="h-12 animate-pulse rounded-sm bg-surface-muted" />
          ))}
        </div>
      ) : null}

      {/* Empty state */}
      {!error && data && data.items.length === 0 ? (
        <div className="flex flex-col items-start gap-2 rounded-sm border border-border bg-surface-card p-8">
          <Building2 size={20} className="text-on-surface-muted" aria-hidden />
          <p className="font-label text-label-lg text-on-surface">No schools found</p>
          <p className="font-body text-body-sm text-on-surface-muted">
            Try adjusting your search or filters.
          </p>
        </div>
      ) : null}

      {/* Table */}
      {!error && data && data.items.length > 0 ? (
        <>
          <div className="overflow-x-auto rounded-sm border border-border bg-surface-card">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-border bg-surface-subtle">
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">School</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Country</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Status</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Plan</th>
                  <th className="px-4 py-3 text-right font-label text-label-md text-on-surface-muted">Users</th>
                  <th className="px-4 py-3 text-right font-label text-label-md text-on-surface-muted">Portals</th>
                  <th className="px-4 py-3 font-label text-label-md text-on-surface-muted">Created</th>
                  <th className="px-4 py-3 text-right font-label text-label-md text-on-surface-muted">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.items.map((tenant) => {
                  const badge = STATUS_BADGE[tenant.status];
                  return (
                    <tr key={tenant.id} className="hover:bg-surface-subtle">
                      <td className="px-4 py-3">
                        <Link
                          href={`/tenants/${tenant.id}`}
                          className="font-label text-label-lg text-on-surface hover:underline"
                        >
                          {tenant.name}
                        </Link>
                        {tenant.nameAr ? (
                          <p className="font-arabic text-arabic-sm text-on-surface-muted" dir="rtl">
                            {tenant.nameAr}
                          </p>
                        ) : null}
                        <p className="font-body text-body-sm text-on-surface-muted">{tenant.slug}</p>
                      </td>
                      <td className="px-4 py-3 font-body text-body-sm text-on-surface">
                        {tenant.countryCode ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex rounded-full px-2 py-0.5 font-label text-label-sm ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-body text-body-sm text-on-surface">
                        {tenant.plan ? tenant.plan.name : "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-label text-label-md tabular-nums text-on-surface">
                        {tenant.users}
                      </td>
                      <td className="px-4 py-3 text-right font-label text-label-md tabular-nums text-on-surface">
                        {tenant.enabledModules}
                      </td>
                      <td className="px-4 py-3 font-body text-body-sm text-on-surface-muted tabular-nums">
                        {formatDate(tenant.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/tenants/${tenant.id}`}
                          className="inline-flex h-[28px] items-center rounded-sm border border-border bg-surface-card px-3 font-label text-label-sm text-on-surface hover:bg-surface-subtle"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between">
            <p className="font-body text-body-sm text-on-surface-muted">
              Showing {data.items.length} of {totalSchools} schools
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage <= 1 || loading}
                onClick={() => setPage((c) => Math.max(1, c - 1))}
                className="inline-flex h-[32px] items-center gap-1 rounded-sm border border-border bg-surface-card px-3 font-label text-label-md text-on-surface disabled:opacity-50"
              >
                <ChevronLeft size={14} aria-hidden />
                Previous
              </button>
              <span className="font-label text-label-md text-on-surface-muted tabular-nums">
                Page {currentPage} of {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages || loading}
                onClick={() => setPage((c) => c + 1)}
                className="inline-flex h-[32px] items-center gap-1 rounded-sm border border-border bg-surface-card px-3 font-label text-label-md text-on-surface disabled:opacity-50"
              >
                Next
                <ChevronRight size={14} aria-hidden />
              </button>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}

function PlusIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}