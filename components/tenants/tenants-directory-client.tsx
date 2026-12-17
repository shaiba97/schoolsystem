"use client";

import * as React from "react";
import Link from "next/link";
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
} from "lucide-react";
import { systemApiFetch, ApiError } from "@/lib/api/client";
import { useI18n } from "@/lib/i18n/locale-provider";
import { useSocket } from "@/lib/socket/use-socket";
import type { MessageKey } from "@/lib/i18n/messages";
import type {
  PlatformTenantList,
  PlatformTenantListItem,
} from "@/lib/api/platform-types";

const STATUS_CHIPS: Array<{ value: string; label: string }> = [
  { value: "", label: "All" },
  { value: "TRIAL", label: "Trial" },
  { value: "ACTIVE", label: "Active" },
  { value: "ARCHIVED", label: "Expired" },
  { value: "SUSPENDED", label: "Suspended" },
];

const STATUS_BADGE: Record<
  PlatformTenantListItem["status"],
  { label: string; cls: string; dot: string }
> = {
  ACTIVE: {
    label: "Active",
    cls: "bg-success-container text-on-success-container",
    dot: "bg-success",
  },
  TRIAL: {
    label: "Free Trial",
    cls: "bg-warning-container text-on-warning-container",
    dot: "bg-warning",
  },
  PENDING: {
    label: "Pending",
    cls: "border border-border bg-surface-muted text-on-surface",
    dot: "bg-on-surface",
  },
  SUSPENDED: {
    label: "Suspended",
    cls: "bg-error-container text-on-error-container",
    dot: "bg-error",
  },
  ARCHIVED: {
    label: "Expired",
    cls: "bg-error-container text-on-error-container",
    dot: "bg-error",
  },
};

function formatDate(iso: string): string {
  try {
    return new Date(iso).toISOString().slice(0, 10);
  } catch {
    return iso;
  }
}

function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "S";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

function trialDay(createdAt: string, now: number): { day: number; ending: boolean } {
  const created = new Date(createdAt).getTime();
  if (Number.isNaN(created)) return { day: 1, ending: false };
  const diff = Math.floor((now - created) / 86_400_000) + 1;
  const day = Math.min(32, Math.max(1, diff));
  return { day, ending: day >= 25 };
}

function statusLine(tenant: PlatformTenantListItem, now: number): string {
  if (tenant.status === "TRIAL") {
    const { day } = trialDay(tenant.createdAt, now);
    return `Day ${day} of 32`;
  }
  if (tenant.license?.expiresAt) {
    return `${tenant.status === "ARCHIVED" ? "Ended" : "Ends"} ${formatDate(tenant.license.expiresAt)}`;
  }
  if (tenant.status === "ACTIVE") return "No expiry";
  return "—";
}

function StatusBadge({ status }: { status: PlatformTenantListItem["status"] }) {
  const badge = STATUS_BADGE[status];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-1 ${badge.cls}`}
    >
      <span className={`size-1.5 rounded-full ${badge.dot}`} aria-hidden />
      <span className="font-label text-label-sm">{badge.label}</span>
    </span>
  );
}

export function TenantsDirectoryClient() {
  const { t } = useI18n();
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState("");
  const [country, setCountry] = React.useState("");
  const [plan, setPlan] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [data, setData] = React.useState<PlatformTenantList | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [now] = React.useState(() => Date.now());
  const { socket } = useSocket();

  // Socket-based live updates: re-fetch when tenant data changes
  React.useEffect(() => {
    if (!socket) return;
    const handler = () => {
      // Re-trigger load by resetting page to same value
      setPage((p) => p);
    };
    socket.on("tenant:update", handler);
    socket.on("tenant:created", handler);
    socket.on("tenant:deleted", handler);
    return () => {
      socket.off("tenant:update", handler);
      socket.off("tenant:created", handler);
      socket.off("tenant:deleted", handler);
    };
  }, [socket]);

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
        if (!cancelled) {
          setData(result);
          setSelected(new Set());
        }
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

  const items = React.useMemo(() => {
    if (!data) return [];
    return data.items.filter((item) => {
      if (country && item.countryCode !== country) return false;
      if (plan && item.plan?.name !== plan) return false;
      return true;
    });
  }, [data, country, plan]);

  const countryOptions = React.useMemo(
    () =>
      Array.from(
        new Set(
          (data?.items ?? [])
            .map((item) => item.countryCode)
            .filter((value): value is string => Boolean(value)),
        ),
      ).sort(),
    [data],
  );
  const planOptions = React.useMemo(
    () =>
      Array.from(
        new Set(
          (data?.items ?? [])
            .map((item) => item.plan?.name)
            .filter((value): value is string => Boolean(value)),
        ),
      ).sort(),
    [data],
  );

  function applySearch(value: string) {
    setSearch(value);
    setPage(1);
  }

  function toggleOne(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll(checked: boolean) {
    setSelected(checked ? new Set(items.map((item) => item.id)) : new Set());
  }

  function exportSelected() {
    const rows = items.filter((item) => selected.has(item.id));
    const header = ["School", "Country", "Plan", "Status", "Users", "Created"];
    const lines = rows.map((item) =>
      [
        item.name,
        item.countryCode ?? "",
        item.plan?.name ?? "",
        item.status,
        item.users,
        formatDate(item.createdAt),
      ]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(","),
    );
    const blob = new Blob([[header.join(","), ...lines].join("\n")], {
      type: "text/csv",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "schools.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  const totalSchools = data?.total ?? 0;
  const totalPages = data?.pageCount ?? 1;
  const currentPage = data?.page ?? page;
  const allChecked = items.length > 0 && items.every((item) => selected.has(item.id));

  return (
    <div className="flex flex-col gap-5 md:gap-6">
      {/* Page header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg-mobile text-on-surface md:text-headline-lg">
            Schools
          </h1>
          <p className="font-body text-body-sm text-on-surface-muted">
            Manage all multi-tenant school workspaces, trial countdowns, and
            subscription states.
          </p>
        </div>
        <Link
          href="/tenants/new"
          className="inline-flex h-[38px] shrink-0 items-center justify-center gap-2 rounded-sm bg-primary-btn px-4 font-label text-label-lg text-on-primary-btn transition-colors hover:bg-primary"
        >
          <Plus size={18} aria-hidden />
          <span className="hidden sm:inline">Add school</span>
          <span className="sm:hidden">Add</span>
        </Link>
      </div>

      {/* Inline error banner */}
      {error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-error bg-error-container p-3"
        >
          <div className="flex items-center gap-2">
            <RefreshCw size={18} aria-hidden className="text-error" />
            <span className="font-body text-body-sm text-on-error-container">
              Failed to load school directory: {error}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setPage((p) => p);
            }}
            className="h-[38px] rounded-sm border border-error bg-surface-card px-3 font-label text-label-md text-error"
          >
            Retry
          </button>
        </div>
      ) : null}

      {/* Filters card */}
      <section className="flex flex-col gap-3 rounded-sm border border-border bg-surface-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex w-full items-center md:w-[340px]">
            <Search
              size={18}
              aria-hidden
              className="pointer-events-none absolute start-3 text-on-surface-muted"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => applySearch(e.target.value)}
              placeholder="Filter by English or Arabic school name..."
              className="h-[38px] w-full rounded-sm border border-border bg-surface ps-9 pe-3 font-body text-body-sm text-on-surface placeholder:text-on-surface-muted focus:border-border-strong focus:outline-none"
            />
          </div>
          <div className="hidden items-center gap-2 md:flex">
            <select
              aria-label="Filter by country"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="h-[38px] rounded-sm border border-border bg-surface-card px-3 font-body text-body-sm text-on-surface focus:border-border-strong focus:outline-none"
            >
              <option value="">All countries</option>
              {countryOptions.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by plan tier"
              value={plan}
              onChange={(e) => setPlan(e.target.value)}
              className="h-[38px] rounded-sm border border-border bg-surface-card px-3 font-body text-body-sm text-on-surface focus:border-border-strong focus:outline-none"
            >
              <option value="">All plan tiers</option>
              {planOptions.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Status chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
          <span className="me-1 shrink-0 font-label text-label-sm text-on-surface-muted">
            Status:
          </span>
          {STATUS_CHIPS.map((chip) => (
            <button
              key={chip.value || "all"}
              type="button"
              onClick={() => {
                setStatus(chip.value);
                setPage(1);
              }}
              className={
                status === chip.value
                  ? "shrink-0 rounded-full bg-primary px-3 py-1 font-label text-label-sm text-on-primary"
                  : "shrink-0 rounded-full border border-border bg-surface-card px-3 py-1 font-label text-label-sm text-on-surface-muted hover:border-border-strong"
              }
            >
              {chip.label}
              {chip.value === "" ? ` (${totalSchools})` : ""}
            </button>
          ))}
        </div>
      </section>

      {/* Bulk selection bar */}
      {selected.size > 0 ? (
        <div className="flex items-center justify-between gap-3 rounded-sm bg-primary px-4 py-2 text-on-primary">
          <div className="flex items-center gap-3">
            <span className="font-label text-label-md tabular-nums">
              {selected.size} {selected.size === 1 ? "school" : "schools"} selected
            </span>
            <span className="text-on-primary/40">|</span>
            <button
              type="button"
              onClick={() => {
                const ids = Array.from(selected);
                if (ids.length === 0) return;
                // Extend trial for selected schools (placeholder for API)
                console.log("Extending trial for", ids);
              }}
              className="font-label text-label-sm underline hover:opacity-80"
            >
              Extend trial (+14d)
            </button>
            <button
              type="button"
              onClick={exportSelected}
              className="font-label text-label-sm underline hover:opacity-80"
            >
              Export selected
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              const ids = Array.from(selected);
              if (ids.length === 0) return;
              // Suspend selected schools (placeholder for API)
              console.log("Suspending", ids);
            }}
            className="font-label text-label-sm text-error-container hover:underline"
          >
            Suspend selected
          </button>
        </div>
      ) : null}

      {/* Loading skeleton */}
      {!error && loading && !data ? (
        <div
          aria-busy="true"
          className="flex flex-col gap-2 rounded-sm border border-border bg-surface-card p-4"
        >
          <div className="h-10 animate-pulse rounded-sm bg-surface-muted" />
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="h-12 animate-pulse rounded-sm bg-surface-subtle"
            />
          ))}
        </div>
      ) : null}

      {/* Empty state */}
      {!error && data && items.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-sm border border-border bg-surface-card p-8 text-center">
          <Building2 size={32} aria-hidden className="text-on-surface-muted" />
          <div className="flex flex-col gap-1">
            <h3 className="font-headline text-title-md text-on-surface">
              No schools match your filters
            </h3>
            <p className="font-body text-body-sm text-on-surface-muted">
              Clear your active search or add a new school tenant to start a
              32-day free trial.
            </p>
          </div>
          <div className="mt-1 flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatus("");
                setCountry("");
                setPlan("");
                setPage(1);
              }}
              className="h-[38px] rounded-sm border border-border bg-surface-card px-4 font-label text-label-lg text-on-surface"
            >
              Reset filters
            </button>
            <Link
              href="/tenants/new"
              className="inline-flex h-[38px] items-center rounded-sm bg-primary-btn px-4 font-label text-label-lg text-on-primary-btn"
            >
              Add school
            </Link>
          </div>
        </div>
      ) : null}

      {/* Mobile cards */}
      {!error && data && items.length > 0 ? (
        <section
          aria-label="Schools list"
          className="flex flex-col gap-3 md:hidden"
        >
          {items.map((tenant) => (
            <Link
              key={tenant.id}
              href={`/tenants/${tenant.id}`}
              className="flex flex-col gap-3 rounded-sm border border-border bg-surface-card p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-sm bg-primary font-headline text-label-sm text-on-primary">
                    {initials(tenant.name)}
                  </div>
                  <div className="min-w-0">
                    <div className="font-label text-label-lg text-on-surface">
                      {tenant.name}
                    </div>
                    {tenant.nameAr ? (
                      <div
                        dir="rtl"
                        className="font-arabic text-arabic-sm text-on-surface-muted"
                      >
                        {tenant.nameAr}
                      </div>
                    ) : null}
                  </div>
                </div>
                <StatusBadge status={tenant.status} />
              </div>
              <div className="grid grid-cols-3 gap-2 border-t border-border pt-3 text-body-sm">
                <div>
                  <span className="block font-label text-label-sm text-on-surface-muted">
                    Country
                  </span>
                  {tenant.countryCode ?? "—"}
                </div>
                <div>
                  <span className="block font-label text-label-sm text-on-surface-muted">
                    Plan
                  </span>
                  {tenant.plan?.name ?? "—"}
                </div>
                <div className="text-end">
                  <span className="block font-label text-label-sm text-on-surface-muted">
                    Users
                  </span>
                  <span className="font-label tabular-nums">{tenant.users}</span>
                </div>
              </div>
            </Link>
          ))}
        </section>
      ) : null}

      {/* Desktop data table */}
      {!error && data && items.length > 0 ? (
        <div className="hidden overflow-hidden rounded-sm border border-border bg-surface-card md:block">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-start">
              <thead className="sticky top-0 border-b border-border bg-surface-subtle">
                <tr>
                  <th className="w-10 px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label="Select all schools"
                      checked={allChecked}
                      onChange={(e) => toggleAll(e.target.checked)}
                      className="rounded-sm border-border-strong"
                    />
                  </th>
                  <th className="px-3 py-3 text-start font-label text-label-md text-on-surface-muted">
                    School
                  </th>
                  <th className="px-3 py-3 text-start font-label text-label-md text-on-surface-muted">
                    Country
                  </th>
                  <th className="px-3 py-3 text-start font-label text-label-md text-on-surface-muted">
                    Plan tier
                  </th>
                  <th className="px-3 py-3 text-start font-label text-label-md text-on-surface-muted">
                    Status
                  </th>
                  <th className="px-3 py-3 text-start font-label text-label-md text-on-surface-muted">
                    Trial / End date
                  </th>
                  <th className="px-3 py-3 text-end font-label text-label-md text-on-surface-muted">
                    Users
                  </th>
                  <th className="px-3 py-3 text-end font-label text-label-md text-on-surface-muted">
                    Portals
                  </th>
                  <th className="px-3 py-3 text-start font-label text-label-md text-on-surface-muted">
                    Created
                  </th>
                  <th className="px-3 py-3 text-end font-label text-label-md text-on-surface-muted">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {items.map((tenant) => {
                  const isSelected = selected.has(tenant.id);
                  const trial = trialDay(tenant.createdAt, now);
                  const statusText = statusLine(tenant, now);
                  return (
                    <tr
                      key={tenant.id}
                      aria-selected={isSelected}
                      className={
                        isSelected
                          ? "bg-surface-subtle hover:bg-surface-muted/60"
                          : "hover:bg-surface-subtle"
                      }
                    >
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleOne(tenant.id)}
                          aria-label={`Select ${tenant.name}`}
                          className="rounded-sm border-border-strong"
                        />
                      </td>
                      <td className="px-3 py-3">
                        <Link
                          href={`/tenants/${tenant.id}`}
                          className="group flex items-center gap-3"
                        >
                          <div className="flex size-8 shrink-0 items-center justify-center rounded-sm border border-border bg-surface-muted font-headline text-label-sm text-on-surface">
                            {initials(tenant.name)}
                          </div>
                          <div className="min-w-0">
                            <div className="font-label text-label-lg text-on-surface group-hover:underline">
                              {tenant.name}
                            </div>
                            {tenant.nameAr ? (
                              <div
                                dir="rtl"
                                className="font-arabic text-arabic-sm text-on-surface-muted"
                              >
                                {tenant.nameAr}
                              </div>
                            ) : null}
                          </div>
                        </Link>
                      </td>
                      <td className="px-3 py-3 font-body text-body-sm text-on-surface">
                        {tenant.countryCode ?? "—"}
                      </td>
                      <td className="px-3 py-3 font-body text-body-sm text-on-surface">
                        {tenant.plan?.name ?? "—"}
                      </td>
                      <td className="px-3 py-3">
                        <StatusBadge status={tenant.status} />
                      </td>
                      <td
                        className={`px-3 py-3 font-label text-body-sm tabular-nums ${
                          tenant.status === "TRIAL" && trial.ending
                            ? "text-warning"
                            : tenant.status === "ARCHIVED" ||
                                tenant.status === "SUSPENDED"
                              ? "text-error"
                              : "text-on-surface"
                        }`}
                      >
                        {statusText}
                      </td>
                      <td className="px-3 py-3 text-end font-label text-body-sm tabular-nums text-on-surface">
                        {tenant.users}
                      </td>
                      <td className="px-3 py-3 text-end font-label text-body-sm tabular-nums text-on-surface">
                        {tenant.enabledModules}
                      </td>
                      <td className="px-3 py-3 font-body text-body-sm tabular-nums text-on-surface-muted">
                        {formatDate(tenant.createdAt)}
                      </td>
                      <td className="px-3 py-3 text-end">
                        <Link
                          href={`/tenants/${tenant.id}`}
                          aria-label={`View actions for ${tenant.name}`}
                          className="inline-flex size-8 items-center justify-center rounded-sm border border-border bg-surface-card text-on-surface hover:border-border-strong"
                        >
                          <MoreHorizontal size={18} aria-hidden />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface-card px-4 py-3">
            <span className="font-body text-body-sm tabular-nums text-on-surface-muted">
              Showing {items.length === 0 ? 0 : (currentPage - 1) * 20 + 1}–
              {(currentPage - 1) * 20 + items.length} of {totalSchools} schools
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage <= 1 || loading}
                onClick={() => setPage((c) => Math.max(1, c - 1))}
                className="h-[38px] rounded-sm border border-border bg-surface-card px-3 font-label text-label-md text-on-surface-muted disabled:opacity-50"
              >
                Previous
              </button>
              {Array.from({ length: Math.min(3, totalPages) }).map((_, index) => {
                const pageNumber = index + 1;
                return (
                  <button
                    key={pageNumber}
                    type="button"
                    onClick={() => setPage(pageNumber)}
                    className={
                      currentPage === pageNumber
                        ? "h-[38px] rounded-sm bg-primary px-3 font-label text-label-md tabular-nums text-on-primary"
                        : "h-[38px] rounded-sm border border-border bg-surface-card px-3 font-label text-label-md tabular-nums text-on-surface"
                    }
                  >
                    {pageNumber}
                  </button>
                );
              })}
              <button
                type="button"
                disabled={currentPage >= totalPages || loading}
                onClick={() => setPage((c) => Math.min(totalPages, c + 1))}
                className="inline-flex h-[38px] items-center gap-1 rounded-sm border border-border bg-surface-card px-3 font-label text-label-md text-on-surface disabled:opacity-50"
              >
                Next
                <ChevronRight size={14} aria-hidden className="rtl:rotate-180" />
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Mobile pagination */}
      {!error && data && items.length > 0 ? (
        <div className="flex items-center justify-between gap-3 md:hidden">
          <span className="font-body text-body-sm tabular-nums text-on-surface-muted">
            Page {currentPage} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 1 || loading}
              onClick={() => setPage((c) => Math.max(1, c - 1))}
              className="inline-flex h-[38px] items-center gap-1 rounded-sm border border-border bg-surface-card px-3 font-label text-label-md text-on-surface disabled:opacity-50"
            >
              <ChevronLeft size={14} aria-hidden className="rtl:rotate-180" />
              Prev
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages || loading}
              onClick={() => setPage((c) => Math.min(totalPages, c + 1))}
              className="inline-flex h-[38px] items-center gap-1 rounded-sm border border-border bg-surface-card px-3 font-label text-label-md text-on-surface disabled:opacity-50"
            >
              Next
              <ChevronRight size={14} aria-hidden className="rtl:rotate-180" />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
