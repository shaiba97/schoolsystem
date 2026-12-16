"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, CircleCheck } from "lucide-react";
import { ApiError, systemApiFetch } from "@/lib/api/client";
import { useI18n } from "@/lib/i18n/locale-provider";
import type { MessageKey } from "@/lib/i18n/messages";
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

const STEPS = [
  { key: "school", labelKey: "wizard.step.school" },
  { key: "plan", labelKey: "wizard.step.plan" },
  { key: "admin", labelKey: "wizard.step.admin" },
  { key: "review", labelKey: "wizard.step.review" },
] as const;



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

/** The years a school may be provisioned for. A year is the shortest term. */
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
  const { t } = useI18n();
  const [step, setStep] = React.useState(0);
  const [form, setForm] = React.useState<FormState>(EMPTY);
  const [plans, setPlans] = React.useState<PlatformTier[]>([]);
  const [error, setError] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState(false);
  const [result, setResult] = React.useState<PlatformProvisionResult | null>(null);

  const market = marketByIso(form.countryCode) ?? MARKETS[0];
  const plan = plans.find((entry) => entry.code === form.planCode) ?? null;
  const students = Number(form.studentCount) || 0;
  const years = Number(form.years) || 1;
  // The tier price is the yearly amount the school pays. The monthly figure
  // is derived from it, and the term total is the yearly rate times the years.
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
        // The plan list only narrows the choice; provisioning without one is valid.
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

  const stepErrors = React.useMemo(() => {
    const errors: Record<number, string> = {};
    if (form.name.trim().length < 2) errors[0] = t("wizard.validation.schoolName");
    if (form.adminName.trim().length < 3) errors[2] = t("wizard.validation.adminName");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.adminEmail.trim()))
      errors[2] = t("wizard.validation.adminEmail");
    if (form.adminPassword !== form.adminPassword.trim())
      errors[2] = t("wizard.validation.passwordSpaces");
    if (
      form.adminPassword.length < 8 ||
      !/[A-Za-z]/.test(form.adminPassword) ||
      !/\d/.test(form.adminPassword)
    )
      errors[2] = t("wizard.validation.passwordWeak");
    return errors;
  }, [form]);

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
        err instanceof ApiError
          ? err.message
          : t("wizard.provisionError"),
      );
    } finally {
      setPending(false);
    }
  }

  if (result) {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex items-center gap-2">
          <CircleCheck size={20} className="text-primary" aria-hidden />
          <h1 className="text-xl font-semibold tracking-tight">{t("wizard.result.title")}</h1>
        </div>
        <dl className="divide-y border-t">
          <div className="flex items-center justify-between py-2">
            <dt className="text-sm text-muted-foreground">{t("wizard.result.school")}</dt>
            <dd className="text-sm">{result.tenant.name}</dd>
          </div>
          {result.tenant.nameAr ? (
            <div className="flex items-center justify-between py-2">
              <dt className="text-sm text-muted-foreground">{t("wizard.result.nameAr")}</dt>
              <dd className="text-sm" dir="rtl">
                {result.tenant.nameAr}
              </dd>
            </div>
          ) : null}
          <div className="flex items-center justify-between py-2">
                            <dt className="text-sm text-muted-foreground">{t("wizard.field.market")}</dt>
            <dd className="text-sm">
              {result.tenant.countryCode} Â· {result.tenant.currencyCode} Â·{" "}
              {result.tenant.timezone}
            </dd>
          </div>
          <div className="flex items-center justify-between py-2">
            <dt className="text-sm text-muted-foreground">{t("wizard.result.admin")}</dt>
            <dd className="text-sm">
              {result.admin.email}
              {result.admin.staffNumber ? (
                <span className="ml-2 font-mono text-xs text-muted-foreground">
                  {result.admin.staffNumber}
                </span>
              ) : null}
            </dd>
          </div>
          <div className="flex items-center justify-between py-2">
            <dt className="text-sm text-muted-foreground">{t("wizard.result.portals")}</dt>
            <dd className="font-mono text-sm">{result.modules.length}</dd>
          </div>
          {result.license ? (
            <div className="flex items-center justify-between py-2">
              <dt className="text-sm text-muted-foreground">{t("wizard.result.term")}</dt>
              <dd className="font-mono text-sm">
                {result.license.years} {result.license.years === 1 ? t("wizard.year") : t("wizard.years")}
                <span className="ml-2 text-xs text-muted-foreground">
                  {result.license.studentCount} students
                </span>
              </dd>
            </div>
          ) : null}
          {result.license ? (
            <div className="flex items-center justify-between py-2">
              <dt className="text-sm text-muted-foreground">{t("wizard.result.due")}</dt>
              <dd className="font-mono text-sm">
                {USD.format(result.license.termTotalUsd)}
                <span className="ml-2 text-xs text-muted-foreground">
                  {USD_CENTS.format(result.license.monthlyUsd)} a month
                </span>
              </dd>
            </div>
          ) : null}
        </dl>
                  <p className="text-sm text-muted-foreground">
          {t("wizard.result.shareNote")}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => router.push(`/tenants/${result.tenant.id}`)}>
            {t("wizard.result.openSchool")}
            <ArrowRight size={16} aria-hidden />
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setResult(null);
              setForm(EMPTY);
              setStep(0);
            }}
          >
            {t("wizard.result.provisionAnother")}
          </Button>
          <Button variant="ghost" onClick={() => router.push("/tenants")}>
            {t("wizard.result.backToDirectory")}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight">{t("wizard.title")}</h1>
        <p className="text-sm text-muted-foreground">
          {t("wizard.subtitle")}
        </p>
      </header>

      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 border-y py-3 text-sm">
        {STEPS.map((entry, index) => {
          const state = index === step ? "current" : index < step ? "done" : "todo";
          return (
            <li key={entry.key} className="flex items-center gap-2">
              <span
                className={
                  state === "current"
                    ? "font-medium text-foreground"
                    : "text-muted-foreground"
                }
              >
                {state === "done" ? (
                  <Check size={14} className="inline text-primary" aria-hidden />
                ) : (
                  <span className="font-mono text-xs">{index + 1}</span>
                )}
                <span className="ml-1.5">{t(entry.labelKey as MessageKey)}</span>
              </span>
              {index < STEPS.length - 1 ? (
                <span className="text-muted-foreground" aria-hidden>
                  /
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>

      {error ? (
        <p role="alert" className="border-l-2 border-destructive pl-3 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      {step === 0 ? (
        <section className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <Label htmlFor="school-name">{t("wizard.field.schoolNameEn")}</Label>
            <Input
              id="school-name"
              value={form.name}
              onChange={(event) => update("name", event.target.value)}
              placeholder="Springfield Academy"
            />
          </div>
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <Label htmlFor="school-name-ar">{t("wizard.field.schoolNameAr")}</Label>
            <Input
              id="school-name-ar"
              dir="rtl"
              value={form.nameAr}
              onChange={(event) => update("nameAr", event.target.value)}
              placeholder="أكاديمية سبرينغفيلد"
            />
            <p className="text-xs text-muted-foreground">
              {t("wizard.field.nameArHint")}
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="school-country">{t("wizard.field.country")}</Label>
            <NativeSelect
              id="school-country"
              value={form.countryCode}
              onChange={(event) => update("countryCode", event.target.value)}
            >
              {MARKETS.map((entry) => (
                <NativeSelectOption key={entry.iso} value={entry.iso}>
                  {entry.country}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="school-currency">{t("wizard.field.currency")}</Label>
            <Input id="school-currency" value={market.currency} readOnly />
            <p className="text-xs text-muted-foreground">
              {t("wizard.field.currencyHint", { currency: market.currency, timezone: market.timezone })}
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="school-email">{t("wizard.field.contactEmail")}</Label>
            <Input
              id="school-email"
              type="email"
              value={form.email}
              onChange={(event) => update("email", event.target.value)}
              placeholder="office@school.edu"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="school-phone">{t("wizard.field.contactPhone")}</Label>
            <Input
              id="school-phone"
              value={form.phone}
              onChange={(event) => update("phone", event.target.value)}
              placeholder={`${market.phoneCode} 90 000 0001`}
            />
            <p className="text-xs text-muted-foreground">
              {t("wizard.field.phoneHint", { code: market.phoneCode })}
            </p>
          </div>
        </section>
      ) : null}

      {step === 1 ? (
        <section className="flex flex-col gap-6">
          <div>
            <h2 className="text-sm font-semibold">{t("wizard.section.plan")}</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              The plan sets the yearly price. The school gets every portal and
              every feature flag, and the licence covers the student count you
              enter.
            </p>
            {plans.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">
                {t("wizard.plan.none")}
              </p>
            ) : (
              <ul className="mt-3 divide-y border-t">
                {plans.map((entry) => (
                  <li key={entry.id} className="flex items-center gap-3 py-2">
                    <input
                      type="radio"
                      id={`plan-${entry.code}`}
                      name="plan"
                      value={entry.code}
                      checked={form.planCode === entry.code}
                      onChange={() => update("planCode", entry.code)}
                      className="size-4 accent-primary"
                    />
                    <label htmlFor={`plan-${entry.code}`} className="flex-1 text-sm">
                      {entry.name}
                      <span className="ml-2 text-xs text-muted-foreground">
                        {entry.target}
                      </span>
                    </label>
                    <span className="font-mono text-sm">
                      {entry.price === 0
                        ? "Quote based"
                        : USD_CENTS.format(monthlyEquivalent(entry.price))}
                      {entry.price > 0 ? (
                        <span className="ml-1 text-xs text-muted-foreground">
                          / month
                        </span>
                      ) : null}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex max-w-xs flex-col gap-1.5">
            <Label htmlFor="term-years">{t("wizard.field.term")}</Label>
            <div className="flex gap-1" role="group" aria-label="Term in years">
              {TERM_YEARS.map((option) => (
                <Button
                  key={option}
                  type="button"
                  size="sm"
                  variant={years === option ? "default" : "outline"}
                  onClick={() => update("years", String(option))}
                  aria-pressed={years === option}
                >
                  {option} {option === 1 ? t("wizard.year") : t("wizard.years")}
                </Button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              The first licence runs for this long. A year is the shortest term.
            </p>
          </div>

          <div className="flex max-w-xs flex-col gap-1.5">
            <Label htmlFor="student-count">{t("wizard.field.students")}</Label>
            <Input
              id="student-count"
              type="number"
              min="0"
              step="1"
              value={form.studentCount}
              onChange={(event) => update("studentCount", event.target.value)}
              placeholder="400"
            />
            <p className="text-xs text-muted-foreground">
              The size of the school, recorded against the licence. The price does
              not depend on it.
            </p>
          </div>
        </section>
      ) : null}

      {step === 2 ? (
        <section className="grid max-w-xl gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="admin-name">{t("wizard.field.adminName")}</Label>
            <Input
              id="admin-name"
              value={form.adminName}
              onChange={(event) => update("adminName", event.target.value)}
              placeholder="Ada Lovelace"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="admin-email">{t("wizard.field.adminEmail")}</Label>
            <Input
              id="admin-email"
              type="email"
              value={form.adminEmail}
              onChange={(event) => update("adminEmail", event.target.value)}
              placeholder="ada@school.edu"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="admin-phone">{t("wizard.field.adminPhone")}</Label>
            <Input
              id="admin-phone"
              value={form.adminPhone}
              onChange={(event) => update("adminPhone", event.target.value)}
              placeholder={`${market.phoneCode} 50 000 0000`}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="admin-password">{t("wizard.field.adminPassword")}</Label>
            <Input
              id="admin-password"
              type="password"
              value={form.adminPassword}
              onChange={(event) => update("adminPassword", event.target.value)}
              placeholder="At least 8 characters, with a letter and a number"
              autoComplete="new-password"
            />
            <p className="text-xs text-muted-foreground">
              {t("wizard.field.passwordHint")}
            </p>
          </div>
        </section>
      ) : null}

      {step === 3 ? (
        <section className="grid gap-8 md:grid-cols-2">
          <div>
            <h2 className="text-sm font-semibold">{t("wizard.section.school")}</h2>
            <dl className="mt-3 divide-y border-t">
              <div className="flex items-center justify-between gap-4 py-2">
                <dt className="text-sm text-muted-foreground">{t("wizard.field.name")}</dt>
                <dd className="text-sm">{form.name || "â€”"}</dd>
              </div>
              {form.nameAr ? (
                <div className="flex items-center justify-between gap-4 py-2">
                  <dt className="text-sm text-muted-foreground">{t("wizard.result.nameAr")}</dt>
                  <dd className="text-sm" dir="rtl">
                    {form.nameAr}
                  </dd>
                </div>
              ) : null}
              <div className="flex items-center justify-between gap-4 py-2">
                <dt className="text-sm text-muted-foreground">{t("wizard.result.market")}</dt>
                <dd className="text-sm">
                  {market.country}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-2">
                <dt className="text-sm text-muted-foreground">{t("wizard.field.timezone")}</dt>
                <dd className="text-sm">{market.timezone}</dd>
              </div>
            </dl>
          </div>
          <div>
            <h2 className="text-sm font-semibold">{t("wizard.section.subscription")}</h2>
            <dl className="mt-3 divide-y border-t">
              <div className="flex items-center justify-between gap-4 py-2">
                <dt className="text-sm text-muted-foreground">{t("wizard.field.plan")}</dt>
                <dd className="text-sm">{plan?.name ?? "None"}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-2">
                <dt className="text-sm text-muted-foreground">{t("wizard.field.students")}</dt>
                <dd className="font-mono text-sm">{students || "â€”"}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-2">
                <dt className="text-sm text-muted-foreground">{t("wizard.result.term")}</dt>
                <dd className="font-mono text-sm">
                  {years} {years === 1 ? t("wizard.year") : t("wizard.years")}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-2">
                <dt className="text-sm text-muted-foreground">{t("wizard.field.monthly")}</dt>
                <dd className="font-mono text-sm">
                  {plan ? USD_CENTS.format(monthlyUsd) : "—"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-2">
                <dt className="text-sm text-muted-foreground">{t("wizard.result.due")}</dt>
                <dd className="font-mono text-sm">
                  {plan ? USD.format(termTotalUsd) : "—"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-2">
                <dt className="text-sm text-muted-foreground">{t("wizard.result.admin")}</dt>
                <dd className="text-sm">{form.adminEmail || "â€”"}</dd>
              </div>
            </dl>
          </div>
        </section>
      ) : null}

      {stepErrors[step] ? (
        <p role="alert" className="border-l-2 border-destructive pl-3 text-sm text-destructive">
          {stepErrors[step]}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2 border-t pt-4">
        <Button
          type="button"
          variant="outline"
          disabled={step === 0 || pending}
          onClick={() => setStep((current) => Math.max(0, current - 1))}
        >
          {t("common.back")}
        </Button>
        {step < STEPS.length - 1 ? (
          <Button
            type="button"
            disabled={Boolean(stepErrors[step])}
            onClick={() => setStep((current) => current + 1)}
          >
            {t("common.continue")}
          </Button>
        ) : (
          <Button type="button" disabled={pending} onClick={() => void provision()}>
            {pending ? t("wizard.provisioning") : t("wizard.provisionSchool")}
          </Button>
        )}
        <button
          type="button"
          onClick={() => router.push("/tenants")}
          className="ml-auto text-sm text-muted-foreground hover:underline"
        >
          {t("common.cancel")}
        </button>
      </div>
    </div>
  );
}
