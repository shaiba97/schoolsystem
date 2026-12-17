"use client";

import * as React from "react";
import { Eye, EyeOff, Lock, Mail, User } from "lucide-react";

const PROFILE = {
  name: "Tariq Mansoor",
  nameAr: "طارق منصور",
  email: "tariq.mansoor@edara.io",
  role: "Super Admin",
  staffNumber: "STF001",
  phone: "+966 50 842 1902",
  timezone: "Asia/Riyadh",
  language: "English",
  lastLogin: "2026-12-17 14:32 UTC",
  joinedAt: "2024-03-15",
};

export function ProfileClient() {
  const [showPassword, setShowPassword] = React.useState(false);
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");

  return (
    <div className="mx-auto flex max-w-[960px] flex-col gap-6">
      {/* Page header */}
      <div>
        <h1 className="font-headline text-headline-lg text-on-surface">Profile</h1>
        <p className="font-body text-body-sm text-on-surface-muted">
          Manage your account details and security settings.
        </p>
      </div>

      {/* Profile card */}
      <div className="flex flex-col gap-4 rounded-sm border border-border bg-surface-card p-6">
        <div className="flex items-center gap-4">
          <div className="flex size-16 items-center justify-center rounded-sm bg-surface-muted font-headline text-title-md text-on-surface">
            {PROFILE.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 className="font-headline text-title-md text-on-surface">{PROFILE.name}</h2>
            <p className="font-arabic text-arabic-body text-on-surface-muted" dir="rtl">
              {PROFILE.nameAr}
            </p>
            <p className="font-body text-body-sm text-on-surface-muted">
              {PROFILE.role} · {PROFILE.staffNumber}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 border-t border-border pt-4">
          <Field label="Email" value={PROFILE.email} />
          <Field label="Phone" value={<span dir="ltr">{PROFILE.phone}</span>} />
          <Field label="Timezone" value={PROFILE.timezone} />
          <Field label="Language" value={PROFILE.language} />
          <Field label="Last login" value={PROFILE.lastLogin} />
          <Field label="Joined" value={PROFILE.joinedAt} />
        </div>
      </div>

      {/* Change password card */}
      <div className="flex flex-col gap-4 rounded-sm border border-border bg-surface-card p-6">
        <h2 className="font-headline text-title-md text-on-surface">Change password</h2>
        <p className="font-body text-body-sm text-on-surface-muted">
          Update your password to keep your account secure.
        </p>

        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <label className="font-label text-label-md text-on-surface">Current password</label>
            <div className="relative flex items-center">
              <span className="pointer-events-none absolute left-3 text-on-surface-muted">
                <Lock size={18} aria-hidden />
              </span>
              <input
                type={showPassword ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="h-[38px] w-full rounded-sm border border-border bg-surface-card pl-9 pr-3 font-body text-body-md text-on-surface focus:border-border-strong focus:outline-none focus:ring-0"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-label text-label-md text-on-surface">New password</label>
            <div className="relative flex items-center">
              <span className="pointer-events-none absolute left-3 text-on-surface-muted">
                <Lock size={18} aria-hidden />
              </span>
              <input
                type={showPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="h-[38px] w-full rounded-sm border border-border bg-surface-card pl-9 pr-9 font-body text-body-md text-on-surface focus:border-border-strong focus:outline-none focus:ring-0"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label="Toggle password visibility"
                className="absolute right-3 text-on-surface-muted hover:text-on-surface"
              >
                {showPassword ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
              </button>
            </div>
            <p className="font-body text-body-sm text-on-surface-muted">
              At least 8 characters, with one letter and one number.
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-label text-label-md text-on-surface">Confirm new password</label>
            <div className="relative flex items-center">
              <span className="pointer-events-none absolute left-3 text-on-surface-muted">
                <Lock size={18} aria-hidden />
              </span>
              <input
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="h-[38px] w-full rounded-sm border border-border bg-surface-card pl-9 pr-3 font-body text-body-md text-on-surface focus:border-border-strong focus:outline-none focus:ring-0"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
          <button
            type="button"
            className="font-label text-label-md text-on-surface-muted hover:text-on-surface"
          >
            Cancel
          </button>
          <button
            type="button"
            className="inline-flex h-[38px] items-center rounded-sm bg-primary-btn px-6 font-label text-label-lg text-on-primary-btn hover:bg-primary"
          >
            Update password
          </button>
        </div>
      </div>

      {/* Account info card */}
      <div className="flex flex-col gap-4 rounded-sm border border-border bg-surface-card p-6">
        <h2 className="font-headline text-title-md text-on-surface">Account information</h2>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Role" value={PROFILE.role} />
          <Field label="Staff ID" value={PROFILE.staffNumber} />
        </div>
        <p className="font-body text-body-sm text-on-surface-muted">
          Your account is managed by the platform. Contact a system administrator to update your role or permissions.
        </p>
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-border py-2.5">
      <dt className="font-body text-body-sm text-on-surface-muted">{label}</dt>
      <dd className="font-label text-label-md text-on-surface">{value}</dd>
    </div>
  );
}