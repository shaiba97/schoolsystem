"use client";

import * as React from "react";
import { useI18n } from "@/lib/i18n/locale-provider";

type ProfileForm = {
  fullName: string;
  email: string;
  phoneCode: string;
  phone: string;
  role: string;
  language: string;
  timezone: string;
};

const INITIAL: ProfileForm = {
  fullName: "Tariq Al-Mansoor",
  email: "tariq.mansoor@edara.io",
  phoneCode: "SA +966",
  phone: "50 100 8492",
  role: "Platform Owner (Super Admin)",
  language: "English (LTR)",
  timezone: "Asia/Riyadh (UTC+03:00)",
};

function passwordStrength(value: string): { score: number; label: string } {
  if (!value) return { score: 0, label: "" };
  let score = 0;
  if (value.length >= 12) score += 2;
  else if (value.length >= 8) score += 1;
  if (/[A-Z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;
  const pct = Math.min(100, score * 20);
  const label =
    pct >= 80 ? "Strong · Min 12 chars, symbol & number" : pct >= 50 ? "Medium · add uppercase, number or symbol" : "Weak · Min 12 chars, symbol & number";
  return { score: pct, label };
}

export function ProfileClient() {
  const { locale, setLocale } = useI18n();
  const [form, setForm] = React.useState<ProfileForm>(INITIAL);
  const [saved, setSaved] = React.useState(false);
  const [saveError, setSaveError] = React.useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [passwordMessage, setPasswordMessage] = React.useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const strength = passwordStrength(newPassword);
  const mismatch = confirmPassword !== "" && confirmPassword !== newPassword;

  function update<K extends keyof ProfileForm>(key: K, value: ProfileForm[K]) {
    setSaved(false);
    setSaveError(null);
    setForm((current) => ({ ...current, [key]: value }));
  }

  function saveProfile() {
    if (form.fullName.trim().length < 2) {
      setSaveError("Enter your full name.");
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) {
      setSaveError("Enter a valid email address.");
      return;
    }
    setSaveError(null);
    setSaved(true);
  }

  function discard() {
    setForm(INITIAL);
    setSaved(false);
    setSaveError(null);
  }

  function updatePassword() {
    if (currentPassword.length < 1) {
      setPasswordMessage({ tone: "error", text: "Enter your current password." });
      return;
    }
    if (newPassword.length < 12) {
      setPasswordMessage({
        tone: "error",
        text: "New password must be at least 12 characters with a number and symbol.",
      });
      return;
    }
    if (confirmPassword !== newPassword) {
      setPasswordMessage({ tone: "error", text: "Passwords do not match." });
      return;
    }
    setPasswordMessage({ tone: "success", text: "Password updated successfully." });
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  }

  return (
    <div className="flex flex-col gap-5 md:gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-headline text-headline-lg-mobile text-on-surface md:text-headline-lg">
            Super Admin Profile
          </h1>
          <p className="font-body text-body-sm text-on-surface-muted">
            Manage your personal account details, regional preferences, and
            security credentials.
          </p>
        </div>
        {saved ? (
          <span className="rounded-full bg-success-container px-2.5 py-1 font-label text-label-sm text-on-success-container">
            Profile updated successfully
          </span>
        ) : null}
      </div>

      {/* Profile details card */}
      <section className="flex flex-col gap-5 rounded-sm border border-border bg-surface-card p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
          <div className="flex items-center gap-4">
            <div className="flex size-16 items-center justify-center rounded-sm bg-primary font-headline text-headline-lg text-on-primary">
              TM
            </div>
            <div>
              <h2 className="font-headline text-title-md text-on-surface">
                {form.fullName}
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted">
                Platform Owner · Last login:{" "}
                <span className="tabular-nums">2026-12-17 14:12 UTC</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            className="h-[38px] rounded-sm border border-border px-3 font-label text-label-md text-on-surface hover:border-border-strong"
          >
            Change photo
          </button>
        </div>

        {saveError ? (
          <div
            role="alert"
            className="rounded-sm border border-error bg-error-container px-3 py-2 font-body text-body-sm text-on-error-container"
          >
            {saveError}
          </div>
        ) : null}

        <div className="grid gap-4 md:grid-cols-2">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">
              Full name
            </span>
            <input
              type="text"
              value={form.fullName}
              onChange={(e) => update("fullName", e.target.value)}
              className="h-[38px] rounded-sm border border-border px-3 font-body text-body-md text-on-surface focus:border-border-strong focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">
              Email
            </span>
            <input
              type="email"
              dir="ltr"
              value={form.email}
              onChange={(e) => update("email", e.target.value)}
              className="h-[38px] rounded-sm border border-border px-3 font-body text-body-md text-on-surface focus:border-border-strong focus:outline-none"
            />
          </label>

          <div className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">
              Phone
            </span>
            <div className="flex gap-2">
              <select
                aria-label="Country key"
                value={form.phoneCode}
                onChange={(e) => update("phoneCode", e.target.value)}
                className="h-[38px] w-[110px] rounded-sm border border-border px-2 font-label text-body-sm tabular-nums focus:border-border-strong focus:outline-none"
              >
                <option>SA +966</option>
                <option>AE +971</option>
                <option>EG +20</option>
                <option>KE +254</option>
              </select>
              <input
                type="tel"
                dir="ltr"
                value={form.phone}
                onChange={(e) => update("phone", e.target.value)}
                className="h-[38px] flex-1 rounded-sm border border-border px-3 font-label text-body-md tabular-nums focus:border-border-strong focus:outline-none"
              />
            </div>
          </div>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">
              Role
            </span>
            <input
              type="text"
              value={form.role}
              readOnly
              className="h-[38px] rounded-sm border border-border bg-surface-subtle px-3 font-body text-body-md text-on-surface"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">
              Language preference
            </span>
            <select
              value={locale === "ar" ? "العربية (RTL)" : "English (LTR)"}
              onChange={(e) => {
                const arabic = e.target.value.startsWith("العربية");
                update("language", e.target.value);
                setLocale(arabic ? "ar" : "en");
              }}
              className="h-[38px] rounded-sm border border-border px-3 font-body text-body-md text-on-surface focus:border-border-strong focus:outline-none"
            >
              <option>English (LTR)</option>
              <option>العربية (RTL)</option>
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">
              Timezone
            </span>
            <select
              value={form.timezone}
              onChange={(e) => update("timezone", e.target.value)}
              className="h-[38px] rounded-sm border border-border px-3 font-body text-body-md text-on-surface focus:border-border-strong focus:outline-none"
            >
              <option>Asia/Riyadh (UTC+03:00)</option>
              <option>Asia/Dubai (UTC+04:00)</option>
              <option>Africa/Cairo (UTC+02:00)</option>
              <option>Africa/Nairobi (UTC+03:00)</option>
            </select>
          </label>
        </div>

        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <button
            type="button"
            onClick={discard}
            className="h-[38px] rounded-sm border border-border px-4 font-label text-label-lg text-on-surface"
          >
            Discard
          </button>
          <button
            type="button"
            onClick={saveProfile}
            className="h-[38px] rounded-sm bg-primary-btn px-5 font-label text-label-lg text-on-primary-btn hover:bg-primary"
          >
            Save profile
          </button>
        </div>
      </section>

      {/* Change password card */}
      <section className="flex flex-col gap-4 rounded-sm border border-border bg-surface-card p-5 md:p-6">
        <h2 className="border-b border-border pb-3 font-headline text-title-md text-on-surface">
          Change password
        </h2>

        {passwordMessage ? (
          <div
            role="status"
            className={
              passwordMessage.tone === "success"
                ? "rounded-sm border border-success bg-success-container px-3 py-2 font-body text-body-sm text-on-success-container"
                : "rounded-sm border border-error bg-error-container px-3 py-2 font-body text-body-sm text-on-error-container"
            }
          >
            {passwordMessage.text}
          </div>
        ) : null}

        <div className="grid gap-4 md:grid-cols-3">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">
              Current password
            </span>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="h-[38px] rounded-sm border border-border px-3 font-body text-body-md text-on-surface focus:border-border-strong focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">
              New password
            </span>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="h-[38px] rounded-sm border border-border px-3 font-body text-body-md text-on-surface focus:border-border-strong focus:outline-none"
            />
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-sm bg-surface-muted">
              <div
                className={
                  strength.score >= 80
                    ? "h-full bg-success"
                    : strength.score >= 50
                      ? "h-full bg-warning"
                      : "h-full bg-error"
                }
                style={{ width: `${strength.score}%` }}
              />
            </div>
            {newPassword ? (
              <span
                className={
                  strength.score >= 80
                    ? "font-label text-label-sm text-success"
                    : "font-label text-label-sm text-on-surface-muted"
                }
              >
                {strength.label}
              </span>
            ) : null}
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">
              Confirm new password
            </span>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              aria-invalid={mismatch}
              className={
                mismatch
                  ? "h-[38px] rounded-sm border border-error bg-error-container/20 px-3 font-body text-body-md text-on-surface focus:outline-none"
                  : "h-[38px] rounded-sm border border-border px-3 font-body text-body-md text-on-surface focus:border-border-strong focus:outline-none"
              }
            />
            {mismatch ? (
              <span className="font-body text-body-sm text-error">
                Passwords do not match.
              </span>
            ) : null}
          </label>
        </div>

        <div className="flex justify-end border-t border-border pt-4">
          <button
            type="button"
            onClick={updatePassword}
            className="h-[38px] rounded-sm bg-primary-btn px-5 font-label text-label-lg text-on-primary-btn hover:bg-primary"
          >
            Update password
          </button>
        </div>
      </section>
    </div>
  );
}
