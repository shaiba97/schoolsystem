"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, CircleCheck, Plus, Trash2 } from "lucide-react";
import { ApiError, systemApiFetch } from "@/lib/api/client";
import type { PlatformTier } from "@/lib/api/plan-types";
import { monthlyEquivalent, termTotal } from "@/lib/api/plan-types";
import { MARKETS, marketByIso } from "@/lib/api/markets";
import type { PlatformProvisionResult } from "@/lib/api/provision-types";

const USD = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const TERM_YEARS = [1, 2, 3, 4, 5] as const;

const LEVELS = [
  { key: "kindergarten", label: "Kindergarten", grades: "2 grades" },
  { key: "elementary", label: "Elementary", grades: "6 grades" },
  { key: "intermediate", label: "Intermediate", grades: "3 grades" },
  { key: "secondary", label: "Secondary", grades: "3 grades" },
  { key: "university", label: "University", grades: "Not selected" },
] as const;

const PHONE_KEYS = ["SA +966", "AE +971", "EG +20", "KE +254", "SD +249"];

type Track = { en: string; ar: string };

type FormState = {
  name: string;
  nameAr: string;
  schoolType: string;
  countryCode: string;
  city: string;
  registrationNumber: string;
  address: string;
  email: string;
  phoneKey: string;
  phoneLocal: string;
  logoName: string;
  levels: string[];
  secondaryType: string;
  trackStartGrade: string;
  tracks: Track[];
  planCode: string;
  years: string;
  studentCount: string;
  adminName: string;
  adminEmail: string;
  adminPhoneKey: string;
  adminPhoneLocal: string;
  adminPassword: string;
};

const EMPTY: FormState = {
  name: "",
  nameAr: "",
  schoolType: "International K-12",
  countryCode: "SD",
  city: "",
  registrationNumber: "",
  address: "",
  email: "",
  phoneKey: "SD +249",
  phoneLocal: "",
  logoName: "",
  levels: ["kindergarten", "elementary", "intermediate", "secondary"],
  secondaryType: "General & Scientific Tracks",
  trackStartGrade: "Grade 11",
  tracks: [
    { en: "Scientific & Engineering Track", ar: "المسار العلمي والهندسي" },
    { en: "Humanities & Business Track", ar: "مسار العلوم الإنسانية والأعمال" },
  ],
  planCode: "",
  years: "1",
  studentCount: "",
  adminName: "",
  adminEmail: "",
  adminPhoneKey: "SD +249",
  adminPhoneLocal: "",
  adminPassword: "",
};

const STEP_META = [
  { n: 1, title: "School details", sub: "Identity & region" },
  { n: 2, title: "Academics", sub: "Levels & tracks" },
  { n: 3, title: "Administrator", sub: "Primary portal owner" },
  { n: 4, title: "Review & launch", sub: "32-day free trial" },
] as const;

function passwordStrength(value: string): { ok: boolean; label: string } {
  const strong =
    value.length >= 12 && /[A-Z]/.test(value) && /\d/.test(value) && /[^A-Za-z0-9]/.test(value);
  const acceptable =
    value.length >= 8 && /[A-Za-z]/.test(value) && /\d/.test(value);
  if (strong) {
    return { ok: true, label: "Strong · 12+ chars, uppercase, number, symbol" };
  }
  if (acceptable) {
    return { ok: true, label: "Valid · add uppercase and a symbol for strong" };
  }
  return { ok: false, label: "Use at least 8 characters with a letter and a number" };
}

export function ProvisionTenantWizard() {
  const router = useRouter();
  const [step, setStep] = React.useState(1);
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
  const strength = passwordStrength(form.adminPassword);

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
            : {
                ...current,
                planCode:
                  active.find((entry) => entry.code === "PRIMARY")?.code ??
                  active[0]?.code ??
                  "",
              },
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

  function toggleLevel(key: string) {
    update(
      "levels",
      form.levels.includes(key)
        ? form.levels.filter((entry) => entry !== key)
        : [...form.levels, key],
    );
  }

  function updateTrack(index: number, field: keyof Track, value: string) {
    update(
      "tracks",
      form.tracks.map((track, i) =>
        i === index ? { ...track, [field]: value } : track,
      ),
    );
  }

  const canSubmit =
    form.name.trim().length >= 2 &&
    form.city.trim().length >= 1 &&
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
            phone: form.phoneLocal.trim()
              ? `${form.phoneKey} ${form.phoneLocal.trim()}`
              : undefined,
            adminName: form.adminName.trim(),
            adminEmail: form.adminEmail.trim(),
            adminPhone: form.adminPhoneLocal.trim()
              ? `${form.adminPhoneKey} ${form.adminPhoneLocal.trim()}`
              : undefined,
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
      <div className="flex flex-col gap-5 md:gap-6">
        <div className="flex items-center gap-2">
          <CircleCheck size={20} className="text-success" aria-hidden />
          <h1 className="font-headline text-headline-lg text-on-surface">
            School created
          </h1>
        </div>
        <div className="rounded-sm border border-border bg-surface-card p-5 md:p-6">
          <dl className="divide-y divide-border">
            <div className="flex items-center justify-between py-2.5">
              <dt className="font-body text-body-sm text-on-surface-muted">School</dt>
              <dd className="font-label text-label-lg text-on-surface">
                {result.tenant.name}
              </dd>
            </div>
            {result.tenant.nameAr ? (
              <div className="flex items-center justify-between py-2.5">
                <dt className="font-body text-body-sm text-on-surface-muted">Arabic name</dt>
                <dd className="font-arabic text-arabic-sm text-on-surface" dir="rtl">
                  {result.tenant.nameAr}
                </dd>
              </div>
            ) : null}
            <div className="flex items-center justify-between py-2.5">
              <dt className="font-body text-body-sm text-on-surface-muted">Market</dt>
              <dd className="font-body text-body-sm text-on-surface">
                {result.tenant.countryCode} · {result.tenant.currencyCode} ·{" "}
                {result.tenant.timezone}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="font-body text-body-sm text-on-surface-muted">Admin</dt>
              <dd className="font-body text-body-sm text-on-surface">
                {result.admin.email}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="font-body text-body-sm text-on-surface-muted">Portals</dt>
              <dd className="font-label text-label-lg tabular-nums text-on-surface">
                {result.modules.length}
              </dd>
            </div>
            {result.license ? (
              <div className="flex items-center justify-between py-2.5">
                <dt className="font-body text-body-sm text-on-surface-muted">Total due</dt>
                <dd className="font-stat text-stat-lg tabular-nums text-on-surface">
                  {USD.format(result.license.termTotalUsd)}
                  <span className="ms-2 font-body text-body-sm text-on-surface-muted">
                    ({USD.format(result.license.monthlyUsd)}/mo)
                  </span>
                </dd>
              </div>
            ) : null}
          </dl>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => router.push(`/tenants/${result.tenant.id}`)}
            className="h-[38px] rounded-sm bg-primary-btn px-4 font-label text-label-lg text-on-primary-btn hover:bg-primary"
          >
            Open school
          </button>
          <button
            type="button"
            onClick={() => {
              setResult(null);
              setForm(EMPTY);
              setStep(1);
            }}
            className="h-[38px] rounded-sm border border-border bg-surface-card px-4 font-label text-label-lg text-on-surface"
          >
            Provision another
          </button>
          <button
            type="button"
            onClick={() => router.push("/tenants")}
            className="h-[38px] rounded-sm px-4 font-label text-label-lg text-on-surface-muted hover:text-on-surface"
          >
            Back to directory
          </button>
        </div>
      </div>
    );
  }

  const selectedTitles = LEVELS.filter((entry) =>
    form.levels.includes(entry.key),
  ).map((entry) => entry.label);

  return (
    <div className="flex flex-col gap-5 md:gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-headline text-headline-lg-mobile text-on-surface md:text-headline-lg">
            Add new school
          </h1>
          <p className="font-body text-body-sm text-on-surface-muted">
            Provision a new multi-tenant school workspace with a 32-day free
            trial.
          </p>
        </div>
        <Link
          href="/tenants"
          className="inline-flex h-[38px] items-center gap-2 rounded-sm border border-border bg-surface-card px-4 font-label text-label-lg text-on-surface hover:border-border-strong"
        >
          Cancel
        </Link>
      </div>

      {/* 4-step stepper */}
      <div className="grid gap-3 rounded-sm border border-border bg-surface-card p-4 sm:grid-cols-2 lg:grid-cols-4">
        {STEP_META.map((meta) => {
          const active = step === meta.n;
          return (
            <button
              key={meta.n}
              type="button"
              onClick={() => setStep(meta.n)}
              className={
                active
                  ? "flex items-center gap-3 rounded-sm bg-primary p-2 text-start text-on-primary"
                  : "flex items-center gap-3 rounded-sm border border-border p-2 text-start text-on-surface hover:bg-surface-subtle"
              }
            >
              <span
                className={
                  active
                    ? "flex size-6 shrink-0 items-center justify-center rounded-full bg-on-primary font-label text-label-sm tabular-nums text-primary"
                    : "flex size-6 shrink-0 items-center justify-center rounded-full bg-surface-muted font-label text-label-sm tabular-nums text-on-surface"
                }
              >
                {meta.n}
              </span>
              <div>
                <div className="font-label text-label-md">{meta.title}</div>
                <div className={active ? "font-body text-label-sm opacity-80" : "font-body text-label-sm text-on-surface-muted"}>
                  {meta.sub}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-sm border border-error bg-error-container p-3 font-body text-body-sm text-on-error-container"
        >
          {error}
        </div>
      ) : null}

      {/* STEP 1 */}
      {step === 1 ? (
        <section className="flex flex-col gap-5 rounded-sm border border-border bg-surface-card p-5 md:p-6">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <h2 className="font-headline text-title-md text-on-surface">
              Step 1 · School details
            </h2>
            <span className="font-label text-label-sm text-on-surface-muted">
              Required fields marked *
            </span>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">
                School name (English) *
              </span>
              <input
                type="text"
                value={form.name}
                onChange={(e) => update("name", e.target.value)}
                placeholder="Al-Noor International Academy"
                className="h-[38px] rounded-sm border border-border px-3 font-body text-body-md text-on-surface focus:border-border-strong focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">
                School name (Arabic) *
              </span>
              <input
                type="text"
                dir="rtl"
                value={form.nameAr}
                onChange={(e) => update("nameAr", e.target.value)}
                placeholder="أكاديمية النور الدولية"
                className="h-[38px] rounded-sm border border-border px-3 font-arabic text-arabic-body text-on-surface focus:border-border-strong focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">
                School type *
              </span>
              <select
                value={form.schoolType}
                onChange={(e) => update("schoolType", e.target.value)}
                className="h-[38px] rounded-sm border border-border px-3 font-body text-body-md text-on-surface focus:border-border-strong focus:outline-none"
              >
                <option>International K-12</option>
                <option>National Private</option>
                <option>Bilingual Academy</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">
                Country * (Currency &amp; Timezone auto-set)
              </span>
              <select
                value={form.countryCode}
                onChange={(e) => update("countryCode", e.target.value)}
                className="h-[38px] rounded-sm border border-border px-3 font-body text-body-md text-on-surface focus:border-border-strong focus:outline-none"
              >
                {MARKETS.map((entry) => (
                  <option key={entry.iso} value={entry.iso}>
                    {entry.country} ({entry.currency} · {entry.timezone})
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">
                City *
              </span>
              <input
                type="text"
                value={form.city}
                onChange={(e) => update("city", e.target.value)}
                placeholder="Riyadh"
                className="h-[38px] rounded-sm border border-border px-3 font-body text-body-md text-on-surface focus:border-border-strong focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">
                Official registration number *
              </span>
              <input
                type="text"
                value={form.registrationNumber}
                onChange={(e) => update("registrationNumber", e.target.value)}
                placeholder="MOE-RYD-449201"
                className="h-[38px] rounded-sm border border-border px-3 font-label text-body-md tabular-nums text-on-surface focus:border-border-strong focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1 md:col-span-2">
              <span className="font-label text-label-md text-on-surface">
                Street address
              </span>
              <input
                type="text"
                value={form.address}
                onChange={(e) => update("address", e.target.value)}
                placeholder="Al-Olaya District, King Fahd Road, Building 14"
                className="h-[38px] rounded-sm border border-border px-3 font-body text-body-md text-on-surface focus:border-border-strong focus:outline-none"
              />
            </label>
            <div className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">
                Official phone *
              </span>
              <div className="flex gap-2">
                <select
                  aria-label="Country key"
                  value={form.phoneKey}
                  onChange={(e) => update("phoneKey", e.target.value)}
                  className="h-[38px] w-[110px] rounded-sm border border-border px-2 font-label text-body-sm tabular-nums focus:border-border-strong focus:outline-none"
                >
                  {PHONE_KEYS.map((key) => (
                    <option key={key}>{key}</option>
                  ))}
                </select>
                <input
                  type="tel"
                  dir="ltr"
                  value={form.phoneLocal}
                  onChange={(e) => update("phoneLocal", e.target.value)}
                  placeholder="11 482 9100"
                  className="h-[38px] flex-1 rounded-sm border border-border px-3 font-label text-body-md tabular-nums focus:border-border-strong focus:outline-none"
                />
              </div>
            </div>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">
                Official email *
              </span>
              <input
                type="email"
                dir="ltr"
                value={form.email}
                onChange={(e) => update("email", e.target.value)}
                placeholder="admin@school.edu"
                className="h-[38px] rounded-sm border border-border px-3 font-body text-body-md text-on-surface focus:border-border-strong focus:outline-none"
              />
            </label>
          </div>

          <div className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">
              School logo
            </span>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-dashed border-border-strong bg-surface-subtle p-4">
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-sm bg-primary font-headline text-label-lg text-on-primary">
                  {(form.name.trim()[0] ?? "S").toUpperCase()}
                </div>
                <div>
                  <p className="font-label text-label-md text-on-surface">
                    {form.logoName || "No file selected"}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    PNG, SVG or JPG up to 2 MB
                  </p>
                </div>
              </div>
              <label className="inline-flex h-[38px] cursor-pointer items-center rounded-sm border border-border bg-surface-card px-3 font-label text-label-md text-on-surface">
                Choose file
                <input
                  type="file"
                  accept="image/png,image/svg+xml,image/jpeg"
                  className="hidden"
                  onChange={(e) =>
                    update("logoName", e.target.files?.[0]?.name ?? "")
                  }
                />
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="h-[38px] rounded-sm bg-primary-btn px-5 font-label text-label-lg text-on-primary-btn hover:bg-primary"
            >
              Continue to Academics
            </button>
          </div>
        </section>
      ) : null}

      {/* STEP 2 */}
      {step === 2 ? (
        <section className="flex flex-col gap-5 rounded-sm border border-border bg-surface-card p-5 md:p-6">
          <div className="border-b border-border pb-3">
            <h2 className="font-headline text-title-md text-on-surface">
              Step 2 · Academics &amp; tracks
            </h2>
          </div>

          <div>
            <span className="mb-2 block font-label text-label-md text-on-surface">
              Educational levels offered
            </span>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
              {LEVELS.map((level) => {
                const selected = form.levels.includes(level.key);
                return (
                  <button
                    key={level.key}
                    type="button"
                    onClick={() => toggleLevel(level.key)}
                    aria-pressed={selected}
                    className={
                      selected
                        ? "flex flex-col gap-1 rounded-sm border border-primary bg-surface-subtle p-3 text-start"
                        : "flex flex-col gap-1 rounded-sm border border-border bg-surface-card p-3 text-start opacity-70"
                    }
                  >
                    <span
                      className={
                        selected
                          ? "font-label text-label-md text-on-surface"
                          : "font-label text-label-md text-on-surface-muted"
                      }
                    >
                      {level.label}
                    </span>
                    <span className="font-body text-body-sm tabular-nums text-on-surface-muted">
                      {level.grades}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">
                Secondary type
              </span>
              <select
                value={form.secondaryType}
                onChange={(e) => update("secondaryType", e.target.value)}
                className="h-[38px] rounded-sm border border-border px-3 font-body text-body-md text-on-surface focus:border-border-strong focus:outline-none"
              >
                <option>General &amp; Scientific Tracks</option>
                <option>International Baccalaureate (IB)</option>
                <option>American Diploma</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">
                Track selection starts at grade
              </span>
              <select
                value={form.trackStartGrade}
                onChange={(e) => update("trackStartGrade", e.target.value)}
                className="h-[38px] rounded-sm border border-border px-3 font-body text-body-md text-on-surface focus:border-border-strong focus:outline-none"
              >
                <option>Grade 11</option>
                <option>Grade 10</option>
                <option>Grade 12</option>
              </select>
            </label>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-on-surface">
                Secondary tracks
              </span>
              <button
                type="button"
                onClick={() =>
                  update("tracks", [...form.tracks, { en: "", ar: "" }])
                }
                className="inline-flex h-[38px] items-center gap-1 rounded-sm border border-border bg-surface-card px-3 font-label text-label-md text-on-surface"
              >
                <Plus size={14} aria-hidden />
                Add track
              </button>
            </div>
            <div className="flex flex-col gap-2">
              {form.tracks.map((track, index) => (
                <div key={index} className="grid gap-2 md:grid-cols-[1fr_1fr_38px]">
                  <input
                    type="text"
                    value={track.en}
                    onChange={(e) => updateTrack(index, "en", e.target.value)}
                    placeholder="Track name (English)"
                    className="h-[38px] rounded-sm border border-border px-3 font-body text-body-sm text-on-surface focus:border-border-strong focus:outline-none"
                  />
                  <input
                    type="text"
                    dir="rtl"
                    value={track.ar}
                    onChange={(e) => updateTrack(index, "ar", e.target.value)}
                    placeholder="اسم المسار"
                    className="h-[38px] rounded-sm border border-border px-3 font-arabic text-arabic-sm text-on-surface focus:border-border-strong focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Remove track"
                    onClick={() =>
                      update(
                        "tracks",
                        form.tracks.filter((_, i) => i !== index),
                      )
                    }
                    className="flex size-[38px] items-center justify-center rounded-sm border border-border text-error hover:bg-error-container"
                  >
                    <Trash2 size={14} aria-hidden />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Plan & billing needed for provisioning */}
          <div className="grid gap-4 border-t border-border pt-4 md:grid-cols-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">
                Plan
              </span>
              <select
                value={form.planCode}
                onChange={(e) => update("planCode", e.target.value)}
                className="h-[38px] rounded-sm border border-border px-3 font-body text-body-md text-on-surface focus:border-border-strong focus:outline-none"
              >
                {plans.length === 0 ? (
                  <option value="">Loading plans...</option>
                ) : (
                  plans.map((entry) => (
                    <option key={entry.id} value={entry.code}>
                      {entry.name}
                    </option>
                  ))
                )}
              </select>
            </label>
            <div className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">
                Term (years)
              </span>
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
            </div>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">
                Estimated students
              </span>
              <input
                type="number"
                min={0}
                step={1}
                value={form.studentCount}
                onChange={(e) => update("studentCount", e.target.value)}
                placeholder="400"
                className="h-[38px] rounded-sm border border-border px-3 font-body text-body-md text-on-surface focus:border-border-strong focus:outline-none"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="h-[38px] rounded-sm border border-border bg-surface-card px-4 font-label text-label-lg text-on-surface"
            >
              Back
            </button>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="h-[38px] rounded-sm bg-primary-btn px-5 font-label text-label-lg text-on-primary-btn hover:bg-primary"
            >
              Continue to Administrator
            </button>
          </div>
        </section>
      ) : null}

      {/* STEP 3 */}
      {step === 3 ? (
        <section className="flex flex-col gap-5 rounded-sm border border-border bg-surface-card p-5 md:p-6">
          <div className="border-b border-border pb-3">
            <h2 className="font-headline text-title-md text-on-surface">
              Step 3 · School administrator account
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">
                Full name *
              </span>
              <input
                type="text"
                value={form.adminName}
                onChange={(e) => update("adminName", e.target.value)}
                placeholder="Dr. Khalid Al-Harbi"
                className="h-[38px] rounded-sm border border-border px-3 font-body text-body-md text-on-surface focus:border-border-strong focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">
                Email *
              </span>
              <input
                type="email"
                dir="ltr"
                value={form.adminEmail}
                onChange={(e) => update("adminEmail", e.target.value)}
                placeholder="k.alharbi@school.edu"
                className="h-[38px] rounded-sm border border-border px-3 font-body text-body-md text-on-surface focus:border-border-strong focus:outline-none"
              />
            </label>
            <div className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">
                Phone *
              </span>
              <div className="flex gap-2">
                <select
                  aria-label="Administrator country key"
                  value={form.adminPhoneKey}
                  onChange={(e) => update("adminPhoneKey", e.target.value)}
                  className="h-[38px] w-[110px] rounded-sm border border-border px-2 font-label text-body-sm tabular-nums focus:border-border-strong focus:outline-none"
                >
                  {PHONE_KEYS.map((key) => (
                    <option key={key}>{key}</option>
                  ))}
                </select>
                <input
                  type="tel"
                  dir="ltr"
                  value={form.adminPhoneLocal}
                  onChange={(e) => update("adminPhoneLocal", e.target.value)}
                  placeholder="50 482 1920"
                  className="h-[38px] flex-1 rounded-sm border border-border px-3 font-label text-body-md tabular-nums focus:border-border-strong focus:outline-none"
                />
              </div>
            </div>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-on-surface">
                Temporary password *
              </span>
              <input
                type="password"
                value={form.adminPassword}
                onChange={(e) => update("adminPassword", e.target.value)}
                autoComplete="new-password"
                placeholder="Edara#2026Secure"
                className="h-[38px] rounded-sm border border-border px-3 font-body text-body-md text-on-surface focus:border-border-strong focus:outline-none"
              />
              <span
                className={
                  form.adminPassword && strength.ok
                    ? "font-label text-label-sm text-success"
                    : "font-label text-label-sm text-on-surface-muted"
                }
              >
                {form.adminPassword
                  ? strength.label
                  : "Strong · 12+ chars, uppercase, number, symbol"}
              </span>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="h-[38px] rounded-sm border border-border bg-surface-card px-4 font-label text-label-lg text-on-surface"
            >
              Back
            </button>
            <button
              type="button"
              onClick={() => setStep(4)}
              className="h-[38px] rounded-sm bg-primary-btn px-5 font-label text-label-lg text-on-primary-btn hover:bg-primary"
            >
              Review &amp; Confirm
            </button>
          </div>
        </section>
      ) : null}

      {/* STEP 4 */}
      {step === 4 ? (
        <section className="flex flex-col gap-5 rounded-sm border border-border bg-surface-card p-5 md:p-6">
          <div className="border-b border-border pb-3">
            <h2 className="font-headline text-title-md text-on-surface">
              Step 4 · Review &amp; start trial
            </h2>
          </div>

          <div className="flex items-start gap-3 rounded-sm border border-warning/30 bg-warning-container p-4">
            <span
              aria-hidden
              className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-warning font-label text-label-sm text-warning"
            >
              i
            </span>
            <p className="font-body text-body-md text-on-warning-container">
              <strong>Starts a 32-day free trial.</strong> Access ends
              automatically when the trial ends unless the school upgrades.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="flex flex-col gap-1 rounded-sm border border-border p-4">
              <span className="font-label text-label-sm uppercase text-on-surface-muted">
                School
              </span>
              <span className="font-label text-label-lg text-on-surface">
                {form.name || "—"}
              </span>
              {form.nameAr ? (
                <span
                  dir="rtl"
                  className="font-arabic text-arabic-sm text-on-surface-muted"
                >
                  {form.nameAr}
                </span>
              ) : null}
              <span className="font-body text-body-sm text-on-surface-muted">
                {form.city || "—"}, {(marketByIso(form.countryCode) ?? market).country} (
                {market.currency})
              </span>
            </div>
            <div className="flex flex-col gap-1 rounded-sm border border-border p-4">
              <span className="font-label text-label-sm uppercase text-on-surface-muted">
                Academics
              </span>
              <span className="font-label text-label-lg text-on-surface">
                {form.levels.length} Levels ·{" "}
                {plan ? plan.name : "No plan"}
              </span>
              <span className="font-body text-body-sm text-on-surface-muted">
                {selectedTitles.join(", ") || "—"}
              </span>
              <span className="font-body text-body-sm text-on-surface-muted">
                {form.tracks.length} Secondary tracks ({form.trackStartGrade}+)
              </span>
              {plan ? (
                <span className="font-label text-body-sm tabular-nums text-on-surface-muted">
                  {USD.format(termTotalUsd)} · {years}y ·{" "}
                  {USD.format(monthlyUsd)}/mo
                </span>
              ) : null}
            </div>
            <div className="flex flex-col gap-1 rounded-sm border border-border p-4">
              <span className="font-label text-label-sm uppercase text-on-surface-muted">
                Administrator
              </span>
              <span className="font-label text-label-lg text-on-surface">
                {form.adminName || "—"}
              </span>
              <span className="font-body text-body-sm text-on-surface-muted">
                {form.adminEmail || "—"}
              </span>
              <span
                dir="ltr"
                className="font-label text-body-sm tabular-nums text-on-surface-muted"
              >
                {form.adminPhoneKey} {form.adminPhoneLocal}
              </span>
            </div>
          </div>

          {!canSubmit ? (
            <p className="font-body text-body-sm text-warning">
              Complete the school name, city, administrator name, valid email,
              and a valid temporary password before creating the school.
            </p>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={() => setStep(3)}
              className="h-[38px] rounded-sm border border-border bg-surface-card px-4 font-label text-label-lg text-on-surface"
            >
              Back
            </button>
            <div className="flex items-center gap-2">
              {pending ? (
                <span className="font-label text-label-md text-on-surface-muted">
                  Creating…
                </span>
              ) : null}
              <button
                type="button"
                disabled={!canSubmit || pending}
                onClick={() => void provision()}
                className="inline-flex h-[38px] items-center gap-2 rounded-sm bg-primary-btn px-5 font-label text-label-lg text-on-primary-btn hover:bg-primary disabled:opacity-50"
              >
                <Check size={16} aria-hidden />
                {pending
                  ? "Creating school..."
                  : "Create school & start 32-day trial"}
              </button>
            </div>
          </div>
        </section>
      ) : null}

      <div>
        <Link
          href="/tenants"
          className="inline-flex items-center gap-1 font-label text-label-md text-on-surface-muted hover:text-on-surface"
        >
          <ArrowLeft size={16} aria-hidden className="rtl:rotate-180" />
          Back to school directory
        </Link>
      </div>
    </div>
  );
}
