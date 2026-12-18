"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  CircleAlert,
  Plus,
  Trash2,
  Loader2,
  Eye,
  EyeOff,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ApiError, systemApiFetch } from "@/lib/api/client";
import type { PlatformTier } from "@/lib/api/plan-types";
import {
  MARKETS,
  phoneCodeFor,
} from "@/lib/api/platform-markets";
import type { PlatformProvisionResult } from "@/lib/api/provision-types";
import { useSocket } from "@/lib/socket/use-socket";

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
  confirmPassword: string;
  websiteUrl: string;
  logoUrl: string;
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
  confirmPassword: "",
  websiteUrl: "",
  logoUrl: "",
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\+?[0-9][0-9\s-]{5,29}$/;

function isEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim());
}

function isPhone(value: string): boolean {
  return PHONE_PATTERN.test(value.trim());
}

/** At least one phone or one email is required for a school or its admin. */
function requireContact(
  email: string,
  phone: string,
  missingKey: string,
): Record<string, string> {
  if (isEmail(email) || isPhone(phone)) return {};
  return { [missingKey]: "contactRequired" };
}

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





function resolveErrorText(error: string | undefined, en: boolean): string | undefined {
  if (!error) return undefined;
  switch (error) {
    case "nameRequired":
      return en ? "School name is required." : "اسم المدرسة مطلوب.";
    case "nameArRequired":
      return en ? "Arabic name is required." : "الاسم العربي مطلوب.";
    case "slugRequired":
      return en ? "Tenant identifier is required." : "معرّف المستأجر مطلوب.";
    case "slugInvalid":
      return en ? "Use lowercase letters, numbers, and hyphens." : "استخدم حروفاً صغيرة وأرقاماً وشرطات.";
    case "slugTaken":
      return en ? "This address is already taken." : "هذا العنوان محجوز.";
    case "slugReserved":
      return en ? "This address is reserved." : "هذا العنوان محجوز مسبقاً.";
    case "schoolTypeRequired":
      return en ? "Choose a school type." : "اختر نوع المدرسة.";
    case "countryRequired":
      return en ? "Country is required." : "الدولة مطلوبة.";
    case "emailRequired":
      return en ? "Email is required." : "البريد الإلكتروني مطلوب.";
    case "contactRequired":
      return en
        ? "Add at least one phone number or one email address."
        : "أضف رقم هاتف أو بريداً إلكترونياً على الأقل.";
    case "schoolContactRequired":
      return en
        ? "Add at least one phone number or one email address for the school."
        : "أضف رقم هاتف أو بريداً إلكترونياً على الأقل للمدرسة.";
    case "emailInvalid":
      return en ? "Enter a valid email." : "أدخل بريداً إلكترونياً صالحاً.";
    case "phoneRequired":
      return en ? "Phone number is required." : "رقم الهاتف مطلوب.";
    case "phoneInvalid":
      return en ? "Enter a valid phone number." : "أدخل رقم هاتف صالحاً.";
    case "cityRequired":
      return en ? "City is required." : "المدينة مطلوبة.";
    case "registrationRequired":
      return en ? "Registration number is required." : "رقم التسجيل مطلوب.";
    case "levelsRequired":
      return en ? "Select at least one academic level." : "اختر مستوى أكاديمياً على الأقل.";
    case "tracksRequired":
      return en ? "Add at least one track." : "أضف مساراً على الأقل.";
    case "adminNameRequired":
      return en ? "Administrator name is required." : "اسم المسؤول مطلوب.";
    case "adminEmailInvalid":
      return en ? "Enter a valid administrator email." : "أدخل بريداً صالحاً للمسؤول.";
    case "adminPhoneInvalid":
      return en ? "Enter a valid administrator phone number." : "أدخل رقم هاتف مسؤول صالحاً.";
    case "adminContactRequired":
      return en
        ? "The administrator needs at least one phone number or one email address."
        : "يحتاج المسؤول إلى رقم هاتف أو بريد إلكتروني واحد على الأقل.";
    case "passwordRequired":
      return en ? "Password is required." : "كلمة المرور مطلوبة.";
    case "passwordTooShort":
      return en ? "Password must be at least 8 characters." : "كلمة المرور يجب أن تكون 8 أحرف على الأقل.";
    case "passwordNoLetter":
      return en ? "Password must include a letter." : "كلمة المرور يجب أن تحتوي حرفاً.";
    case "passwordNoNumber":
      return en ? "Password must include a number." : "كلمة المرور يجب أن تحتوي رقماً.";
    case "passwordNoSpaces":
      return en ? "Password cannot start or end with spaces." : "لا تبدأ كلمة المرور أو تنتهي بمسافات.";
    case "passwordMismatch":
      return en ? "Passwords do not match." : "كلمتا المرور غير متطابقتين.";
    default:
      return error;
  }
}

export function ProvisionTenantWizard() {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState<'school' | 'academics' | 'administrator'>('school');
  const [form, setForm] = React.useState<FormState>(EMPTY);
  const [plans, setPlans] = React.useState<PlatformTier[]>([]);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState(false);
  const [result, setResult] = React.useState<PlatformProvisionResult | null>(null);
  const { socket } = useSocket();
  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirm, setShowConfirm] = React.useState(false);

  React.useEffect(() => {
    if (!socket) return;
    const onTenantCreated = (payload: unknown) => console.log("Socket: tenant created", payload);
    const onTenantUpdated = (payload: unknown) => console.log("Socket: tenant updated", payload);
    socket.on("tenant:created", onTenantCreated);
    socket.on("tenant:updated", onTenantUpdated);
    return () => {
      socket.off("tenant:created", onTenantCreated);
      socket.off("tenant:updated", onTenantUpdated);
    };
  }, [socket]);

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
    setErrors((previous) => {
      const next = { ...previous };
      delete next[key as string];
      return next;
    });
    setFormError(null);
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


  const validateCurrentStep = (): Record<string, string> => {
    const nextErrors: Record<string, string> = {};
    if (activeTab === "school") {
      if (!form.name.trim()) nextErrors.name = "nameRequired";
      if (form.email.trim() && !isEmail(form.email)) nextErrors.email = "emailInvalid";
      if (form.phoneLocal.trim() && !isPhone(form.phoneLocal))
        nextErrors.phone = "phoneInvalid";
      Object.assign(
        nextErrors,
        requireContact(form.email, form.phoneLocal, "schoolContactRequired"),
      );
      if (form.city.trim() && form.city.trim().length < 1) nextErrors.city = "cityRequired";
      if (!form.registrationNumber.trim()) nextErrors.registrationNo = "registrationRequired";
      if (!form.schoolType) nextErrors.schoolType = "schoolTypeRequired";
      if (!form.countryCode) nextErrors.country = "countryRequired";
    }
    if (activeTab === "academics") {
      if (form.levels.length === 0) nextErrors.levels = "levelsRequired";
      if (form.tracks.length === 0) nextErrors.tracks = "tracksRequired";
    }
    if (activeTab === "administrator") {
      if (!form.adminName.trim() || form.adminName.trim().length < 3) nextErrors.adminName = "adminNameRequired";
      if (form.adminEmail.trim() && !isEmail(form.adminEmail))
        nextErrors.adminEmail = "adminEmailInvalid";
      if (form.adminPhoneLocal.trim() && !isPhone(form.adminPhoneLocal))
        nextErrors.adminPhone = "adminPhoneInvalid";
      Object.assign(nextErrors, requireContact(
        form.adminEmail,
        form.adminPhoneLocal,
        "adminContactRequired",
      ));
      if (!form.adminPassword) nextErrors.adminPassword = "passwordRequired";
      else if (form.adminPassword.length < 8) nextErrors.adminPassword = "passwordTooShort";
      else if (!/[A-Za-z]/.test(form.adminPassword)) nextErrors.adminPassword = "passwordNoLetter";
      else if (!/\d/.test(form.adminPassword)) nextErrors.adminPassword = "passwordNoNumber";
      else if (form.adminPassword !== form.adminPassword.trim()) nextErrors.adminPassword = "passwordNoSpaces";
      if (form.confirmPassword !== undefined && form.confirmPassword !== form.adminPassword) {
        nextErrors.passwordMatch = "passwordMismatch";
      }
    }
    return nextErrors;
  };

  async function provision() {
    const stepErrors = validateCurrentStep();
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      setFormError(
        "Check the highlighted contact details before you create the school.",
      );
      setPending(false);
      return;
    }
    setPending(true);
    setFormError(null);
    setErrors({});
    try {
      const created = await systemApiFetch<PlatformProvisionResult>("/platform/tenants", {
        method: "POST",
        body: JSON.stringify({
          name: form.name.trim(),
          nameAr: form.nameAr.trim() || undefined,
          countryCode: form.countryCode,
          phone: form.phoneLocal.trim()
            ? `${phoneCodeFor(form.countryCode) || form.phoneKey} ${form.phoneLocal.trim()}`
            : undefined,
          email: form.email.trim() || undefined,
          adminName: form.adminName.trim(),
          adminEmail: form.adminEmail.trim() || undefined,
          adminPhone: form.adminPhoneLocal.trim() ? `${form.adminPhoneKey} ${form.adminPhoneLocal.trim()}` : undefined,
          adminPassword: form.adminPassword,
          planCode: form.planCode || undefined,
          years: Number(form.years) || 1,
          studentCount: Number(form.studentCount) > 0 ? Number(form.studentCount) : undefined,
        }),
      });
      setResult(created);
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : "Failed to provision school.",
      );
    } finally {
      setPending(false);
    }
  }

  if (result) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-10 md:px-8 md:py-16">
        <div className="rounded-2xl border border-border bg-card p-8 text-center shadow-[0_1px_2px_rgba(0,0,0,0.04),0_24px_60px_-30px_rgba(0,0,0,0.18)] md:p-12">
          <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-accent text-primary ring-8 ring-accent/50">
            <CheckCircle2 className="size-8" aria-hidden />
          </div>
          <h1 className="headline-lg mt-6">School created</h1>
          <p className="body-lg mx-auto mt-3 max-w-md text-foreground/60">
            Your workspace and administrator are ready. You can sign in now.
          </p>
          <dl className="mt-6 divide-y divide-border rounded-xl border border-border bg-background/60 text-left">
            <div className="flex items-center justify-between px-4 py-3">
              <dt className="body-sm text-foreground/55">School</dt>
              <dd className="body-md font-medium">{result.tenant.name}</dd>
            </div>
            {result.tenant.nameAr ? (
              <div className="flex items-center justify-between px-4 py-3">
                <dt className="body-sm text-foreground/55">Name in Arabic</dt>
                <dd className="body-md font-medium" dir="rtl">{result.tenant.nameAr}</dd>
              </div>
            ) : null}
            <div className="flex items-center justify-between px-4 py-3">
              <dt className="body-sm text-foreground/55">Market</dt>
              <dd className="body-md font-medium">
                {result.tenant.countryCode} · {result.tenant.currencyCode} · {result.tenant.timezone}
              </dd>
            </div>
            <div className="flex items-center justify-between px-4 py-3">
              <dt className="body-sm text-foreground/55">Admin</dt>
              <dd className="body-md font-medium">{result.admin.email}</dd>
            </div>
            <div className="flex items-center justify-between px-4 py-3">
              <dt className="body-sm text-foreground/55">Portals enabled</dt>
              <dd className="body-md font-medium">{result.modules.length}</dd>
            </div>
            {result.license ? (
              <div className="flex items-center justify-between px-4 py-3">
                <dt className="body-sm text-foreground/55">Total due</dt>
                <dd className="body-md font-medium">
                  {USD.format(result.license.termTotalUsd)}
                  <span className="ms-2 body-sm text-foreground/55">
                    ({USD.format(result.license.monthlyUsd)}/mo)
                  </span>
                </dd>
              </div>
            ) : null}
          </dl>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => router.push(`/tenants/${result.tenant.id}`)}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
            >
              Open school
              <ArrowRight className="size-4" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => {
                setResult(null);
                setForm(EMPTY);
                setActiveTab("school");
              }}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card px-6 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
            >
              Provision another
            </button>
            <button
              type="button"
              onClick={() => router.push("/tenants")}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold text-primary transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
            >
              Back to directory
            </button>
          </div>
        </div>
      </div>
    );
  }

  const selectedTitles = LEVELS.filter((entry) => form.levels.includes(entry.key)).map((entry) => entry.label);
  const isLastStep = activeTab === "administrator";

  const handleNext = () => {
    const nextErrors = validateCurrentStep();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    setErrors({});
    if (activeTab === "school") setActiveTab("academics");
    else if (activeTab === "academics") setActiveTab("administrator");
  };

  const handleBack = () => {
    if (pending) return;
    setErrors({});
    setFormError(null);
    if (activeTab === "academics") setActiveTab("school");
    else if (activeTab === "administrator") setActiveTab("academics");
  };

  const handleStepSelect = (tab: 'school' | 'academics' | 'administrator') => {
    if (pending) return;
    if (tab === "administrator" && activeTab !== "administrator" && Object.keys(validateCurrentStep()).length > 0) {
      setErrors(validateCurrentStep());
      return;
    }
    setErrors({});
    setFormError(null);
    setActiveTab(tab);
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 md:px-8 md:py-16">
      {/* Page header */}
      <div className="mb-8 md:mb-10">
        <span className="label-sm inline-flex items-center gap-2 rounded-full border border-primary/15 bg-card px-3 py-1.5 text-primary shadow-sm">
          <span className="size-1.5 rounded-full bg-primary" aria-hidden />
          Self-service onboarding
        </span>
        <h1 className="headline-xl mt-5 max-w-2xl">Subscribe Your School</h1>
        <p className="body-lg mt-4 max-w-2xl text-foreground/60">
          Provision your institution&apos;s dedicated workspace in three structured steps.
        </p>
      </div>

      {/* Step indicator */}
      <nav aria-label="Wizard steps" className="mb-6">
        <ol className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {(["school", "academics", "administrator"] as const).map((tab, index) => {
            const complete = index < ["school", "academics", "administrator"].indexOf(activeTab);
            const current = activeTab === tab;
            const clickable = index <= ["school", "academics", "administrator"].indexOf(activeTab);
            return (
              <li key={tab}>
                <button
                  type="button"
                  onClick={() => handleStepSelect(tab)}
                  disabled={!clickable || pending}
                  aria-current={current ? "step" : undefined}
                  className={cn(
                    "group flex w-full items-center gap-3 rounded-xl border p-3 text-start transition-colors outline-none sm:gap-4",
                    current
                      ? "border-primary bg-accent/50 shadow-[inset_0_0_0_1px_var(--primary)]"
                      : clickable
                        ? "border-border bg-card hover:border-primary/30"
                        : "cursor-default border-border bg-card",
                    "focus-visible:ring-4 focus-visible:ring-primary/15",
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition-colors",
                      complete && "border-primary bg-primary text-primary-foreground",
                      current && "border-primary bg-primary text-primary-foreground",
                      !complete && !current && "border-border bg-card text-foreground/40",
                    )}
                  >
                    {complete ? <Check className="size-4" /> : index + 1}
                  </span>
                  <span className="min-w-0">
                    <span
                      className={cn(
                        "label-sm block truncate",
                        current || complete ? "text-foreground" : "text-foreground/45",
                        clickable && "group-hover:text-primary",
                      )}
                    >
                      {tab === "school" ? "School details" : tab === "academics" ? "Academic structure" : "Administrator"}
                    </span>
                    <span
                      aria-hidden
                      className={cn(
                        "mt-1.5 block h-1 w-full rounded-full",
                        current || complete ? "bg-primary" : "bg-border",
                      )}
                    />
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {formError ? (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 font-medium text-destructive"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>{formError}</span>
        </div>
      ) : null}

      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (activeTab === "administrator") {
            void provision();
          } else {
            handleNext();
          }
        }}
        noValidate
        aria-busy={pending}
      >
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgba(0,0,0,0.04),0_24px_60px_-30px_rgba(0,0,0,0.18)]">
          {/* Step header */}
          <div className="border-b border-border px-5 py-5 md:px-8 md:py-6">
            <p className="label-sm text-primary">
              {activeTab === "school" ? "Step 1 of 3" : activeTab === "academics" ? "Step 2 of 3" : "Step 3 of 3"}
            </p>
            <h2 className="headline-md mt-1.5">
              {activeTab === "school"
                ? "Institution identity and location"
                : activeTab === "academics"
                  ? "Academic structure"
                  : "Administrator account"}
            </h2>
            <p className="body-sm mt-1.5 max-w-2xl text-foreground/60">
              {activeTab === "school"
                ? "Bilingual school profile and a dedicated tenant address."
                : activeTab === "academics"
                  ? "Levels offered, grade counts, and secondary tracks."
                  : "Primary portal owner credentials and a temporary password."}
            </p>
          </div>

          {/* School tab */}
          {activeTab === "school" ? (
            <div className="space-y-7 px-5 pb-3 pt-6 md:px-8 md:pb-4 md:pt-8">
              {/* Identity */}
              <section className="space-y-5">
                <h3 className="headline-sm">Institution identity</h3>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-1.5">
                    <label htmlFor="name" className="label-md block text-foreground">
                      School name (English)
                      <span className="text-destructive"> *</span>
                    </label>
                    <input
                      id="name"
                      name="name"
                      type="text"
                      value={form.name}
                      onChange={(e) => update("name", e.target.value)}
                      placeholder="Al-Noor International Academy"
                      autoComplete="organization"
                      maxLength={200}
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? "name-error" : undefined}
                      className={cn(
                        "block h-11 w-full rounded-xl border bg-card px-3.5 text-sm text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.03)] outline-none transition-[border-color,box-shadow] placeholder:text-foreground/35 focus:border-primary focus:ring-4 focus:ring-primary/10",
                        errors.name
                          ? "border-destructive focus:border-destructive focus:ring-destructive/10"
                          : "border-input",
                      )}
                    />
                    {errors.name ? <p id="name-error" className="body-sm font-medium text-destructive">{resolveErrorText(errors.name, true)}</p> : null}
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="nameAr" className="label-md block text-foreground">
                      School name (Arabic) (optional)
                    </label>
                    <input
                      id="nameAr"
                      name="nameAr"
                      type="text"
                      value={form.nameAr}
                      onChange={(e) => update("nameAr", e.target.value)}
                      placeholder="أكاديمية النور الدولية"
                      dir="rtl"
                      maxLength={200}
                      aria-invalid={Boolean(errors.nameAr)}
                      aria-describedby={errors.nameAr ? "nameAr-error" : undefined}
                      className={cn(
                        "block h-11 w-full rounded-xl border bg-card px-3.5 text-sm text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.03)] outline-none transition-[border-color,box-shadow] placeholder:text-foreground/35 focus:border-primary focus:ring-4 focus:ring-primary/10",
                        errors.nameAr
                          ? "border-destructive focus:border-destructive focus:ring-destructive/10"
                          : "border-input",
                      )}
                    />
                    {errors.nameAr ? <p id="nameAr-error" className="body-sm font-medium text-destructive">{resolveErrorText(errors.nameAr, true)}</p> : null}
                  </div>
                </div>

                <fieldset className="min-w-0 border-0 p-0" aria-describedby={errors.schoolType ? "schoolType-error" : undefined}>
                  <legend className="label-md mb-2.5 text-foreground">School type</legend>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {(["International K-12", "National Private", "Bilingual Academy"] as const).map((type) => {
                      const checked = form.schoolType === type;
                      return (
                        <label
                          key={type}
                          className={cn(
                            "relative flex cursor-pointer flex-col gap-1 rounded-xl border p-4 transition-colors focus-within:ring-4 focus-within:ring-primary/10",
                            checked
                              ? "border-primary bg-accent/60 shadow-[inset_0_0_0_1px_var(--primary)]"
                              : "border-border bg-card hover:border-foreground/25",
                          )}
                        >
                          <input
                            type="radio"
                            name="schoolType"
                            value={type}
                            checked={checked}
                            onChange={() => update("schoolType", type)}
                            className="sr-only"
                          />
                          <span className="flex items-center justify-between gap-2">
                            <span className="label-md">{type}</span>
                            <span
                              aria-hidden
                              className={cn(
                                "flex size-4 shrink-0 items-center justify-center rounded-full border transition-colors",
                                checked
                                  ? "border-primary bg-primary text-primary-foreground"
                                  : "border-foreground/25 bg-card",
                              )}
                            >
                              {checked ? <Check className="size-3" /> : null}
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                  <div className="mt-2 empty:hidden">
                    {errors.schoolType ? <p id="schoolType-error" className="body-sm font-medium text-destructive">{resolveErrorText(errors.schoolType, true)}</p> : null}
                  </div>
                </fieldset>
              </section>

              {/* Contact & registration */}
              <section className="space-y-5 border-t border-border/70 pt-7">
                <h3 className="headline-sm">Contact and registration</h3>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-1.5">
                    <label htmlFor="countryCode" className="label-md block text-foreground">
                      Country
                      <span className="text-destructive"> *</span>
                    </label>
                    <div className="relative">
                      <select
                        id="countryCode"
                        name="countryCode"
                        value={form.countryCode}
                        onChange={(e) => {
                          const iso = e.target.value;
                          update("countryCode", iso);
                          update("phoneKey", phoneCodeFor(iso) || form.phoneKey);
                          update("adminPhoneKey", phoneCodeFor(iso) || form.adminPhoneKey);
                        }}
                        aria-invalid={Boolean(errors.country)}
                        aria-describedby={errors.country ? "country-error" : undefined}
                        className={cn(
                          "block h-11 w-full cursor-pointer appearance-none rounded-xl border bg-card pe-10 px-3.5 text-sm text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.03)] outline-none transition-[border-color,box-shadow] focus:border-primary focus:ring-4 focus:ring-primary/10",
                          errors.country
                            ? "border-destructive focus:border-destructive focus:ring-destructive/10"
                            : "border-input",
                        )}
                      >
                        <option value="" disabled>
                          Select country
                        </option>
                        {MARKETS.map((entry) => (
                          <option key={entry.iso} value={entry.iso}>
                            {entry.country} ({entry.currency})
                          </option>
                        ))}
                      </select>
                      <ChevronDownIcon className="pointer-events-none absolute inset-y-0 end-3.5 my-auto size-4 text-foreground/40" aria-hidden />
                    </div>
                    {errors.country ? <p id="country-error" className="body-sm font-medium text-destructive">{resolveErrorText(errors.country, true)}</p> : null}
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="city" className="label-md block text-foreground">
                      City (optional)
                    </label>
                    <input
                      id="city"
                      name="city"
                      type="text"
                      value={form.city}
                      onChange={(e) => update("city", e.target.value)}
                      placeholder="Riyadh"
                      autoComplete="address-level2"
                      maxLength={100}
                      aria-invalid={Boolean(errors.city)}
                      aria-describedby={errors.city ? "city-error" : undefined}
                      className={cn(
                        "block h-11 w-full rounded-xl border bg-card px-3.5 text-sm text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.03)] outline-none transition-[border-color,box-shadow] placeholder:text-foreground/35 focus:border-primary focus:ring-4 focus:ring-primary/10",
                        errors.city
                          ? "border-destructive focus:border-destructive focus:ring-destructive/10"
                          : "border-input",
                      )}
                    />
                    {errors.city ? <p id="city-error" className="body-sm font-medium text-destructive">{resolveErrorText(errors.city, true)}</p> : null}
                  </div>
                  <div className="space-y-1.5 md:col-span-2">
                    <label htmlFor="registrationNumber" className="label-md block text-foreground">
                      Registration number (optional)
                    </label>
                    <input
                      id="registrationNumber"
                      name="registrationNumber"
                      type="text"
                      value={form.registrationNumber}
                      onChange={(e) => update("registrationNumber", e.target.value)}
                      placeholder="MOE-RYD-449201"
                      maxLength={60}
                      aria-invalid={Boolean(errors.registrationNo)}
                      aria-describedby={errors.registrationNo ? "registrationNo-error" : undefined}
                      className={cn(
                        "block h-11 w-full rounded-xl border bg-card px-3.5 text-sm text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.03)] outline-none transition-[border-color,box-shadow] placeholder:text-foreground/35 focus:border-primary focus:ring-4 focus:ring-primary/10",
                        errors.registrationNo
                          ? "border-destructive focus:border-destructive focus:ring-destructive/10"
                          : "border-input",
                      )}
                    />
                    {errors.registrationNo ? <p id="registrationNo-error" className="body-sm font-medium text-destructive">{resolveErrorText(errors.registrationNo, true)}</p> : null}
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="email" className="label-md block text-foreground">
                      Email
                      <span className="text-foreground/40"> (optional)</span>
                    </label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      dir="ltr"
                      value={form.email}
                      onChange={(e) => update("email", e.target.value)}
                      placeholder="admin@school.edu"
                      autoComplete="email"
                      inputMode="email"
                      maxLength={320}
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? "email-error" : undefined}
                      className={cn(
                        "block h-11 w-full rounded-xl border bg-card px-3.5 text-sm text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.03)] outline-none transition-[border-color,box-shadow] placeholder:text-foreground/35 focus:border-primary focus:ring-4 focus:ring-primary/10",
                        errors.email
                          ? "border-destructive focus:border-destructive focus:ring-destructive/10"
                          : "border-input",
                      )}
                    />
                    {errors.email ? <p id="email-error" className="body-sm font-medium text-destructive">{resolveErrorText(errors.email, true)}</p> : null}
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="phoneLocal" className="label-md block text-foreground">
                      Phone
                      <span className="text-foreground/40"> (optional)</span>
                    </label>
                    <div className="flex gap-2">
                      <select
                        aria-label="Country calling code"
                        value={form.phoneKey}
                        onChange={(e) => update("phoneKey", e.target.value)}
                        className="h-11 w-[110px] shrink-0 rounded-xl border border-input bg-card px-2 text-sm text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.03)] outline-none transition-[border-color,box-shadow] focus:border-primary focus:ring-4 focus:ring-primary/10"
                      >
                        {MARKETS.map((entry) => (
                          <option key={entry.iso} value={`${entry.phoneCode} ${entry.country}`}>
                            {entry.phoneCode} · {entry.country}
                          </option>
                        ))}
                      </select>
                      <input
                        id="phoneLocal"
                        name="phoneLocal"
                        type="tel"
                        dir="ltr"
                        value={form.phoneLocal}
                        onChange={(e) => update("phoneLocal", e.target.value)}
                        placeholder="11 482 9100"
                        autoComplete="tel"
                        inputMode="tel"
                        maxLength={30}
                        aria-invalid={Boolean(errors.phone)}
                        aria-describedby={errors.phone ? "phone-error" : undefined}
                        className={cn(
                          "block h-11 min-w-0 flex-1 rounded-xl border bg-card px-3.5 text-sm text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.03)] outline-none transition-[border-color,box-shadow] placeholder:text-foreground/35 focus:border-primary focus:ring-4 focus:ring-primary/10",
                          errors.phone
                            ? "border-destructive focus:border-destructive focus:ring-destructive/10"
                            : "border-input",
                        )}
                      />
                    </div>
                    {errors.phone ? <p id="phone-error" className="body-sm font-medium text-destructive">{resolveErrorText(errors.phone, true)}</p> : null}
                  </div>
                  <div className="md:col-span-2">
                    <p className="body-sm text-foreground/55">
                      One of the two is enough: a phone number or an email
                      address for the school.
                    </p>
                  </div>
                  <div className="space-y-1.5 md:col-span-2">
                    <label htmlFor="address" className="label-md block text-foreground">
                      Street address (optional)
                    </label>
                    <input
                      id="address"
                      name="address"
                      type="text"
                      value={form.address}
                      onChange={(e) => update("address", e.target.value)}
                      placeholder="Al-Olaya District, King Fahd Road, Building 14"
                      autoComplete="street-address"
                      maxLength={200}
                      aria-invalid={Boolean(errors.address)}
                      aria-describedby={errors.address ? "address-error" : undefined}
                      className={cn(
                        "block h-11 w-full rounded-xl border bg-card px-3.5 text-sm text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.03)] outline-none transition-[border-color,box-shadow] placeholder:text-foreground/35 focus:border-primary focus:ring-4 focus:ring-primary/10",
                        errors.address
                          ? "border-destructive focus:border-destructive focus:ring-destructive/10"
                          : "border-input",
                      )}
                    />
                    {errors.address ? <p id="address-error" className="body-sm font-medium text-destructive">{resolveErrorText(errors.address, true)}</p> : null}
                  </div>
                </div>
              </section>

              {/* Online */}
              <section className="space-y-5 border-t border-border/70 pt-7">
                <h3 className="headline-sm">Online presence</h3>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-1.5">
                    <label htmlFor="websiteUrl" className="label-md block text-foreground">
                      Website (optional)
                    </label>
                    <input
                      id="websiteUrl"
                      name="websiteUrl"
                      type="url"
                      dir="ltr"
                      value={form.websiteUrl ?? ""}
                      onChange={(e) => update("websiteUrl", e.target.value)}
                      placeholder="https://school.edu"
                      autoComplete="url"
                      inputMode="url"
                      maxLength={500}
                      aria-invalid={Boolean(errors.websiteUrl)}
                      aria-describedby={errors.websiteUrl ? "websiteUrl-error" : undefined}
                      className={cn(
                        "block h-11 w-full rounded-xl border bg-card px-3.5 text-sm text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.03)] outline-none transition-[border-color,box-shadow] placeholder:text-foreground/35 focus:border-primary focus:ring-4 focus:ring-primary/10",
                        errors.websiteUrl
                          ? "border-destructive focus:border-destructive focus:ring-destructive/10"
                          : "border-input",
                      )}
                    />
                    {errors.websiteUrl ? <p id="websiteUrl-error" className="body-sm font-medium text-destructive">{resolveErrorText(errors.websiteUrl, true)}</p> : null}
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="logoUrl" className="label-md block text-foreground">
                      Logo URL (optional)
                    </label>
                    <input
                      id="logoUrl"
                      name="logoUrl"
                      type="url"
                      dir="ltr"
                      value={form.logoUrl ?? ""}
                      onChange={(e) => update("logoUrl", e.target.value)}
                      placeholder="https://school.edu/logo.png"
                      autoComplete="off"
                      inputMode="url"
                      maxLength={500}
                      aria-invalid={Boolean(errors.logoUrl)}
                      aria-describedby={errors.logoUrl ? "logoUrl-error" : undefined}
                      className={cn(
                        "block h-11 w-full rounded-xl border bg-card px-3.5 text-sm text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.03)] outline-none transition-[border-color,box-shadow] placeholder:text-foreground/35 focus:border-primary focus:ring-4 focus:ring-primary/10",
                        errors.logoUrl
                          ? "border-destructive focus:border-destructive focus:ring-destructive/10"
                          : "border-input",
                      )}
                    />
                    {errors.logoUrl ? <p id="logoUrl-error" className="body-sm font-medium text-destructive">{resolveErrorText(errors.logoUrl, true)}</p> : null}
                  </div>
                </div>
              </section>
            </div>
          ) : null}

          {/* Academics tab */}
          {activeTab === "academics" ? (
            <div className="space-y-7 px-5 pb-3 pt-6 md:px-8 md:pb-4 md:pt-8">
              <fieldset
                className="min-w-0 border-0 p-0"
                aria-describedby={errors.levels ? "levels-error" : undefined}
              >
                <legend className="label-md text-foreground">Educational levels offered</legend>
                <p className="body-sm mt-1 text-foreground/55">
                  Select every stage your institution operates. At least one level is required.
                </p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {LEVELS.map((level) => {
                    const checked = form.levels.includes(level.key);
                    return (
                      <label
                        key={level.key}
                        className={cn(
                          "relative flex cursor-pointer flex-col rounded-xl border p-4 transition-colors focus-within:ring-4 focus-within:ring-primary/10",
                          checked
                            ? "border-primary bg-accent/50 shadow-[inset_0_0_0_1px_var(--primary)]"
                            : "border-border bg-card hover:border-foreground/25",
                        )}
                      >
                        <input
                          type="checkbox"
                          name="levels"
                          value={level.key}
                          checked={checked}
                          onChange={() => toggleLevel(level.key)}
                          className="sr-only"
                        />
                        <span className="flex items-start justify-between gap-3">
                          <span className="min-w-0">
                            <span className="label-md block">{level.label}</span>
                            <span className="body-sm mt-0.5 block text-foreground/55">
                              {level.grades}
                            </span>
                          </span>
                          <span
                            aria-hidden
                            className={cn(
                              "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border transition-colors",
                              checked
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-foreground/25 bg-card",
                            )}
                          >
                            {checked ? <Check className="size-3.5" /> : null}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
                <div className="mt-2 empty:hidden">
                  {errors.levels ? <p id="levels-error" className="body-sm font-medium text-destructive">{resolveErrorText(errors.levels, true)}</p> : null}
                </div>
              </fieldset>

              <section className="space-y-5 border-t border-border/70 pt-7">
                <h3 className="headline-sm">Secondary and tracks</h3>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-1.5">
                    <label htmlFor="secondaryType" className="label-md block text-foreground">
                      Secondary type
                    </label>
                    <div className="relative">
                      <select
                        id="secondaryType"
                        name="secondaryType"
                        value={form.secondaryType}
                        onChange={(e) => update("secondaryType", e.target.value)}
                        className="block h-11 w-full cursor-pointer appearance-none rounded-xl border border-input bg-card pe-10 px-3.5 text-sm text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.03)] outline-none transition-[border-color,box-shadow] focus:border-primary focus:ring-4 focus:ring-primary/10"
                      >
                        <option>General &amp; Scientific Tracks</option>
                        <option>International Baccalaureate (IB)</option>
                        <option>American Diploma</option>
                      </select>
                      <ChevronDownIcon className="pointer-events-none absolute inset-y-0 end-3.5 my-auto size-4 text-foreground/40" aria-hidden />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="trackStartGrade" className="label-md block text-foreground">
                      Track selection starts at grade
                    </label>
                    <div className="relative">
                      <select
                        id="trackStartGrade"
                        name="trackStartGrade"
                        value={form.trackStartGrade}
                        onChange={(e) => update("trackStartGrade", e.target.value)}
                        className="block h-11 w-full cursor-pointer appearance-none rounded-xl border border-input bg-card pe-10 px-3.5 text-sm text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.03)] outline-none transition-[border-color,box-shadow] focus:border-primary focus:ring-4 focus:ring-primary/10"
                      >
                        <option>Grade 11</option>
                        <option>Grade 10</option>
                        <option>Grade 12</option>
                      </select>
                      <ChevronDownIcon className="pointer-events-none absolute inset-y-0 end-3.5 my-auto size-4 text-foreground/40" aria-hidden />
                    </div>
                  </div>
                </div>
              </section>

              <section className="space-y-5 border-t border-border/70 pt-7">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="headline-sm">Secondary tracks</h3>
                    <p className="body-sm mt-1 text-foreground/55">
                      Bilingual track names available to secondary students.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => update("tracks", [...form.tracks, { en: "", ar: "" }])}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-dashed border-foreground/25 bg-card px-4 text-sm font-medium text-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
                  >
                    <Plus className="size-4" aria-hidden />
                    Add track
                  </button>
                </div>

                <div className="space-y-3">
                  {form.tracks.map((track, index) => (
                    <div key={index} className="rounded-xl border border-border bg-card p-3 md:p-4">
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <span className="label-sm text-foreground/60">
                          Track {index + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => update("tracks", form.tracks.filter((_, i) => i !== index))}
                          disabled={form.tracks.length <= 1}
                          aria-label={`Remove track ${index + 1}`}
                          className="inline-flex size-8 items-center justify-center rounded-lg text-foreground/50 transition-colors hover:bg-muted hover:text-destructive disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-foreground/50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
                        >
                          <Trash2 className="size-4" aria-hidden />
                        </button>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <label htmlFor={`track-en-${index}`} className="label-md block text-foreground">
                            English name
                          </label>
                          <input
                            id={`track-en-${index}`}
                            name={`track-en-${index}`}
                            type="text"
                            dir="ltr"
                            value={track.en}
                            onChange={(e) => updateTrack(index, "en", e.target.value)}
                            placeholder="Track name (English)"
                            maxLength={80}
                            className="block h-11 w-full rounded-xl border border-input bg-card px-3.5 text-sm text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.03)] outline-none transition-[border-color,box-shadow] placeholder:text-foreground/35 focus:border-primary focus:ring-4 focus:ring-primary/10"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label htmlFor={`track-ar-${index}`} className="label-md block text-foreground">
                            Arabic name
                          </label>
                          <input
                            id={`track-ar-${index}`}
                            name={`track-ar-${index}`}
                            type="text"
                            dir="rtl"
                            value={track.ar}
                            onChange={(e) => updateTrack(index, "ar", e.target.value)}
                            placeholder="اسم المسار"
                            maxLength={80}
                            className="block h-11 w-full rounded-xl border border-input bg-card px-3.5 text-sm text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.03)] outline-none transition-[border-color,box-shadow] placeholder:text-foreground/35 focus:border-primary focus:ring-4 focus:ring-primary/10"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-2 empty:hidden">
                  {errors.tracks ? <p className="body-sm font-medium text-destructive">{resolveErrorText(errors.tracks, true)}</p> : null}
                </div>
              </section>

              <section className="space-y-5 border-t border-border/70 pt-7">
                <h3 className="headline-sm">Plan and billing</h3>
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="space-y-1.5">
                    <label htmlFor="planCode" className="label-md block text-foreground">
                      Plan
                    </label>
                    <div className="relative">
                      <select
                        id="planCode"
                        name="planCode"
                        value={form.planCode}
                        onChange={(e) => update("planCode", e.target.value)}
                        className="block h-11 w-full cursor-pointer appearance-none rounded-xl border border-input bg-card pe-10 px-3.5 text-sm text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.03)] outline-none transition-[border-color,box-shadow] focus:border-primary focus:ring-4 focus:ring-primary/10"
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
                      <ChevronDownIcon className="pointer-events-none absolute inset-y-0 end-3.5 my-auto size-4 text-foreground/40" aria-hidden />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <span className="label-md block text-foreground">Term (years)</span>
                    <div className="flex gap-1" role="group" aria-label="Term in years">
                      {TERM_YEARS.map((option) => (
                        <button
                          key={option}
                          type="button"
                          onClick={() => update("years", String(option))}
                          aria-pressed={Number(form.years) === option}
                          className={cn(
                            "inline-flex h-11 w-11 items-center justify-center rounded-xl border text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15",
                            Number(form.years) === option
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-card text-foreground hover:border-primary/30",
                          )}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="studentCount" className="label-md block text-foreground">
                      Estimated students
                    </label>
                    <input
                      id="studentCount"
                      name="studentCount"
                      type="number"
                      min={0}
                      step={1}
                      value={form.studentCount}
                      onChange={(e) => update("studentCount", e.target.value)}
                      placeholder="400"
                      className="block h-11 w-full rounded-xl border border-input bg-card px-3.5 text-sm text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.03)] outline-none transition-[border-color,box-shadow] placeholder:text-foreground/35 focus:border-primary focus:ring-4 focus:ring-primary/10 numeric-tabular"
                    />
                  </div>
                </div>
              </section>
            </div>
          ) : null}

          {/* Administrator tab */}
          {activeTab === "administrator" ? (
            <div className="space-y-7 px-5 pb-3 pt-6 md:px-8 md:pb-4 md:pt-8">
              <section className="space-y-5">
                <div>
                  <h3 className="headline-sm">Account details</h3>
                  <p className="body-sm mt-1 text-foreground/55">
                    The primary administrator and portal credentials.
                  </p>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-1.5">
                    <label htmlFor="adminName" className="label-md block text-foreground">
                      Full name
                      <span className="text-destructive"> *</span>
                    </label>
                    <input
                      id="adminName"
                      name="adminName"
                      type="text"
                      value={form.adminName}
                      onChange={(e) => update("adminName", e.target.value)}
                      placeholder="Dr. Khalid Al-Harbi"
                      autoComplete="name"
                      maxLength={150}
                      aria-invalid={Boolean(errors.adminName)}
                      aria-describedby={errors.adminName ? "adminName-error" : undefined}
                      className={cn(
                        "block h-11 w-full rounded-xl border bg-card px-3.5 text-sm text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.03)] outline-none transition-[border-color,box-shadow] placeholder:text-foreground/35 focus:border-primary focus:ring-4 focus:ring-primary/10",
                        errors.adminName
                          ? "border-destructive focus:border-destructive focus:ring-destructive/10"
                          : "border-input",
                      )}
                    />
                    {errors.adminName ? <p id="adminName-error" className="body-sm font-medium text-destructive">{resolveErrorText(errors.adminName, true)}</p> : null}
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="adminEmail" className="label-md block text-foreground">
                      Email
                      <span className="text-foreground/40"> (optional)</span>
                    </label>
                    <input
                      id="adminEmail"
                      name="adminEmail"
                      type="email"
                      dir="ltr"
                      value={form.adminEmail}
                      onChange={(e) => update("adminEmail", e.target.value)}
                      placeholder="k.alharbi@school.edu"
                      autoComplete="email"
                      inputMode="email"
                      maxLength={320}
                      aria-invalid={Boolean(errors.adminEmail)}
                      aria-describedby={errors.adminEmail ? "adminEmail-error" : undefined}
                      className={cn(
                        "block h-11 w-full rounded-xl border bg-card px-3.5 text-sm text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.03)] outline-none transition-[border-color,box-shadow] placeholder:text-foreground/35 focus:border-primary focus:ring-4 focus:ring-primary/10",
                        errors.adminEmail
                          ? "border-destructive focus:border-destructive focus:ring-destructive/10"
                          : "border-input",
                      )}
                    />
                    {errors.adminEmail ? <p id="adminEmail-error" className="body-sm font-medium text-destructive">{resolveErrorText(errors.adminEmail, true)}</p> : null}
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="adminPhoneLocal" className="label-md block text-foreground">
                      Phone
                      <span className="text-foreground/40"> (optional)</span>
                    </label>
                    <div className="flex gap-2">
                      <select
                        aria-label="Administrator country calling code"
                        value={form.adminPhoneKey}
                        onChange={(e) => update("adminPhoneKey", e.target.value)}
                        className="h-11 w-[110px] shrink-0 rounded-xl border border-input bg-card px-2 text-sm text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.03)] outline-none transition-[border-color,box-shadow] focus:border-primary focus:ring-4 focus:ring-primary/10"
                      >
                        {MARKETS.map((entry) => (
                          <option key={entry.iso} value={`${entry.phoneCode} ${entry.country}`}>
                            {entry.phoneCode} · {entry.country}
                          </option>
                        ))}
                      </select>
                      <input
                        id="adminPhoneLocal"
                        name="adminPhoneLocal"
                        type="tel"
                        dir="ltr"
                        value={form.adminPhoneLocal}
                        onChange={(e) => update("adminPhoneLocal", e.target.value)}
                        placeholder="50 482 1920"
                        autoComplete="tel"
                        inputMode="tel"
                        maxLength={30}
                        aria-invalid={Boolean(errors.adminPhone)}
                        aria-describedby={errors.adminPhone ? "adminPhone-error" : undefined}
                        className={cn(
                          "block h-11 min-w-0 flex-1 rounded-xl border bg-card px-3.5 text-sm text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.03)] outline-none transition-[border-color,box-shadow] placeholder:text-foreground/35 focus:border-primary focus:ring-4 focus:ring-primary/10",
                          errors.adminPhone
                            ? "border-destructive focus:border-destructive focus:ring-destructive/10"
                            : "border-input",
                        )}
                      />
                    </div>
                    {errors.adminPhone ? <p id="adminPhone-error" className="body-sm font-medium text-destructive">{resolveErrorText(errors.adminPhone, true)}</p> : null}
                  </div>
                  <div className="md:col-span-2">
                    <p className="body-sm text-foreground/55">
                      One of the two is enough: a phone number or an email
                      address for the administrator.
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="adminPassword" className="label-md block text-foreground">
                      Temporary password
                      <span className="text-destructive"> *</span>
                    </label>
                    <div className="relative">
                      <input
                        id="adminPassword"
                        name="adminPassword"
                        type="password"
                        value={form.adminPassword}
                        onChange={(e) => update("adminPassword", e.target.value)}
                        placeholder="Madar#2026Secure"
                        autoComplete="new-password"
                        maxLength={100}
                        aria-invalid={Boolean(errors.adminPassword)}
                        aria-describedby={errors.adminPassword ? "adminPassword-error" : "adminPassword-hint"}
                        className={cn(
                          "block h-11 w-full rounded-xl border bg-card pe-11 px-3.5 text-sm text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.03)] outline-none transition-[border-color,box-shadow] placeholder:text-foreground/35 focus:border-primary focus:ring-4 focus:ring-primary/10",
                          errors.adminPassword
                            ? "border-destructive focus:border-destructive focus:ring-destructive/10"
                            : "border-input",
                        )}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((value) => !value)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        aria-pressed={showPassword}
                        className="absolute inset-y-0 end-0 flex items-center pe-2"
                      >
                        {showPassword ? (
                          <EyeOff className="size-4 text-foreground/50" aria-hidden />
                        ) : (
                          <Eye className="size-4 text-foreground/50" aria-hidden />
                        )}
                      </button>
                    </div>
                    {errors.adminPassword ? <p id="adminPassword-error" className="body-sm font-medium text-destructive">{resolveErrorText(errors.adminPassword, true)}</p> : null}
                    <p id="adminPassword-hint" className="body-sm text-foreground/55">
                      {passwordStrength(form.adminPassword).label}
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="adminConfirmPassword" className="label-md block text-foreground">
                      Confirm password
                      <span className="text-destructive"> *</span>
                    </label>
                    <div className="relative">
                      <input
                        id="adminConfirmPassword"
                        name="adminConfirmPassword"
                        type="password"
                        value={form.confirmPassword}
                        onChange={(e) => update("confirmPassword", e.target.value)}
                        placeholder="Re-enter password"
                        autoComplete="new-password"
                        maxLength={100}
                        aria-invalid={Boolean(errors.passwordMatch)}
                        aria-describedby={errors.passwordMatch ? "passwordMatch-error" : undefined}
                        className={cn(
                          "block h-11 w-full rounded-xl border bg-card px-3.5 text-sm text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.03)] outline-none transition-[border-color,box-shadow] placeholder:text-foreground/35 focus:border-primary focus:ring-4 focus:ring-primary/10",
                          errors.passwordMatch
                            ? "border-destructive focus:border-destructive focus:ring-destructive/10"
                            : "border-input",
                        )}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirm((value) => !value)}
                        aria-label={showConfirm ? "Hide password" : "Show password"}
                        aria-pressed={showConfirm}
                        className="absolute inset-y-0 end-0 flex items-center pe-2"
                      >
                        {showConfirm ? (
                          <EyeOff className="size-4 text-foreground/50" aria-hidden />
                        ) : (
                          <Eye className="size-4 text-foreground/50" aria-hidden />
                        )}
                      </button>
                    </div>
                    {errors.passwordMatch ? <p id="passwordMatch-error" className="body-sm font-medium text-destructive">{resolveErrorText(errors.passwordMatch, true)}</p> : null}
                  </div>
                </div>
              </section>

              <div className="space-y-5 border-t border-border/70 pt-7">
                <h3 className="headline-sm">Review summary</h3>
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="rounded-xl border border-border bg-background/50 p-4">
                    <p className="label-sm text-foreground/60">School</p>
                    <p className="body-md mt-1 font-medium">{form.name || "—"}</p>
                    {form.nameAr ? <p className="body-sm text-foreground/55" dir="rtl">{form.nameAr}</p> : null}
                    <p className="body-sm text-foreground/55">
                      {form.city || "—"}, {MARKETS.find((m) => m.iso === form.countryCode)?.country}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-background/50 p-4">
                    <p className="label-sm text-foreground/60">Academics</p>
                    <p className="body-md mt-1 font-medium">
                      {form.levels.length} levels
                    </p>
                    <p className="body-sm text-foreground/55">
                      {selectedTitles.join(", ") || "—"}
                    </p>
                    <p className="body-sm text-foreground/55">
                      {form.tracks.length} tracks ({form.trackStartGrade}+)
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-background/50 p-4">
                    <p className="label-sm text-foreground/60">Administrator</p>
                    <p className="body-md mt-1 font-medium">{form.adminName || "—"}</p>
                    <p className="body-sm text-foreground/55">
                      {form.adminEmail.trim() || "—"}
                      {form.adminPhoneLocal.trim()
                        ? ` · ${form.adminPhoneKey} ${form.adminPhoneLocal}`
                        : ""}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          {/* Footer actions */}
          <div className="mt-5 flex flex-col-reverse gap-3 border-t border-border bg-background/50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between md:px-8">
            <div className="flex items-center gap-2">
              {activeTab !== "school" ? (
                <button
                  type="button"
                  onClick={handleBack}
                  disabled={pending}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card px-5 text-sm font-semibold text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
                >
                  <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
                  Back
                </button>
              ) : null}
            </div>
            <button
              type="submit"
              disabled={pending}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
            >
              {pending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                  Creating school...
                </>
              ) : isLastStep ? (
                <>
                  Create school &amp; start trial
                  <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
                </>
              ) : (
                <>
                  Continue
                  <ArrowRight className="size-4 rtl:rotate-180" aria-hidden />
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      <p className="body-sm mt-4 text-center text-foreground/45">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="size-3.5" aria-hidden />
          Secure onboarding · About 3 minutes
        </span>
      </p>
    </div>
  );
}

function ChevronDownIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}
