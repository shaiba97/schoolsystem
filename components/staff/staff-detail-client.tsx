"use client";

import * as React from "react";
import Link from "next/link";

const STAFF = {
  name: "Tariq Mansoor",
  nameAr: "طارق منصور",
  staffNumber: "STF001",
  position: "Platform Operations Lead",
  email: "tariq.mansoor@edara.io",
  phone: "+966 50 842 1902",
  country: "Saudi Arabia",
  timezone: "Asia/Riyadh",
  status: "ACTIVE",
  hasSystemAccess: true,
  lastLogin: "2026-12-17 14:32 UTC",
  joinedAt: "2024-03-15",
};

const ACTIVITY = [
  { action: "Approved payment", detail: "Al-Faisal Bilingual School · $1,450.00", time: "2 mins ago" },
  { action: "Created school", detail: "Atlas Cedar Academy (Casablanca)", time: "14 mins ago" },
  { action: "Reviewed upgrade request", detail: "Nile Valley Modern School · TX-8849201", time: "41 mins ago" },
  { action: "Suspended school", detail: "Desert Bloom Academy", time: "2 hours ago" },
  { action: "Archived school", detail: "Old Horizon Institute", time: "1 day ago" },
];

export function StaffDetailClient() {
  const badgeCls =
    STAFF.status === "ACTIVE"
      ? "bg-success-container text-on-success-container"
      : "bg-error-container text-on-error-container";

  return (
    <div className="mx-auto flex max-w-[1440px] flex-col gap-6">
      {/* Breadcrumb / back link */}
      <div>
        <Link
          href="/tenants"
          className="inline-flex items-center gap-1 font-label text-label-md text-on-surface-muted hover:text-on-surface"
        >
          <ChevronLeftIcon />
          Back
        </Link>
      </div>

      {/* Header card */}
      <div className="flex flex-col gap-4 rounded-sm border border-border bg-surface-card p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex size-14 items-center justify-center rounded-sm bg-surface-muted font-headline text-title-md text-on-surface">
              {STAFF.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="font-headline text-headline-lg text-on-surface">{STAFF.name}</h1>
                <span className={`inline-flex rounded-full px-2.5 py-0.5 font-label text-label-sm ${badgeCls}`}>
                  {STAFF.status}
                </span>
              </div>
              <p className="font-arabic text-arabic-body text-on-surface-muted" dir="rtl">
                {STAFF.nameAr}
              </p>
              <p className="font-body text-body-sm text-on-surface-muted">
                {STAFF.position} · {STAFF.staffNumber}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="inline-flex h-[34px] items-center rounded-sm border border-border bg-surface-card px-3 font-label text-label-md text-on-surface hover:bg-surface-subtle"
            >
              Edit
            </button>
            <button
              type="button"
              className="inline-flex h-[34px] items-center rounded-sm border border-error bg-surface-card px-3 font-label text-label-md text-error hover:bg-error-container"
            >
              Suspend
            </button>
          </div>
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-4 gap-4 border-t border-border pt-4">
          <div className="flex flex-col gap-0.5">
            <span className="font-label text-label-sm text-on-surface-muted">Staff ID</span>
            <span className="font-label text-label-lg text-on-surface tabular-nums">{STAFF.staffNumber}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="font-label text-label-sm text-on-surface-muted">System access</span>
            <span className="font-label text-label-lg text-on-surface">
              {STAFF.hasSystemAccess ? "Yes" : "No"}
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="font-label text-label-sm text-on-surface-muted">Last login</span>
            <span className="font-body text-body-sm text-on-surface tabular-nums">{STAFF.lastLogin}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="font-label text-label-sm text-on-surface-muted">Joined</span>
            <span className="font-body text-body-sm text-on-surface tabular-nums">{STAFF.joinedAt}</span>
          </div>
        </div>
      </div>

      {/* Two-column details */}
      <div className="grid grid-cols-2 gap-6">
        {/* Personal info */}
        <div className="rounded-sm border border-border bg-surface-card p-6">
          <h2 className="mb-4 font-headline text-title-md text-on-surface">Personal information</h2>
          <Field label="Full name" value={STAFF.name} />
          <Field label="Arabic name" value={<span dir="rtl">{STAFF.nameAr}</span>} />
          <Field label="Position" value={STAFF.position} />
          <Field label="Country" value={STAFF.country} />
          <Field label="Timezone" value={STAFF.timezone} />
        </div>

        {/* Contact info */}
        <div className="rounded-sm border border-border bg-surface-card p-6">
          <h2 className="mb-4 font-headline text-title-md text-on-surface">Contact information</h2>
          <Field label="Email" value={STAFF.email} />
          <Field label="Phone" value={<span dir="ltr">{STAFF.phone}</span>} />
          <Field label="Staff ID" value={STAFF.staffNumber} />
        </div>
      </div>

      {/* Recent activity */}
      <div className="rounded-sm border border-border bg-surface-card p-6">
        <h2 className="mb-4 font-headline text-title-md text-on-surface">Recent activity</h2>
        <ul className="divide-y divide-border">
          {ACTIVITY.map((item, i) => (
            <li key={i} className="flex items-center justify-between py-2.5">
              <div>
                <p className="font-label text-label-md text-on-surface">{item.action}</p>
                <p className="font-body text-body-sm text-on-surface-muted">{item.detail}</p>
              </div>
              <span className="font-body text-body-sm text-on-surface-muted tabular-nums">{item.time}</span>
            </li>
          ))}
        </ul>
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

function ChevronLeftIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="15 18 9 12 15 6" />
    </svg>
  );
}