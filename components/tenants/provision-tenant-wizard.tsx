"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, CircleCheck } from "lucide-react";
import { ApiError, systemApiFetch } from "@/lib/api/client";
import type { PlatformTier } from "@/lib/api/plan-types";
import { monthlyEquivalent, termTotal } from "@/lib/api/plan-types";
import { MARKETS, marketByIso } from "@/lib/api/markets";
import type { PlatformProvisionResult } from "@/lib/api/provision-types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";

const USD = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const USD_CENTS = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const TERM_YEARS = [1, 2, 3, 4, 5] as const;

type FormState = {
  name: string;
  nameAr: string;
  email: string;
  phone: string;
  countryCode: string;
  planCode: string;
  years: string;
  studentCount: string;
  adminName: string;
  adminEmail: string;
  adminPhone: string;
  adminPassword: string;
};

const EMPTY: FormState = {
  name: "",
  nameAr: "",
  email: "",
  phone: "",
  countryCode: "SD",
  planCode: "",
  years: "1",
  studentCount: "",
  adminName: "",
  adminEmail: "",
  adminPhone: "",
  adminPassword: "",
};

export function ProvisionTenantWizard() {
  const router = useRouter();
  const [form, setForm] = React.useState<FormState>(EMPTY);
  const [plans, setPlans] = React.useState<PlatformTier[]>([]);
  const [error, setError] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState(false);
  const [result, setResult] = React.useState<PlatformProvisionResult | null>(null);

  const market = marketByIso(form.countryCode) ?? MARKETS[0];
  const plan = plans.find((entry) => entry.code === form.planCode) ?? null;
  const students = Number(form.studentCount) || 0;
  const years = Number(form.years) || 1;
  const yearlyUsd = plan ? plan.price : 0;
  const monthlyUsd = monthlyEquivalent(yearlyUsd);
  const termTotalUsd = termTotal(yearlyUsd, years);

  React.useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const rows = await systemApiFetch<PlatformTier[]>("/platform/plans");
        if (cancelled) return;
        const active = rows.filter((entry) => entry.isActive);
        setPlans(active);
        setForm((current) =>
          current.planCode
            ? current
            : { ...current, planCode: active.find((entry) => entry.code === "PRIMARY")?.code ?? active[0]?.code ?? "" },
        );
      } catch {
        // Plan list optional.
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  const canSubmit =
    form.name.trim().length >= 2 &&
    form.adminName.trim().length >= 3 &&
    /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.adminEmail.trim()) &&
    form.adminPassword.length >= 8 &&
    /[A-Za-z]/.test(form.adminPassword) &&
    /\d/.test(form.adminPassword) &&
    form.adminPassword === form.adminPassword.trim();

  async function provision() {
    setPending(true);
    setError(null);
    try {
      const created = await systemApiFetch<PlatformProvisionResult>(
        "/platform/tenants",
        {
          method: "POST",
          body: JSON.stringify({
            name: form.name.trim(),
            nameAr: form.nameAr.trim() || undefined,
            countryCode: form.countryCode,
            email: form.email.trim() || undefined,
            phone: form.phone.trim() || undefined,
            adminName: form.adminName.trim(),
            adminEmail: form.adminEmail.trim(),
            adminPhone: form.adminPhone.trim() || undefined,
            adminPassword: form.adminPassword,
            planCode: form.planCode || undefined,
            years,
            studentCount: students > 0 ? students : undefined,
          }),
        },
      );
      setResult(created);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to provision school.",
      );
    } finally {
      setPending(false);
    }
  }

  if (result) {
    return (
      <div className="mx-auto flex max-w-[1440px] flex-col gap-6">
        <div className="flex items-center gap-2">
          <CircleCheck size={20} className="text-success" aria-hidden />
          <h1 className="font-headline text-headline-lg text-on-surface">School created</h1>
        </div>
        <div className="rounded-sm border border-border bg-surface-card p-6">
          <dl className="divide-y divide-border">
            <div className="flex items-center justify-between py-2">
              <dt className="font-body text-body-sm text-on-surface-muted">School</dt>
              <dd className="font-label text-label-lg text-on-surface">{result.tenant.name}</dd>
            </div>
            {result.tenant.nameAr ? (
              <div className="flex items-center justify-between py-2">
                <dt className="font-body text-body-sm text-on-surface-muted">Arabic name</dt>
                <dd className="font-arabic text-arabic-sm text-on-surface" dir="rtl">{result.tenant.nameAr}</dd>
              </div>
            ) : null}
            <div className="flex items-center justify-between py-2">
              <dt className="font-body text-body-sm text-on-surface-muted">Market</dt>
              <dd className="font-body text-body-sm text-on-surface">
                {result.tenant.countryCode} · {result.tenant.currencyCode} · {result.tenant.timezone}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2">
              <dt className="font-body text-body-sm text-on-surface-muted">Admin</dt>
              <dd className="font-body text-body-sm text-on-surface">{result.admin.email}</dd>
            </div>
            <div className="flex items-center justify-between py-2">
              <dt className="font-body text-body-sm text-on-surface-muted">Portals</dt>
              <dd className="font-label text-label-lg text-on-surface tabular-nums">{result.modules.length}</dd>
            </div>
            {result.license ? (
              <div className="flex items-center justify-between py-2">
                <dt className="font-body text-body-sm text-on-surface-muted">Term</dt>
                <dd className="font-label text-label-lg text-on-surface tabular-nums">
                  {result.license.years} {result.license.years === 1 ? "year" : "years"} · {result.license.studentCount} students
                </dd>
              </div>
            ) : null}
            {result.license ? (
              <div className="flex items-center justify-between py-2">
                <dt className="font-body text-body-sm text-on-surface-muted">Total due</dt>
                <dd className="font-stat text-stat-lg text-on-surface tabular-nums">
                  {USD.format(result.license.termTotalUsd)}
                  <span className="ml-2 font-body text-body-sm text-on-surface-muted">
                    ({USD_CENTS.format(result.license.monthlyUsd)}/mo)
                  </span>
                </dd>
              </div>
            ) : null}
          </dl>
        </div>
        <p className="font-body text-body-sm text-on-surface-muted">
          Share the admin credentials with the school principal. The school can log in immediately.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => router.push(`/tenants/${result.tenant.id}`)}>
            Open school
            <ArrowRightIcon />
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setResult(null);
              setForm(EMPTY);
            }}
          >
            Provision another
          </Button>
          <Button variant="ghost" onClick={() => router.push("/tenants")}>
            Back to directory
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-6">
      {/* Page header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">Add school</h1>
          <p className="font-body text-body-sm text-on-surface-muted">
            Provision a new tenant school. The licence, admin account, and default modules are created in one step.
          </p>
        </div>
        <Link
          href="/tenants"
          className="inline-flex items-center gap-1 font-label text-label-md text-on-surface-muted hover:text-on-surface"
        >
          <ArrowLeft size={16} aria-hidden />
          Back to directory
        </Link>
      </div>

      {error ? (
        <div className="rounded-sm border border-error bg-error-container p-4">
          <p className="font-label text-label-md text-on-error-container">{error}</p>
        </div>
      ) : null}

      {/* Two-column form */}
      <div className="grid grid-cols-2 gap-6">
        {/* Left: School details */}
        <div className="flex flex-col gap-4 rounded-sm border border-border bg-surface-card p-6">
          <h2 className="font-headline text-title-md text-on-surface">School details</h2>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="school-name">School name (English)</Label>
            <Input
              id="school-name"
              value={form.name}
              onChange={(e) => update("name", e.target.value)}
              placeholder="Springfield Academy"
              className="h-[38px] rounded-sm border-border bg-surface-card font-body text-body-md"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="school-name-ar">School name (Arabic)</Label>
            <Input
              id="school-name-ar"
              dir="rtl"
              value={form.nameAr}
              onChange={(e) => update("nameAr", e.target.value)}
              placeholder="أكاديمية سبرينغفيلد"
              className="h-[38px] rounded-sm border-border bg-surface-card font-arabic text-arabic-body"
            />
            <p className="font-body text-body-sm text-on-surface-muted">
              Optional. Shown in the Arabic interface and on official documents.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="school-country">Country</Label>
              <NativeSelect
                id="school-country"
                value={form.countryCode}
                onChange={(e) => update("countryCode", e.target.value)}
                className="h-[38px] rounded-sm border-border bg-surface-card font-body text-body-md"
              >
                {MARKETS.map((entry) => (
                  <NativeSelectOption key={entry.iso} value={entry.iso}>
                    {entry.country}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="school-currency">Currency</Label>
              <Input
                id="school-currency"
                value={`${market.currency} · ${market.timezone}`}
                readOnly
                className="h-[38px] rounded-sm border-border bg-surface-muted font-body text-body-md text-on-surface-muted"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="school-email">Contact email</Label>
            <Input
              id="school-email"
              type="email"
              value={form.email}
              onChange={(e) => update("email", e.target.value)}
              placeholder="office@school.edu"
              className="h-[38px] rounded-sm border-border bg-surface-card font-body text-body-md"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="school-phone">Contact phone</Label>
            <Input
              id="school-phone"
              value={form.phone}
              onChange={(e) => update("phone", e.target.value)}
              placeholder={`${market.phoneCode} 90 000 0001`}
              className="h-[38px] rounded-sm border-border bg-surface-card font-body text-body-md"
            />
            <p className="font-body text-body-sm text-on-surface-muted">
              Include country code, e.g. {market.phoneCode} 90 000 0001.
            </p>
          </div>

          {/* Admin account subsection */}
          <div className="border-t border-border pt-4">
            <h3 className="font-headline text-title-md text-on-surface">Administrator account</h3>
            <p className="mb-3 font-body text-body-sm text-on-surface-muted">
              The person who will manage this school. They receive full admin access.
            </p>
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="admin-name">Full name</Label>
                <Input
                  id="admin-name"
                  value={form.adminName}
                  onChange={(e) => update("adminName", e.target.value)}
                  placeholder="Ada Lovelace"
                  className="h-[38px] rounded-sm border-border bg-surface-card font-body text-body-md"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="admin-email">Email</Label>
                <Input
                  id="admin-email"
                  type="email"
                  value={form.adminEmail}
                  onChange={(e) => update("adminEmail", e.target.value)}
                  placeholder="ada@school.edu"
                  className="h-[38px] rounded-sm border-border bg-surface-card font-body text-body-md"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="admin-phone">Phone (optional)</Label>
                <Input
                  id="admin-phone"
                  value={form.adminPhone}
                  onChange={(e) => update("adminPhone", e.target.value)}
                  placeholder={`${market.phoneCode} 50 000 0000`}
                  className="h-[38px] rounded-sm border-border bg-surface-card font-body text-body-md"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="admin-password">Password</Label>
                <Input
                  id="admin-password"
                  type="password"
                  value={form.adminPassword}
                  onChange={(e) => update("adminPassword", e.target.value)}
                  placeholder="At least 8 characters, with a letter and a number"
                  autoComplete="new-password"
                  className="h-[38px] rounded-sm border-border bg-surface-card font-body text-body-md"
                />
                <p className="font-body text-body-sm text-on-surface-muted">
                  At least 8 characters, with one letter and one number.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Plan & billing */}
        <div className="flex flex-col gap-4 rounded-sm border border-border bg-surface-card p-6">
          <h2 className="font-headline text-title-md text-on-surface">Plan &amp; billing</h2>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="plan">Plan</Label>
            <NativeSelect
              id="plan"
              value={form.planCode}
              onChange={(e) => update("planCode", e.target.value)}
              className="h-[38px] rounded-sm border-border bg-surface-card font-body text-body-md"
            >
              {plans.length === 0 ? (
                <NativeSelectOption value="">Loading plans...</NativeSelectOption>
              ) : (
                plans.map((entry) => (
                  <NativeSelectOption key={entry.id} value={entry.code}>
                    {entry.name}
                  </NativeSelectOption>
                ))
              )}
            </NativeSelect>
            <p className="font-body text-body-sm text-on-surface-muted">
              {plan ? "All 5 levels · 7 portals" : "Select a plan"}
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Term (years)</Label>
            <div className="flex gap-1" role="group" aria-label="Term in years">
              {TERM_YEARS.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => update("years", String(option))}
                  aria-pressed={years === option}
                  className={
                    years === option
                      ? "flex h-[38px] w-[38px] items-center justify-center rounded-sm bg-primary font-label text-label-md text-on-primary"
                      : "flex h-[38px] w-[38px] items-center justify-center rounded-sm border border-border bg-surface-card font-label text-label-md text-on-surface hover:bg-surface-subtle"
                  }
                >
                  {option}
                </button>
              ))}
            </div>
            <p className="font-body text-body-sm text-on-surface-muted">
              The first licence runs for this long. A year is the shortest term.
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="student-count">Estimated students</Label>
            <Input
              id="student-count"
              type="number"
              min="0"
              step="1"
              value={form.studentCount}
              onChange={(e) => update("studentCount", e.target.value)}
              placeholder="400"
              className="h-[38px] rounded-sm border-border bg-surface-card font-body text-body-md"
            />
            <p className="font-body text-body-sm text-on-surface-muted">
              Recorded against the licence. The price does not depend on it.
            </p>
          </div>

          {/* Summary card */}
          <div className="rounded-sm border border-border bg-surface-subtle p-4">
            <h3 className="mb-3 font-headline text-title-md text-on-surface">Summary</h3>
            <dl className="divide-y divide-border">
              <div className="flex items-center justify-between py-2">
                <dt className="font-body text-body-sm text-on-surface-muted">Yearly price</dt>
                <dd className="font-label text-label-lg text-on-surface tabular-nums">
                  {plan ? USD_CENTS.format(yearlyUsd) : "—"}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2">
                <dt className="font-body text-body-sm text-on-surface-muted">Monthly equivalent</dt>
                <dd className="font-label text-label-lg text-on-surface tabular-nums">
                  {plan ? USD_CENTS.format(monthlyUsd) : "—"}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2">
                <dt className="font-body text-body-sm text-on-surface-muted">Term total ({years} yr)</dt>
                <dd className="font-stat text-stat-lg text-on-surface tabular-nums">
                  {plan ? USD.format(termTotalUsd) : "—"}
                </dd>
              </div>
            </dl>
            <p className="mt-3 font-body text-body-sm text-on-surface-muted">
              Tax not included. Billed to the school in {market.currency}.
            </p>
          </div>
        </div>
      </div>

      {/* Bottom action bar */}
      <div className="flex items-center justify-between rounded-sm border border-border bg-surface-card px-6 py-4">
        <p className="font-body text-body-sm text-on-surface-muted">
          Review the details above. The school, licence and admin account are created together.
        </p>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/tenants")}
            className="font-label text-label-md text-on-surface-muted hover:text-on-surface"
          >
            Cancel
          </button>
          <Button
            type="button"
            disabled={!canSubmit || pending}
            onClick={() => void provision()}
            className="h-[38px] rounded-sm bg-primary-btn px-6 font-label text-label-lg text-on-primary-btn hover:bg-primary"
          >
            {pending ? "Creating..." : "Create school"}
          </Button>
        </div>
      </div>
    </div>
  );
}


function ArrowRightIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="ml-1" aria-hidden="true">
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  );
}