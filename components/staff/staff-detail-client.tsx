"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

const STAFF = {
  name: "Amina Al-Qahtani",
  nameAr: "أمينة القحطاني",
  employeeId: "STF-0419",
  status: "Active",
  position: "Senior Mathematics Teacher",
  department: "Secondary Academics Department",
  email: "a.qahtani@alnoor-academy.edu.sa",
  phone: "+966 55 319 8841",
  city: "Riyadh, Saudi Arabia",
  portal: "Teacher Portal",
  hireDate: "2023-08-20",
  contract: "Full-time",
};

const DUTIES = [
  {
    title: "Grade 11-A · Scientific",
    detail: "Calculus & Algebra · 6 periods/week",
  },
  {
    title: "Grade 12-A · Scientific",
    detail: "Advanced Mathematics · 6 periods/week",
  },
  {
    title: "Exam Committee",
    detail: "Secondary Math Moderation Lead",
  },
];

export function StaffDetailClient() {
  return (
    <div className="flex flex-col gap-5 md:gap-6">
      {/* Read-only banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-border bg-surface-subtle px-4 py-2.5">
        <span className="font-body text-body-sm text-on-surface-muted">
          Read-only view · Staff records are managed by the school administrator
          inside their tenant portal.
        </span>
        <span className="rounded-full border border-border bg-surface-card px-2 py-1 font-label text-label-sm text-on-surface">
          Read-only
        </span>
      </div>

      {/* Profile header */}
      <section className="flex flex-wrap items-center justify-between gap-5 rounded-sm border border-border bg-surface-card p-5 md:p-6">
        <div className="flex items-center gap-5">
          <div className="flex size-16 shrink-0 items-center justify-center rounded-sm bg-primary font-headline text-headline-lg text-on-primary md:size-20">
            AQ
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-headline text-headline-lg-mobile text-on-surface md:text-headline-lg">
                {STAFF.name}
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-success-container px-2 py-1">
                <span className="size-1.5 rounded-full bg-success" aria-hidden />
                <span className="font-label text-label-sm text-on-success-container">
                  {STAFF.status}
                </span>
              </span>
            </div>
            <p
              dir="rtl"
              className="font-arabic text-arabic-title text-on-surface-muted"
            >
              {STAFF.nameAr}
            </p>
            <p className="font-body text-body-md text-on-surface-muted">
              {STAFF.position} · {STAFF.department}
            </p>
          </div>
        </div>
        <div className="text-start md:text-end">
          <span className="font-label text-label-sm text-on-surface-muted">
            Employee ID
          </span>
          <p className="font-stat text-title-md tabular-nums text-on-surface">
            {STAFF.employeeId}
          </p>
        </div>
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        {/* Contact details */}
        <section className="flex flex-col gap-3 rounded-sm border border-border bg-surface-card p-5">
          <h2 className="border-b border-border pb-2 font-headline text-title-md text-on-surface">
            Contact details
          </h2>
          <dl className="grid grid-cols-2 gap-y-3 font-body text-body-sm">
            <dt className="text-on-surface-muted">Work email</dt>
            <dd dir="ltr" className="font-label text-on-surface">
              {STAFF.email}
            </dd>
            <dt className="text-on-surface-muted">Phone number</dt>
            <dd dir="ltr" className="font-label tabular-nums text-on-surface">
              {STAFF.phone}
            </dd>
            <dt className="text-on-surface-muted">City</dt>
            <dd className="text-on-surface">{STAFF.city}</dd>
            <dt className="text-on-surface-muted">Portal access</dt>
            <dd className="text-on-surface">{STAFF.portal}</dd>
          </dl>
        </section>

        {/* Employment details */}
        <section className="flex flex-col gap-3 rounded-sm border border-border bg-surface-card p-5">
          <h2 className="border-b border-border pb-2 font-headline text-title-md text-on-surface">
            Employment details
          </h2>
          <dl className="grid grid-cols-2 gap-y-3 font-body text-body-sm">
            <dt className="text-on-surface-muted">Position</dt>
            <dd className="font-label text-on-surface">{STAFF.position}</dd>
            <dt className="text-on-surface-muted">Department</dt>
            <dd className="text-on-surface">Secondary Academics</dd>
            <dt className="text-on-surface-muted">Hire date</dt>
            <dd className="tabular-nums text-on-surface">{STAFF.hireDate}</dd>
            <dt className="text-on-surface-muted">Contract type</dt>
            <dd className="text-on-surface">{STAFF.contract}</dd>
          </dl>
        </section>
      </div>

      {/* Assigned classes & duties */}
      <section className="flex flex-col gap-3 rounded-sm border border-border bg-surface-card p-5">
        <h2 className="border-b border-border pb-2 font-headline text-title-md text-on-surface">
          Assigned classes &amp; duties
        </h2>
        <div className="grid gap-3 md:grid-cols-3">
          {DUTIES.map((duty) => (
            <div
              key={duty.title}
              className="rounded-sm border border-border p-3"
            >
              <span className="font-label text-label-lg text-on-surface">
                {duty.title}
              </span>
              <p className="mt-1 font-body text-body-sm text-on-surface-muted">
                {duty.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      <div>
        <Link
          href="/tenants"
          className="inline-flex h-[38px] items-center gap-1 rounded-sm border border-border bg-surface-card px-3 font-label text-label-md text-on-surface hover:border-border-strong"
        >
          <ArrowLeft size={16} aria-hidden className="rtl:rotate-180" />
          Back to school staff
        </Link>
      </div>
    </div>
  );
}
