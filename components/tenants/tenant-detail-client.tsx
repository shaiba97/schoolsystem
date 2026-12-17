"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Lock,
  Search,
} from "lucide-react";
import { ApiError, systemApiFetch } from "@/lib/api/client";
import { useI18n } from "@/lib/i18n/locale-provider";
import type {
  PlatformTenantDetail,
  PortalModuleName,
} from "@/lib/api/platform-types";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const TABS = [
  "overview",
  "staff",
  "academics",
  "financials",
  "performance",
  "subscription",
] as const;
type TabKey = (typeof TABS)[number];

const TAB_LABELS: Record<TabKey, string> = {
  overview: "Overview",
  staff: "Staff",
  academics: "Academics",
  financials: "Financials",
  performance: "Performance",
  subscription: "Subscription",
};

const PORTAL_LABELS: Record<string, string> = {
  ADMIN: "Admin",
  ACADEMIC: "Academic Affairs",
  STUDENT: "Student",
  TEACHER: "Teacher",
  GUARDIAN: "Guardian",
  FINANCIAL: "Financial Affairs",
  TRANSPORT: "Transportation",
  RECEPTION: "Reception",
};

const STATUS_BADGE: Record<
  PlatformTenantDetail["status"],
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
    label: "Terminated",
    cls: "bg-error-container text-on-error-container",
    dot: "bg-error",
  },
};

const SAMPLE_STAFF = [
  {
    id: "STF-0418",
    name: "Dr. Khalid Al-Harbi",
    position: "School Principal",
    department: "Administration",
    phone: "+966 50 482 1920",
  },
  {
    id: "STF-0419",
    name: "Amina Al-Qahtani",
    position: "Senior Mathematics Teacher",
    department: "Secondary Academics",
    phone: "+966 55 319 8841",
  },
];

const ACADEMIC_SUBTABS = [
  "Exams & Results",
  "Teachers",
  "Students",
  "Guardians",
  "Classes",
  "Attendance",
] as const;

const FINANCE_SUBTABS = [
  "Fees per grade",
  "Paid students",
  "Installments",
  "Staff salaries",
  "Income & expenses",
] as const;

function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  try {
    return new Date(value).toISOString().slice(0, 10);
  } catch {
    return value;
  }
}

function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "S";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

type ConfirmAction = {
  title: string;
  desc: string;
  tone?: "danger" | "default";
  run?: () => void;
};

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
  const [confirm, setConfirm] = React.useState<ConfirmAction | null>(null);
  const [now] = React.useState(() => Date.now());
  const [staffQuery, setStaffQuery] = React.useState("");
  const [academicSub, setAcademicSub] = React.useState<string>("Exams & Results");
  const [financeSub, setFinanceSub] = React.useState<string>("Fees per grade");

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
    const value = (TABS as readonly string[]).includes(next)
      ? (next as TabKey)
      : "overview";
    setTab(value);
    window.history.replaceState(null, "", `/tenants/${tenant.id}?tab=${value}`);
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
      const result = await systemApiFetch<{
        id: string;
        status: PlatformTenantDetail["status"];
      }>(`/platform/tenants/${tenant.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: next }),
      });
      setTenant((current) => ({ ...current, status: result.status }));
      router.refresh();
    });
  }

  const badge = STATUS_BADGE[tenant.status];
  const enabledModules = tenant.modules
    .filter((row) => row.enabled)
    .map((row) => row.module as PortalModuleName);
  const license = tenant.licenses[0] ?? null;
  const planName =
    license?.plan.name ??
    (tenant.status === "TRIAL" ? "Free Trial (All 7 Portals)" : "No active plan");

  // Trial / subscription progress
  const created = new Date(tenant.createdAt).getTime();
  const trialDay =
    Number.isNaN(created)
      ? 1
      : Math.min(32, Math.max(1, Math.floor((now - created) / 86_400_000) + 1));
  const trialEndsAt =
    Number.isNaN(created)
      ? null
      : new Date(created + 32 * 86_400_000).toISOString();
  const trialDaysLeft = Math.max(0, 32 - trialDay);

  const expiresAt = license?.expiresAt ?? null;
  const daysToExpiry = expiresAt
    ? Math.max(
        0,
        Math.ceil((new Date(expiresAt).getTime() - now) / 86_400_000),
      )
    : null;

  const isTrialRunning = tenant.status === "TRIAL" && trialDay <= 32;
  const isTrialEnded = tenant.status === "ARCHIVED" || tenant.status === "SUSPENDED";
  const isExpiringSoon =
    tenant.status === "ACTIVE" && daysToExpiry !== null && daysToExpiry <= 30;

  const trialPercent = isTrialRunning
    ? Math.min(100, (trialDay / 32) * 100)
    : 100;

  function openConfirm(action: ConfirmAction) {
    if (!isSuperAdmin && action.run) return;
    setConfirm(action);
  }

  const filteredStaff = SAMPLE_STAFF.filter((row) => {
    const q = staffQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      row.name.toLowerCase().includes(q) ||
      row.position.toLowerCase().includes(q) ||
      row.department.toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex flex-col gap-5 md:gap-6">
      {error ? (
        <div
          role="alert"
          className="rounded-sm border border-error bg-error-container p-3 font-body text-body-sm text-on-error-container"
        >
          {error}
        </div>
      ) : null}

      {/* School header card */}
      <section className="flex flex-col gap-4 rounded-sm border border-border bg-surface-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex size-14 shrink-0 items-center justify-center rounded-sm bg-primary font-headline text-title-md text-on-primary">
              {initials(tenant.name)}
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="font-headline text-headline-lg-mobile text-on-surface md:text-headline-lg">
                  {tenant.name}
                </h1>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-1 ${badge.cls}`}
                >
                  <span className={`size-1.5 rounded-full ${badge.dot}`} aria-hidden />
                  <span className="font-label text-label-sm">{badge.label}</span>
                </span>
              </div>
              {tenant.nameAr ? (
                <p
                  dir="rtl"
                  className="font-arabic text-arabic-title text-on-surface-muted"
                >
                  {tenant.nameAr}
                </p>
              ) : null}
              <div className="mt-1 flex flex-wrap items-center gap-3 font-body text-body-sm text-on-surface-muted">
                <span>
                  {tenant.countryCode ?? "—"} · {tenant.currencyCode}
                </span>
                <span>·</span>
                <span>Plan: {planName}</span>
                <span>·</span>
                <span className="tabular-nums">ID: {tenant.slug}</span>
              </div>
            </div>
          </div>

          {/* Subscription control actions */}
          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() =>
                openConfirm({
                  title: "Extend trial",
                  desc: "Adds 14 days to the active trial. All portals remain accessible.",
                })
              }
              className="h-[38px] rounded-sm border border-border bg-surface-card px-3 font-label text-label-md text-on-surface hover:border-border-strong"
            >
              Extend trial
            </button>
            <button
              type="button"
              onClick={() =>
                openConfirm({
                  title: "Activate paid plan",
                  desc: "Converts trial to an active paid subscription and unlocks billing cycles.",
                })
              }
              className="h-[38px] rounded-sm bg-primary-btn px-3 font-label text-label-md text-on-primary-btn hover:bg-primary"
            >
              Activate paid plan
            </button>
            <button
              type="button"
              onClick={() =>
                openConfirm({
                  title: "Change plan",
                  desc: "Switches the school to another tier or custom subscription.",
                })
              }
              className="h-[38px] rounded-sm border border-border bg-surface-card px-3 font-label text-label-md text-on-surface hover:border-border-strong"
            >
              Change plan
            </button>
            <button
              type="button"
              onClick={() =>
                openConfirm({
                  title: "Apply coupon",
                  desc: "Attaches a partner coupon code to this school's next invoice.",
                })
              }
              className="h-[38px] rounded-sm border border-border bg-surface-card px-3 font-label text-label-md text-on-surface hover:border-border-strong"
            >
              Apply coupon
            </button>
            <button
              type="button"
              disabled={pending !== null}
              onClick={() =>
                openConfirm({
                  title: "Suspend school",
                  desc: "Suspends access immediately. Data is preserved until reactivated.",
                  tone: "danger",
                  run: () => changeStatus("SUSPENDED"),
                })
              }
              className="h-[38px] rounded-sm border border-border bg-surface-card px-3 font-label text-label-md text-on-surface hover:border-border-strong disabled:opacity-50"
            >
              Suspend
            </button>
            <button
              type="button"
              disabled={pending !== null}
              onClick={() =>
                openConfirm({
                  title: "Terminate school",
                  desc: "Terminates all school access except the school administrator system portal.",
                  tone: "danger",
                  run: () => changeStatus("ARCHIVED"),
                })
              }
              className="h-[38px] rounded-sm bg-error px-3 font-label text-label-md text-on-error disabled:opacity-50"
            >
              Terminate
            </button>
            <button
              type="button"
              disabled={pending !== null}
              onClick={() =>
                openConfirm({
                  title: "Reactivate school",
                  desc: "Restores full portal access for an expired or suspended school.",
                  run: () => changeStatus("ACTIVE"),
                })
              }
              className="h-[38px] rounded-sm border border-border bg-surface-card px-3 font-label text-label-md text-success hover:border-border-strong disabled:opacity-50"
            >
              Reactivate
            </button>
          </div>
        </div>

        {/* Trial progress bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-3">
          <div className="flex min-w-[260px] flex-1 flex-col gap-1">
            <div className="flex flex-wrap justify-between gap-2 font-label text-label-sm">
              <span className="text-on-surface">
                {isTrialRunning ? (
                  <>
                    Trial progress:{" "}
                    <span className="tabular-nums">Day {trialDay} of 32</span>
                  </>
                ) : (
                  <>
                    Subscription:{" "}
                    <span className="tabular-nums">
                      {expiresAt ? `Ends ${formatDate(expiresAt)}` : "No end date"}
                    </span>
                  </>
                )}
              </span>
              <span className="tabular-nums text-on-surface-muted">
                {isTrialRunning
                  ? `Ends ${formatDate(trialEndsAt)} (${trialDaysLeft} days remaining)`
                  : daysToExpiry !== null
                    ? `${daysToExpiry} days remaining`
                    : ""}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-sm bg-surface-muted">
              <div
                className="h-full bg-primary"
                style={{ width: `${trialPercent}%` }}
              />
            </div>
          </div>
          <span className="max-w-md font-body text-body-sm text-on-surface-muted">
            Rule: When a paid plan expires, all school access is terminated
            except the school administrator&apos;s system portal.
          </span>
        </div>
      </section>

      {/* State banners */}
      {isTrialRunning ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-border bg-surface-card p-3">
          <div className="flex items-center gap-2">
            <Clock size={18} aria-hidden className="text-on-surface" />
            <span className="font-body text-body-sm text-on-surface">
              <strong>Trial running:</strong> School is on day {trialDay} of its
              32-day free trial with full portal access.
            </span>
          </div>
          <span className="font-label text-label-sm tabular-nums text-on-surface-muted">
            {trialDaysLeft} days left
          </span>
        </div>
      ) : null}

      {isTrialEnded ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-error bg-error-container p-3">
          <div className="flex items-center gap-2">
            <AlertTriangle size={18} aria-hidden className="text-error" />
            <span className="font-body text-body-sm text-on-error-container">
              <strong>Trial ended / access terminated:</strong> All access is
              terminated. Upgrade to a paid plan to restore access.
            </span>
          </div>
          <button
            type="button"
            className="h-[38px] rounded-sm bg-error px-3 font-label text-label-sm text-on-error"
          >
            Activate paid plan
          </button>
        </div>
      ) : null}

      {isExpiringSoon ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-warning/40 bg-warning-container p-3">
          <div className="flex items-center gap-2">
            <AlertTriangle size={18} aria-hidden className="text-warning" />
            <span className="font-body text-body-sm text-on-warning-container">
              <strong>Subscription expiring:</strong> Paid plan expires in{" "}
              {daysToExpiry} days. Renew to prevent portal termination.
            </span>
          </div>
          <span className="font-label text-label-sm tabular-nums text-warning">
            {daysToExpiry} days left
          </span>
        </div>
      ) : null}

      {tenant.status === "ARCHIVED" ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-error bg-error-container p-3">
          <div className="flex items-center gap-2">
            <Lock size={18} aria-hidden className="text-error" />
            <span className="font-body text-body-sm text-on-error-container">
              <strong>Subscription expired:</strong> All school access is
              terminated except the school administrator&apos;s system portal.
            </span>
          </div>
          <button
            type="button"
            className="h-[38px] rounded-sm bg-error px-3 font-label text-label-sm text-on-error"
          >
            Renew subscription
          </button>
        </div>
      ) : null}

      {/* Main tabs */}
      <section className="overflow-hidden rounded-sm border border-border bg-surface-card">
        <div
          role="tablist"
          aria-label="School detail sections"
          className="flex items-center gap-6 overflow-x-auto border-b border-border px-5"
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
                  ? "whitespace-nowrap border-b-2 border-primary py-3 font-label text-label-lg text-on-surface"
                  : "whitespace-nowrap border-b-2 border-transparent py-3 font-label text-label-lg text-on-surface-muted hover:text-on-surface"
              }
            >
              {TAB_LABELS[key]}
              {key === "staff" ? ` (${tenant.counts.users})` : ""}
            </button>
          ))}
        </div>

        {/* OVERVIEW */}
        {tab === "overview" ? (
          <div className="grid gap-5 p-5 lg:grid-cols-12">
            <div className="flex flex-col gap-4 lg:col-span-4">
              <div className="flex flex-col gap-2 rounded-sm border border-border p-4">
                <h2 className="font-headline text-title-md text-on-surface">
                  Contact &amp; Identity
                </h2>
                <div className="flex flex-col gap-1 font-body text-body-sm">
                  <div>
                    <span className="text-on-surface-muted">Email: </span>
                    <span dir="ltr" className="font-label text-on-surface">
                      {tenant.email ?? "—"}
                    </span>
                  </div>
                  <div>
                    <span className="text-on-surface-muted">Phone: </span>
                    <span dir="ltr" className="font-label tabular-nums text-on-surface">
                      {tenant.phone ?? "—"}
                    </span>
                  </div>
                  <div>
                    <span className="text-on-surface-muted">Slug: </span>
                    <span className="tabular-nums text-on-surface">
                      {tenant.slug}
                    </span>
                  </div>
                  <div>
                    <span className="text-on-surface-muted">Country: </span>
                    <span className="text-on-surface">
                      {tenant.countryCode ?? "—"} ({tenant.currencyCode})
                    </span>
                  </div>
                  <div>
                    <span className="text-on-surface-muted">Timezone: </span>
                    <span className="text-on-surface">{tenant.timezone}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2 rounded-sm border border-border p-4">
                <h2 className="font-headline text-title-md text-on-surface">
                  Enabled Portals ({enabledModules.length}/{tenant.modules.length})
                </h2>
                <div className="flex flex-wrap gap-1">
                  {enabledModules.length === 0 ? (
                    <span className="font-body text-body-sm text-on-surface-muted">
                      No portals enabled.
                    </span>
                  ) : (
                    enabledModules.map((module) => (
                      <span
                        key={module}
                        className="rounded-sm border border-border bg-surface-subtle px-2 py-1 font-label text-label-sm text-on-surface"
                      >
                        {PORTAL_LABELS[module] ?? module}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-4 lg:col-span-8">
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <div className="rounded-sm border border-border p-3">
                  <span className="font-label text-label-sm text-on-surface-muted">
                    Students
                  </span>
                  <p className="mt-1 font-stat text-stat-lg tabular-nums text-on-surface">
                    {tenant.counts.students}
                  </p>
                </div>
                <div className="rounded-sm border border-border p-3">
                  <span className="font-label text-label-sm text-on-surface-muted">
                    Teachers
                  </span>
                  <p className="mt-1 font-stat text-stat-lg tabular-nums text-on-surface">
                    {tenant.counts.teachers}
                  </p>
                </div>
                <div className="rounded-sm border border-border p-3">
                  <span className="font-label text-label-sm text-on-surface-muted">
                    Users
                  </span>
                  <p className="mt-1 font-stat text-stat-lg tabular-nums text-on-surface">
                    {tenant.counts.users}
                  </p>
                </div>
                <div className="rounded-sm border border-border p-3">
                  <span className="font-label text-label-sm text-on-surface-muted">
                    Portals
                  </span>
                  <p className="mt-1 font-stat text-stat-lg tabular-nums text-on-surface">
                    {enabledModules.length}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2 rounded-sm border border-border p-4">
                <h2 className="font-headline text-title-md text-on-surface">
                  Activity Timeline
                </h2>
                {tenant.recentActivity.length === 0 ? (
                  <p className="font-body text-body-sm text-on-surface-muted">
                    {t("tenantDetail.noActivity")}
                  </p>
                ) : (
                  <ul className="flex flex-col gap-2 font-body text-body-sm">
                    {tenant.recentActivity.slice(0, 6).map((item) => (
                      <li
                        key={item.id}
                        className="flex justify-between gap-3 border-b border-border py-1.5 last:border-0"
                      >
                        <span className="text-on-surface">
                          {item.action.replace(/_/g, " ")}
                          {item.entityType ? ` · ${item.entityType}` : ""}
                        </span>
                        <span className="shrink-0 tabular-nums text-on-surface-muted">
                          {new Date(item.createdAt)
                            .toISOString()
                            .replace("T", " ")
                            .slice(0, 16)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        ) : null}

        {/* STAFF */}
        {tab === "staff" ? (
          <div className="flex flex-col gap-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex w-full items-center md:w-[320px]">
                <Search
                  size={16}
                  aria-hidden
                  className="pointer-events-none absolute start-3 text-on-surface-muted"
                />
                <input
                  type="search"
                  value={staffQuery}
                  onChange={(e) => setStaffQuery(e.target.value)}
                  placeholder="Search staff by name, position, or department..."
                  className="h-[38px] w-full rounded-sm border border-border bg-surface-card ps-9 pe-3 font-body text-body-sm text-on-surface focus:border-border-strong focus:outline-none"
                />
              </div>
              <span className="font-label text-label-sm text-on-surface-muted">
                Click any row to open Staff Details (read-only)
              </span>
            </div>
            <div className="overflow-x-auto rounded-sm border border-border">
              <table className="w-full border-collapse text-start">
                <thead className="border-b border-border bg-surface-subtle">
                  <tr>
                    <th className="px-3 py-3 text-start font-label text-label-md text-on-surface-muted">
                      Name
                    </th>
                    <th className="px-3 py-3 text-start font-label text-label-md text-on-surface-muted">
                      Position
                    </th>
                    <th className="px-3 py-3 text-start font-label text-label-md text-on-surface-muted">
                      Department
                    </th>
                    <th className="px-3 py-3 text-start font-label text-label-md text-on-surface-muted">
                      Phone
                    </th>
                    <th className="px-3 py-3 text-start font-label text-label-md text-on-surface-muted">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredStaff.map((row) => (
                    <tr key={row.id} className="hover:bg-surface-subtle">
                      <td className="px-3 py-3">
                        <Link
                          href={`/staff/${row.id}`}
                          className="font-label text-label-lg text-on-surface underline"
                        >
                          {row.name}
                        </Link>
                      </td>
                      <td className="px-3 py-3 font-body text-body-sm text-on-surface">
                        {row.position}
                      </td>
                      <td className="px-3 py-3 font-body text-body-sm text-on-surface">
                        {row.department}
                      </td>
                      <td
                        dir="ltr"
                        className="px-3 py-3 font-label text-body-sm tabular-nums text-on-surface"
                      >
                        {row.phone}
                      </td>
                      <td className="px-3 py-3">
                        <span className="rounded-full bg-success-container px-2 py-1 font-label text-label-sm text-on-success-container">
                          Active
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {/* ACADEMICS */}
        {tab === "academics" ? (
          <div className="flex flex-col gap-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
              <div className="flex flex-wrap gap-2">
                {ACADEMIC_SUBTABS.map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => setAcademicSub(sub)}
                    className={
                      academicSub === sub
                        ? "rounded-sm bg-primary px-3 py-1 font-label text-label-sm text-on-primary"
                        : "rounded-sm border border-border px-3 py-1 font-label text-label-sm text-on-surface-muted"
                    }
                  >
                    {sub}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="h-[38px] rounded-sm border border-border px-3 font-label text-label-md text-on-surface"
              >
                Export CSV
              </button>
            </div>

            {academicSub === "Exams & Results" ? (
              <div className="overflow-x-auto rounded-sm border border-border">
                <table className="w-full border-collapse text-start tabular-nums">
                  <thead className="border-b border-border bg-surface-subtle">
                    <tr>
                      <th className="px-3 py-3 text-start font-label text-label-md text-on-surface-muted">
                        Student
                      </th>
                      <th className="px-3 py-3 text-end font-label text-label-md text-on-surface-muted">Math</th>
                      <th className="px-3 py-3 text-end font-label text-label-md text-on-surface-muted">Physics</th>
                      <th className="px-3 py-3 text-end font-label text-label-md text-on-surface-muted">Arabic</th>
                      <th className="px-3 py-3 text-end font-label text-label-md text-on-surface-muted">English</th>
                      <th className="px-3 py-3 text-end font-label text-label-md text-on-surface-muted">Average</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border font-body text-body-sm">
                    <tr>
                      <td className="px-3 py-3 font-label text-on-surface">
                        Omar Al-Zahrani (Grade 11-A)
                      </td>
                      <td className="px-3 py-3 text-end">94%</td>
                      <td className="px-3 py-3 text-end">91%</td>
                      <td className="px-3 py-3 text-end">89%</td>
                      <td className="px-3 py-3 text-end">96%</td>
                      <td className="px-3 py-3 text-end font-label text-success">92.5%</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-3 font-label text-on-surface">
                        Layla Al-Mutairi (Grade 11-A)
                      </td>
                      <td className="px-3 py-3 text-end">88%</td>
                      <td className="px-3 py-3 text-end">85%</td>
                      <td className="px-3 py-3 text-end">95%</td>
                      <td className="px-3 py-3 text-end">92%</td>
                      <td className="px-3 py-3 text-end font-label text-success">90.0%</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <div className="rounded-sm border border-border p-3">
                  <span className="font-label text-label-sm text-on-surface-muted">Teachers</span>
                  <p className="mt-1 font-stat text-stat-lg tabular-nums">{tenant.counts.teachers}</p>
                </div>
                <div className="rounded-sm border border-border p-3">
                  <span className="font-label text-label-sm text-on-surface-muted">Students</span>
                  <p className="mt-1 font-stat text-stat-lg tabular-nums">{tenant.counts.students}</p>
                </div>
                <div className="rounded-sm border border-border p-3">
                  <span className="font-label text-label-sm text-on-surface-muted">Users</span>
                  <p className="mt-1 font-stat text-stat-lg tabular-nums">{tenant.counts.users}</p>
                </div>
                <div className="rounded-sm border border-border p-3">
                  <span className="font-label text-label-sm text-on-surface-muted">Portals</span>
                  <p className="mt-1 font-stat text-stat-lg tabular-nums">{enabledModules.length}</p>
                </div>
              </div>
            )}
          </div>
        ) : null}

        {/* FINANCIALS */}
        {tab === "financials" ? (
          <div className="flex flex-col gap-4 p-5">
            <div className="flex flex-wrap gap-2">
              {FINANCE_SUBTABS.map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setFinanceSub(sub)}
                  className={
                    financeSub === sub
                      ? "rounded-sm bg-primary px-3 py-1 font-label text-label-sm text-on-primary"
                      : "rounded-sm border border-border px-3 py-1 font-label text-label-sm text-on-surface-muted"
                  }
                >
                  {sub}
                </button>
              ))}
            </div>
            <div className="overflow-x-auto rounded-sm border border-border">
              <table className="w-full border-collapse text-start tabular-nums">
                <thead className="border-b border-border bg-surface-subtle">
                  <tr>
                    <th className="px-3 py-3 text-start font-label text-label-md text-on-surface-muted">
                      Grade
                    </th>
                    <th className="px-3 py-3 text-end font-label text-label-md text-on-surface-muted">
                      Annual Tuition ({tenant.currencyCode})
                    </th>
                    <th className="px-3 py-3 text-end font-label text-label-md text-on-surface-muted">
                      Collected
                    </th>
                    <th className="px-3 py-3 text-end font-label text-label-md text-on-surface-muted">
                      Overdue
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border font-body text-body-sm">
                  <tr>
                    <td className="px-3 py-3 font-label text-on-surface">Elementary (Grades 1–6)</td>
                    <td className="px-3 py-3 text-end">22,000</td>
                    <td className="px-3 py-3 text-end text-success">91.4%</td>
                    <td className="px-3 py-3 text-end text-error">142,000</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-3 font-label text-on-surface">Secondary (Grades 10–12)</td>
                    <td className="px-3 py-3 text-end">28,500</td>
                    <td className="px-3 py-3 text-end text-success">88.0%</td>
                    <td className="px-3 py-3 text-end text-error">96,500</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {/* PERFORMANCE */}
        {tab === "performance" ? (
          <div className="flex flex-col gap-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-headline text-title-md text-on-surface">
                School KPIs
              </h2>
              <select
                aria-label="Performance period"
                className="h-[38px] rounded-sm border border-border px-3 font-body text-body-sm focus:border-border-strong focus:outline-none"
              >
                <option>Academic Term 1 (2026–2027)</option>
              </select>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div className="rounded-sm border border-border p-4">
                <span className="font-label text-label-sm text-on-surface-muted">Attendance rate</span>
                <p className="mt-1 font-stat text-stat-lg tabular-nums text-success">96.2%</p>
              </div>
              <div className="rounded-sm border border-border p-4">
                <span className="font-label text-label-sm text-on-surface-muted">Pass rate</span>
                <p className="mt-1 font-stat text-stat-lg tabular-nums">94.8%</p>
              </div>
              <div className="rounded-sm border border-border p-4">
                <span className="font-label text-label-sm text-on-surface-muted">Fee collection</span>
                <p className="mt-1 font-stat text-stat-lg tabular-nums">89.7%</p>
              </div>
              <div className="rounded-sm border border-border p-4">
                <span className="font-label text-label-sm text-on-surface-muted">Enrolment trend</span>
                <p className="mt-1 font-stat text-stat-lg tabular-nums text-success">+8.4%</p>
              </div>
              <div className="rounded-sm border border-border p-4">
                <span className="font-label text-label-sm text-on-surface-muted">Teacher : Student</span>
                <p className="mt-1 font-stat text-stat-lg tabular-nums">
                  {tenant.counts.teachers > 0
                    ? `1 : ${(tenant.counts.students / tenant.counts.teachers).toFixed(1)}`
                    : "—"}
                </p>
              </div>
            </div>
          </div>
        ) : null}

        {/* SUBSCRIPTION */}
        {tab === "subscription" ? (
          <div className="flex flex-col gap-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-headline text-title-md text-on-surface">
                  Current Subscription
                </h2>
                <p className="font-body text-body-sm text-on-surface-muted">
                  {planName} · Started {formatDate(license?.startedAt ?? tenant.createdAt)} ·
                  Ends {formatDate(license?.expiresAt ?? trialEndsAt)}
                </p>
              </div>
              <Link
                href={`/financials/subscriptions/${tenant.id}`}
                className="inline-flex h-[38px] items-center rounded-sm border border-border px-4 font-label text-label-md text-on-surface hover:border-border-strong"
              >
                Open Subscription Details
              </Link>
            </div>
            {tenant.invoices.length > 0 ? (
              <div className="overflow-x-auto rounded-sm border border-border">
                <table className="w-full border-collapse text-start">
                  <thead className="border-b border-border bg-surface-subtle">
                    <tr>
                      <th className="px-3 py-2 text-start font-label text-label-sm text-on-surface-muted">Invoice</th>
                      <th className="px-3 py-2 text-start font-label text-label-sm text-on-surface-muted">Kind</th>
                      <th className="px-3 py-2 text-end font-label text-label-sm text-on-surface-muted">Amount</th>
                      <th className="px-3 py-2 text-start font-label text-label-sm text-on-surface-muted">Status</th>
                      <th className="px-3 py-2 text-start font-label text-label-sm text-on-surface-muted">Issued</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border font-body text-body-sm tabular-nums">
                    {tenant.invoices.map((invoice) => (
                      <tr key={invoice.id}>
                        <td className="px-3 py-2 font-label text-on-surface">{invoice.number}</td>
                        <td className="px-3 py-2">{invoice.kind}</td>
                        <td className="px-3 py-2 text-end font-label">
                          {invoice.amount} {invoice.currency}
                        </td>
                        <td className="px-3 py-2">{invoice.status}</td>
                        <td className="px-3 py-2">{formatDate(invoice.issuedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </div>
        ) : null}
      </section>

      {/* Confirm dialog */}
      <Dialog
        open={confirm !== null}
        onOpenChange={(open) => (open ? undefined : setConfirm(null))}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-headline text-title-md">
              <CheckCircle2 size={18} aria-hidden />
              {confirm?.title ?? "Confirm action"}
            </DialogTitle>
            <DialogDescription>{confirm?.desc}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <button
              type="button"
              onClick={() => setConfirm(null)}
              className="h-[38px] rounded-sm border border-border bg-surface-card px-4 font-label text-label-lg text-on-surface"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (confirm?.run) void confirm.run();
                setConfirm(null);
              }}
              className={
                confirm?.tone === "danger"
                  ? "h-[38px] rounded-sm bg-error px-4 font-label text-label-lg text-on-error"
                  : "h-[38px] rounded-sm bg-primary-btn px-4 font-label text-label-lg text-on-primary-btn"
              }
            >
              Confirm
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
